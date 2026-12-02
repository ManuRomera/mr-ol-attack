/**
 * Gestor de fichas vinculadas para el máster (macro «OL Vincular fichas»): elige dos actores
 * cualesquiera del mundo (PJ o PNJ) y vincúlalos, o quita los vínculos que ya hay.
 */
import { olDialog, olConfirm } from "./dialogs.js";
import { fichaVinculada, vincular, desvincular, copiarEstado } from "../lib/vinculo.js";

const t = (k, d) => game.i18n.format(k, d ?? {});
const esc = (s) => foundry.utils.escapeHTML(String(s ?? ""));

function opciones() {
  const opcion = (a) => `<option value="${a.id}">${esc(a.name)}</option>`;
  const grupo = (lista, etiqueta) => (lista.length ? `<optgroup label="${esc(etiqueta)}">${lista.map(opcion).join("")}</optgroup>` : "");
  const orden = (a, b) => a.name.localeCompare(b.name, game.i18n.lang);
  const de = (fn) => game.actors.filter(fn).sort(orden);
  return grupo(de((a) => a.type === "character"), t("OLATTACK.Scene.PC"))
    + grupo(de((a) => a.type === "npc"), t("OLATTACK.Scene.NPC"))
    + grupo(de((a) => !["character", "npc"].includes(a.type)), "…");
}

function vinculosActuales() {
  const vistos = new Set();
  const pares = [];
  for (const a of game.actors) {
    const b = fichaVinculada(a);
    if (!b || vistos.has(a.id)) continue;
    vistos.add(a.id); vistos.add(b.id);
    pares.push([a, b]);
  }
  return pares;
}

export async function abrirGestorVinculos() {
  if (!game.user?.isGM) return ui.notifications.warn(t("OLATTACK.LinkGM.OnlyGM"));
  const pares = vinculosActuales();
  const filas = pares.length
    ? pares.map(([a, b]) => `<li class="ol-vinc-par"><span>${esc(a.name)} <i class="fa-solid fa-link" inert></i> ${esc(b.name)}</span>
        <button type="button" class="ol-btn-sm danger" data-quitar="${a.id}"><i class="fa-solid fa-link-slash" inert></i> ${t("OLATTACK.LinkGM.Unlink")}</button></li>`).join("")
    : `<li class="ol-empty">${t("OLATTACK.LinkGM.None")}</li>`;
  const opts = opciones();
  const content = `
    <p class="ol-nota">${t("OLATTACK.LinkGM.Intro")}</p>
    <label class="ol-campo"><span>${t("OLATTACK.LinkGM.First")}</span><select name="a">${opts}</select></label>
    <label class="ol-campo"><span>${t("OLATTACK.LinkGM.Second")}</span><select name="b">${opts}</select></label>
    <h4 class="ol-vinc-titulo">${t("OLATTACK.LinkGM.Current")}</h4>
    <ul class="ol-vinc-lista">${filas}</ul>`;

  const r = await olDialog({
    title: "OLATTACK.LinkGM.Title", icon: "fa-solid fa-link", width: 460, content,
    buttons: [
      { action: "link", label: t("OLATTACK.LinkGM.Link"), icon: "fa-solid fa-link", default: true,
        callback: (_ev, button) => ({ a: button.form.elements.a.value, b: button.form.elements.b.value }) },
      { action: "cancel", label: t("OLATTACK.Close"), icon: "fa-solid fa-xmark", callback: () => null }
    ],
    render: (_ev, dialog) => {
      const sel = dialog.element.querySelectorAll("select");
      if (sel[1]?.options.length > 1) sel[1].selectedIndex = 1;
      dialog.element.querySelectorAll("[data-quitar]").forEach((btn) => btn.addEventListener("click", async () => {
        await desvincular(game.actors.get(btn.dataset.quitar));
        ui.notifications.info(t("OLATTACK.Link.Removed"));
        btn.closest("li")?.remove();
      }));
    }
  });
  if (!r?.a || !r?.b) return;
  if (r.a === r.b) return ui.notifications.warn(t("OLATTACK.LinkGM.Same"));
  const a = game.actors.get(r.a), b = game.actors.get(r.b);
  await vincular(a, b);
  if (await olConfirm({ title: t("OLATTACK.Link.Title"), content: t("OLATTACK.Link.CopyAsk", { from: esc(a.name), to: esc(b.name) }) })) await copiarEstado(a, b);
  ui.notifications.info(t("OLATTACK.Link.Done", { a: a.name, b: b.name }));
}
