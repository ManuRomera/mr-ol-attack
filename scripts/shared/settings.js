import { MODULE_ID, SETTING_ACTION_PROFILE_REGISTRY, SETTING_SCENE_TRACKER_WINDOW_STATE, SETTING_DAMAGE_LEDGER_STATE, SETTING_PLAYER_SCENE_PUBLIC_STATE, SETTING_SYSTEM_ADAPTER_CONFIG, SETTING_AJUSTES_IMPORTADOS, SETTING_SHEET_ROUTE, SETTING_MONITOR_FANTASMA, SETTING_REGLAS_ATAQUE, MODULO_ORIGEN } from "./constants.js";
import { ActionProfileConfigApp } from "../ui/action-profile-config.js";
import { SystemAdapterConfigApp } from "../ui/system-adapter-config.js";
import { getDefaultSystemAdapterConfig } from "./system-data.js";

/**
 * La posición y el tamaño de las ventanas ya no se guardan como ajustes (escribían en la base de
 * datos a cada arrastre): viven en localStorage, ver lib/memoria.js. Los ajustes que quedan aquí
 * son datos reales del módulo.
 */
export function registerSettings() {
  game.settings.register(MODULE_ID, SETTING_ACTION_PROFILE_REGISTRY, {
    name: "OL Attack Action Profile Registry",
    scope: "world",
    config: false,
    type: Object,
    default: { profiles: {} }
  });

  game.settings.register(MODULE_ID, SETTING_AJUSTES_IMPORTADOS, {
    scope: "world",
    config: false,
    type: Boolean,
    default: false
  });

  // Monitor en combate casi transparente; cada pieza se vuelve opaca al pasar el cursor.
  game.settings.register(MODULE_ID, SETTING_REGLAS_ATAQUE, {
    name: "OLATTACK.Settings.Rules",
    hint: "OLATTACK.Settings.RulesHint",
    scope: "world",
    config: true,
    type: String,
    choices: { ol: "OLATTACK.Settings.RulesOl", impacto: "OLATTACK.Settings.RulesImpact" },
    default: "ol",
    requiresReload: true
  });

  game.settings.register(MODULE_ID, SETTING_MONITOR_FANTASMA, {
    name: "OLATTACK.Settings.Ghost",
    hint: "OLATTACK.Settings.GhostHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: false,
    onChange: () => {
      for (const app of foundry.applications.instances.values()) if (app.element?.classList.contains("ol-scene-tracker") && app.rendered) app.render();
    }
  });

  game.settings.register(MODULE_ID, SETTING_SHEET_ROUTE, {
    name: "OLATTACK.Settings.SheetRoute",
    hint: "OLATTACK.Settings.SheetRouteHint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true
  });

  game.settings.register(MODULE_ID, "installMacros", {
    name: "OLATTACK.Settings.InstallMacros",
    hint: "OLATTACK.Settings.InstallMacrosHint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true
  });

  // Selección y aspecto del monitor de escena (por usuario). La geometría no va aquí.
  game.settings.register(MODULE_ID, SETTING_SCENE_TRACKER_WINDOW_STATE, {
    name: "OL Attack Scene Tracker State",
    scope: "client",
    config: false,
    type: Object,
    default: {
      displayMode: "overview",
      visibleTokenIds: [],
      combatTokenIds: [],
      gmHandledTokenId: null
    }
  });

  game.settings.register(MODULE_ID, SETTING_DAMAGE_LEDGER_STATE, {
    name: "OL Attack Damage Ledger State",
    scope: "client",
    config: false,
    type: Object,
    default: {
      active: true,
      lines: [],
      deletedStack: [],
      processedKeys: []
    }
  });

  game.settings.register(MODULE_ID, SETTING_PLAYER_SCENE_PUBLIC_STATE, {
    name: "OL Attack Player Scene Public State",
    scope: "world",
    config: false,
    type: Object,
    default: {
      active: false,
      sceneId: null,
      sceneName: null,
      orderedTokenIds: [],
      combatTokenIds: [],
      gmHandledTokenId: null,
      combatMeta: {},
      playerViewConfig: {
        showPCs: true,
        showNPCs: true,
        showHP: true,
        showTempHP: true,
        showResources: false,
        showStatuses: true,
        showQuickTraits: true,
        showWeaknesses: false
      },
      timestamp: 0
    }
  });

  game.settings.register(MODULE_ID, SETTING_SYSTEM_ADAPTER_CONFIG, {
    name: "OL Attack System Adapter Config",
    scope: "world",
    config: false,
    type: Object,
    default: getDefaultSystemAdapterConfig()
  });

  game.settings.registerMenu(MODULE_ID, "systemAdapterMenu", {
    name: "OLATTACK.Settings.AdapterName",
    label: "OLATTACK.Settings.AdapterLabel",
    hint: "OLATTACK.Settings.AdapterHint",
    icon: "fa-solid fa-database",
    restricted: true,
    type: SystemAdapterConfigApp
  });

  game.settings.registerMenu(MODULE_ID, "actionProfileMenu", {
    name: "OLATTACK.Settings.ProfilesName",
    label: "OLATTACK.Settings.ProfilesLabel",
    hint: "OLATTACK.Settings.ProfilesHint",
    icon: "fa-solid fa-sliders",
    restricted: true,
    type: ActionProfileConfigApp
  });
}

/**
 * Al estrenar MR- OL Attack en un mundo que usaba OL Attack, el GM copia una vez sus ajustes de
 * mundo (perfiles de acción y adaptador del sistema). Los de OL Attack no se tocan.
 */
export async function importarAjustesDeOlAttack() {
  if (!game.user?.isActiveGM || game.settings.get(MODULE_ID, SETTING_AJUSTES_IMPORTADOS)) return;
  const almacen = game.settings.storage.get("world");
  const leer = (key) => {
    const doc = almacen?.getSetting?.(`${MODULO_ORIGEN}.${key}`) ?? almacen?.find?.((s) => s.key === `${MODULO_ORIGEN}.${key}`);
    if (!doc) return undefined;
    try { return typeof doc.value === "string" ? JSON.parse(doc.value) : doc.value; } catch { return undefined; }
  };
  const copiados = [];
  for (const key of [SETTING_ACTION_PROFILE_REGISTRY, SETTING_SYSTEM_ADAPTER_CONFIG]) {
    const valor = leer(key);
    if (valor === undefined || valor === null) continue;
    await game.settings.set(MODULE_ID, key, valor);
    copiados.push(key);
  }
  await game.settings.set(MODULE_ID, SETTING_AJUSTES_IMPORTADOS, true);
  if (copiados.length) console.log(`${MODULE_ID} | Ajustes copiados de ${MODULO_ORIGEN}: ${copiados.join(", ")}`);
}
