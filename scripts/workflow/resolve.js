/**
 * Camino único de tirada de OL Attack. Lo usan la ventana principal y el panel rápido de la ficha,
 * así que una tirada da lo mismo se lance desde donde se lance.
 *
 * `estado` es un objeto plano con lo que antes se leía del formulario en el momento de tirar:
 *   mode ("normal" | "adv" | "dis"), isOffhand, isMagic, systemMode, ability, dmgMode, prof, temp,
 *   manualFormula, useExtraDice, extraDiceFormula, extraDiceLabel, offhandFormula,
 *   useReckless, useFrenzy, useSneak, useSavage, useWails, useHex,
 *   spellLevel, slotKey, consumeSlot.
 * La Furia no va en el estado: es un estado del actor (activa hasta quitarla), ver `estaEnFuria`.
 *
 * `ui` son avisos opcionales para quien llama: `desmarcar(campo)` cuando una casilla de rasgo se
 * apaga sola y `usosCambiados(item, res)` cuando se gasta un uso.
 */
import { FLAG_RASGOS_EXTRA_DICE, FLAG_CONCENTRATION, FLAG_RAGE_ACTIVE, FLAG_OFFHAND_WEAPON, FLAG_TEMERARIO, FLAG_PREPARADO } from "../shared/constants.js";
import { leerFlag, escribirFlag, borrarFlag } from "../lib/flags.js";
import { esTiradaDeAtaque } from "../lib/impacto.js";
import { gp, safeNum, escapeHtml, cleanDiceBonus, sanitizeFormulaLoose, enrichDescription } from "../lib/utils.js";
import { getWeaponDamageType } from "../lib/actor.js";
import { getActorFeatures } from "../lib/features.js";
import { consumeSpellSlot, getSpellLevel } from "../lib/spells.js";
import { getItemUses, consumeItemUse } from "../lib/uses.js";
import { distanciaEntre } from "../shared/compat.js";
import { olChoose } from "../ui/dialogs.js";
import { runAction, postChoiceModeCard, isChoiceModeItem } from "./execute.js";
import { resolveActionProfile, shouldConsumeItemUseForProfile, shouldConsumeSpellSlotForProfile } from "../lib/action-profiles.js";
import { registrarUso, gastarAccion, puedeUsar, combatienteDe } from "../lib/acciones.js";

/* ------------------------------------------------------------------ */
/*  Ayudantes compartidos (antes privados de la ventana)               */
/* ------------------------------------------------------------------ */

export async function elegirTokenDeLista({ title, subtitle = "", tokens = [] }) {
  if (!tokens.length) return null;
  const key = await olChoose({
    title, intro: escapeHtml(subtitle),
    options: tokens.map((tk) => ({ key: tk.id, label: tk.name, hint: tk.actor?.name || "", img: tk.document?.texture?.src || tk.actor?.img }))
  });
  return tokens.find((tk) => tk.id === key) || null;
}

export function buscarRasgo(actor, kind) {
  if (!actor?.items) return null;
  const items = actor.items?.contents || actor.items || [];
  const fromProfile = items.find((it) => String(resolveActionProfile(it, actor)?.profile?.specialFeatureKey || "") === String(kind || ""));
  if (fromProfile) return fromProfile;
  const matchers = {
    rage: [/(^|\b)(rage|furia|rabia)(\b|$)/i],
    reckless: [/Reckless|Temerari|^reckless-attack$/i],
    frenzy: [/Frenzy|Frenes[ií]/i],
    sneak: [/Sneak Attack|Ataque\s+Furtivo|^sneak-attack$/i],
    savage: [/Savage Attacker|Atacante\s+Salvaje/i],
    wails: [/Wails from the Grave|Lamentos\s+desde\s+la\s+tumba|Lamentos\s+de\s+la\s+tumba/i],
    hex: [/\bHex\b|Maldici[oó]n|Maleficio/i]
  };
  const regs = matchers[kind] || [];
  return items.find((it) => regs.some((rgx) => rgx.test(String(it?.name || "")) || rgx.test(String(gp(it, "system.identifier") || "")))) || null;
}

export function estadoUsosLimitados(item) {
  const uses = getItemUses(item);
  return { item, uses, limited: uses.max > 0, exhausted: uses.max > 0 && uses.remaining <= 0 };
}

export function avisarSinUsos(item, uses = null, prefix = "⚠️") {
  if (!item) return;
  const u = uses || getItemUses(item);
  ui.notifications.warn(`${prefix} No te quedan usos de ${item.name} (${u.remaining}/${u.max}).`);
}

export function esConjuroDeConcentracion(item) {
  if (!item) return false;
  const props = gp(item, "system.properties") || gp(item, "system.spellProperties") || [];
  const list = props instanceof Set ? Array.from(props) : props;
  if (Array.isArray(list) && list.map(String).some(p => p.toLowerCase() === "concentration" || p.toLowerCase() === "concentración")) return true;
  if (gp(item, "system.duration.concentration") === true) return true;
  const durLabel = String(gp(item, "system.duration.units") || "").toLowerCase();
  if (durLabel.includes("concentr")) return true;
  const desc = String(gp(item, "system.description.value") || "").toLowerCase();
  return desc.includes("concentration") || desc.includes("concentración");
}

/* ------------------------------------------------------------------ */
/*  Furia: activa hasta quitarla                                       */
/* ------------------------------------------------------------------ */

export const estaEnFuria = (actor) => leerFlag(actor, FLAG_RAGE_ACTIVE) === true;

/**
 * Entra en Furia: gasta 1 uso del rasgo (si tiene usos) y la deja activa hasta `terminarFuria`.
 * @param {object} [opciones]
 * @param {boolean} [opciones.gastar=true]  false cuando el uso ya se ha gastado por otra vía (usar el rasgo).
 * @returns {Promise<boolean>} true si queda en Furia
 */
export async function activarFuria(actor, { gastar = true } = {}) {
  if (!actor) return false;
  if (estaEnFuria(actor)) return true;
  // Entrar en Furia es una acción adicional (si ya la gastó, se pregunta).
  if (gastar && !(await gastarAccion(actor, "bonus"))) return false;
  const rasgo = buscarRasgo(actor, "rage");
  if (gastar && rasgo) {
    const u = getItemUses(rasgo);
    if (u.max > 0) {
      if (u.remaining <= 0) { avisarSinUsos(rasgo, u); return false; }
      const res = await consumeItemUse(rasgo, 1);
      if (!res.ok) { ui.notifications.warn(`⚠️ No se pudo gastar uso de ${rasgo.name}.`); return false; }
      ui.notifications.info(`🔥 ${actor.name} entra en Furia · ${rasgo.name} (${res.remaining}/${res.max})`);
    }
  }
  await escribirFlag(actor, FLAG_RAGE_ACTIVE, true);
  return true;
}

export async function terminarFuria(actor) {
  if (!actor || !estaEnFuria(actor)) return;
  await escribirFlag(actor, FLAG_RAGE_ACTIVE, false);
  ui.notifications.info(`${actor.name} sale de la Furia.`);
}

/* ------------------------------------------------------------------ */
/*  Rasgos que se preparan desde la ficha                              */
/* ------------------------------------------------------------------ */

const PREPARABLES = { sneak: "useSneak", reckless: "useReckless", frenzy: "useFrenzy" };

/**
 * Pulsar Ataque furtivo, Ataque temerario o Frenesí en la ficha no tira nada: lo deja preparado
 * para el siguiente ataque (o lo quita si ya lo estaba).
 * @returns {Promise<boolean>} true si el objeto era uno de esos rasgos
 */
export const rasgoPreparable = (actor, item) => (item ? Object.keys(PREPARABLES).find((k) => buscarRasgo(actor, k)?.id === item.id) ?? null : null);

export async function prepararRasgo(actor, item) {
  const kind = rasgoPreparable(actor, item);
  if (!kind) return false;
  const campo = PREPARABLES[kind];
  const prep = { ...(leerFlag(actor, FLAG_PREPARADO) || {}) };
  if (kind === "frenzy" && !prep[campo] && !estaEnFuria(actor)) {
    ui.notifications.warn(game.i18n.localize("OLATTACK.Impact.FrenzyNeedsRage"));
    return true;
  }
  prep[campo] = !prep[campo];
  if (kind === "frenzy" && prep[campo]) prep.useReckless = true;
  await escribirFlag(actor, FLAG_PREPARADO, prep);
  ui.notifications.info(game.i18n.format(prep[campo] ? "OLATTACK.Impact.Prepared" : "OLATTACK.Impact.Unprepared", { rasgo: item.name }));
  return true;
}

export const rasgosPreparados = (actor) => leerFlag(actor, FLAG_PREPARADO) || {};

/* ------------------------------------------------------------------ */
/*  Tirada                                                             */
/* ------------------------------------------------------------------ */

/**
 * Casillas de rasgos de una sola tirada. Como antes, solo se apagan solas las de rasgos con usos
 * limitados (al gastarlos); la Furia no está porque dura hasta quitarla.
 */
const RASGOS_POR_TIRADA = [
  { campo: "useReckless", kind: "reckless", autoUncheck: true },
  { campo: "useFrenzy", kind: "frenzy", autoUncheck: true },
  { campo: "useSneak", kind: "sneak", autoUncheck: true },
  { campo: "useSavage", kind: "savage", autoUncheck: true },
  { campo: "useWails", kind: "wails", autoUncheck: true },
  { campo: "useHex", kind: "hex", autoUncheck: false }
];

/**
 * @returns {Promise<{ok:boolean, result?:any, choice?:boolean}>}
 */
export async function resolverTirada({ actor, token = null, item = null, estado = {}, ui: avisos = {} }) {
  estado = { ...estado };
  const desmarcar = (campo) => { try { avisos.desmarcar?.(campo); } catch {} };
  const usosCambiados = (it, res) => { try { avisos.usosCambiados?.(it, res); } catch {} };

  const isOffhand = !!estado.isOffhand;
  if (!isOffhand && !item) return { ok: false };
  const mode = estado.mode || "normal";

  const selectedItemUse = (!isOffhand && item) ? estadoUsosLimitados(item) : { limited: false, exhausted: false, uses: { max: 0, remaining: 0 } };

  // Usar el rasgo de Furia mientras ya se está en Furia la termina (no gasta nada).
  const rasgoFuria = (!isOffhand && item) ? buscarRasgo(actor, "rage") : null;
  const esRasgoFuria = !!(rasgoFuria && item && rasgoFuria.id === item.id);
  if (esRasgoFuria && estaEnFuria(actor)) {
    await terminarFuria(actor);
    return { ok: true };
  }

  // Acción ya gastada este turno (adicional, reacción, conjuro…): se pregunta antes de seguir.
  if (!(await puedeUsar(actor, item, { token, isOffhand }))) return { ok: false };

  if (!isOffhand && item && selectedItemUse.exhausted) {
    avisarSinUsos(item, selectedItemUse.uses);
    return { ok: false };
  }

  const resolvedActionProfile = (!isOffhand && item) ? resolveActionProfile(item, actor) : null;
  const spellLevel = safeNum(estado.spellLevel, getSpellLevel(item));
  const slotKey = estado.slotKey || null;
  const consume = estado.consumeSlot !== false;

  if (!isOffhand && item && isChoiceModeItem(item, actor)) {
    const explicitTargets = Array.from(game.user?.targets ?? []).map((t) => t.document?.uuid).filter(Boolean);
    const isSpell = item?.type === "spell";
    await postChoiceModeCard({
      actor, token, item, targetUuids: explicitTargets, profile: resolvedActionProfile?.profile || null,
      spellLevel: isSpell ? spellLevel : 0, slotKey: isSpell ? slotKey : null, consumeSlot: isSpell ? consume : false
    });
    await _apuntarUso({ actor, token, item, isOffhand });
    return { ok: true, choice: true };
  }

  // Espacio de conjuro
  if (item && item.type === "spell") {
    const consumeSlotDecision = resolvedActionProfile?.profile ? shouldConsumeSpellSlotForProfile(resolvedActionProfile.profile) : undefined;
    if (consume && spellLevel > 0 && consumeSlotDecision !== false) {
      const res = await consumeSpellSlot(actor, slotKey);
      if (res.ok) ui.notifications.info(`🔮 Espacio gastado (${slotKey === "pact" ? "Pacto" : String(slotKey).replace("spell","Nivel ")}). Restantes: ${res.remaining}`);
      else ui.notifications.warn("⚠️ No te quedaban espacios para gastar (pero el lanzamiento se realizó).");
    }
  }

  const impacto = true;
  const systemMode = "impacto";
  const extraDiceFormula = cleanDiceBonus(estado.extraDiceFormula || "");
  const extraDiceLabel = String(estado.extraDiceLabel || "").trim();
  const isMagic = !!estado.isMagic;

  // Rasgos: dados extra por ítem (solo en la pestaña de Rasgos / soporte)
  const rasgosExtraDiceMap = leerFlag(actor, FLAG_RASGOS_EXTRA_DICE) || {};
  const rasgosExtra = (isMagic && item) ? (rasgosExtraDiceMap?.[item.id] || null) : null;
  const rasgosExtraEnabled = !!(rasgosExtra && (rasgosExtra.enabled ?? !!String(rasgosExtra.formula || "").trim()));
  const rasgosExtraFormula = rasgosExtraEnabled ? sanitizeFormulaLoose(rasgosExtra.formula || "") : "";
  const rasgosExtraLabel = rasgosExtraEnabled ? String(rasgosExtra.label || "").trim() : "";

  const baseLevel = getSpellLevel(item);
  const castLevelUp = item?.type === "spell" && spellLevel > baseLevel;

  const rollTitle = isOffhand ? "Ataque con Mano Débil" : item?.name ?? "Acción";
  const descriptionHtml = (!isOffhand && item) ? await enrichDescription(item, actor) : "";

  let offhandDamageType = "bludgeoning";
  const offhandWeaponId = leerFlag(actor, FLAG_OFFHAND_WEAPON);
  const offhandWeapon = offhandWeaponId ? actor.items.get(offhandWeaponId) : null;
  if (offhandWeapon) offhandDamageType = getWeaponDamageType(offhandWeapon);

  const features = getActorFeatures(actor);
  const aplicar = Object.fromEntries(RASGOS_POR_TIRADA.map((r) => [r.campo, !!estado[r.campo]]));
  // Rasgos preparados desde la ficha (pulsar Ataque furtivo, Ataque temerario o Frenesí): se suman
  // al siguiente ataque y se gastan con él.
  const esAtaque = esTiradaDeAtaque(item, { isOffhand });
  const preparados = esAtaque ? (leerFlag(actor, FLAG_PREPARADO) || {}) : {};
  for (const campo of Object.keys(preparados)) if (preparados[campo] && campo in aplicar) aplicar[campo] = true;
  const pendingFeatureConsumes = [];

  for (const r of RASGOS_POR_TIRADA) {
    if (!aplicar[r.campo]) continue;
    const featureItem = r.kind === "wails"
      ? (features.wailsItemId ? actor.items.get(features.wailsItemId) : buscarRasgo(actor, "wails"))
      : buscarRasgo(actor, r.kind);
    if (!featureItem) continue;
    const uses = getItemUses(featureItem);
    if (uses.max <= 0) continue;
    if (uses.remaining <= 0) {
      avisarSinUsos(featureItem, uses);
      desmarcar(r.campo);
      aplicar[r.campo] = false;
      continue;
    }
    pendingFeatureConsumes.push({ kind: r.kind, campo: r.campo, item: featureItem, autoUncheck: r.autoUncheck });
  }

  const applyRage = estaEnFuria(actor);
  let applyFrenzy = aplicar.useFrenzy;
  if (applyFrenzy && !applyRage) {
    applyFrenzy = false;
    desmarcar("useFrenzy");
    const i = pendingFeatureConsumes.findIndex((fc) => fc.kind === "frenzy");
    if (i >= 0) pendingFeatureConsumes.splice(i, 1);
    ui.notifications.warn("⚠️ Frenesí solo se aplica en Furia: activa la Furia primero.");
  }
  // 2024: Frenesí exige Ataque temerario; se activa solo con él.
  if (applyFrenzy && impacto) aplicar.useReckless = true;
  // Golpe brutal sale de un Ataque temerario: sin él no se aplica (se avisa).
  if (estado.situacion?.brutal && !aplicar.useReckless) {
    ui.notifications.warn(game.i18n.localize("OLATTACK.Req.BrutalReckless"));
    estado = { ...estado, situacion: { ...estado.situacion, brutal: false } };
  }

  const offhandFormula = estado.offhandFormula || "1d6";
  const opts = {
    mode: (aplicar.useReckless && !impacto) ? "adv" : mode,
    systemMode,
    ability: estado.ability || "auto",
    dmgMode: estado.dmgMode || "auto",
    prof: estado.prof !== false,
    temp: safeNum(estado.temp, 0),
    manualFormula: estado.manualFormula || "0",

    isOffhand,
    offhandFormula,
    offhandDamageType,
    itemImg: isOffhand ? (offhandWeapon?.img || "icons/weapons/daggers/dagger-simple.webp") : (item?.img || "icons/svg/sword.svg"),
    itemName: isOffhand ? (offhandWeapon ? `${offhandWeapon.name} (Mano Débil)` : "Ataque con Mano Débil") : (item?.name || "Acción"),
    rollTitle: isOffhand ? (offhandWeapon ? `${offhandWeapon.name} (Mano Débil)` : "Ataque con Mano Débil") : rollTitle,
    descriptionHtml,
    showDescription: !isOffhand,
    showSaves: !isOffhand,
    spellLevel,
    castLevelUp,

    applyRage: applyRage && systemMode !== "normal",
    applyReckless: aplicar.useReckless,
    applyFrenzy: applyFrenzy && systemMode !== "normal",
    applySneak: aplicar.useSneak,
    applySavage: aplicar.useSavage,
    applyWails: aplicar.useWails,
    applyHex: aplicar.useHex,
    applyExtraDice: !!estado.useExtraDice && !!extraDiceFormula,
    extraDiceFormula,
    extraDiceLabel,

    effectExtraDiceFormula: rasgosExtraFormula,
    effectExtraDiceLabel: rasgosExtraLabel,

    attackDie: String(estado.attackDie || "").trim(),
    cover: estado.cover === "total" ? "total" : safeNum(estado.cover, 0),
    // Situación del ataque (panel): distancia, quién ve a quién, ayuda… Ver SITUACION_POR_DEFECTO.
    situacion: estado.situacion || {},
    activityId: estado.activityId || null,
    applyBrutal: !!estado.situacion?.brutal && features.hasBrutal,
    brutalFormula: features.brutalFormula,
    hasStudied: features.hasStudied,

    rageBonus: features.rageBonus,
    sneakFormula: features.sneakFormula,
    hexFormula: features.hexFormula,
    resolvedActionProfile: resolvedActionProfile?.profile || null
  };

  const originalTargets = Array.from(game.user?.targets ?? []);

  const result = await runAction({ actor, token, item: isOffhand ? offhandWeapon : item, opts });

  const consumeUsesDecision = resolvedActionProfile?.profile ? shouldConsumeItemUseForProfile(resolvedActionProfile.profile) : undefined;
  if (!isOffhand && item && selectedItemUse.limited && consumeUsesDecision !== false) {
    try {
      const res = await consumeItemUse(item, 1);
      if (res.ok) {
        ui.notifications.info(`🎯 Uso gastado: ${item.name} (${res.remaining}/${res.max})`);
        usosCambiados(item, res);
      } else {
        ui.notifications.warn(`⚠️ No se pudo gastar uso de ${item.name}.`);
      }
    } catch (err) {
      console.warn('[ol-attack] Error consumiendo uso del item seleccionado', item?.name, err);
    }
  }

  if (esAtaque && Object.keys(preparados).length) await borrarFlag(actor, FLAG_PREPARADO);
  // Impacto: tras un Ataque temerario, los ataques contra él tienen ventaja hasta su siguiente turno.
  // Se guarda el combate en que se hizo: fuera de él (o terminado) ya no vale.
  if (impacto && esAtaque && aplicar.useReckless) {
    const combate = combatienteDe(actor, token)?.combat ?? null;
    await escribirFlag(actor, FLAG_TEMERARIO, { combatId: combate?.id ?? null, ronda: combate?.round ?? 0, t: Date.now() });
  }
  // Temerario, Frenesí y Furtivo se eligen en cada turno: no se quedan marcados para la siguiente vez.
  if (esAtaque) for (const campo of ["useReckless", "useFrenzy", "useSneak"]) if (aplicar[campo]) desmarcar(campo);

  // Usar el rasgo de Furia la activa; su uso ya se ha gastado arriba, según su perfil.
  if (esRasgoFuria) await activarFuria(actor, { gastar: false });

  for (const fc of pendingFeatureConsumes) {
    if (fc.kind === "wails") continue;
    try {
      const res = await consumeItemUse(fc.item, 1);
      if (res.ok) {
        ui.notifications.info(`🎯 Uso gastado: ${fc.item.name} (${res.remaining}/${res.max})`);
        usosCambiados(fc.item, res);
        if (fc.autoUncheck) desmarcar(fc.campo);
      } else {
        ui.notifications.warn(`⚠️ No se pudo gastar uso de ${fc.item.name}.`);
      }
    } catch (err) {
      console.warn('[ol-attack] Error consumiendo uso de rasgo', fc?.item?.name, err);
    }
  }

  // Concentración: OL Attack no usa Item.use(), así que la marca con su propio flag.
  if (!isOffhand && item?.type === "spell" && esConjuroDeConcentracion(item)) {
    await escribirFlag(actor, FLAG_CONCENTRATION, { name: item.name, itemId: item.id, ts: Date.now() });
  }

  if (!isOffhand && item && aplicar.useWails) {
    await _lamentos({ actor, token, item, opts, features, originalTargets, aplicarFurtivo: aplicar.useSneak, desmarcar, usosCambiados });
  }

  await _apuntarUso({ actor, token, item, isOffhand, resultado: result });
  return { ok: true, result };
}

/** Economía de acciones: un fallo aquí nunca estropea la tirada. */
async function _apuntarUso(datos) {
  try { await registrarUso(datos); } catch (err) { console.warn("[ol-attack] No se pudo apuntar la acción", err); }
}

/** Lamentos desde la tumba: segunda tarjeta necrótica contra otro objetivo a 30 pies del primero. */
async function _lamentos({ actor, token, item, opts, features, originalTargets, aplicarFurtivo, desmarcar, usosCambiados }) {
  if (!aplicarFurtivo) return ui.notifications.warn("👻 Lamentos desde la tumba requiere que también apliques Ataque Furtivo en este turno.");
  if (!features.wailsItemId) return ui.notifications.warn("👻 No encuentro el rasgo 'Lamentos desde la tumba' en la ficha para gestionar sus usos.");
  if (!features.wailsFormula || features.wailsFormula === "0") return ui.notifications.warn("👻 No se pudo calcular los dados de Lamentos (¿Ataque Furtivo = 0?).");

  const wItem = actor.items.get(features.wailsItemId);
  const u = wItem ? getItemUses(wItem) : { max: 0, remaining: 0 };
  if (!wItem || u.max <= 0) return ui.notifications.warn("👻 El rasgo de Lamentos no tiene usos configurados en la ficha (system.uses).");
  if (u.remaining <= 0) return ui.notifications.warn(`👻 No te quedan usos de Lamentos (${u.remaining}/${u.max}).`);

  const primary = originalTargets[0] || null;
  let secondary = originalTargets.length >= 2 ? originalTargets[1] : null;
  if (!secondary && primary && canvas?.tokens?.placeables?.length) {
    const inRange = canvas.tokens.placeables
      .filter((t) => t?.actor && t?.id !== primary.id)
      .filter((t) => {
        const d = distanciaEntre(primary.center, t.center);
        return Number.isFinite(d) && d <= 30;
      });
    secondary = await elegirTokenDeLista({
      title: "Lamentos desde la tumba — Segundo objetivo",
      subtitle: primary ? `Elige una criatura a 30 pies o menos de ${primary.name}.` : "Elige el segundo objetivo.",
      tokens: inRange
    });
  }
  if (!secondary) return ui.notifications.warn("👻 No se seleccionó un segundo objetivo para Lamentos.");

  const res = await consumeItemUse(wItem, 1);
  if (res.ok) {
    ui.notifications.info(`👻 Uso gastado: ${wItem.name} (${res.remaining}/${res.max})`);
    usosCambiados(wItem, res);
    desmarcar("useWails");
  } else {
    ui.notifications.warn(`⚠️ No se pudo gastar uso de ${wItem.name} (restantes: ${u.remaining}/${u.max})`);
  }

  const prevTargets = Array.from(game.user?.targets ?? []);
  try {
    for (const t of prevTargets) t.setTarget(false, { user: game.user, releaseOthers: false });
    secondary.setTarget(true, { user: game.user, releaseOthers: true });
  } catch {}

  const wOpts = {
    ...opts,
    rollTitle: `👻 Lamentos — ${item.name}`,
    itemName: `👻 Lamentos — ${item.name}`,
    showDescription: false,
    showSaves: false,
    dmgMode: "manual",
    manualFormula: `${features.wailsFormula}`,
    manualType: "necrotic",
    disableDefense: false,
    disableActorDamageBonuses: true,
    prof: false,
    temp: 0,
    ability: "none",
    applyRage: false,
    applyReckless: false,
    applyFrenzy: false,
    applySneak: false,
    applySavage: false,
    applyExtraDice: false
  };
  await runAction({ actor, token, item, opts: wOpts });

  try {
    for (const t of Array.from(game.user?.targets ?? [])) t.setTarget(false, { user: game.user, releaseOthers: false });
    for (const t of prevTargets) t.setTarget(true, { user: game.user, releaseOthers: false });
  } catch {}
}
