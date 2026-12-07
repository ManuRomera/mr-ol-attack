/**
 * Variante «Impacto automático» (D&D 2024) sobre dnd5e: todo ataque impacta y el daño se
 * multiplica por F, que sale de comparar el bonificador de ataque con la CA del objetivo.
 * Las fórmulas están en impacto-formula.js; aquí se leen los datos de Foundry y dnd5e.
 *
 * Una tirada guarda en la tarjeta `impacto = { ataque, base, objetivos }`:
 *  - base: lo que no depende del objetivo (A, modo, dado al ataque, cobertura, agotamiento,
 *    temerario, roce, alcance, token atacante y la situación elegida en el panel). Sirve para
 *    calcular F contra un objetivo nuevo al aplicar el daño (el máster aplica a tokens seleccionados).
 *  - objetivos: {claveObjetivo(uuidDelToken): {nombre, ca, M, F, solido, ventajas, critico…}} al tirar.
 *
 * Todo lo que depende del mapa (distancia, quién está al lado, quién ve a quién) tiene en el
 * panel un selector «Automático / Sí / No»: en automático se lee de los tokens; si no hay mapa,
 * tokens o el módulo se equivoca, quien tira lo elige. Ver `SITUACION_POR_DEFECTO`.
 */
import { FLAG_TEMERARIO, FLAG_ESTUDIADOS, FLAG_MAESTRIA } from "../shared/constants.js";
import { calcularMF, ventajaNeta, danoFinal, esSolido, punteriaSinPar } from "./impacto-formula.js";
import { getActorAcValue, getActorHpData, updateActorHpData } from "../shared/system-data.js";
import { getExhaustionInfo } from "./exhaustion.js";
import { getDamageModifiers } from "./damage.js";
import { leerFlag } from "./flags.js";
import { gp, safeNum } from "./utils.js";

const t = (k, d) => game.i18n.format(k, d ?? {});

/** Impacto automático es la única regla de ataque del módulo (las reglas de OL quedaron obsoletas). */
export const reglaImpacto = () => true;

/**
 * Situación del ataque elegida en el panel. Los de tres valores son "auto" (mapa y ficha), "si" o "no".
 *  distancia: "auto" | "cerca" (a 1,5 m) | "normal" (dentro del alcance) | "largo" (alcance largo) | "fuera".
 *  caManual: CA para calcular F sin objetivo marcado.
 */
export const SITUACION_POR_DEFECTO = Object.freeze({
  distancia: "auto", enemigoAlLado: "auto", noTeVe: "auto", noLoVes: "auto", aliadoAlLado: "auto",
  asustado: "auto", critico: "auto",
  ayuda: false, agarrado: false, fallo: false, punteria: false, brutal: false, repetir: false, caManual: ""
});
const decide = (v, auto) => (v === "si" ? true : v === "no" ? false : !!auto);

const actividades = (item) => Array.from(item?.system?.activities ?? []);
/** La actividad de ataque pulsada en la ficha o, si no se sabe, la primera del objeto. */
export const actividadDeAtaque = (item, activityId = null) => {
  const ataques = actividades(item).filter((a) => a.type === "attack");
  return (activityId && ataques.find((a) => a.id === activityId)) || ataques[0] || null;
};

/** ¿Pide este objeto una tirada de ataque en 5e? Armas y conjuros o rasgos con actividad de ataque. */
export function esTiradaDeAtaque(item, { isOffhand = false } = {}) {
  if (isOffhand) return true;
  if (!item) return false;
  return !!actividadDeAtaque(item) || (item.type === "weapon" && !actividades(item).length);
}

/** Bonificador de ataque A: el que muestra la ficha de dnd5e («+5»); si no, característica + competencia. */
export function bonoAtaque(actor, item, { mod = 0, prof = 0, activityId = null } = {}) {
  const txt = String(actividadDeAtaque(item, activityId)?.labels?.toHit ?? "").replace(/\s/g, "").replace(/−/g, "-");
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

export function esCuerpoACuerpo(item, { isOffhand = false, activityId = null } = {}) {
  if (isOffhand) return true;
  const tipo = actividadDeAtaque(item, activityId)?.attack?.type?.value ?? gp(item, "system.actionType");
  if (tipo) return ["melee", "mwak", "msak"].includes(tipo);
  return !gp(item, "system.properties")?.has?.("amm");
}

const estados = (actor) => actor?.statuses ?? new Set();

/**
 * Casillas libres entre dos tokens, de borde a borde (0 = pegados). Cuenta su tamaño: un ogro
 * (2×2) junto a ti está a 0 casillas aunque su centro quede a 10 pies del tuyo.
 */
// ponytail: diagonal = 1 casilla (regla de 2024); con cuadrícula hexagonal o sin cuadrícula es aproximado.
function huecoCasillas(a, b) {
  const lado = canvas?.grid?.size;
  if (!a?.center || !b?.center || !lado) return null;
  const tam = (t, k) => safeNum(t.document?.[k], 1);
  const hx = Math.abs(a.center.x - b.center.x) / lado - (tam(a, "width") + tam(b, "width")) / 2;
  const hy = Math.abs(a.center.y - b.center.y) / lado - (tam(a, "height") + tam(b, "height")) / 2;
  return Math.max(0, Math.round(hx), Math.round(hy));
}

function adyacentes(a, b) {
  return huecoCasillas(a, b) === 0;
}

const conversion = (u) => safeNum(CONFIG.DND5E?.movementUnits?.[u]?.conversion ?? (u === "m" ? 10 / 3 : 1), 1);
/** Unidades de dnd5e (ft, m, mi…) a pies; 1,5 m = 5 pies, como hace dnd5e. */
const aPies = (v, u) => safeNum(v, 0) * conversion(u);
const unidadEscena = () => canvas?.scene?.grid?.units || "ft";
/** Pies a las unidades de la escena, para enseñar la distancia como la mide la mesa. */
export const enUnidades = (pies) => Math.round((pies / conversion(unidadEscena())) * 10) / 10;

/** Distancia en pies entre dos tokens, de borde a borde, como se cuenta en la mesa (pegados = 1,5 m). */
function distanciaPies(a, b) {
  const hueco = huecoCasillas(a, b);
  if (hueco == null) return null;
  return aPies((hueco + 1) * safeNum(canvas.scene?.grid?.distance ?? canvas.grid.distance, 5), unidadEscena());
}

const INCAPACES = ["incapacitated", "paralyzed", "stunned", "unconscious", "petrified"];
const enPie = (o) => o?.actor && !o.document?.hidden && !INCAPACES.some((id) => estados(o.actor).has(id))
  && safeNum(gp(o.actor, "system.attributes.hp.value"), 1) > 0;

/** Un enemigo consciente a 1,5 m del atacante (desventaja en ataques a distancia). */
function enemigoJunto(atacanteTok) {
  const disp = atacanteTok?.document?.disposition;
  if (!disp || !canvas?.tokens) return null;
  return canvas.tokens.placeables.find((o) => o !== atacanteTok && o.document?.disposition === -disp && enPie(o) && adyacentes(atacanteTok, o)) ?? null;
}

/** Un aliado del atacante, no incapacitado, a 1,5 m del objetivo (Ataque furtivo sin ventaja). */
function aliadoJunto(atacanteTok, objetivo) {
  const disp = atacanteTok?.document?.disposition;
  if (!disp || !objetivo?.center || !canvas?.tokens) return null;
  return canvas.tokens.placeables.find((o) => o !== atacanteTok && o !== objetivo && o.document?.disposition === disp && enPie(o) && adyacentes(objetivo, o)) ?? null;
}

/** El objetivo usó Ataque temerario: hasta el inicio de su siguiente turno le atacan con ventaja. */
export function esTemerario(actor) {
  const v = leerFlag(actor, FLAG_TEMERARIO);
  if (!v || typeof v !== "object") return false; // `true` de versiones anteriores: no caduca, se ignora
  if (v.combatId) return !!game.combats?.get(v.combatId)?.started;
  // ponytail: fuera de combate dura un minuto (no hay turnos que lo quiten).
  return Date.now() - Number(v.t || 0) < 60000;
}

/** Clave de objetivo para los flags: sin puntos (Foundry convierte «a.b» en objetos anidados). */
export const claveObjetivo = (uuid) => String(uuid ?? "").replace(/\./g, "_");

/** Ataques estudiados del atacante pendientes contra ese objetivo (golpe flojo antes). */
export const estudiadoContra = (atacante, objetivo) => !!(leerFlag(atacante, FLAG_ESTUDIADOS) || {})[claveObjetivo(objetivo?.document?.uuid ?? objetivo?.uuid)];

/** Maestría que este atacante tiene puesta sobre el objetivo ("vex", "sap"…) o null. */
export const maestriaContra = (atacante, objetivo) => (leerFlag(atacante, FLAG_MAESTRIA) || {})[claveObjetivo(objetivo?.document?.uuid ?? objetivo?.uuid)]?.tipo ?? null;

/** Token que debilitó (maestría Debilitar) a este, o null: su siguiente ataque va con desventaja. */
export function debilitadoPor(tok) {
  const clave = claveObjetivo(tok?.document?.uuid);
  if (!clave || !canvas?.tokens) return null;
  return canvas.tokens.placeables.find((o) => o.actor && (leerFlag(o.actor, FLAG_MAESTRIA) || {})[clave]?.tipo === "sap") ?? null;
}

/**
 * Datos del ataque que no dependen del objetivo. `modo` es el botón pulsado: normal, adv o dis.
 * `cobertura`: 0, 2, 5 o "total". `sit`: la situación del panel (ver SITUACION_POR_DEFECTO).
 */
export function baseDeAtaque({ actor, token, item, isOffhand = false, activityId = null, A, modo = "normal", temerario = false, brutal = false, caracteristica = null, dadoAtaque = 0, dadoAtaqueFormula = "", cobertura = 0, ajuste = 0, sit = {} }) {
  const melee = esCuerpoACuerpo(item, { isOffhand, activityId });
  const act = actividadDeAtaque(item, activityId);
  // Arma pesada sin Fuerza 13 (cuerpo a cuerpo) o Destreza 13 (a distancia): desventaja.
  const car = melee ? "str" : "dex";
  const pesada = !isOffhand && item?.type === "weapon" && !!gp(item, "system.properties")?.has?.("hvy")
    && actor?.type === "character" && safeNum(gp(actor, `system.abilities.${car}.value`), 10) < 13;
  // Alcance: el del arma (normal, largo y alcance cuerpo a cuerpo) o el de la actividad (conjuros).
  const rArma = gp(item, "system.range");
  const r = (item?.type === "weapon" && (rArma?.value || rArma?.reach)) ? rArma : (act?.range ?? rArma ?? {});
  const unidades = r?.units || "ft";
  const medible = unidades in (CONFIG.DND5E?.movementUnits ?? { ft: 1, m: 1 });
  const reach = melee ? (r?.reach ? aPies(r.reach, unidades) : (gp(item, "system.properties")?.has?.("rch") ? 10 : 5)) : null;
  // Arrojadiza (daga, jabalina, hacha de mano): cuerpo a cuerpo, pero también se lanza con su alcance.
  const arrojadiza = melee && !!gp(item, "system.properties")?.has?.("thr");
  const alcance = (!melee || arrojadiza) && medible && safeNum(r?.value, 0) > 0
    ? { normal: aPies(r.value, unidades), largo: safeNum(r.long, 0) ? aPies(r.long, unidades) : 0 } : null;
  const usaFuerza = caracteristica ? caracteristica === "str" : melee;
  const total = cobertura === "total" || cobertura === 99 || cobertura === "99";
  return {
    A, modo, dadoAtaque, dadoAtaqueFormula, ajuste: safeNum(ajuste, 0),
    coberturaTotal: total,
    cobertura: total ? 0 : safeNum(cobertura, 0),
    // Ataque temerario: ventaja solo en los ataques que usan Fuerza. Golpe brutal renuncia a ella.
    temerarioPedido: !!temerario,
    temerario: !!temerario && usaFuerza && !brutal,
    brutal: !!brutal, usaFuerza,
    agotamiento: safeNum(getExhaustionInfo(actor)?.level, 0),
    roce: !isOffhand && tieneRoce(actor, item),
    melee, reach, alcance,
    pesada: pesada ? car : null,
    sit: { ...SITUACION_POR_DEFECTO, ...(sit || {}) },
    atacante: token?.document?.uuid ?? token?.uuid ?? null,
    actorAtacante: actor?.uuid ?? null
  };
}

const tokenAtacante = (base) => (base.atacante ? fromUuidSync(base.atacante)?.object ?? null : null);
const actorAtacante = (base, tok) => tok?.actor ?? (base.actorAtacante ? fromUuidSync(base.actorAtacante) : null);

/**
 * Lo que el módulo lee del mapa para un objetivo, sin decidir nada (null = no se sabe).
 * tramo: "cerca" (a 1,5 m) | "normal" | "largo" | "fuera".
 */
export function lecturaMapa(base, objetivo) {
  const atk = tokenAtacante(base);
  const dist = distanciaPies(atk, objetivo);
  let tramo = null;
  if (dist != null) {
    const pegado = adyacentes(atk, objetivo);
    if (base.melee && (dist <= (base.reach ?? 5) || !base.alcance)) tramo = pegado ? "cerca" : dist <= (base.reach ?? 5) ? "normal" : "fuera";
    else if (!base.alcance || dist <= base.alcance.normal) tramo = pegado ? "cerca" : "normal";
    else tramo = base.alcance.largo && dist <= base.alcance.largo ? "largo" : "fuera";
  }
  return {
    hayToken: !!atk, dist, tramo,
    // Lanzar un arma arrojadiza más allá del alcance cuerpo a cuerpo es un ataque a distancia.
    lanzada: !!(base.melee && base.alcance && dist != null && dist > (base.reach ?? 5)),
    enemigo: !base.melee || (base.alcance && dist != null && dist > (base.reach ?? 5)) ? enemigoJunto(atk) : null,
    aliado: aliadoJunto(atk, objetivo)
  };
}

/**
 * F contra un objetivo. Las fuentes de ventaja y desventaja (sección «Ventaja y desventaja» del
 * informe) salen de los estados de dnd5e, del mapa y del arma, salvo que la situación del panel
 * diga otra cosa. `objetivo` puede ser un token o `{ name }` sin actor (CA escrita a mano).
 */
export function evaluarObjetivo(base, objetivo) {
  const sit = { ...SITUACION_POR_DEFECTO, ...(base.sit || {}) };
  const tActor = objetivo?.actor ?? null;
  const atk = tokenAtacante(base);
  const atacante = actorAtacante(base, atk);
  const mapa = lecturaMapa(base, objetivo);
  const lectura = [];
  const ventajas = [], desventajas = [];
  const cond = (id) => t(`OLATTACK.Impact.Cond.${id}`);
  const enObjetivo = (id) => t("OLATTACK.Impact.TargetCond", { c: cond(id) });
  const ea = estados(atacante), eo = estados(tActor);

  // Distancia: la del selector o la del mapa. Sin mapa, cuerpo a cuerpo se supone a 1,5 m.
  const supuesto = base.melee && (base.reach ?? 5) <= 5 ? "cerca" : "normal";
  const tramo = sit.distancia !== "auto" ? sit.distancia : (mapa.tramo ?? supuesto);
  if (mapa.dist != null) lectura.push(t("OLATTACK.Sit.Read.Dist", { d: enUnidades(mapa.dist), u: unidadEscena(), tramo: t(`OLATTACK.Sit.Dist.${mapa.tramo}`) }));
  else lectura.push(t(mapa.hayToken ? "OLATTACK.Sit.Read.NoTarget" : "OLATTACK.Sit.Read.NoToken", { tramo: t(`OLATTACK.Sit.Dist.${supuesto}`) }));
  if (sit.distancia !== "auto") lectura.push(t("OLATTACK.Sit.Read.Chosen", { tramo: t(`OLATTACK.Sit.Dist.${tramo}`) }));
  const cerca = tramo === "cerca";

  if (base.modo === "adv") ventajas.push(t("OLATTACK.Impact.SrcButton"));
  if (base.modo === "dis") desventajas.push(t("OLATTACK.Impact.SrcButton"));
  if (base.temerario) ventajas.push(t("OLATTACK.Impact.SrcReckless"));
  if (sit.ayuda) ventajas.push(t("OLATTACK.Sit.Help"));

  // El objetivo no puede verte (invisible o escondido) / tú no puedes verlo (cegado, objetivo invisible).
  const autoNoTeVe = ea.has("invisible") ? cond("invisible") : ea.has("hiding") ? cond("hiding") : null;
  if (decide(sit.noTeVe, autoNoTeVe)) ventajas.push(sit.noTeVe === "si" ? t("OLATTACK.Sit.CantSeeYou") : autoNoTeVe);
  const autoNoLoVes = ea.has("blinded") ? cond("blinded") : eo.has("invisible") ? enObjetivo("invisible") : null;
  if (decide(sit.noLoVes, autoNoLoVes)) desventajas.push(sit.noLoVes === "si" ? t("OLATTACK.Sit.CantSeeIt") : autoNoLoVes);
  if (decide(sit.asustado, ea.has("frightened"))) desventajas.push(cond("frightened"));
  for (const id of ["poisoned", "prone", "restrained"]) if (ea.has(id)) desventajas.push(cond(id));
  if (sit.agarrado) desventajas.push(t("OLATTACK.Sit.Grappled"));
  if (base.pesada) desventajas.push(t("OLATTACK.Impact.SrcHeavy", { c: base.pesada === "str" ? t("OLATTACK.Impact.AbStr") : t("OLATTACK.Impact.AbDex") }));

  // Ataque a distancia (también un arma arrojadiza lanzada): enemigo a 1,5 m y alcance largo.
  if (!base.melee || mapa.lanzada || (base.alcance && tramo === "largo")) {
    if (decide(sit.enemigoAlLado, mapa.enemigo)) desventajas.push(sit.enemigoAlLado === "si" || !mapa.enemigo ? t("OLATTACK.Sit.EnemyNear") : t("OLATTACK.Impact.SrcAdjacent", { n: mapa.enemigo.name }));
    if (tramo === "largo") desventajas.push(t("OLATTACK.Impact.SrcLongRange"));
  }

  for (const id of ["blinded", "restrained", "stunned", "paralyzed", "petrified", "unconscious"]) if (eo.has(id)) ventajas.push(enObjetivo(id));
  if (eo.has("dodging")) desventajas.push(enObjetivo("dodging"));
  if (eo.has("prone")) (cerca ? ventajas : desventajas).push(enObjetivo("prone"));
  if (tActor && esTemerario(tActor)) ventajas.push(t("OLATTACK.Impact.SrcTargetReckless"));
  if (atacante && objetivo && estudiadoContra(atacante, objetivo)) ventajas.push(t("OLATTACK.Sit.Studied"));
  // Maestrías: Hostigar (ventaja tuya contra él) y Debilitar (desventaja suya, puesta por otro).
  if (atacante && objetivo && maestriaContra(atacante, objetivo) === "vex") ventajas.push(t("OLATTACK.Mastery.vex"));
  if (atk && debilitadoPor(atk)) desventajas.push(t("OLATTACK.State.Sap", { n: debilitadoPor(atk).name }));

  // Crítico automático: Paralizado o Inconsciente a 1,5 m con cuerpo a cuerpo → CA 0, con la ventaja del estado.
  const critico = decide(sit.critico, base.melee && cerca && (eo.has("paralyzed") || eo.has("unconscious")));
  if (critico && !eo.has("paralyzed") && !eo.has("unconscious")) ventajas.push(t("OLATTACK.Impact.AutoCrit"));

  // Golpe brutal: renuncia a toda ventaja de ese ataque (y no puede tener desventaja).
  if (base.brutal) ventajas.length = 0;

  const caManual = String(sit.caManual ?? "").trim() !== "" ? safeNum(sit.caManual, 10) : null;
  const ca = tActor ? safeNum(getActorAcValue(tActor), 10) : (caManual ?? 10);
  const ventaja = ventajaNeta(ventajas.length, desventajas.length);
  let { M, F } = calcularMF({
    A: base.A, ca: critico ? 0 : ca, ventaja, dadoAtaque: base.dadoAtaque,
    agotamiento: base.agotamiento, cobertura: base.cobertura, ajuste: base.ajuste, roce: base.roce
  });
  // Sin daño: no se puede atacar (fuera de alcance, cobertura total) o el ataque falla automáticamente.
  const nulo = sit.fallo ? t("OLATTACK.Sit.AutoFail") : tramo === "fuera" ? t("OLATTACK.Sit.Dist.fuera") : base.coberturaTotal ? t("OLATTACK.Impact.CoverTotal") : null;
  let punteria = false;
  if (nulo) F = 0;
  else if (sit.punteria && F < 1) { F = punteriaSinPar(F); punteria = true; }
  return {
    nombre: objetivo?.name ?? tActor?.name ?? "?", ca, critico, M, F, solido: esSolido(F), ventaja, ventajas, desventajas,
    nulo, punteria, cerca, tramo, lectura,
    enemigoMapa: mapa.enemigo?.name ?? null, aliado: decide(sit.aliadoAlLado, mapa.aliado), aliadoMapa: mapa.aliado?.name ?? null
  };
}

/**
 * Requisitos de los rasgos del ataque contra el objetivo principal: lista de avisos (vacía si todo
 * cumple). Se enseñan en el panel antes de tirar y en la tarjeta; no bloquean la tirada.
 */
export function avisosRequisitos({ base, ev, item, sneak = false, frenzy = false, enFuria = true }) {
  const avisos = [];
  if (base.temerarioPedido && !base.usaFuerza) avisos.push(t("OLATTACK.Req.RecklessStr"));
  if (frenzy && !enFuria) avisos.push(t("OLATTACK.Impact.FrenzyNeedsRage"));
  if (base.brutal) {
    if (!base.temerarioPedido) avisos.push(t("OLATTACK.Req.BrutalReckless"));
    if (!base.usaFuerza) avisos.push(t("OLATTACK.Req.BrutalStr"));
    if (ev?.desventajas?.length) avisos.push(t("OLATTACK.Req.BrutalDis"));
  }
  if (sneak) {
    const valida = item?.type === "weapon" && (!base.melee || !!gp(item, "system.properties")?.has?.("fin"));
    if (!valida) avisos.push(t("OLATTACK.Req.SneakWeapon"));
    if (ev && !(ev.ventaja > 0 || (ev.aliado && ev.ventaja >= 0))) avisos.push(t("OLATTACK.Req.SneakAdv"));
  }
  if (ev?.nulo) avisos.push(t("OLATTACK.Req.NoDamage", { r: ev.nulo }));
  return avisos;
}

/** F de un objetivo con su CA más `caExtra` (Escudo, Parada…). Un crítico no mira la CA. */
export function factorConCa(impacto, ev, caExtra = 0) {
  const b = impacto?.base;
  if (!b || ev?.nulo) return ev?.F ?? 1;
  if (ev.critico) return ev.F;
  const F = calcularMF({ A: b.A, ca: safeNum(ev.ca, 10) + caExtra, ventaja: ev.ventaja, dadoAtaque: b.dadoAtaque, agotamiento: b.agotamiento, cobertura: b.cobertura, ajuste: b.ajuste, roce: b.roce }).F;
  return b.sit?.punteria ? punteriaSinPar(F) : F;
}

/** F guardada en la tarjeta para ese token o, si no estaba entre los objetivos, calculada ahora. */
export function factorPara(impacto, tokenDoc) {
  if (!impacto?.ataque) return 1;
  const guardado = impacto.objetivos?.[claveObjetivo(tokenDoc?.uuid)];
  const tok = tokenDoc?.object ?? null;
  if (guardado) {
    // Si la CA cambió después de tirar (Escudo como reacción, un escudo que se pone…), se recalcula F.
    // La reacción de la tarjeta (caExtra) ya está en guardado.F; aquí solo cuenta lo que cambió en la ficha.
    const caAhora = safeNum(getActorAcValue(tok?.actor ?? tokenDoc?.actor), guardado.ca);
    if (guardado.nulo || guardado.critico || caAhora === guardado.ca || !impacto.base) return guardado.F;
    return factorConCa(impacto, { ...guardado, ca: caAhora }, safeNum(guardado.caExtra, 0));
  }
  return tok && impacto.base ? evaluarObjetivo(impacto.base, tok).F : 1;
}

/**
 * Vista previa: daño final contra un actor con F (1 si no es una tirada de ataque).
 * `reaccion`: { mitad: Esquiva asombrosa, menos: Desviar ataques } del objetivo.
 * Las partes del mismo tipo se juntan para que la reducción fija de la ficha cuente una vez.
 */
export function previaImpacto(tActor, damages, F = 1, attackTags = [], reaccion = {}) {
  const juntas = new Map();
  for (const d of damages) {
    const k = `${d.type}|${d.sinF ? 1 : 0}`;
    const p = juntas.get(k) ?? { amount: 0, type: d.type, sinF: !!d.sinF };
    p.amount += safeNum(d.amount, 0);
    juntas.set(k, p);
  }
  const partes = [...juntas.values()].map((p) => {
    const m = getDamageModifiers(tActor, p.type, { impacto: true, attackTags });
    return { ...p, mult: m.multiplier, ajuste: safeNum(m.ajuste, 0), label: m.label };
  });
  const original = partes.reduce((s, p) => s + p.amount, 0);
  const umbral = safeNum(gp(tActor, "system.attributes.hp.dt"), 0);
  const applied = danoFinal(partes, F, { mitad: !!reaccion.mitad, menos: safeNum(reaccion.menos, 0), umbral });
  const etiquetas = [...new Set(partes.filter((p) => p.label).map((p) => p.label))];
  if (reaccion.mitad) etiquetas.push(t("OLATTACK.Apply.Half"));
  if (safeNum(reaccion.menos, 0)) etiquetas.push(t("OLATTACK.Apply.MinusShort", { n: safeNum(reaccion.menos, 0) }));
  if (umbral) etiquetas.push(t("OLATTACK.Apply.Threshold", { n: umbral }));
  const label = [F !== 1 ? `F ${fmtF(F)}` : "", ...etiquetas].filter(Boolean).join(" · ") || null;
  return { original, applied, F, partes, label, modified: applied !== original };
}

/** Aplica el daño final de un ataque: una sola resta de PG y un solo redondeo, al final. */
export async function aplicarImpacto(tActor, damages, F = 1, attackTags = [], reaccion = {}) {
  const previa = previaImpacto(tActor, damages, F, attackTags, reaccion);
  const hp = getActorHpData(tActor);
  let temp = safeNum(hp.temp, 0), value = safeNum(hp.value, 0), resto = previa.applied;
  const usado = Math.min(temp, resto);
  temp -= usado; resto -= usado;
  if (resto > 0) value = Math.max(0, value - resto);
  await updateActorHpData(tActor, { temp, value });
  return previa;
}

export const fmtF = (F) => (Math.round(F * 100) / 100).toLocaleString(game.i18n.lang, { maximumFractionDigits: 2 });
export const fmtM = (M) => (M > 0 ? `+${M}` : M < 0 ? `−${-M}` : "0");
/** F como porcentaje, como lo dice el informe (1,3 → «130 %»). */
export const fmtPct = (F) => `${Math.round(F * 100)} %`;
