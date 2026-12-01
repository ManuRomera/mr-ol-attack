/**
 * Fichas vinculadas: dos actores que son la misma persona (p. ej. dos personalidades) comparten
 * espacios de conjuro y objetos físicos. Lo que se gasta o recupera en una se refleja en la otra.
 *
 * - Espacios: se refleja el CAMBIO (no el valor), por nivel. Gastar un espacio de nivel 2 gasta
 *   uno de nivel 2 en la otra ficha (el de pacto si es su nivel). Sin pasar de 0 ni del máximo.
 * - Objetos físicos (consumibles, munición, armas, equipo, botín, herramientas, contenedores) con
 *   el mismo nombre y tipo: se refleja el cambio de cantidad y de usos. Si una ficha borra el
 *   objeto (p. ej. se acabó la poción), en la otra queda a 0, no se borra.
 * - Rasgos y conjuros son de cada ficha y no se tocan. Los descansos también se reflejan.
 *
 * Vínculo: flag `vinculo = { actorId }` en las dos fichas. Lo aplica quien hace el cambio, y
 * necesita ser propietario de las dos.
 */
import { leerFlag, escribirFlag, borrarFlag } from "./flags.js";

const FLAG = "vinculo";
const OPCION = "olVinculo";
const TIPOS_FISICOS = new Set(["consumable", "weapon", "equipment", "loot", "tool", "container"]);

export function fichaVinculada(actor) {
  const id = leerFlag(actor, FLAG)?.actorId;
  return id ? game.actors.get(id) ?? null : null;
}

export async function vincular(a, b) {
  for (const [actor, nueva] of [[a, b], [b, a]]) {
    const previa = fichaVinculada(actor);
    if (previa && previa.id !== nueva.id) await desvincular(actor);
  }
  await escribirFlag(a, FLAG, { actorId: b.id });
  await escribirFlag(b, FLAG, { actorId: a.id });
}

export async function desvincular(actor) {
  const otra = fichaVinculada(actor);
  await borrarFlag(actor, FLAG);
  if (otra && leerFlag(otra, FLAG)?.actorId === actor.id) await borrarFlag(otra, FLAG);
}

function nivelDe(actor, key) {
  if (key === "pact") return Number(actor.system.spells?.pact?.level) || 0;
  const m = /^spell(\d)$/.exec(key);
  return m ? Number(m[1]) : 0;
}

function claveDeNivel(actor, nivel) {
  const sp = actor.system.spells || {};
  if (Number(sp[`spell${nivel}`]?.max) > 0) return `spell${nivel}`;
  if (Number(sp.pact?.max) > 0 && Number(sp.pact.level) === nivel) return "pact";
  return null;
}

const gemelo = (actor, item) => (TIPOS_FISICOS.has(item?.type)
  ? actor.items.find((i) => i.type === item.type && i.name === item.name) ?? null
  : null);

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

let avisado = false;
function puedeEscribir(otra) {
  if (otra?.isOwner) return true;
  if (!avisado) ui.notifications.warn(game.i18n.format("OLATTACK.Link.NoPermission", { name: otra?.name ?? "?" }));
  avisado = true;
  return false;
}

/** Cambio de espacios por nivel → actualización de la otra ficha. */
function espaciosReflejados(origen, destino, deltas) {
  const update = {};
  for (const [key, d] of Object.entries(deltas)) {
    const k2 = claveDeNivel(destino, nivelDe(origen, key));
    if (!k2) continue;
    const s = destino.system.spells[k2];
    update[`system.spells.${k2}.value`] = clamp((Number(s.value) || 0) + d, 0, Number(s.max) || 0);
  }
  return update;
}

function objetoReflejado(item, d) {
  const update = {};
  if (d.quantity) update["system.quantity"] = Math.max(0, (Number(item.system.quantity) || 0) + d.quantity);
  const max = Number(item.system.uses?.max) || 0;
  if (d.spent && max > 0) update["system.uses.spent"] = clamp((Number(item.system.uses?.spent) || 0) + d.spent, 0, max);
  return update;
}

/** Copia el estado de una ficha a la otra (al vincularlas). */
export async function copiarEstado(origen, destino) {
  const sp = origen.system.spells || {};
  const update = {};
  for (const key of Object.keys(sp)) {
    if (!(Number(sp[key]?.max) > 0)) continue;
    const k2 = claveDeNivel(destino, nivelDe(origen, key));
    if (k2) update[`system.spells.${k2}.value`] = clamp(Number(sp[key].value) || 0, 0, Number(destino.system.spells[k2].max) || 0);
  }
  if (Object.keys(update).length) await destino.update(update, { [OPCION]: true });
  const items = [];
  for (const item of origen.items) {
    const otro = gemelo(destino, item);
    if (!otro) continue;
    const cambio = { _id: otro.id, "system.quantity": Number(item.system.quantity) || 0 };
    const max = Number(otro.system.uses?.max) || 0;
    if (max > 0) cambio["system.uses.spent"] = clamp(Number(item.system.uses?.spent) || 0, 0, max);
    items.push(cambio);
  }
  if (items.length) await destino.updateEmbeddedDocuments("Item", items, { [OPCION]: true });
}

export function registrarVinculo() {
  // Espacios de conjuro: se apunta la diferencia antes de guardar y se aplica después.
  Hooks.on("preUpdateActor", (actor, changes, options) => {
    if (options[OPCION] || !fichaVinculada(actor)) return;
    const sp = changes?.system?.spells;
    if (!sp) return;
    const deltas = {};
    for (const [key, v] of Object.entries(sp)) {
      // Solo niveles con espacios reales: un resto con máximo 0 (p. ej. al descansar) no es un gasto.
      if (v?.value === undefined || !(Number(actor.system.spells?.[key]?.max) > 0)) continue;
      const d = Number(v.value) - (Number(actor.system.spells?.[key]?.value) || 0);
      if (d) deltas[key] = d;
    }
    if (Object.keys(deltas).length) options.olDeltasEspacios = deltas;
  });
  Hooks.on("updateActor", async (actor, _changes, options, userId) => {
    if (userId !== game.user.id || !options.olDeltasEspacios) return;
    const otra = fichaVinculada(actor);
    if (!otra || !puedeEscribir(otra)) return;
    const update = espaciosReflejados(actor, otra, options.olDeltasEspacios);
    if (Object.keys(update).length) await otra.update(update, { [OPCION]: true });
  });

  // Objetos físicos: cantidad y usos.
  Hooks.on("preUpdateItem", (item, changes, options) => {
    const actor = item.parent;
    if (options[OPCION] || !(actor instanceof Actor) || !TIPOS_FISICOS.has(item.type) || !fichaVinculada(actor)) return;
    const d = {};
    const q = foundry.utils.getProperty(changes, "system.quantity");
    if (q !== undefined) d.quantity = Number(q) - (Number(item.system.quantity) || 0);
    const spent = foundry.utils.getProperty(changes, "system.uses.spent");
    const value = foundry.utils.getProperty(changes, "system.uses.value");
    if (spent !== undefined) d.spent = Number(spent) - (Number(item.system.uses?.spent) || 0);
    else if (value !== undefined) d.spent = -(Number(value) - (Number(item.system.uses?.value) || 0));
    if (d.quantity || d.spent) options.olDeltasObjeto = { ...(options.olDeltasObjeto || {}), [item.id]: d };
  });
  Hooks.on("updateItem", async (item, _changes, options, userId) => {
    const d = options.olDeltasObjeto?.[item.id];
    if (userId !== game.user.id || !d) return;
    const otra = fichaVinculada(item.parent);
    const otro = otra ? gemelo(otra, item) : null;
    if (!otro || !puedeEscribir(otra)) return;
    const update = objetoReflejado(otro, d);
    if (Object.keys(update).length) await otro.update(update, { [OPCION]: true });
  });

  // Objeto borrado (se gastó el último): en la otra ficha queda a 0, no se borra.
  Hooks.on("deleteItem", async (item, options, userId) => {
    const actor = item.parent;
    if (options[OPCION] || userId !== game.user.id || !(actor instanceof Actor)) return;
    const otra = fichaVinculada(actor);
    const otro = otra ? gemelo(otra, item) : null;
    if (!otro || !puedeEscribir(otra)) return;
    await otro.update({ "system.quantity": 0 }, { [OPCION]: true });
  });
}
