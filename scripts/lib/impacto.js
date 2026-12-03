/**
 * Variante «Impacto automático» (D&D 2024) sobre dnd5e: todo ataque impacta y el daño se
 * multiplica por F, que sale de comparar el bonificador de ataque con la CA del objetivo.
 * Las fórmulas están en impacto-formula.js; aquí se leen los datos de Foundry y dnd5e.
 *
 * Una tirada guarda en la tarjeta `impacto = { ataque, base, objetivos }`:
 *  - base: lo que no depende del objetivo (A, modo, dado al ataque, cobertura, agotamiento,
 *    temerario, roce, cuerpo a cuerpo, token atacante). Sirve para calcular F contra un
 *    objetivo nuevo al aplicar el daño (p. ej. el máster aplica a tokens seleccionados).
 *  - objetivos: {claveObjetivo(uuidDelToken): {nombre, ca, M, F, solido, fuentes, critico}} al tirar.
 */
import { MODULE_ID, SETTING_REGLAS_ATAQUE, FLAG_TEMERARIO } from "../shared/constants.js";
import { calcularMF, ventajaNeta, danoFinal, esSolido } from "./impacto-formula.js";
import { getActorAcValue, getActorHpData, updateActorHpData } from "../shared/system-data.js";
import { getExhaustionInfo } from "./exhaustion.js";
import { getDamageModifiers } from "./damage.js";
import { leerFlag } from "./flags.js";
import { gp, safeNum } from "./utils.js";

const t = (k, d) => game.i18n.format(k, d ?? {});

export const reglaImpacto = () => {
  try { return game.settings.get(MODULE_ID, SETTING_REGLAS_ATAQUE) === "impacto"; } catch { return false; }
};

const actividades = (item) => Array.from(item?.system?.activities ?? []);
const actividadDeAtaque = (item) => actividades(item).find((a) => a.type === "attack") ?? null;

/** ¿Pide este objeto una tirada de ataque en 5e? Armas y conjuros o rasgos con actividad de ataque. */
export function esTiradaDeAtaque(item, { isOffhand = false } = {}) {
  if (isOffhand) return true;
  if (!item) return false;
  return !!actividadDeAtaque(item) || (item.type === "weapon" && !actividades(item).length);
}

/** Bonificador de ataque A: el que muestra la ficha de dnd5e («+5»); si no, característica + competencia. */
export function bonoAtaque(actor, item, { mod = 0, prof = 0 } = {}) {
  const txt = String(actividadDeAtaque(item)?.labels?.toHit ?? "").replace(/\s/g, "").replace(/−/g, "-");
  const n = parseInt(txt, 10);
  return Number.isFinite(n) ? n : mod + prof;
}

/** Maestría Graze (F mínimo 1): el arma la tiene y el actor la domina (o la ficha no lleva la lista). */
export function tieneRoce(actor, item) {
  if (gp(item, "system.mastery") !== "graze") return false;
  const dominadas = gp(actor, "system.traits.weaponProf.mastery.value");
  const lista = dominadas instanceof Set ? Array.from(dominadas) : Array.isArray(dominadas) ? dominadas : [];
  return !lista.length || lista.includes(gp(item, "system.type.baseItem"));
}

export function esCuerpoACuerpo(item, { isOffhand = false } = {}) {
  if (isOffhand) return true;
  const tipo = actividadDeAtaque(item)?.attack?.type?.value ?? gp(item, "system.actionType");
  if (tipo) return ["melee", "mwak", "msak"].includes(tipo);
  return !gp(item, "system.properties")?.has?.("amm");
}

const estados = (actor) => actor?.statuses ?? new Set();

function adyacentes(a, b) {
  if (!a || !b || !canvas?.grid) return false;
  try { return Math.round(Number(canvas.grid.measurePath([a.center, b.center]).spaces) || 0) <= 1; } catch { return false; }
}

/** El objetivo usó Ataque temerario: hasta el inicio de su siguiente turno le atacan con ventaja. */
export const esTemerario = (actor) => !!leerFlag(actor, FLAG_TEMERARIO);

/** Datos del ataque que no dependen del objetivo. `modo` es el botón pulsado: normal, adv o dis. */
export function baseDeAtaque({ actor, token, item, isOffhand = false, A, modo = "normal", temerario = false, dadoAtaque = 0, dadoAtaqueFormula = "", cobertura = 0, ajuste = 0 }) {
  return {
    A, modo, temerario, dadoAtaque, dadoAtaqueFormula, cobertura: safeNum(cobertura, 0), ajuste: safeNum(ajuste, 0),
    agotamiento: safeNum(getExhaustionInfo(actor)?.level, 0),
    roce: !isOffhand && tieneRoce(actor, item),
    melee: esCuerpoACuerpo(item, { isOffhand }),
    atacante: token?.document?.uuid ?? token?.uuid ?? null,
    actorAtacante: actor?.uuid ?? null
  };
}

/**
 * F contra un objetivo, con las fuentes de ventaja y desventaja de 5e (sección 4.3 del informe)
 * que se pueden leer de los estados. Las demás (alcance, Ayuda, rasgos de monstruo…) las marca
 * quien tira con los botones Ventaja o Desventaja.
 */
export function evaluarObjetivo(base, objetivo) {
  const tActor = objetivo?.actor;
  const atacanteTok = base.atacante ? fromUuidSync(base.atacante)?.object ?? null : null;
  const atacante = atacanteTok?.actor ?? (base.actorAtacante ? fromUuidSync(base.actorAtacante) : null);
  const ventajas = [], desventajas = [];
  if (base.modo === "adv") ventajas.push(t("OLATTACK.Impact.SrcButton"));
  if (base.modo === "dis") desventajas.push(t("OLATTACK.Impact.SrcButton"));
  if (base.temerario) ventajas.push(t("OLATTACK.Impact.SrcReckless"));

  const ea = estados(atacante), eo = estados(tActor);
  const cerca = adyacentes(atacanteTok, objetivo);
  const cond = (id) => t(`OLATTACK.Impact.Cond.${id}`);
  const enObjetivo = (id) => t("OLATTACK.Impact.TargetCond", { c: cond(id) });
  for (const id of ["blinded", "poisoned", "prone", "restrained", "frightened"]) if (ea.has(id)) desventajas.push(cond(id));
  if (ea.has("invisible")) ventajas.push(cond("invisible"));
  for (const id of ["blinded", "restrained", "stunned", "paralyzed", "petrified", "unconscious"]) if (eo.has(id)) ventajas.push(enObjetivo(id));
  if (eo.has("invisible")) desventajas.push(enObjetivo("invisible"));
  if (eo.has("dodging")) desventajas.push(enObjetivo("dodging"));
  if (eo.has("prone")) (cerca ? ventajas : desventajas).push(enObjetivo("prone"));
  if (tActor && esTemerario(tActor)) ventajas.push(t("OLATTACK.Impact.SrcTargetReckless"));

  // Crítico automático: objetivo Paralizado o Inconsciente a 5 pies → CA 0 (la ventaja ya la da el estado).
  const critico = base.melee && cerca && (eo.has("paralyzed") || eo.has("unconscious"));
  const ca = safeNum(getActorAcValue(tActor), 10);
  const ventaja = ventajaNeta(ventajas.length, desventajas.length);
  const { M, F } = calcularMF({
    A: base.A, ca: critico ? 0 : ca, ventaja, dadoAtaque: base.dadoAtaque,
    agotamiento: base.agotamiento, cobertura: base.cobertura, ajuste: base.ajuste, roce: base.roce
  });
  return { nombre: objetivo?.name ?? tActor?.name ?? "?", ca, critico, M, F, solido: esSolido(F), ventaja, ventajas, desventajas };
}

/** Clave de objetivo para los flags: sin puntos (Foundry convierte «a.b» en objetos anidados). */
export const claveObjetivo = (uuid) => String(uuid ?? "").replace(/\./g, "_");

/** F guardada en la tarjeta para ese token o, si no estaba entre los objetivos, calculada ahora. */
export function factorPara(impacto, tokenDoc) {
  if (!impacto?.ataque) return 1;
  const guardado = impacto.objetivos?.[claveObjetivo(tokenDoc?.uuid)];
  if (guardado) return guardado.F;
  const tok = tokenDoc?.object ?? null;
  return tok && impacto.base ? evaluarObjetivo(impacto.base, tok).F : 1;
}

/** Vista previa: daño final contra un actor con F (1 si no es una tirada de ataque). */
export function previaImpacto(tActor, damages, F = 1, attackTags = []) {
  const partes = damages.map((d) => {
    const m = getDamageModifiers(tActor, d.type, { impacto: true, attackTags });
    return { amount: safeNum(d.amount, 0), type: d.type, mult: m.multiplier, label: m.label };
  });
  const original = partes.reduce((s, p) => s + p.amount, 0);
  const applied = danoFinal(partes, F);
  const etiquetas = [...new Set(partes.filter((p) => p.label).map((p) => p.label))];
  const label = [F !== 1 ? `F ${fmtF(F)}` : "", ...etiquetas].filter(Boolean).join(" · ") || null;
  return { original, applied, F, partes, label, modified: applied !== original };
}

/** Aplica el daño final de un ataque: una sola resta de PG y un solo redondeo, al final. */
export async function aplicarImpacto(tActor, damages, F = 1, attackTags = []) {
  const previa = previaImpacto(tActor, damages, F, attackTags);
  const hp = getActorHpData(tActor);
  let temp = safeNum(hp.temp, 0), value = safeNum(hp.value, 0), resto = previa.applied;
  const usado = Math.min(temp, resto);
  temp -= usado; resto -= usado;
  if (resto > 0) value = Math.max(0, value - resto);
  await updateActorHpData(tActor, { temp, value });
  return previa;
}

export const fmtF = (F) => (Math.round(F * 100) / 100).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 });
export const fmtM = (M) => (M > 0 ? `+${M}` : `${M}`);
