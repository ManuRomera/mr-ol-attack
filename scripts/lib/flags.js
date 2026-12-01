/**
 * Acceso a flags del módulo.
 *
 * MR- OL Attack escribe bajo `flags.mr-ol-attack`. Para no perder nada al pasar desde OL Attack,
 * si un dato aún no existe aquí se lee el de OL Attack (`flags.ol-attack`) y, por último, el del
 * ámbito genérico `world` de las versiones 0.1.x. Los datos de OL Attack NUNCA se modifican: así
 * se puede volver al módulo original y encontrarlo tal como estaba.
 */
import { FLAG_SCOPE, FLAG_SCOPE_LEGACY, FLAG_KEY, FLAG_CARD, MODULO_ORIGEN } from "../shared/constants.js";

const leerCrudo = (doc, scope, key) => {
  try { return doc?.getFlag?.(scope, key); } catch { return undefined; }
};
// El módulo de origen puede no estar activo: getFlag no admitiría su ámbito, se lee a mano.
const leerOrigen = (doc, key) => doc?.flags?.[MODULO_ORIGEN]?.[key];

/** Lee un flag del módulo; si no existe, el de OL Attack y, si tampoco, el del ámbito antiguo. */
export function leerFlag(doc, key) {
  const propio = leerCrudo(doc, FLAG_SCOPE, key);
  if (propio !== undefined) return propio;
  const origen = leerOrigen(doc, key);
  return origen !== undefined ? origen : leerCrudo(doc, FLAG_SCOPE_LEGACY, key);
}

export const escribirFlag = (doc, key, value) => doc.setFlag(FLAG_SCOPE, key, value);

/**
 * Borra un flag del módulo. Si OL Attack (o el ámbito antiguo) tiene un valor para esa clave, se
 * tapa con `null` en vez de borrarlo allí, para no tocar los datos del módulo original.
 */
export async function borrarFlag(doc, key) {
  const hayRespaldo = leerOrigen(doc, key) !== undefined || leerCrudo(doc, FLAG_SCOPE_LEGACY, key) !== undefined;
  if (hayRespaldo) return doc.setFlag(FLAG_SCOPE, key, null);
  if (leerCrudo(doc, FLAG_SCOPE, key) !== undefined) await doc.unsetFlag(FLAG_SCOPE, key);
}

/** Datos de la tarjeta de chat de un mensaje (también las creadas por OL Attack). */
export function datosTarjeta(message) {
  return leerCrudo(message, FLAG_SCOPE, FLAG_CARD) ?? message?.flags?.[MODULO_ORIGEN]?.[FLAG_CARD]
    ?? leerCrudo(message, FLAG_SCOPE_LEGACY, FLAG_KEY) ?? {};
}

export const guardarTarjeta = (message, data) => message.setFlag(FLAG_SCOPE, FLAG_CARD, data);

/** Estructura de flags para ChatMessage.create(). */
export const flagsTarjeta = (data) => ({ [FLAG_SCOPE]: { [FLAG_CARD]: data } });
