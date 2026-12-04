/**
 * Áreas de conjuros y rasgos (Bola de fuego, Ola atronadora…): dnd5e las dibuja, pero no marca a
 * quién queda dentro. Aquí: colocar el área desde el panel y, al soltarla, marcar como objetivos
 * los tokens que quedan dentro, para que la tarjeta pida las salvaciones y aplique el daño.
 */

/** Primera actividad del objeto con área (cono, esfera, cubo, línea…). */
export function actividadConArea(item) {
  const acts = item?.system?.activities;
  const lista = acts?.contents ?? (Array.isArray(acts) ? acts : Array.from(acts?.values?.() ?? []));
  return lista.find((a) => CONFIG.DND5E?.areaTargetTypes?.[a?.target?.template?.type]?.template) ?? null;
}

/** Dibuja el área con la herramienta de dnd5e; devuelve las plantillas colocadas (vacío si se cancela). */
export async function colocarArea(item) {
  const act = actividadConArea(item);
  const AT = globalThis.dnd5e?.canvas?.AbilityTemplate;
  if (!act || !AT) return [];
  const hechas = [];
  for (const plantilla of AT.fromActivity(act) ?? []) {
    const r = await plantilla.drawPreview();
    if (r) hechas.push(...[r].flat());
  }
  return hechas;
}

/** Tokens visibles cuyo centro queda dentro del área. */
// ponytail: solo el centro del token; con criaturas grandes al borde del área, marcar a mano.
export function tokensEnArea(doc) {
  const forma = doc?.object?.shape;
  if (!forma || !canvas?.tokens) return [];
  return canvas.tokens.placeables.filter((t) => t.visible && t.actor
    && forma.contains(t.center.x - doc.x, t.center.y - doc.y));
}

/** Al soltar un área de dnd5e (quien la coloca), marca como objetivos los tokens de dentro. */
export function registrarAreas() {
  Hooks.on("createMeasuredTemplate", (doc, _opts, userId) => {
    if (userId !== game.user.id || !doc.flags?.dnd5e) return;
    // El objeto del lienzo se dibuja justo después de crear el documento.
    setTimeout(() => {
      const dentro = tokensEnArea(doc);
      canvas.tokens.setTargets(dentro.map((t) => t.id), { mode: "replace" });
      ui.notifications.info(game.i18n.format("OLATTACK.Area.Targeted", { n: dentro.length }));
    }, 100);
  });
}
