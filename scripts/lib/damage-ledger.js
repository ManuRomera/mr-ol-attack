import { MODULE_ID, SETTING_DAMAGE_LEDGER_STATE, SOCKET_NS } from "../shared/constants.js";
import { safeNum, translateDamageType } from "./utils.js";
import { applyDamageToActor, applyHealingToActor } from "./damage.js";
import { aplicarImpacto, previaImpacto, claveObjetivo, factorPara } from "./impacto.js";
import { getActorHpData } from "../shared/system-data.js";

const FALLBACK_IMG = "icons/svg/mystery-man.svg";
const MAX_LINES = 200;
const MAX_PROCESSED = 700;

let state = null;
let registered = false;

function clone(value) {
  return foundry.utils.deepClone(value);
}

function makeId() {
  return foundry?.utils?.randomID?.() || crypto.randomUUID();
}

function normalizeState(raw = {}) {
  return {
    active: raw.active !== false,
    lines: Array.isArray(raw.lines) ? raw.lines : [],
    deletedStack: Array.isArray(raw.deletedStack) ? raw.deletedStack : [],
    processedKeys: Array.isArray(raw.processedKeys) ? raw.processedKeys : []
  };
}

function getState() {
  if (state) return state;
  try {
    state = normalizeState(game.settings.get(MODULE_ID, SETTING_DAMAGE_LEDGER_STATE) || {});
  } catch (_) {
    state = normalizeState();
  }
  return state;
}

function emptyView() {
  return {
    active: false,
    hasLines: false,
    pendingCount: 0,
    appliedCount: 0,
    deletedCount: 0,
    pendingTotal: 0,
    canApply: false,
    lines: []
  };
}

async function saveState() {
  const st = getState();
  st.processedKeys = Array.from(new Set(st.processedKeys)).slice(-MAX_PROCESSED);
  st.lines = st.lines.slice(0, MAX_LINES);
  try {
    await game.settings.set(MODULE_ID, SETTING_DAMAGE_LEDGER_STATE, clone(st));
  } catch (_) {}
}

function renderTrackers() {
  try { game.olAttack?._sceneTracker?.rendered && game.olAttack._sceneTracker.render(); } catch (_) {}
}

function tokenImage(tokenDocOrToken = null, actor = null) {
  return tokenDocOrToken?.texture?.src
    || tokenDocOrToken?.document?.texture?.src
    || actor?.img
    || tokenDocOrToken?.actor?.img
    || FALLBACK_IMG;
}

function entityDataFromActor(actor, token = null, fallback = "Origen") {
  const activeToken = token || actor?.getActiveTokens?.()?.[0] || null;
  return {
    name: activeToken?.name || actor?.name || fallback,
    img: tokenImage(activeToken, actor),
    actorUuid: actor?.uuid || null,
    tokenUuid: activeToken?.document?.uuid || activeToken?.uuid || null
  };
}

function entityDataFromTarget(target) {
  const tokenDoc = target?.document || target?.tokDoc || target || null;
  const actor = target?.actor || tokenDoc?.actor || null;
  return {
    name: target?.name || tokenDoc?.name || actor?.name || "Objetivo",
    img: target?.img || tokenImage(tokenDoc, actor),
    actorUuid: actor?.uuid || target?.actorUuid || null,
    tokenUuid: tokenDoc?.uuid || target?.tokenUuid || null
  };
}

function amountFromParts(parts = []) {
  return parts.reduce((sum, part) => sum + safeNum(part?.amount, 0), 0);
}

function firstType(parts = []) {
  const raw = String(parts.find((p) => p?.type)?.type || "damage");
  return raw || "damage";
}

function compactFormula(parts = []) {
  return parts.map((part) => String(part?.formula || "").trim()).filter(Boolean).join(" + ");
}

function scaleParts(parts = [], scale = 1) {
  const factor = Math.max(0, safeNum(scale, 1));
  return parts
    .map((part) => ({
      ...part,
      amount: Math.max(0, Math.floor(safeNum(part?.amount, 0) * factor))
    }))
    .filter((part) => part.amount > 0);
}

function markProcessed(key) {
  const st = getState();
  if (!st.processedKeys.includes(key)) st.processedKeys.push(key);
}

function hasProcessed(key) {
  return getState().processedKeys.includes(key);
}

function lineStatus(line) {
  if (line?.deleted) return "deleted";
  if (line?.status === "applied") return "applied";
  return "pending";
}

function lineStatusText(line) {
  const status = lineStatus(line);
  if (status === "deleted") return "Borr.";
  if (status === "applied" && line.appliedBy === "chat") return "Chat";
  if (status === "applied") return "Aplic.";
  return "Pend.";
}

function sameActorOrToken(line, actorUuid, tokenUuid) {
  if (tokenUuid && line?.target?.tokenUuid === tokenUuid) return true;
  if (actorUuid && line?.target?.actorUuid === actorUuid) return true;
  return false;
}

function recentEquivalentExists(candidate) {
  const now = Date.now();
  return getState().lines.some((line) => {
    if (!sameActorOrToken(line, candidate.target?.actorUuid, candidate.target?.tokenUuid)) return false;
    if (line.source?.actorUuid !== candidate.source?.actorUuid) return false;
    if (safeNum(line.amount, 0) !== safeNum(candidate.amount, 0)) return false;
    return now - safeNum(line.createdAt, 0) < 4500;
  });
}

export function registerDamageLedger() {
  if (registered) return;
  registered = true;
  if (game.user?.isGM) getState();
  // Al cerrar una ronda completa, el GM ve lo que queda por aplicar y decide.
  Hooks.on("combatRound", (_combat, _cambio, opciones) => {
    if (!game.user?.isActiveGM || Number(opciones?.direction ?? 1) < 0) return;
    avisoFinDeRonda();
  });
}

/** Ventana de fin de ronda: daño y curación pendientes, con Aplicar todo / Descartar / Más tarde. */
export async function avisoFinDeRonda() {
  const lineas = lineasPendientes();
  if (!lineas.length) return;
  const { olDialog } = await import("../ui/dialogs.js");
  const esc = foundry.utils.escapeHTML;
  const filas = lineas.map((l) => `<li class="${l.kind === "heal" ? "is-heal" : ""}"><b>${l.kind === "heal" ? "+" : ""}${l.final}</b> <span>${esc(l.source?.name || "?")} → <strong>${esc(l.target?.name || "?")}</strong></span> <small>${esc(l.label || "")}</small></li>`).join("");
  const r = await olDialog({
    title: "OLATTACK.Ledger.RoundTitle", icon: "fa-solid fa-hourglass-half", width: 460, memoria: "fin-de-ronda",
    content: `<p>${game.i18n.format("OLATTACK.Ledger.RoundText", { n: lineas.length })}</p><ul class="ol-ronda-pendientes">${filas}</ul>`,
    buttons: [
      { action: "apply", label: game.i18n.localize("OLATTACK.Ledger.ApplyAll"), icon: "fa-solid fa-check-double", default: true, callback: () => "apply" },
      { action: "discard", label: game.i18n.localize("OLATTACK.Ledger.Discard"), icon: "fa-solid fa-trash", callback: () => "discard" },
      { action: "later", label: game.i18n.localize("OLATTACK.Ledger.Later"), icon: "fa-solid fa-clock", callback: () => "later" }
    ]
  });
  if (r === "apply") await applyAllPendingDamageLedger();
  else if (r === "discard") await descartarPendientes();
}

export async function addPendingDamageLines(payload = {}, { remote = false } = {}) {
  const parts = Array.isArray(payload.parts) ? payload.parts : Array.isArray(payload.damages) ? payload.damages : [];
  const cleanParts = parts
    .map((part) => ({
      amount: Math.max(0, Math.floor(safeNum(part?.amount, 0))),
      type: String(part?.type || "bludgeoning"),
      formula: String(part?.formula || ""),
      label: String(part?.label || ""),
      ...(part?.sinF ? { sinF: true } : {}),
      ...(part?.applyCurrent ? { applyCurrent: true } : {})
    }))
    .filter((part) => part.amount > 0);

  if (!cleanParts.length) return 0;

  if (!game.user?.isGM) {
    if (!remote) {
      game.socket?.emit?.(SOCKET_NS, {
        type: "damageLedgerAdd",
        payload: clone({
          ...payload,
          parts: cleanParts,
          sourceUserId: game.user?.id || null,
          sourceUserName: game.user?.name || null
        })
      });
    }
    return 0;
  }

  const st = getState();
  if (!st.active) return 0;

  const source = payload.source || entityDataFromActor(payload.actor, payload.token, payload.itemName || "Origen");
  const targets = Array.isArray(payload.targets) ? payload.targets : [];
  const amount = Math.floor(amountFromParts(cleanParts));
  if (!amount || !targets.length) return 0;

  let added = 0;
  for (const targetRaw of targets) {
    const target = payload.target || entityDataFromTarget(targetRaw);
    if (!target?.actorUuid && !target?.tokenUuid) continue;

    const key = [
      payload.messageId || payload.keyBase || Date.now(),
      payload.kind === "heal" ? "heal" : "dmg",
      source.actorUuid || "source",
      target.tokenUuid || target.actorUuid || "target",
      amount,
      cleanParts.map((p) => `${p.amount}:${p.type}`).join("|")
    ].join(":");

    if (hasProcessed(key)) continue;

    const line = {
      id: makeId(),
      key,
      createdAt: Date.now(),
      source,
      target,
      amount,
      parts: clone(cleanParts),
      originalParts: clone(cleanParts),
      formula: compactFormula(cleanParts),
      label: String(payload.label || payload.itemName || "Daño"),
      // "heal": curación (y PG temporales) pendiente; "damage" por defecto.
      kind: payload.kind === "heal" ? "heal" : "damage",
      damageType: payload.damageType || firstType(cleanParts),
      messageId: payload.messageId || null,
      saveSuccessDamageMode: payload.saveSuccessDamageMode || "none",
      status: "pending",
      deleted: false,
      appliedBy: null,
      before: null,
      after: null,
      systemMode: payload.systemMode || "normal",
      // Impacto automático: F de este objetivo (1 si no es una tirada de ataque).
      factor: payload.impacto?.ataque ? (payload.impacto.objetivos?.[claveObjetivo(target?.tokenUuid)]?.F ?? 1) : 1,
      // Lo necesario para recalcular F si la CA del objetivo cambia antes de aplicar (Escudo).
      impacto: payload.impacto?.ataque ? { ataque: true, base: payload.impacto.base, objetivos: { [claveObjetivo(target?.tokenUuid)]: payload.impacto.objetivos?.[claveObjetivo(target?.tokenUuid)] ?? null } } : null,
      attackTags: Array.isArray(payload.attackTags) ? payload.attackTags : []
    };

    if (recentEquivalentExists(line)) {
      markProcessed(key);
      continue;
    }

    markProcessed(key);
    st.lines.unshift(line);
    added += 1;
  }

  if (added) {
    await saveState();
    renderTrackers();
  }
  return added;
}

export async function adjustPendingDamageForSave(payload = {}, { remote = false } = {}) {
  if (!game.user?.isGM) {
    if (!remote) {
      game.socket?.emit?.(SOCKET_NS, {
        type: "damageLedgerAdjustSave",
        payload: clone({
          ...payload,
          sourceUserId: game.user?.id || null,
          sourceUserName: game.user?.name || null
        })
      });
    }
    return 0;
  }

  const messageId = String(payload.messageId || "").trim();
  const actorUuid = payload.actorUuid || null;
  const tokenUuid = payload.tokenUuid || null;
  const scale = Math.max(0, safeNum(payload.scale, 1));
  const reason = String(payload.reason || "").trim();
  const st = getState();
  let changed = 0;

  st.lines = st.lines.filter((line) => {
    if (!line || line.deleted || line.status === "applied") return true;
    const sameMessage = !messageId || line.messageId === messageId || String(line.key || "").startsWith(`${messageId}:`);
    if (!sameMessage || !sameActorOrToken(line, actorUuid, tokenUuid)) return true;

    if (!Array.isArray(line.originalParts) || !line.originalParts.length) {
      line.originalParts = clone(line.parts || []);
    }

    const nextParts = scaleParts(line.originalParts, scale);
    if (!nextParts.length) {
      changed += 1;
      return false;
    }

    line.parts = clone(nextParts);
    line.amount = Math.floor(amountFromParts(nextParts));
    line.formula = scale === 1 ? compactFormula(nextParts) : `${compactFormula(line.originalParts)} × ${scale}`;
    line.saveAdjusted = scale === 1 ? null : { scale, reason };
    changed += 1;
    return true;
  });

  if (changed) {
    await saveState();
    renderTrackers();
  }
  return changed;
}

function findBestPendingLine({ actorUuid = null, tokenUuid = null, amount = 0, messageId = null, kind = "damage" } = {}) {
  const pending = getState().lines
    .filter((line) => !line.deleted && line.status !== "applied" && (line.kind ?? "damage") === kind && sameActorOrToken(line, actorUuid, tokenUuid))
    // La línea de la misma tarjeta va primero: aplicar desde el chat la quita del monitor.
    .sort((a, b) => Number(!!messageId && b.messageId === messageId) - Number(!!messageId && a.messageId === messageId))
    .sort((a, b) => safeNum(b.createdAt, 0) - safeNum(a.createdAt, 0));
  if (!pending.length) return null;
  const targetAmount = Math.max(0, Math.floor(safeNum(amount, 0)));
  if (messageId && pending[0].messageId === messageId) return pending[0];
  return pending.find((line) => Math.floor(safeNum(line.amount, 0)) === targetAmount) || pending[0];
}

export async function markPendingDamageApplied(payload = {}, { remote = false } = {}) {
  if (!game.user?.isGM) {
    if (!remote) {
      game.socket?.emit?.(SOCKET_NS, {
        type: "damageLedgerApplied",
        payload: clone({
          ...payload,
          sourceUserId: game.user?.id || null,
          sourceUserName: game.user?.name || null
        })
      });
    }
    return false;
  }

  const actorUuid = payload.actorUuid || payload.targetActor?.uuid || null;
  const tokenUuid = payload.tokenUuid || payload.targetUuid || null;
  const amount = payload.originalAmount || payload.amount || payload.appliedTotal || 0;
  const line = findBestPendingLine({ actorUuid, tokenUuid, amount, messageId: payload.messageId || null, kind: payload.kind === "heal" ? "heal" : "damage" });
  if (!line) return false;

  const actor = payload.targetActor || (actorUuid ? await fromUuid(actorUuid).catch(() => null) : null);
  line.status = "applied";
  line.appliedAt = Date.now();
  line.appliedBy = payload.source || "chat";
  line.externalAppliedAmount = safeNum(payload.appliedTotal, 0);
  line.after = actor ? getActorHpData(actor) : null;

  await consumeDamageLedgerLine(line.id);
  renderTrackers();
  return true;
}

export function getDamageLedgerView() {
  if (!game.user?.isGM) return emptyView();

  const st = getState();
  const lines = st.lines || [];
  const pending = lines.filter((line) => !line.deleted && line.status !== "applied");
  const applied = lines.filter((line) => !line.deleted && line.status === "applied");
  const deleted = lines.filter((line) => line.deleted);
  const undoableDeleted = Array.isArray(st.deletedStack) ? st.deletedStack.length : 0;
  const pendingTotal = pending.reduce((sum, line) => sum + (line.kind === "heal" ? 0 : finalDeLinea(line).final), 0);

  return {
    active: st.active,
    hasLines: lines.length > 0,
    pendingCount: pending.length,
    appliedCount: applied.length,
    deletedCount: deleted.length + undoableDeleted,
    pendingTotal,
    canApply: pending.length > 0,
    lines: lines.slice(0, 80).map((line) => ({
      ...line,
      ...finalDeLinea(line),
      isHeal: line.kind === "heal",
      statusClass: lineStatus(line),
      statusText: lineStatusText(line),
      sourceName: line.source?.name || "Origen",
      sourceImg: line.source?.img || FALLBACK_IMG,
      targetName: line.target?.name || "Objetivo",
      targetImg: line.target?.img || FALLBACK_IMG,
      damageTypeLabel: translateDamageType(line.damageType || firstType(line.parts)),
      formulaLabel: line.formula || compactFormula(line.parts),
      canDelete: !line.deleted,
      canRestore: !!line.deleted,
      canApplyLine: !line.deleted && line.status !== "applied"
    }))
  };
}

/** Cifra que de verdad se aplicará (× % del golpe, reacción, resistencias…), no la tirada en bruto. */
function finalDeLinea(line) {
  const bruto = Math.floor(safeNum(line.amount, 0));
  if (line.kind === "heal" || line.systemMode !== "impacto") return { final: bruto, bruto, cambia: false };
  try {
    const tokDoc = line.target?.tokenUuid ? fromUuidSync(line.target.tokenUuid) : null;
    const actor = tokDoc?.actor ?? (line.target?.actorUuid ? fromUuidSync(line.target.actorUuid) : null);
    if (!actor) return { final: bruto, bruto, cambia: false };
    const F = line.impacto?.objetivos && tokDoc ? factorPara(line.impacto, tokDoc) : safeNum(line.factor, 1);
    const final = previaImpacto(actor, line.parts || [], F, line.attackTags || [], line.reaccion || {}).applied;
    return { final, bruto, cambia: final !== bruto };
  } catch (_) { return { final: bruto, bruto, cambia: false }; }
}

/** Reacción elegida en la tarjeta (Escudo, Esquiva asombrosa…): la línea pendiente la usa al aplicar. */
export async function reaccionEnLedger({ messageId, tokenUuid, F = null, reaccion = {} } = {}) {
  if (!game.user?.isGM) return;
  const line = getState().lines.find((l) => !l.deleted && l.status !== "applied" && l.messageId === messageId && l.target?.tokenUuid === tokenUuid);
  if (!line) return;
  line.reaccion = reaccion;
  if (F != null) {
    line.factor = F;
    const ev = line.impacto?.objetivos?.[claveObjetivo(tokenUuid)];
    if (ev) ev.F = F;
  }
  await saveState();
  renderTrackers();
}

/** Líneas pendientes (para el aviso de fin de ronda). */
export function lineasPendientes() {
  return getState().lines.filter((l) => !l.deleted && l.status !== "applied").map((l) => ({ ...l, ...finalDeLinea(l) }));
}

/** Descarta (borra) todas las pendientes. */
export async function descartarPendientes() {
  const st = getState();
  st.lines = st.lines.filter((l) => l.deleted || l.status === "applied");
  await saveState();
  renderTrackers();
}

export async function toggleDamageLedgerActive() {
  if (!game.user?.isGM) return false;

  const st = getState();
  st.active = !st.active;
  await saveState();
  renderTrackers();
  return st.active;
}

export async function deleteDamageLedgerLine(lineId) {
  if (!game.user?.isGM) return;

  const st = getState();
  const index = st.lines.findIndex((entry) => entry.id === lineId);
  if (index < 0) return;
  const [line] = st.lines.splice(index, 1);
  line.deleted = true;
  line.deletedAt = Date.now();
  st.deletedStack.push(clone(line));
  st.deletedStack = st.deletedStack.slice(-30);
  await saveState();
  renderTrackers();
}

export async function restoreDamageLedgerLine(lineId) {
  if (!game.user?.isGM) return;

  const line = getState().lines.find((entry) => entry.id === lineId);
  if (!line) return;
  line.deleted = false;
  line.deletedAt = null;
  await saveState();
  renderTrackers();
}

export async function undoDamageLedgerDelete() {
  if (!game.user?.isGM) return false;

  const st = getState();
  while (st.deletedStack.length) {
    const entry = st.deletedStack.pop();
    if (typeof entry === "string") {
      const line = st.lines.find((candidate) => candidate.id === entry);
      if (!line?.deleted) continue;
      line.deleted = false;
      line.deletedAt = null;
      await saveState();
      renderTrackers();
      return true;
    }
    const line = clone(entry);
    if (!line) continue;
    if (st.lines.some((candidate) => candidate.id === line.id)) continue;
    line.deleted = false;
    line.deletedAt = null;
    line.status = line.status === "applied" ? "pending" : (line.status || "pending");
    st.lines.unshift(line);
    await saveState();
    renderTrackers();
    return true;
  }
  return false;
}

export async function clearDamageLedgerApplied() {
  if (!game.user?.isGM) return;

  const st = getState();
  st.lines = st.lines.filter((line) => line.status !== "applied" && !line.deleted);
  st.deletedStack = [];
  await saveState();
  renderTrackers();
}

export async function clearDamageLedgerAll() {
  if (!game.user?.isGM) return;

  const st = getState();
  st.lines = [];
  st.deletedStack = [];
  st.processedKeys = [];
  await saveState();
  renderTrackers();
}

async function resolveLineActor(line) {
  const tokenUuid = String(line?.target?.tokenUuid || "").trim();
  const actorUuid = String(line?.target?.actorUuid || "").trim();
  const tokenDoc = tokenUuid ? await fromUuid(tokenUuid).catch(() => null) : null;
  if (tokenDoc?.actor) return tokenDoc.actor;
  if (actorUuid) {
    const actor = await fromUuid(actorUuid).catch(() => null);
    if (actor?.documentName === "Actor" || actor?.type) return actor;
  }
  return null;
}

async function consumeDamageLedgerLine(lineId) {
  const st = getState();
  st.lines = st.lines.filter((entry) => entry.id !== lineId);
  st.deletedStack = st.deletedStack.filter((entry) => {
    const id = typeof entry === "string" ? entry : entry?.id;
    return id !== lineId;
  });
  await saveState();
}

export async function applyDamageLedgerLine(lineId) {
  if (!game.user?.isGM) throw new Error("Solo el GM puede aplicar el daño pendiente.");

  const line = getState().lines.find((entry) => entry.id === lineId);
  if (!line || line.deleted || line.status === "applied") return null;

  const actor = await resolveLineActor(line);
  if (!actor) throw new Error(`No se ha encontrado el actor de ${line.target?.name || "objetivo"}.`);
  if (!game.user?.isGM && !actor.isOwner) throw new Error(`No tienes permiso para modificar a ${actor.name}.`);

  const before = getActorHpData(actor);
  const details = [];
  let totalApplied = 0;
  const isHomebrew = line.systemMode === "homebrew";

  if (line.kind === "heal") {
    for (const part of line.parts || []) {
      const res = await applyHealingToActor(actor, safeNum(part.amount, 0), part.type || "healing", { applyCurrent: !!part.applyCurrent });
      totalApplied += safeNum(res?.applied, 0);
      details.push(`+${safeNum(part.amount, 0)} ${part.type || "healing"}`);
    }
  } else if (line.systemMode === "impacto") {
    const tokDoc = line.target?.tokenUuid ? fromUuidSync(line.target.tokenUuid) : null;
    const F = line.impacto?.objetivos && tokDoc ? factorPara(line.impacto, tokDoc) : safeNum(line.factor, 1);
    const res = await aplicarImpacto(actor, line.parts || [], F, Array.isArray(line.attackTags) ? line.attackTags : [], line.reaccion || {});
    totalApplied = res.applied;
    details.push(`${res.original}->${res.applied}${res.label ? ` (${res.label})` : ""}`);
  } else for (const [index, part] of (line.parts || []).entries()) {
    const amount = Math.max(0, Math.floor(safeNum(part.amount, 0)));
    if (!amount) continue;
    const res = await applyDamageToActor(actor, amount, part.type || line.damageType || "bludgeoning", {
      homebrew: isHomebrew,
      attackTags: Array.isArray(line.attackTags) ? line.attackTags : [],
      disableDefense: index > 0
    });
    totalApplied += safeNum(res?.applied, 0);
    details.push(`${amount}->${safeNum(res?.applied, 0)} ${part.type || line.damageType || "damage"}${res?.modified ? ` (${res.modifier || ""})` : ""}`);
  }

  line.status = "applied";
  line.appliedAt = Date.now();
  line.appliedBy = "monitor";
  line.before = before;
  line.after = getActorHpData(actor);
  line.externalAppliedAmount = totalApplied;

  await consumeDamageLedgerLine(line.id);
  renderTrackers();

  return {
    ok: true,
    source: line.source?.name || "Origen",
    target: line.target?.name || actor.name,
    amount: line.amount,
    applied: totalApplied,
    heal: line.kind === "heal",
    details
  };
}

export async function applyAllPendingDamageLedger() {
  if (!game.user?.isGM) return [];

  const pending = getState().lines.filter((line) => !line.deleted && line.status !== "applied");
  const results = [];
  for (const line of pending) {
    try {
      results.push(await applyDamageLedgerLine(line.id));
    } catch (err) {
      console.warn("[ol-attack] No se pudo aplicar daño pendiente", err);
      results.push({ ok: false, target: line.target?.name || "Objetivo", amount: line.amount, error: err?.message || String(err) });
    }
  }
  const ok = results.filter((r) => r?.ok).length;
  const failed = results.length - ok;
  if (ok) ui.notifications?.info?.(`<strong>${game.i18n.localize("OLATTACK.Ledger.AppliedAll")}</strong><br>${results.filter((r) => r?.ok).map((r) => `${r.target}: ${r.heal ? "+" : ""}${r.applied}`).join("<br>")}`);
  if (failed) ui.notifications?.warn?.(`${failed} línea(s) no se pudieron aplicar.`);
  return results;
}
