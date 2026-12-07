export const MODULE_ID = "mr-ol-attack";
/** Módulo del que nace este (OL Attack). Sus datos se leen como respaldo y nunca se modifican. */
export const MODULO_ORIGEN = "ol-attack";
export const SOCKET_NS = "module.mr-ol-attack";

// Flags: viven bajo el id completo del módulo. El ámbito antiguo (`world`, de cuando esto era una
// macro) solo se lee como respaldo y lo migra el GM una vez (lib/flags.js).
export const FLAG_SCOPE = MODULE_ID;
export const FLAG_SCOPE_LEGACY = "world";
export const FLAG_KEY = "ol-attack";
export const FLAG_CARD = "card";
export const SETTING_FLAGS_MIGRATED = "flagsMigrated";

export const FLAG_PREFS = "ol-attack-prefs";
export const FLAG_VISIBLE = "ol-attack-visible-items";
export const FLAG_OFFHAND_ENABLED = "ol-attack-offhand-enabled";
export const FLAG_OFFHAND_WEAPON = "ol-offhand-weapon";
export const FLAG_AUTO_CLOSE = "ol-attack-auto-close";
export const FLAG_RASGOS_EXTRA_DICE = "ol-attack-rasgos-extra-dice";
export const FLAG_CONCENTRATION = "ol-attack-concentration";
export const FLAG_RAGE_ACTIVE = "ol-attack-rage-active";
/** true = esta ficha tira como dnd5e normal (interruptor de la cabecera). Sin flag: OL activo. */
export const FLAG_SHEET_OFF = "ol-attack-sheet-off";
export const SETTING_SHEET_ROUTE = "sheetRoute";
export const SETTING_MONITOR_FANTASMA = "monitorFantasma";
export const SETTING_AJUSTES_IMPORTADOS = "ajustesImportadosDeOlAttack";

export const FLAG_ACTION_PROFILE_OVERRIDE = "ol-attack-action-profile-override";
export const SETTING_ACTION_PROFILE_REGISTRY = "actionProfileRegistry";

export const SETTING_SCENE_TRACKER_WINDOW_STATE = "sceneTrackerWindowState";
export const SETTING_DAMAGE_LEDGER_STATE = "damageLedgerState";

export const SETTING_PLAYER_SCENE_PUBLIC_STATE = "playerScenePublicState";

export const SETTING_SYSTEM_ADAPTER_CONFIG = "systemAdapterConfig";

// Variante «Impacto automático» (D&D 2024): ajuste del mundo y marcas del actor.
export const FLAG_TEMERARIO = "ol-impacto-temerario";
export const FLAG_PREPARADO = "ol-impacto-preparado";
/** Ataques estudiados (Guerrero): {claveObjetivo: {ronda, propio}} tras un golpe flojo. */
export const FLAG_ESTUDIADOS = "ol-impacto-estudiados";
/** Maestrías activas que da este actor: { [clave del objetivo]: { tipo: "sap"|"vex", ronda } }. */
export const FLAG_MAESTRIA = "ol-impacto-maestria";
export const FLAG_HENDIR = "ol-impacto-hendir";
