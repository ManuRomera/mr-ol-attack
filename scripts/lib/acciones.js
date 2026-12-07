/**
 * Economía de acciones de D&D5e durante el combate: Acción, Acción adicional, Reacción y
 * movimiento, más el último resultado de OL Attack de cada combatiente.
 *
 * Vive en un flag del combatiente: `flags.ol-attack.acciones = { action, bonus, reaction, move, ultimo }`
 * (true = gastada; `move` en las unidades de la escena; `ultimo = { name, total, kind }`).
 * Los jugadores pueden escribir flags de sus combatientes, así que no hace falta pasar por el GM.
 * Todo se repone al empezar el turno de ese combatiente (lo hace el GM activo).
 */
import { MODULE_ID, FLAG_TEMERARIO, FLAG_ESTUDIADOS, FLAG_PREPARADO, FLAG_RAGE_ACTIVE, FLAG_MAESTRIA, FLAG_HENDIR, FLAG_OFFHAND_WEAPON } from "../shared/constants.js";
import { maestriaDe, quitarRalentizar } from "../chat/reacciones.js";
import { fichaVinculada } from "./vinculo.js";
import { leerFlag, borrarFlag, escribirFlag } from "./flags.js";

const FLAG = "acciones";
export const TIPOS_ACCION = ["action", "bonus", "reaction"];

/**
 * Combates empezados, el activo primero. No basta `game.combat`: es el combate que se está
 * viendo, y puede ser otro (p. ej. uno antiguo sin escena).
 */
export function combatesEnCurso() {
  return (game.combats?.contents ?? []).filter((c) => c.started).sort((a, b) => Number(b.active) - Number(a.active));
}

/** Combatiente de un combate en curso por su id. */
export function combatientePorId(id) {
  for (const combat of combatesEnCurso()) {
    const c = combat.combatants.get(id);
    if (c) return c;
  }
  return null;
}

/** Combatiente de un combate en curso para este actor (o token), o null. */
export function combatienteDe(actor, token = null) {
  if (!actor) return null;
  const tokenId = token?.document?.id ?? token?.id ?? null;
  const combates = combatesEnCurso();
  if (tokenId) {
    for (const combat of combates) {
      const porToken = combat.combatants.find((c) => c.tokenId === tokenId);
      if (porToken) return porToken;
    }
  }
  for (const combat of combates) {
    const porActor = combat.combatants.find((c) => c.actor && (c.actor === actor || c.actor.uuid === actor.uuid));
    if (porActor) return porActor;
  }
  return null;
}

export function leerAcciones(combatant) {
  const f = combatant?.getFlag?.(MODULE_ID, FLAG) || {};
  return { action: !!f.action, bonus: !!f.bonus, reaction: !!f.reaction, move: Number(f.move) || 0, ultimo: f.ultimo || null };
}

/** Combatiente de la ficha vinculada (la otra personalidad) en el mismo combate. */
export function combatienteGemelo(combatant) {
  const otra = fichaVinculada(combatant?.actor);
  return otra ? combatant.combat?.combatants.find((c) => c.actor?.id === otra.id) ?? null : null;
}

async function escribir(combatant, cambios) {
  if (!combatant?.isOwner) return;
  await combatant.setFlag(MODULE_ID, FLAG, { ...leerAcciones(combatant), ...cambios });
  // Fichas vinculadas: son la misma persona, así que comparten acciones y movimiento.
  const gemelo = combatienteGemelo(combatant);
  if (gemelo?.isOwner) await gemelo.setFlag(MODULE_ID, FLAG, { ...leerAcciones(gemelo), ...cambios, ultimo: leerAcciones(gemelo).ultimo });
}

/** Marcar o desmarcar a mano (monitor). */
export async function alternarAccion(combatant, tipo) {
  if (!TIPOS_ACCION.includes(tipo)) return;
  await escribir(combatant, { [tipo]: !leerAcciones(combatant)[tipo] });
}

/**
 * Gasta una acción (action, bonus o reaction) del actor si está en combate. Si ya estaba gastada
 * pregunta antes (p. ej. Furia con la adicional ya usada). Devuelve false si se cancela.
 */
export async function gastarAccion(actor, tipo, { token = null, preguntar = true } = {}) {
  if (!TIPOS_ACCION.includes(tipo)) return true;
  const combatant = combatienteDe(actor, token);
  if (!combatant) return true;
  if (leerAcciones(combatant)[tipo] && preguntar && !(await confirmarRepetida(actor, tipo))) return false;
  await escribir(combatant, { [tipo]: true });
  return true;
}

/** ¿Ya gastó esa acción este turno? Pregunta si seguir igualmente. */
export async function confirmarRepetida(actor, tipo) {
  return !!(await foundry.applications.api.DialogV2.confirm({
    window: { title: "OLATTACK.Eco.AlreadyTitle", icon: "fa-solid fa-hourglass-end" },
    content: `<p>${game.i18n.format("OLATTACK.Eco.Already", { name: actor?.name ?? "", tipo: game.i18n.localize(`OLATTACK.Eco.${tipo}`) })}</p>`,
    rejectClose: false
  }));
}

/** Antes de tirar: si la acción de este objeto ya se gastó, pregunta. Atacar con armas no (Ataque extra). */
export async function puedeUsar(actor, item, { token = null, isOffhand = false } = {}) {
  const combatant = combatienteDe(actor, token);
  if (!combatant) return true;
  const tipo = isOffhand ? tipoManoDebil(actor) : tipoDeActivacion(item);
  if (!tipo || !leerAcciones(combatant)[tipo]) return true;
  if (tipo === "action" && item?.type === "weapon") return true;
  return confirmarRepetida(actor, tipo);
}

export async function reponerMovimiento(combatant) {
  await escribir(combatant, { move: 0 });
}

/** Ataque con la mano débil: adicional, salvo que esa arma tenga la maestría Mella (va dentro de Atacar). */
function tipoManoDebil(actor) {
  const arma = actor?.items?.get(leerFlag(actor, FLAG_OFFHAND_WEAPON));
  return maestriaDe(actor, arma) === "nick" ? null : "bonus";
}

/** Tipo de acción de un objeto según sus actividades de dnd5e (acción, adicional o reacción). */
export function tipoDeActivacion(item) {
  const acts = item?.system?.activities;
  const lista = acts ? Array.from(acts.values?.() ?? acts) : [];
  for (const a of lista) {
    const tipo = a?.activation?.type;
    if (TIPOS_ACCION.includes(tipo)) return tipo;
  }
  const antiguo = item?.system?.activation?.type;
  return TIPOS_ACCION.includes(antiguo) ? antiguo : null;
}

/**
 * Tras una tirada de OL Attack: gasta la acción que corresponde y guarda el último resultado.
 * Se llama al final de la tirada, así que cancelar no cuesta nada.
 */
export async function registrarUso({ actor, token = null, item = null, isOffhand = false, resultado = null }) {
  const combatant = combatienteDe(actor, token);
  if (!combatant) return;
  const tipo = isOffhand ? tipoManoDebil(actor) : tipoDeActivacion(item);
  const cambios = {};
  if (tipo) cambios[tipo] = true;
  if (resultado && Number.isFinite(Number(resultado.total))) {
    cambios.ultimo = { name: isOffhand ? "Mano débil" : (item?.name || ""), total: Number(resultado.total), kind: String(resultado.cardKind || "") };
  }
  if (Object.keys(cambios).length) await escribir(combatant, cambios);
}

export function movimientoMaximo(actor) {
  const m = actor?.system?.attributes?.movement || {};
  return Math.max(Number(m.walk) || 0, Number(m.fly) || 0, Number(m.swim) || 0, Number(m.climb) || 0, Number(m.burrow) || 0);
}

/** Al acabar el combate no queda nada de él: Temerario, Furia, estudiados, maestrías y rasgos preparados. */
export async function limpiarFinDeCombate(combat) {
  await quitarRalentizar(combat);
  for (const c of combat?.combatants ?? []) {
    const actor = c.actor;
    if (!actor) continue;
    for (const f of [FLAG_TEMERARIO, FLAG_ESTUDIADOS, FLAG_PREPARADO, FLAG_MAESTRIA, FLAG_HENDIR]) if (leerFlag(actor, f)) await borrarFlag(actor, f);
    if (leerFlag(actor, FLAG_RAGE_ACTIVE) === true) {
      await escribirFlag(actor, FLAG_RAGE_ACTIVE, false);
      ui.notifications.info(game.i18n.format("OLATTACK.Eco.RageEnds", { name: actor.name }));
    }
  }
}

/** Deja en la flag de maestrías solo las que cumplen `quedan`. */
async function filtrarMaestrias(actor, quedan) {
  const m = leerFlag(actor, FLAG_MAESTRIA);
  if (!m) return;
  const resto = Object.fromEntries(Object.entries(m).filter(([, v]) => v && quedan(v)));
  if (Object.keys(resto).length === Object.keys(m).length) return;
  await borrarFlag(actor, FLAG_MAESTRIA);
  if (Object.keys(resto).length) await escribirFlag(actor, FLAG_MAESTRIA, resto);
}

export function registrarAcciones() {
  Hooks.on("deleteCombat", (combat) => { if (game.user.isActiveGM) limpiarFinDeCombate(combat); });

  // Lo que se usa por el camino de dnd5e (Mayús, invocaciones, pruebas…) también gasta su acción.
  Hooks.on("dnd5e.postUseActivity", (activity) => {
    const actor = activity?.item?.actor;
    const tipo = activity?.activation?.type;
    if (!actor?.isOwner || !TIPOS_ACCION.includes(tipo)) return;
    const combatant = combatienteDe(actor);
    if (combatant) escribir(combatant, { [tipo]: true });
  });

  // Al empezar el turno de alguien, sus acciones y su movimiento vuelven a estar disponibles.
  Hooks.on("combatTurnChange", async (combat, previo, actual) => {
    if (!game.user.isActiveGM) return;
    // Ataques estudiados: la ventaja dura hasta el final de su siguiente turno.
    const fin = combat.combatants.get(previo?.combatantId)?.actor;
    const estudiados = fin ? leerFlag(fin, FLAG_ESTUDIADOS) : null;
    if (estudiados) {
      // Hecho en su propio turno: sigue hasta el final del siguiente. Hecho fuera de su turno: se acaba ya.
      const quedan = Object.fromEntries(Object.entries(estudiados).filter(([, v]) => v?.propio && Number(v.ronda) >= Number(previo?.round)));
      await borrarFlag(fin, FLAG_ESTUDIADOS);
      if (Object.keys(quedan).length) await escribirFlag(fin, FLAG_ESTUDIADOS, quedan);
    }
    const c = combat.combatants.get(actual?.combatantId);
    // Impacto automático: el Ataque temerario dura hasta el inicio de su siguiente turno, y las
    // maestrías que da (Debilitar, Hostigar) hasta el final del siguiente o el inicio, igual.
    if (c?.actor && leerFlag(c.actor, FLAG_TEMERARIO)) await borrarFlag(c.actor, FLAG_TEMERARIO);
    // Debilitar y Ralentizar: hasta el inicio del siguiente turno del atacante.
    if (c?.actor) await filtrarMaestrias(c.actor, (m) => m.tipo !== "sap");
    if (c?.actor) await quitarRalentizar(combat, c.actor.id);
    // Hostigar: hasta el final del siguiente turno del atacante (lo puesto en una ronda anterior caduca ahora).
    if (fin) await filtrarMaestrias(fin, (m) => m.tipo !== "vex" || Number(m.ronda) >= Number(previo?.round));
    // Fichas vinculadas: un solo turno. Si le toca a la segunda, se pasa (la primera ya jugó).
    const gemelo = c ? combatienteGemelo(c) : null;
    if (gemelo && combat.turns.indexOf(gemelo) < combat.turns.indexOf(c)) return combat.nextTurn();
    // Se repone también en la ficha vinculada (escribir la copia).
    if (c) await escribir(c, { action: false, bonus: false, reaction: false, move: 0 });
  });

  // Movimiento: suma lo recorrido arrastrando el token (lo apunta quien lo mueve).
  Hooks.on("moveToken", async (doc, movement, _op, user) => {
    if (user?.id !== game.user.id) return;
    const c = combatesEnCurso().flatMap((cb) => cb.combatants.contents).find((cb) => cb.tokenId === doc.id && cb.sceneId === doc.parent?.id);
    // Solo lo que mueve un jugador (arrastrar o teclado); deshacer lo resta. Lo que coloca el GM
    // por código o al pegar no es movimiento del personaje.
    const metodo = String(movement?.method || "");
    if (!["dragging", "keyboard", "undo", ""].includes(metodo)) return;
    const d = (Number(movement?.passed?.distance) || 0) * (metodo === "undo" ? -1 : 1);
    if (!c || !d) return;
    await escribir(c, { move: Math.max(0, Math.round((leerAcciones(c).move + d) * 100) / 100) });
  });
}
