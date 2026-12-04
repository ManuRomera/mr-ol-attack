import { MODULE_ID, SOCKET_NS, MODULO_ORIGEN } from "./shared/constants.js";

import { loadTemplates } from "./shared/compat.js";
import { registerSettings, importarAjustesDeOlAttack } from "./shared/settings.js";
import { registrarAccesibilidad } from "./lib/accesibilidad.js";
import { registrarRetratos } from "./lib/retrato.js";
import { registerSocket } from "./socket/socket.js";
import { registerSheetButtons } from "./ui/sheet-buttons.js";
import { registrarRutaFicha } from "./ui/panel-rapido.js";
import { registrarAreas } from "./lib/areas.js";
import { registrarAcciones } from "./lib/acciones.js";
import { registrarVinculo } from "./lib/vinculo.js";
import { registerChatHandlers } from "./chat/chat-handlers.js";
import { registerDamageLedger } from "./lib/damage-ledger.js";
import { installHotbarMacros } from "./lib/hotbar-macros.js";
import { OLAttackAPI } from "./api.js";
import { registrarTutorial, ofrecerTutorial, SETTING_TUTORIAL } from "./ui/tutorial.js";

/** Con OL Attack activo a la vez, todo se haría dos veces: este módulo no arranca y avisa. */
const conflicto = () => !!game.modules.get(MODULO_ORIGEN)?.active;

Hooks.once("init", () => {
  if (conflicto()) return;
  registerSettings();
  game.settings.register(MODULE_ID, SETTING_TUTORIAL, { scope: "client", config: false, type: Boolean, default: false });
  registrarAccesibilidad();
  loadTemplates([
    `modules/${MODULE_ID}/templates/ol-attack-app.hbs`,
    `modules/${MODULE_ID}/templates/panel-rapido.hbs`,
    `modules/${MODULE_ID}/templates/scene-tracker-app.hbs`,
    `modules/${MODULE_ID}/templates/scene-tracker-player-app.hbs`,
    `modules/${MODULE_ID}/templates/partials/scene-card.hbs`
  ]);
  // Exponer API
  game.olAttack = new OLAttackAPI();
  game.modules.get(MODULE_ID).api = game.olAttack;
});

Hooks.once("ready", async () => {
  if (conflicto()) {
    if (game.user?.isGM) ui.notifications.error(game.i18n.localize("OLATTACK.Conflict"), { permanent: true });
    return;
  }
  registerSocket();
  registerDamageLedger();
  registerChatHandlers();
  registerSheetButtons();
  registrarRutaFicha();
  registrarAreas();
  registrarAcciones();
  registrarVinculo();
  registrarRetratos();
  installHotbarMacros();
  importarAjustesDeOlAttack();

  if (game.user?.isGM) registrarMonitorAutomatico();

  await registrarTutorial();
  setTimeout(ofrecerTutorial, 2500);

  if (!game.user?.isGM) {
    const recibir = () => {
      try {
        game.olAttack?.receivePlayerSceneState?.(game.settings.get(MODULE_ID, "playerScenePublicState") || {});
      } catch (_) {}
    };
    recibir();
    Hooks.on("updateSetting", (setting) => {
      if (String(setting?.key || "") === `${MODULE_ID}.playerScenePublicState`) recibir();
    });
  }

  console.log(`[${MODULE_ID}] Ready. Socket: ${SOCKET_NS}`);
});

/**
 * El monitor de combate se abre solo (máster) al empezar un encuentro en esta escena, y al entrar
 * si ya hay uno en marcha; los jugadores lo reciben del máster. Al terminar vuelve a «General».
 */
function registrarMonitorAutomatico() {
  const enEscena = (combat) => {
    const s = combat?.scene?.id ?? combat?._source?.scene;
    return s ? s === canvas?.scene?.id : combat?.combatants?.some((c) => c.sceneId === canvas?.scene?.id);
  };
  const abrir = () => game.olAttack?.openSceneTracker?.({ displayMode: "combat" });
  Hooks.on("combatStart", (combat) => { if (enEscena(combat)) abrir(); });
  if (game.combats?.some((c) => c.started && enEscena(c))) abrir();
}
