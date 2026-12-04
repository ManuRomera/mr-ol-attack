/**
 * Economía de acciones de D&D5e durante el combate: Acción, Acción adicional, Reacción y
 * movimiento, más el último resultado de OL Attack de cada combatiente.
 *
 * Vive en un flag del combatiente: `flags.ol-attack.acciones = { action, bonus, reaction, move, ultimo }`
 * (true = gastada; `move` en las unidades de la escena; `ultimo = { name, total, kind }`).
 * Los jugadores pueden escribir flags de sus combatientes, así que no hace falta pasar por el GM.
 * Todo se repone al empezar el turno de ese combatiente (lo hace el GM activo).
 */
import { MODULE_ID, FLAG_TEMERARIO, FLAG_ESTUDIADOS } from "../shared/constants.js";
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

async function escribir(combatant, cambios) {
  if (!combatant?.isOwner) return;
  await combatant.setFlag(MODULE_ID, FLAG, { ...leerAcciones(combatant), ...cambios });
}

/** Marcar o desmarcar a mano (monitor). */
export async function alternarAccion(combatant, tipo) {
  if (!TIPOS_ACCION.includes(tipo)) return;
  await escribir(combatant, { [tipo]: !leerAcciones(combatant)[tipo] });
}

export async function reponerMovimiento(combatant) {
  await escribir(combatant, { move: 0 });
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
  const tipo = isOffhand ? "bonus" : tipoDeActivacion(item);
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

export function registrarAcciones() {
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
    // Impacto automático: el Ataque temerario dura hasta el inicio de su siguiente turno.
    if (c?.actor && leerFlag(c.actor, FLAG_TEMERARIO)) await borrarFlag(c.actor, FLAG_TEMERARIO);
    if (c?.getFlag(MODULE_ID, FLAG)) {
      const { ultimo } = leerAcciones(c);
      await c.setFlag(MODULE_ID, FLAG, { action: false, bonus: false, reaction: false, move: 0, ultimo });
    }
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
