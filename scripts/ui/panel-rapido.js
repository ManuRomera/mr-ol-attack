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
import { gp, safeNum, sanitizeFormulaLoose } from "../lib/utils.js";
import { getAttackItems, isCombatItem } from "../lib/actor.js";
import { getActorFeatures, isMultiattackItem } from "../lib/features.js";
import { getAvailableSpellSlots, getSpellLevel } from "../lib/spells.js";
import { loadActorPrefs, saveActorPrefs } from "../lib/prefs.js";
import { getItemUses } from "../lib/uses.js";
import { isItemHiddenByProfile } from "../lib/action-profiles.js";
import { resolverTirada, estaEnFuria, activarFuria, terminarFuria, prepararRasgo, rasgoPreparable, rasgosPreparados } from "../workflow/resolve.js";
import { esTiradaDeAtaque } from "../lib/impacto.js";
import { olActivoEn } from "./sheet-buttons.js";
import { alternarAccion, reponerMovimiento, combatientePorId } from "../lib/acciones.js";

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
    const btn = ev.target.closest('[data-action="eco-toggle"], [data-action="eco-move"], [data-action="quick-attack"]');
    if (!btn || btn.disabled) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (btn.dataset.action === "quick-attack") return ataqueDesdeToken(btn.dataset.tokenId, btn.dataset.itemId);
    const combatant = combatientePorId(btn.dataset.combatantId);
    if (!combatant) return;
    if (btn.dataset.action === "eco-toggle") await alternarAccion(combatant, btn.dataset.tipo);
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
    PanelRapido.abrir({ actor, item, isMagic: clase.isMagic, token: tokenDe(actor) });
    return false;
  });
}

export class PanelRapido extends OLApp {
  static MEMORIA = "panel-rapido";

  static DEFAULT_OPTIONS = {
    classes: ["ol-attack", "ol-window", "ol-quick"],
    position: { width: 420, height: "auto" },
    window: { icon: "fa-solid fa-burst", resizable: false, minimizable: false }
  };

  static PARTS = { main: { template: "modules/mr-ol-attack/templates/panel-rapido.hbs" } };

  static async abrir({ actor, item, isMagic, token }) {
    // uuid y no id: los tokens no vinculados (p. ej. tres goblins) comparten el id del actor.
    const id = `ol-quick-${item.uuid.replace(/[^\w-]/g, "-")}`;
    const previa = foundry.applications.instances.get(id);
    if (previa?.rendered) return previa.render({ force: true });
    // Una ventana que aún se está cerrando (p. ej. tras tirar) no se reutiliza.
    if (previa) { try { await previa.close({ animate: false }); } catch {} }
    return new PanelRapido({ id, actor, item, isMagic, token }).render({ force: true });
  }

  constructor({ actor, item, isMagic, token, ...options } = {}) {
    super(options);
    this.actor = actor;
    this.item = item;
    this.isMagic = !!isMagic;
    this.token = token;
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
    return {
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
      cover: safeNum(get("cover")?.value, 0),
      attackDie: String(get("attackDie")?.value || "").trim()
    };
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
      await this._guardar(form);
    });

    form.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-mode], button[data-offhand], button[data-open-window], button[data-tutorial]");
      if (!btn) return;
      ev.preventDefault();
      if (btn.dataset.tutorial !== undefined) return game.olAttack?.tutorial();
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
