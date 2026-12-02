import { i18n } from "../shared/i18n.js";
import { FLAG_SHEET_OFF } from "../shared/constants.js";
import { leerFlag, escribirFlag, borrarFlag } from "../lib/flags.js";
import { shouldShowSheetButtonsForCurrentSystem, shouldShowTokenHudForCurrentSystem } from "../shared/system-data.js";

/** ¿Tira esta ficha con OL Attack? Encendido salvo que su dueño lo haya apagado. */
export const olActivoEn = (actor) => !leerFlag(actor, FLAG_SHEET_OFF);

function boton(clase, icono = "fa-toggle-on") {
  const b = document.createElement("button");
  b.type = "button";
  // Las clases de icono van en el propio botón, como en el resto de controles de la cabecera.
  b.className = `header-control icon fa-solid ${icono} ${clase}`;
  return b;
}

/**
 * Puntos de entrada de OL Attack:
 *  - en la cabecera de las hojas de actor (ApplicationV2, como las de dnd5e 5.x), junto a los
 *    demás controles: el interruptor de OL en esa ficha y el botón de ajustes;
 *  - un botón en el HUD del token.
 * Los hooks de cabecera de hojas V1 y `html.find` en el HUD ya no funcionan en Foundry 13.
 */
export function registerSheetButtons() {
  Hooks.on("renderApplicationV2", (app, element) => {
    if (app.document?.documentName !== "Actor" || !app.hasFrame) return;
    if (!shouldShowSheetButtonsForCurrentSystem()) return;
    const cab = element.querySelector(".window-header");
    if (!cab || cab.querySelector(".ol-attack-toggle")) return;
    const actor = app.document;
    const ancla = cab.querySelector('[data-action="toggleControls"]') ?? cab.querySelector('[data-action="close"]');
    const poner = (b) => { if (ancla) ancla.before(b); else cab.append(b); };

    // Interruptor: encendido, los ataques de la ficha abren el panel rápido; apagado, dnd5e normal.
    if (actor.isOwner) {
      const sw = boton("ol-attack-toggle");
      const pintar = () => {
        const on = olActivoEn(actor);
        sw.classList.toggle("fa-toggle-on", on);
        sw.classList.toggle("fa-toggle-off", !on);
        sw.classList.toggle("is-off", !on);
        sw.setAttribute("aria-pressed", String(on));
        const txt = i18n(on ? "OLATTACK.Sheet.On" : "OLATTACK.Sheet.Off");
        sw.dataset.tooltip = txt;
        sw.setAttribute("aria-label", txt);
      };
      pintar();
      sw.addEventListener("click", async (ev) => {
        ev.stopPropagation();
        await (olActivoEn(actor) ? escribirFlag(actor, FLAG_SHEET_OFF, true) : borrarFlag(actor, FLAG_SHEET_OFF));
        pintar();
      });
      poner(sw);
    }

    // Ajustes de OL Attack de esta ficha (la ventana de siempre).
    const aj = boton("ol-attack-open", "fa-sliders");
    aj.dataset.tooltip = i18n("OLATTACK.Sheet.Settings");
    aj.setAttribute("aria-label", i18n("OLATTACK.Sheet.Settings"));
    aj.addEventListener("click", (ev) => { ev.stopPropagation(); game.olAttack?.open({ actor }); });
    poner(aj);
  });

  Hooks.on("renderTokenHUD", (hud, element) => {
    if (!shouldShowTokenHudForCurrentSystem()) return;
    const izquierda = element.querySelector(".col.left");
    if (!izquierda || izquierda.querySelector(".ol-attack-hud")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "control-icon ol-attack-hud";
    b.dataset.tooltip = i18n("OLATTACK.Sheet.Settings");
    b.setAttribute("aria-label", i18n("OLATTACK.Sheet.Settings"));
    b.innerHTML = '<i class="fa-solid fa-sliders" inert></i>';
    b.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const token = hud.object;
      game.olAttack?.open({ token, actor: token?.actor });
    });
    izquierda.append(b);
  });
}
