/**
 * Tirar desde la ficha de dnd5e con las reglas de OL Attack.
 *
 * `dnd5e.preUseActivity` se cancela para todo objeto que OL Attack lista (mismo criterio que su
 * ventana) y se abre este panel rápido: modo de tirada, nivel de lanzamiento, rasgos (Furia,
 * Furtivo…), dado extra y los ajustes de la tirada. Tira con `resolverTirada`, el mismo camino que
 * la ventana, y guarda las preferencias del objeto en el mismo sitio, así que ventana y ficha
 * comparten configuración. Mayús al pulsar en la ficha = uso normal de dnd5e.
 */
import { MODULE_ID, SETTING_SHEET_ROUTE, FLAG_VISIBLE, FLAG_OFFHAND_ENABLED, FLAG_OFFHAND_WEAPON, FLAG_RASGOS_EXTRA_DICE } from "../shared/constants.js";
import { OLApp } from "./base-app.js";
import { leerFlag, escribirFlag } from "../lib/flags.js";
import { gp, safeNum, sanitizeFormulaLoose, escapeHtml } from "../lib/utils.js";
import { getAttackItems, isCombatItem, autoAbilityForItem, getProfBonus } from "../lib/actor.js";
import { getActorFeatures, isMultiattackItem } from "../lib/features.js";
import { getAvailableSpellSlots, getSpellLevel } from "../lib/spells.js";
import { loadActorPrefs, saveActorPrefs } from "../lib/prefs.js";
import { getItemUses } from "../lib/uses.js";
import { isItemHiddenByProfile } from "../lib/action-profiles.js";
import { resolverTirada, estaEnFuria, activarFuria, terminarFuria, prepararRasgo, rasgoPreparable, rasgosPreparados } from "../workflow/resolve.js";
import { esTiradaDeAtaque, esCuerpoACuerpo, bonoAtaque, baseDeAtaque, evaluarObjetivo, avisosRequisitos, fmtPct, SITUACION_POR_DEFECTO } from "../lib/impacto.js";
import { getActorAbilityMod } from "../shared/system-data.js";
import { olActivoEn } from "./sheet-buttons.js";
import { actividadConArea, colocarArea } from "../lib/areas.js";
import { alternarAccion, reponerMovimiento, combatientePorId, leerAcciones, tipoDeActivacion } from "../lib/acciones.js";
import { openOlContextMenu } from "../lib/context-menu.js";
import { verGemelo } from "../lib/scene-rows.js";

const t = (key, data) => game.i18n.format(key, data ?? {});

/** Valores de un objeto sin preferencias guardadas: los mismos que muestra la ventana. */
const POR_DEFECTO = {
  ability: "auto", dmgMode: "auto", temp: 0, manualFormula: "1d6",
  useExtraDice: false, extraDiceFormula: "", extraDiceLabel: "", offhandFormula: "1d6",
  useReckless: false, useFrenzy: false, useSneak: false, useSavage: false, useWails: false, useHex: false
};
const CAMPOS_PREFS = Object.keys(POR_DEFECTO);

/**
 * ¿Lista OL Attack este objeto? Mismo criterio que `OLAttackApp#getData` (si cambia uno, cambiar
 * el otro): armas, conjuros y rasgos de ataque visibles, más los rasgos con descripción.
 * Devuelve `{ isMagic }` (pestaña Rasgos / soporte) o null.
 */
export function clasificarObjeto(actor, item) {
  if (!actor || !item) return null;
  // Todo ataque se resuelve con Impacto automático, esté o no visible en la lista de la ventana.
  if (esTiradaDeAtaque(item)) return { isMagic: !isCombatItem(item) };
  const visibilityMap = leerFlag(actor, FLAG_VISIBLE) || {};
  if (visibilityMap?.[item.id] === false || isItemHiddenByProfile(item, actor)) return null;
  if (getAttackItems(actor).some((i) => i.id === item.id)) return { isMagic: !isCombatItem(item) };
  if (item.type === "spell" || item.type === "weapon") return null;
  if (isMultiattackItem(item, actor) || String(gp(item, "system.description.value") || "").trim()) return { isMagic: true };
  return null;
}

function tokenDe(actor) {
  return actor?.token?.object ?? actor?.getActiveTokens?.(true)?.[0] ?? null;
}

function mayusPulsada(ev) {
  if (ev && "shiftKey" in ev) return !!ev.shiftKey;
  const KM = foundry.helpers?.interaction?.KeyboardManager ?? globalThis.KeyboardManager;
  return !!(KM && game.keyboard?.isModifierActive?.(KM.MODIFIER_KEYS.SHIFT));
}

/**
 * Actividades de dnd5e que OL Attack no sabe hacer y que se perderían al interceptarlas: pruebas
 * de herramienta o característica, invocar (coloca tokens), transformar y encantar.
 */
const ACTIVIDADES_DE_DND5E = new Set(["check", "summon", "transform", "enchant"]);

/* ------------------------------------------------------------------ */
/*  Monitor: ataques rápidos y economía de acciones en las tarjetas     */
/* ------------------------------------------------------------------ */

const DRAG_TIPO = "OLQuickAttack";

/** Situación del panel que tiene tres valores (Automático / Sí / No), con su texto. */
const TRI = [
  { key: "noTeVe", label: "OLATTACK.Sit.CantSeeYouLabel" },
  { key: "noLoVes", label: "OLATTACK.Sit.CantSeeItLabel" },
  { key: "enemigoAlLado", label: "OLATTACK.Sit.EnemyNearLabel", soloDistancia: true },
  { key: "aliadoAlLado", label: "OLATTACK.Sit.AllyNearLabel", soloFurtivo: true },
  { key: "asustado", label: "OLATTACK.Sit.FrightenedLabel" },
  { key: "critico", label: "OLATTACK.Sit.AutoCritLabel", soloCuerpo: true }
];

/** Panel abierto: repinta su lectura del mapa (objetivos marcados o tokens movidos). */
let lecturaPendiente = null;
function refrescarLecturas() {
  clearTimeout(lecturaPendiente);
  lecturaPendiente = setTimeout(() => {
    for (const app of foundry.applications.instances.values()) if (app instanceof PanelRapido && app.rendered) app._lectura();
  }, 120);
}

/** Abre el panel rápido de un objeto de un token del lienzo, opcionalmente fijando un objetivo. */
async function ataqueDesdeToken(tokenId, itemId, objetivo = null) {
  const token = canvas.tokens?.get(tokenId);
  const actor = token?.actor;
  const item = actor?.items.get(itemId);
  if (!item || !actor.isOwner) return;
  if (objetivo) {
    for (const t of Array.from(game.user.targets)) t.setTarget(false, { user: game.user, releaseOthers: false });
    objetivo.setTarget(true, { user: game.user, releaseOthers: true, groupSelection: false });
  }
  const clase = clasificarObjeto(actor, item) ?? { isMagic: false };
  await PanelRapido.abrir({ actor, item, isMagic: clase.isMagic, token });
}

/**
 * Pulsar Acción, Adicional o Reacción en el monitor: menú con lo que el personaje puede usar de ese
 * tipo (abre el panel de OL Attack o, si OL no lo hace, el uso de dnd5e) y marcar/desmarcar a mano.
 */
function menuDeAccion(combatant, tipo, ev) {
  const actor = combatant.actor;
  const token = combatant.token?.object ?? canvas.tokens?.get(combatant.tokenId) ?? null;
  const visibles = leerFlag(actor, FLAG_VISIBLE) || {};
  const usables = (actor?.items ?? []).filter((i) => tipoDeActivacion(i) === tipo && visibles[i.id] !== false && !isItemHiddenByProfile(i, actor)
    && (i.type !== "spell" || i.system?.level === 0 || i.system?.prepared !== false))
    .sort((a, b) => Number(b.type === "weapon") - Number(a.type === "weapon") || a.name.localeCompare(b.name, game.i18n.lang))
    .slice(0, 14);
  const usado = leerAcciones(combatant)[tipo];
  openOlContextMenu({
    x: ev.clientX, y: ev.clientY, title: `${actor?.name ?? ""} · ${game.i18n.localize(`OLATTACK.Eco.${tipo}`)}`,
    items: [
      ...usables.map((i) => ({ label: i.name, icon: i.type === "spell" ? "fa-solid fa-wand-sparkles" : i.type === "weapon" ? "fa-solid fa-khanda" : "fa-solid fa-star", action: () => usarDesdeMonitor(actor, i, token) })),
      ...(usables.length ? [{ type: "separator" }] : []),
      { label: game.i18n.localize(usado ? "OLATTACK.Eco.MarkFree" : "OLATTACK.Eco.MarkUsed"), icon: usado ? "fa-solid fa-rotate-left" : "fa-solid fa-check", action: () => alternarAccion(combatant, tipo) }
    ]
  });
}

/** Usar un objeto desde el monitor: panel de OL Attack si lo sabe hacer, si no el uso de dnd5e. */
async function usarDesdeMonitor(actor, item, token) {
  if (!actor?.isOwner || !item) return;
  if (rasgoPreparable(actor, item)) return prepararRasgo(actor, item);
  const clase = clasificarObjeto(actor, item);
  if (clase) return PanelRapido.abrir({ actor, item, isMagic: clase.isMagic, token });
  return item.use?.();
}

function leerArrastre(ev) {
  try {
    const data = JSON.parse(ev.dataTransfer?.getData("text/plain") || "{}");
    return data?.type === DRAG_TIPO ? data : null;
  } catch { return null; }
}

/**
 * Engancha las tarjetas de un monitor (se llama en cada repintado: el DOM es nuevo).
 * Acciones: marcar/desmarcar. Movimiento: reponer. Ataques: pulsar abre el panel rápido;
 * arrastrar sobre otra tarjeta o sobre un token del lienzo lo fija como objetivo.
 */
export function engancharTarjetas(root) {
  if (!root) return;
  // Cara que no carga: se prueba la otra imagen del personaje y, si tampoco, se oculta (sin icono roto).
  for (const img of root.querySelectorAll("img.ol-scene-avatar")) {
    const fallo = () => {
      const alt = img.dataset.alt;
      if (alt && img.getAttribute("src") !== alt) { delete img.dataset.alt; img.src = alt; }
      else img.hidden = true;
    };
    img.addEventListener("error", fallo);
    if (img.complete && !img.naturalWidth) fallo();
  }
  root.addEventListener("click", async (ev) => {
    const btn = ev.target.closest('[data-action="eco-toggle"], [data-action="eco-move"], [data-action="quick-attack"], [data-action="ver-gemelo"]');
    if (!btn || btn.disabled) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (btn.dataset.action === "ver-gemelo") {
      verGemelo(btn.dataset.actorId, btn.dataset.gemelo);
      return foundry.applications.instances.get(root.closest(".application")?.id)?.render();
    }
    if (btn.dataset.action === "quick-attack") return ataqueDesdeToken(btn.dataset.tokenId, btn.dataset.itemId);
    const combatant = combatientePorId(btn.dataset.combatantId);
    if (!combatant) return;
    if (btn.dataset.action === "eco-toggle") return menuDeAccion(combatant, btn.dataset.tipo, ev);
    else await reponerMovimiento(combatant);
  });
  root.addEventListener("dragstart", (ev) => {
    const btn = ev.target.closest?.(".ol-qa");
    if (!btn) return;
    ev.stopPropagation();
    ev.dataTransfer.setData("text/plain", JSON.stringify({ type: DRAG_TIPO, tokenId: btn.dataset.tokenId, itemId: btn.dataset.itemId }));
    ev.dataTransfer.effectAllowed = "copy";
  });
  root.addEventListener("dragover", (ev) => {
    if (ev.target.closest?.(".ol-scene-card[data-token-id]")) ev.preventDefault();
  });
  root.addEventListener("drop", (ev) => {
    const card = ev.target.closest?.(".ol-scene-card[data-token-id]");
    const data = card ? leerArrastre(ev) : null;
    if (!data) return;
    ev.preventDefault();
    ev.stopPropagation();
    const objetivo = canvas.tokens?.get(card.dataset.tokenId);
    if (objetivo && objetivo.id !== data.tokenId) ataqueDesdeToken(data.tokenId, data.itemId, objetivo);
  });
}

export function registrarRutaFicha() {
  // La lectura del panel sigue al mapa: objetivos marcados, tokens movidos y estados cambiados.
  Hooks.on("targetToken", (user) => { if (user === game.user) refrescarLecturas(); });
  Hooks.on("updateToken", refrescarLecturas);
  Hooks.on("applyTokenStatusEffect", refrescarLecturas);

  // Soltar un ataque rápido del monitor sobre un token del lienzo: objetivo + panel.
  Hooks.on("dropCanvasData", (cnv, data) => {
    if (data?.type !== DRAG_TIPO) return;
    const objetivo = cnv.tokens.placeables.find((t) => t.visible && t.bounds?.contains(data.x, data.y) && t.id !== data.tokenId);
    ataqueDesdeToken(data.tokenId, data.itemId, objetivo ?? null);
    return false;
  });

  Hooks.on("dnd5e.preUseActivity", (activity, usageConfig) => {
    if (!game.settings.get(MODULE_ID, SETTING_SHEET_ROUTE)) return;
    if (ACTIVIDADES_DE_DND5E.has(activity?.type)) return;
    const item = activity?.item;
    const actor = item?.actor;
    if (!actor?.isOwner || !olActivoEn(actor)) return;
    if (mayusPulsada(usageConfig?.event)) return;
    if (rasgoPreparable(actor, item)) { prepararRasgo(actor, item); return false; }
    const clase = clasificarObjeto(actor, item);
    if (!clase) return;
    PanelRapido.abrir({ actor, item, isMagic: clase.isMagic, token: tokenDe(actor), activityId: activity?.type === "attack" ? activity.id : null });
    return false;
  });

  // Tiradas sueltas de dnd5e (botón de ataque o daño de la ficha de PNJ, de su tarjeta de chat o de
  // un enlace [[/attack]] de la descripción) no pasan por preUseActivity: salía la tirada de dnd5e
  // además de la nuestra. Se cortan igual y se abre el panel. Mayús = tirada de dnd5e.
  const cortarTirada = (config) => {
    const activity = config?.subject;
    if (!activity?.item || !game.settings.get(MODULE_ID, SETTING_SHEET_ROUTE)) return;
    if (ACTIVIDADES_DE_DND5E.has(activity.type)) return;
    const item = activity.item;
    const actor = item.actor;
    if (!actor?.isOwner || !olActivoEn(actor) || mayusPulsada(config.event)) return;
    const clase = clasificarObjeto(actor, item);
    if (!clase) return;
    PanelRapido.abrir({ actor, item, isMagic: clase.isMagic, token: tokenDe(actor), activityId: activity.type === "attack" ? activity.id : null });
    return false;
  };
  Hooks.on("dnd5e.preRollAttackV2", cortarTirada);
  Hooks.on("dnd5e.preRollDamageV2", cortarTirada);
}

export class PanelRapido extends OLApp {
  static MEMORIA = "panel-rapido";

  static DEFAULT_OPTIONS = {
    classes: ["ol-attack", "ol-window", "ol-quick", "ol-llamada"],
    position: { width: 420, height: "auto" },
    window: { icon: "fa-solid fa-burst", resizable: false, minimizable: false }
  };

  static PARTS = { main: { template: "modules/mr-ol-attack/templates/panel-rapido.hbs" } };

  static async abrir({ actor, item, isMagic, token, activityId = null }) {
    // uuid y no id: los tokens no vinculados (p. ej. tres goblins) comparten el id del actor.
    const id = `ol-quick-${item.uuid.replace(/[^\w-]/g, "-")}`;
    const previa = foundry.applications.instances.get(id);
    if (previa?.rendered) { previa.activityId = activityId; return previa.render({ force: true }); }
    // Una ventana que aún se está cerrando (p. ej. tras tirar) no se reutiliza.
    if (previa) { try { await previa.close({ animate: false }); } catch {} }
    return new PanelRapido({ id, actor, item, isMagic, token, activityId }).render({ force: true });
  }

  constructor({ actor, item, isMagic, token, activityId = null, ...options } = {}) {
    super(options);
    this.actor = actor;
    this.item = item;
    this.isMagic = !!isMagic;
    this.token = token;
    this.activityId = activityId;
  }

  get title() { return `${this.item?.name ?? "OL Attack"} · ${this.actor?.name ?? ""}`; }

  async getData() {
    const actor = this.actor;
    const item = this.item;
    const prefs = { ...POR_DEFECTO, ...(loadActorPrefs(actor)?.[item.id] || {}) };
    this._prefs = prefs;
    const features = getActorFeatures(actor);
    const uses = getItemUses(item);
    const esConjuro = item.type === "spell";
    const nivelBase = getSpellLevel(item);
    const niveles = [];
    if (esConjuro) {
      if (nivelBase <= 0) niveles.push({ value: 0, key: "", label: t("OLATTACK.Spell.Cantrip") });
      else {
        niveles.push({ value: nivelBase, key: `spell${nivelBase}`, label: t("OLATTACK.Spell.Base", { n: nivelBase }) });
        for (const s of getAvailableSpellSlots(actor)) if (s.level >= nivelBase && s.value > 0) niveles.push({ value: s.level, key: s.key, label: s.label });
      }
    }
    const extraRasgo = (leerFlag(actor, FLAG_RASGOS_EXTRA_DICE) || {})[item.id] || { formula: "", label: "" };
    const offhandWeaponId = leerFlag(actor, FLAG_OFFHAND_WEAPON);
    const esAtaque = esTiradaDeAtaque(item);
    const melee = esAtaque && esCuerpoACuerpo(item, { activityId: this.activityId });
    // Arrojadizas: cuerpo a cuerpo que también se lanzan (alcance largo y enemigo al lado cuentan).
    const aDistancia = esAtaque && (!melee || !!gp(item, "system.properties")?.has?.("thr"));
    const tri = TRI.filter((x) => (!x.soloDistancia || aDistancia) && (!x.soloCuerpo || melee) && (!x.soloFurtivo || features.hasSneak))
      .map((x) => ({ key: x.key, label: t(x.label) }));
    return {
      esAtaque, melee, aDistancia, tri, conArea: !!actividadConArea(item),
      autoLabel: t("OLATTACK.Sit.Auto"), siLabel: t("OLATTACK.Sit.Yes"), noLabel: t("OLATTACK.Sit.No"),
      actor, item, prefs, features,
      uses: uses.max > 0 ? uses : null,
      enFuria: estaEnFuria(actor),
      isMagic: this.isMagic,
      esConjuro, niveles, puedeSubir: nivelBase > 0,
      extraRasgo: { ...extraRasgo, enabled: extraRasgo.enabled ?? !!String(extraRasgo.formula || "").trim() },
      admiteExtraRasgo: this.isMagic && item.type !== "weapon",
      preparados: Object.entries(rasgosPreparados(actor)).filter(([, v]) => v)
        .map(([k]) => t({ useSneak: "OLATTACK.Impact.SneakShort", useReckless: "OLATTACK.Impact.RecklessShort", useFrenzy: "OLATTACK.Impact.FrenzyShort" }[k] ?? "OLATTACK.Main.Extras")).join(", "),
      manoDebil: !this.isMagic && item.type === "weapon" && !!leerFlag(actor, FLAG_OFFHAND_ENABLED),
      manoDebilArma: offhandWeaponId ? actor.items.get(offhandWeaponId)?.name : null
    };
  }

  /** Estado de tirada a partir del formulario del panel. */
  _estado(form, { mode, isOffhand = false }) {
    // Lo que no está en el panel (p. ej. los ajustes en un rasgo) sale de lo guardado del objeto,
    // igual que la ventana, que los lee de campos ocultos rellenos con esas preferencias.
    const prefs = this._prefs || POR_DEFECTO;
    const get = (n) => form.querySelector(`[name="${n}"]`);
    const val = (n) => (get(n) ? get(n).value : prefs[n]);
    const bool = (n) => (get(n) ? !!get(n).checked : !!prefs[n]);
    const nivel = get("spellLevel");
    const opt = nivel?.selectedOptions?.[0];
    return {
      mode, isOffhand, isMagic: this.isMagic,
      ability: val("ability") || POR_DEFECTO.ability,
      dmgMode: val("dmgMode") || POR_DEFECTO.dmgMode,
      temp: safeNum(val("temp"), 0),
      manualFormula: val("manualFormula") || "0",
      useExtraDice: bool("useExtraDice"),
      extraDiceFormula: val("extraDiceFormula") || "",
      extraDiceLabel: String(val("extraDiceLabel") || "").trim(),
      offhandFormula: val("offhandFormula") || "1d6",
      useReckless: bool("useReckless"), useFrenzy: bool("useFrenzy"), useSneak: bool("useSneak"),
      useSavage: bool("useSavage"), useWails: bool("useWails"), useHex: bool("useHex"),
      spellLevel: nivel ? parseInt(nivel.value) : getSpellLevel(this.item),
      slotKey: opt?.dataset?.key || (getSpellLevel(this.item) > 0 ? `spell${getSpellLevel(this.item)}` : null),
      consumeSlot: get("consumeSlot") ? !!get("consumeSlot").checked : true,
      cover: get("cover")?.value === "total" ? "total" : safeNum(get("cover")?.value, 0),
      attackDie: String(get("attackDie")?.value || "").trim(),
      activityId: this.activityId,
      situacion: this._situacion(form)
    };
  }

  /** Situación del ataque elegida en el panel (sin tocar = automático). */
  _situacion(form) {
    const sit = { ...SITUACION_POR_DEFECTO };
    for (const k of Object.keys(sit)) {
      const el = form.querySelector(`[name="sit-${k}"]`);
      if (!el) continue;
      sit[k] = el.type === "checkbox" ? el.checked : el.value;
    }
    return sit;
  }

  /**
   * Lectura antes de tirar: por objetivo, golpe medio contra CA y el porcentaje con Atacar, Ventaja
   * y Desventaja; las fuentes de ventaja y lo leído del mapa; y los avisos de requisitos. También
   * pone en cada «Automático» lo que el módulo lee del mapa o de la ficha.
   */
  _lectura(form = this.element?.querySelector("form.ol-quick-form")) {
    const caja = form?.querySelector(".ol-sit-lectura");
    if (!caja) return;
    try {
      const estado = this._estado(form, { mode: "normal" });
      const actor = this.actor, item = this.item;
      const prep = rasgosPreparados(actor);
      const ab = estado.ability === "auto" ? autoAbilityForItem(item, actor) : estado.ability === "none" ? null : estado.ability;
      const mod = ab ? safeNum(getActorAbilityMod(actor, ab), 0) : 0;
      const A = bonoAtaque(actor, item, { mod, prof: getProfBonus(actor), activityId: this.activityId });
      const temerario = estado.useReckless || !!prep.useReckless || estado.useFrenzy || !!prep.useFrenzy;
      const sneak = estado.useSneak || !!prep.useSneak;
      const base = (modo) => baseDeAtaque({
        actor, token: this.token, item, activityId: this.activityId, A, modo, temerario, brutal: !!estado.situacion.brutal,
        caracteristica: ab, cobertura: estado.cover, sit: estado.situacion
      });
      const bN = base("normal"), bV = base("adv"), bD = base("dis");
      const marcados = Array.from(game.user.targets);
      const objetivos = marcados.length ? marcados
        : (String(estado.situacion.caManual).trim() !== "" ? [{ name: t("OLATTACK.Sit.ManualTarget", { ca: safeNum(estado.situacion.caManual, 10) }), actor: null }] : []);
      const filas = objetivos.map((tg) => {
        const ev = evaluarObjetivo(bN, tg), evV = evaluarObjetivo(bV, tg), evD = evaluarObjetivo(bD, tg);
        const fuentes = [...ev.ventajas.map((v) => `+ ${v}`), ...ev.desventajas.map((v) => `− ${v}`)].join(" · ");
        const golpe = ev.M + (ev.critico ? 0 : ev.ca);
        return { ev, html: `<li class="${ev.nulo ? "is-nulo" : ev.solido ? "is-solido" : "is-flojo"}">
          <b>${escapeHtml(ev.nombre)}</b>
          <span>${t("OLATTACK.Sit.Line", { g: golpe, ca: ev.critico ? 0 : ev.ca, pct: fmtPct(ev.F) })}</span>
          <small>${t("OLATTACK.Sit.LineButtons", { v: fmtPct(evV.F), d: fmtPct(evD.F) })}${estado.attackDie ? ` · ${t("OLATTACK.Sit.PlusDie", { f: escapeHtml(estado.attackDie) })}` : ""}</small>
          ${fuentes ? `<small>${escapeHtml(fuentes)}</small>` : ""}
          <small class="ol-sit-mapa">${escapeHtml(ev.lectura.join(" · "))}</small>
        </li>` };
      });
      const principal = filas[0]?.ev ?? null;
      const avisos = avisosRequisitos({ base: bN, ev: principal, item, sneak, frenzy: estado.useFrenzy || !!prep.useFrenzy, enFuria: estaEnFuria(actor) });
      if (estado.situacion.agarrado === false && actor.statuses?.has?.("grappled")) avisos.push(t("OLATTACK.Sit.GrappledHint"));
      caja.innerHTML = `
        <p class="ol-sit-titulo"><i class="fa-solid fa-bullseye" inert></i> ${t("OLATTACK.Sit.ReadTitle", { a: A >= 0 ? `+${A}` : A, g: A + 10 })}</p>
        ${filas.length ? `<ul class="ol-sit-filas">${filas.map((f) => f.html).join("")}</ul>` : `<p class="ol-nota">${t("OLATTACK.Sit.NoTargets")}</p>`}
        ${avisos.length ? `<ul class="ol-sit-avisos">${avisos.map((x) => `<li><i class="fa-solid fa-triangle-exclamation" inert></i> ${escapeHtml(x)}</li>`).join("")}</ul>` : ""}`;
      // «Automático (lo que dice el mapa)» en cada selector.
      if (principal) {
        const sel = (k, txt) => { const o = form.querySelector(`[name="sit-${k}"] option[value="auto"]`); if (o) o.textContent = `${t("OLATTACK.Sit.Auto")} · ${txt}`; };
        const sino = (v) => t(v ? "OLATTACK.Sit.Yes" : "OLATTACK.Sit.No");
        const sinMapa = principal.tramo && marcados.length ? null : t("OLATTACK.Sit.NoMap");
        const evAuto = evaluarObjetivo(baseDeAtaque({ actor, token: this.token, item, activityId: this.activityId, A, caracteristica: ab }), objetivos[0]);
        sel("distancia", sinMapa ?? t(`OLATTACK.Sit.Dist.${evAuto.tramo}`));
        sel("enemigoAlLado", evAuto.enemigoMapa ?? sino(false));
        sel("aliadoAlLado", evAuto.aliadoMapa ?? sino(false));
        const ea = actor.statuses ?? new Set(), eo = objetivos[0]?.actor?.statuses ?? new Set();
        sel("noTeVe", ea.has("invisible") ? t("OLATTACK.Impact.Cond.invisible") : ea.has("hiding") ? t("OLATTACK.Impact.Cond.hiding") : sino(false));
        sel("noLoVes", ea.has("blinded") ? t("OLATTACK.Impact.Cond.blinded") : eo.has("invisible") ? t("OLATTACK.Impact.TargetCond", { c: t("OLATTACK.Impact.Cond.invisible") }) : sino(false));
        sel("asustado", sino(ea.has("frightened")));
        sel("critico", sino(evAuto.critico));
      }
    } catch (error) {
      console.warn("mr-ol-attack | lectura del panel", error);
    }
  }

  /** Guarda en las preferencias del objeto lo mismo que guarda la ventana. */
  async _guardar(form) {
    const estado = this._estado(form, { mode: "normal" });
    const todas = foundry.utils.duplicate(loadActorPrefs(this.actor) || {});
    const actual = todas[this.item.id] || {};
    const presentes = CAMPOS_PREFS.filter((k) => form.querySelector(`[name="${k}"]`));
    const nuevo = { ...actual, ...Object.fromEntries(presentes.map((k) => [k, estado[k]])) };
    await saveActorPrefs(this.actor, this.item.id, nuevo, todas);
  }

  async _guardarExtraRasgo(form) {
    const id = this.item.id;
    const enabled = !!form.querySelector('[name="enableRasgosExtraDice"]')?.checked;
    const formula = sanitizeFormulaLoose(form.querySelector('[name="rasgosExtraDiceFormula"]')?.value || "");
    const label = String(form.querySelector('[name="rasgosExtraDiceLabel"]')?.value || "").trim();
    const map = foundry.utils.duplicate(leerFlag(this.actor, FLAG_RASGOS_EXTRA_DICE) || {});
    if (!enabled && !formula && !label) delete map[id];
    else map[id] = { enabled, formula, label };
    await escribirFlag(this.actor, FLAG_RASGOS_EXTRA_DICE, map);
  }

  async _tirar(form, { mode, isOffhand = false }) {
    if (this._tirando) return;
    this._tirando = true;
    try {
      await this._guardar(form);
      const estado = this._estado(form, { mode, isOffhand });
      const desmarcados = new Set();
      const res = await resolverTirada({
        actor: this.actor, token: this.token, item: isOffhand ? null : this.item, estado,
        ui: { desmarcar: (campo) => desmarcados.add(campo) }
      });
      if (desmarcados.size) {
        for (const c of desmarcados) { const el = form.querySelector(`[name="${c}"]`); if (el) el.checked = false; }
        await this._guardar(form);
      }
      if (res?.ok) await this.close();
    } finally {
      this._tirando = false;
    }
  }

  activateListeners(html) {
    const form = html[0]?.querySelector("form.ol-quick-form");
    if (!form) return;

    form.addEventListener("change", async (ev) => {
      const name = ev.target?.name;
      if (name === "useRage") {
        let ok = false;
        if (ev.target.checked) ok = await activarFuria(this.actor);
        else await terminarFuria(this.actor);
        ev.target.checked = ok;
        if (!ok) { const fr = form.querySelector('[name="useFrenzy"]'); if (fr) fr.checked = false; }
        await this._guardar(form);
        return;
      }
      if (name === "useFrenzy" && ev.target.checked && !estaEnFuria(this.actor) && form.querySelector('[name="useRage"]')) {
        const ok = await activarFuria(this.actor);
        form.querySelector('[name="useRage"]').checked = ok;
        if (!ok) ev.target.checked = false;
      }
      if (["enableRasgosExtraDice", "rasgosExtraDiceFormula", "rasgosExtraDiceLabel"].includes(name)) {
        form.querySelector(".ol-quick-extra-rasgo")?.classList.toggle("is-on", !!form.querySelector('[name="enableRasgosExtraDice"]')?.checked);
        await this._guardarExtraRasgo(form);
        return;
      }
      if (name === "useExtraDice") form.querySelector(".ol-quick-extra")?.classList.toggle("is-on", ev.target.checked);
      this._lectura(form);
      if (String(name).startsWith("sit-")) return;
      await this._guardar(form);
    });
    form.addEventListener("input", (ev) => { if (["sit-caManual", "attackDie"].includes(ev.target?.name)) this._lectura(form); });
    this._lectura(form);

    form.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-mode], button[data-offhand], button[data-open-window], button[data-tutorial], button[data-area]");
      if (!btn) return;
      ev.preventDefault();
      if (btn.dataset.tutorial !== undefined) return game.olAttack?.tutorial();
      if (btn.dataset.area !== undefined) {
        // El panel se aparta mientras se dibuja el área; al soltarla, quien queda dentro es objetivo.
        this.minimize?.();
        return colocarArea(this.item).finally(() => this.maximize?.());
      }
      if (btn.dataset.openWindow !== undefined) {
        game.olAttack?.open({ actor: this.actor, token: this.token });
        return this.close();
      }
      this._tirar(form, { mode: btn.dataset.mode || "normal", isOffhand: btn.dataset.offhand !== undefined });
    });

    // Intro tira (Mayús: ventaja, Alt: desventaja), como en la ventana. Se engancha una sola vez.
    if (!this._teclas) {
      this._teclas = true;
      this.element.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        const tag = document.activeElement?.tagName?.toUpperCase?.() || "";
        if (["TEXTAREA", "BUTTON", "SUMMARY", "SELECT"].includes(tag)) return;
        const f = this.element.querySelector("form.ol-quick-form");
        if (!f) return;
        e.preventDefault();
        this._tirar(f, { mode: e.shiftKey ? "adv" : e.altKey ? "dis" : "normal" });
      });
    }

    form.querySelector(".ol-quick-roll [data-mode='normal']")?.focus();
  }
}
