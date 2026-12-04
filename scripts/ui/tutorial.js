/**
 * Tutorial guiado (tours de Foundry, `foundry.nue.Tour`), con la plantilla MR de tutoriales.
 * Tres recorridos: «Máster» (todo el módulo), «Jugador» (lo que usa quien lleva un personaje) y
 * «Reglas» (Impacto automático paso a paso, para todos).
 * Los textos son claves de idioma (prefijo Tour.) en lang/es.json y lang/en.json; los pasos,
 * en tours/*.json. Un selector con `{ficha}` apunta a la ficha que el tutorial abre como ejemplo.
 */
import { MODULE_ID } from "../shared/constants.js";
import { PanelRapido } from "./panel-rapido.js";

export const SETTING_TUTORIAL = "tutorialOfrecido";

const TOURS = [
  { clave: "master", ruta: `modules/${MODULE_ID}/tours/master.json` },
  { clave: "jugador", ruta: `modules/${MODULE_ID}/tours/jugador.json` },
  { clave: "reglas", ruta: `modules/${MODULE_ID}/tours/reglas.json` }
];

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const armaDe = (actor) => actor?.items.find((i) => i.type === "weapon" && i.system?.activities?.some?.((a) => a.type === "attack"));

/** Personaje de ejemplo: el propio (jugador) o el primero de la escena con un arma (máster). */
function personaje() {
  const propios = (a) => a?.isOwner && armaDe(a);
  return game.user.character && armaDe(game.user.character) ? game.user.character
    : canvas?.tokens?.placeables.map((t) => t.actor).find((a) => propios(a) && a.type === "character")
    ?? game.actors.find((a) => propios(a) && a.type === "character")
    ?? game.actors.find(propios) ?? null;
}

let ficha = null;

async function abrirFicha() {
  const actor = personaje();
  if (!actor) return;
  await actor.sheet.render(true);
  await esperar(600);
  ficha = actor.sheet;
}

async function abrirPanel({ ajustes = false, situacion = false } = {}) {
  const actor = personaje();
  const arma = armaDe(actor);
  if (!arma) return;
  await PanelRapido.abrir({ actor, item: arma, isMagic: false, token: actor.getActiveTokens()[0] ?? null });
  await esperar(500);
  const det = document.querySelector(".ol-quick details.ol-settings");
  if (det) det.open = ajustes;
  const sit = document.querySelector(".ol-quick details.ol-situacion");
  if (sit) sit.open = situacion;
}

const cerrar = async (selector) => {
  for (const app of foundry.applications.instances.values()) if (app.element?.matches?.(selector)) await app.close({ animate: false });
};

async function abrirVentanaOL() {
  const actor = personaje();
  if (!actor) return;
  await game.olAttack.open({ actor });
  await esperar(600);
}

async function abrirMonitor() {
  await game.olAttack.openSceneTracker({ displayMode: "overview" });
  await esperar(700);
}

const alChat = async () => { await cerrar(".ol-quick"); ui.chat?.activate?.(); await esperar(300); };

/** Preparación de cada paso: `<tour>.<id del paso>`. Si falla, el tour sigue. */
const ANTES = {
  "master.interruptor": abrirFicha,
  "jugador.interruptor": abrirFicha,
  "master.ventana": abrirVentanaOL,
  "master.panel": async () => { await cerrar(".ol-main-window"); await abrirPanel(); },
  "jugador.panel": () => abrirPanel(),
  "master.panel-ajustes": () => abrirPanel({ ajustes: true }),
  "jugador.panel-ajustes": () => abrirPanel({ ajustes: true }),
  "master.tarjeta": alChat,
  "jugador.tarjeta": alChat,
  "master.situacion": () => abrirPanel(),
  "jugador.situacion": () => abrirPanel(),
  "reglas.r-lectura": () => abrirPanel(),
  "reglas.r-situacion": () => abrirPanel({ situacion: true }),
  "reglas.r-distancia": () => abrirPanel({ situacion: true }),
  "reglas.r-ver": () => abrirPanel({ situacion: true }),
  "reglas.r-otras": () => abrirPanel({ situacion: true }),
  "reglas.r-ca": () => abrirPanel({ situacion: true }),
  "reglas.r-cobertura": () => abrirPanel(),
  "reglas.r-botones": () => abrirPanel(),
  "reglas.r-rasgos": () => abrirPanel(),
  "reglas.r-tarjeta": alChat,
  "master.monitor": abrirMonitor,
  "master.vincular": () => cerrar(".ol-scene-tracker")
};

class TourOL extends foundry.nue.Tour {
  async _preStep() {
    await super._preStep();
    const paso = this.currentStep;
    try { await ANTES[`${this.id}.${paso.id}`]?.(); } catch (error) { console.warn(`${MODULE_ID} | tutorial: no se pudo preparar «${paso.id}»`, error); }
    if (paso.selector?.includes("{ficha}")) paso.selector = ficha?.element?.id ? paso.selector.replaceAll("{ficha}", `#${ficha.element.id}`) : "";
    // Un elemento que no existe (p. ej. no hay armas o no hay escena) no rompe el tour: el paso sale centrado.
    if (paso.selector && !document.querySelector(paso.selector)) paso.selector = "";
  }
}

export async function registrarTutorial() {
  for (const { clave, ruta } of TOURS) {
    try { game.tours.register(MODULE_ID, clave, await TourOL.fromJSON(ruta)); }
    catch (error) { console.error(`${MODULE_ID} | no se pudo registrar el tour «${clave}»`, error); }
  }
}

/** Pregunta qué recorrido: el del módulo (según papel) o las reglas paso a paso. */
async function elegirTutorial() {
  const modulo = game.user.isGM ? "master" : "jugador";
  return foundry.applications.api.DialogV2.wait({
    window: { title: "OLATTACK.Tour.Button", icon: "fa-solid fa-graduation-cap" },
    content: `<p>${game.i18n.localize("OLATTACK.Tour.Choose")}</p>`,
    buttons: [
      { action: modulo, label: "OLATTACK.Tour.ChooseModule", icon: "fa-solid fa-hand-pointer", default: true },
      { action: "reglas", label: "OLATTACK.Tour.ChooseRules", icon: "fa-solid fa-scale-balanced" }
    ],
    rejectClose: false
  });
}

/** Empieza un recorrido (sin clave, pregunta cuál), cerrando el que estuviera en marcha. */
export async function empezarTutorial(clave) {
  clave ??= await elegirTutorial();
  if (!clave) return;
  const activo = foundry.nue.Tour.activeTour;
  if (activo) await activo.exit?.();
  const tour = game.tours.get(`${MODULE_ID}.${clave}`);
  if (!tour) return;
  await tour.reset();
  return tour.start();
}

/** La primera vez se ofrece (una vez por navegador y mundo), como hace Foundry con el suyo. */
export async function ofrecerTutorial() {
  if (game.settings.get(MODULE_ID, SETTING_TUTORIAL)) return;
  await game.settings.set(MODULE_ID, SETTING_TUTORIAL, true);
  const quiere = await foundry.applications.api.DialogV2.confirm({
    window: { title: "OLATTACK.Tour.OfferTitle", icon: "fa-solid fa-graduation-cap" },
    content: `<p>${game.i18n.localize("OLATTACK.Tour.OfferText")}</p>`,
    yes: { label: "OLATTACK.Tour.Start", icon: "fa-solid fa-graduation-cap" },
    no: { label: "OLATTACK.Tour.Later" },
    rejectClose: false
  });
  if (quiere) empezarTutorial();
}
