/**
 * Botones por objetivo en la tarjeta de un ataque (Impacto automático):
 * - Reacción: quien recibe el ataque usa una reacción de su ficha (Escudo +5 CA, Esquiva
 *   asombrosa ½, Desviar ataques o Aguante de piedra −fórmula…). La tarjeta cambia su número,
 *   el daño pendiente del monitor también, y se gasta la reacción, el espacio o el uso.
 * - Maestría: con un golpe sólido, el atacante activa la maestría del arma (Derribar con su
 *   salvación, Debilitar, Hostigar…). Sin maestría, la fila lo dice.
 *
 * Quien pulsa hace las tiradas; la tarjeta y el libro de daño los cambia el GM activo (socket).
 */
import { SOCKET_NS, FLAG_MAESTRIA } from "../shared/constants.js";
import { datosTarjeta, guardarTarjeta, leerFlag, escribirFlag, borrarFlag } from "../lib/flags.js";
import { safeNum, escapeHtml } from "../lib/utils.js";
import { previaImpacto, fmtPct, factorConCa } from "../lib/impacto.js";
import { esSolido } from "../lib/impacto-formula.js";
import { reaccionEnLedger } from "../lib/damage-ledger.js";
import { gastarAccion } from "../lib/acciones.js";
import { consumeItemUse, getItemUses } from "../lib/uses.js";
import { consumeSpellSlot, getAvailableSpellSlots } from "../lib/spells.js";
import { setStatusOnSubject } from "../lib/statuses.js";
import { olDialog } from "../ui/dialogs.js";

const t = (k, d) => game.i18n.format(k, d ?? {});
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ------------------------------------------------------------------ */
/*  Qué reacciones tiene un actor y qué hacen                          */
/* ------------------------------------------------------------------ */

/** Lo que hace cada reacción conocida; el valor (número o fórmula) se puede cambiar en el diálogo. */
const CONOCIDAS = [
  { re: /shield|^escudo/, tipo: "ca", valor: "5" },
  { re: /uncanny dodge|esquiva (asombrosa|sobrenatural|prodigiosa)/, tipo: "mitad" },
  { re: /parry|parada|defensive duelist|duelista defensivo/, tipo: "ca", valor: "@prof" },
  { re: /deflect attacks|deflect missiles|desviar (ataques|proyectiles)/, tipo: "menos", valor: "1d10 + @abilities.dex.mod + @classes.monk.levels" },
  { re: /stone'?s endurance|aguante de piedra|resistencia de piedra|piel de piedra/, tipo: "menos", valor: "1d12 + @abilities.con.mod" }
];

const actividades = (item) => {
  const a = item?.system?.activities;
  return a?.contents ?? (Array.isArray(a) ? a : Array.from(a?.values?.() ?? []));
};

/** Objetos de reacción de un actor: [{ id, name, img, tipo, valor }]. */
export function reaccionesDe(actor) {
  if (!actor?.items) return [];
  return actor.items.filter((i) => actividades(i).some((a) => a?.activation?.type === "reaction") || i.system?.activation?.type === "reaction")
    .map((i) => {
      const k = CONOCIDAS.find((c) => c.re.test(norm(i.name)) || c.re.test(norm(i.system?.identifier)));
      return { id: i.id, name: i.name, img: i.img, tipo: k?.tipo ?? "nada", valor: k?.valor ?? "" };
    });
}

/** Maestría del arma si el actor la domina (si la ficha no lleva la lista, se da por dominada). */
export function maestriaDe(actor, item) {
  const m = item?.system?.mastery;
  if (!m || item?.type !== "weapon") return null;
  const dominadas = actor?.system?.traits?.weaponProf?.mastery?.value;
  const lista = dominadas instanceof Set ? Array.from(dominadas) : Array.isArray(dominadas) ? dominadas : [];
  if (lista.length && !lista.includes(item.system?.type?.baseItem)) return null;
  return m;
}

/* ------------------------------------------------------------------ */
/*  HTML de la fila                                                     */
/* ------------------------------------------------------------------ */

/** Botones de una fila de objetivo (se añaden al crear la tarjeta). */
export function botonesObjetivo({ actor, item, tg, ev }) {
  if (!tg?.actor || ev.nulo) return "";
  const partes = [];
  const m = maestriaDe(actor, item);
  if (ev.solido && item?.type === "weapon") {
    if (m && m !== "graze") partes.push(`<button type="button" class="ol-btn-sm ol-maestria" data-tipo="${escapeHtml(m)}"><i class="fa-solid fa-star" inert></i> ${t("OLATTACK.Mastery.Use", { m: t(`OLATTACK.Mastery.${m}`) })}</button>`);
    else if (!m) partes.push(`<small class="ol-sin-maestria">${t("OLATTACK.Mastery.None")}</small>`);
  }
  if (reaccionesDe(tg.actor).length) partes.push(`<button type="button" class="ol-btn-sm ol-reaccion"><i class="fa-solid fa-shield-halved" inert></i> ${t("OLATTACK.React.Button")}</button>`);
  return partes.length ? `<div class="ol-impacto-botones">${partes.join("")}</div>` : "";
}

/* ------------------------------------------------------------------ */
/*  Pulsar Reacción                                                     */
/* ------------------------------------------------------------------ */

async function pulsarReaccion(btn, message) {
  const fila = btn.closest("[data-clave]");
  const tokenUuid = fila?.dataset.uuid;
  const tokDoc = tokenUuid ? fromUuidSync(tokenUuid) : null;
  const actor = tokDoc?.actor;
  if (!actor) return;
  if (!actor.isOwner) return ui.notifications.warn(t("OLATTACK.React.NotYours", { n: actor.name }));
  const lista = reaccionesDe(actor);
  if (!lista.length) return;
  const opciones = lista.map((r, i) => `<label class="ol-reac-opcion"><input type="radio" name="reac" value="${i}" ${i === 0 ? "checked" : ""}><img src="${escapeHtml(r.img)}" alt=""> <b>${escapeHtml(r.name)}</b></label>`).join("");
  const elegido = await olDialog({
    title: "OLATTACK.React.Title", icon: "fa-solid fa-shield-halved", width: 440, memoria: "reaccion",
    content: `<p class="ol-nota">${t("OLATTACK.React.Intro", { n: escapeHtml(actor.name) })}</p>
      <div class="ol-reac-lista">${opciones}</div>
      <div class="ol-fields">
        <label class="ol-field"><span>${t("OLATTACK.React.Effect")}</span>
          <select name="tipo" class="ol-input">
            <option value="ca">${t("OLATTACK.React.Kind.ca")}</option>
            <option value="mitad">${t("OLATTACK.React.Kind.mitad")}</option>
            <option value="menos">${t("OLATTACK.React.Kind.menos")}</option>
            <option value="nada">${t("OLATTACK.React.Kind.nada")}</option>
          </select></label>
        <label class="ol-field"><span>${t("OLATTACK.React.Value")}</span><input type="text" name="valor" class="ol-input"></label>
      </div>`,
    render: (_e, dialog) => {
      const el = dialog.element;
      const poner = () => {
        const r = lista[Number(el.querySelector('[name="reac"]:checked')?.value ?? 0)];
        el.querySelector('[name="tipo"]').value = r.tipo;
        el.querySelector('[name="valor"]').value = r.valor;
      };
      el.querySelectorAll('[name="reac"]').forEach((x) => x.addEventListener("change", poner));
      poner();
    },
    buttons: [
      { action: "ok", label: t("OLATTACK.React.Use"), icon: "fa-solid fa-check", default: true, callback: (_e, b) => ({
        r: lista[Number(b.form.querySelector('[name="reac"]:checked')?.value ?? 0)],
        tipo: b.form.querySelector('[name="tipo"]').value,
        valor: String(b.form.querySelector('[name="valor"]').value || "").trim()
      }) },
      { action: "cancel", label: t("OLATTACK.Cancel"), icon: "fa-solid fa-xmark", callback: () => null }
    ]
  });
  if (!elegido) return;
  if (!(await gastarAccion(actor, "reaction", { token: tokDoc.object }))) return;

  // Valor: número o fórmula con los datos de la ficha (se tira aquí, a la vista de todos).
  let n = 0;
  if (["ca", "menos"].includes(elegido.tipo) && elegido.valor) {
    try {
      const roll = await new Roll(elegido.valor, actor.getRollData()).evaluate();
      n = Math.max(0, Math.floor(roll.total));
      if (roll.dice.length) await roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor: `${elegido.r.name} · ${t(`OLATTACK.React.Kind.${elegido.tipo}`)}` });
    } catch (e) { ui.notifications.warn(t("OLATTACK.React.BadFormula", { f: elegido.valor })); return; }
  }
  await gastarRecurso(actor, actor.items.get(elegido.r.id));
  const reaccion = { nombre: elegido.r.name, ca: elegido.tipo === "ca" ? n : 0, mitad: elegido.tipo === "mitad", menos: elegido.tipo === "menos" ? n : 0 };
  await operar({ type: "reaccion", messageId: message.id, clave: fila.dataset.clave, tokenUuid, reaccion });
}

/** Gasta lo que cueste la reacción: espacio (el más bajo que valga) o un uso. */
async function gastarRecurso(actor, item) {
  if (!item) return;
  if (item.type === "spell" && Number(item.system?.level) > 0) {
    const hueco = getAvailableSpellSlots(actor).find((s) => s.level >= Number(item.system.level) && s.value > 0);
    if (hueco) await consumeSpellSlot(actor, hueco.key);
    else ui.notifications.warn(t("OLATTACK.React.NoSlot", { n: item.name }));
    return;
  }
  if (getItemUses(item).max > 0) {
    const r = await consumeItemUse(item, 1);
    if (!r.ok) ui.notifications.warn(t("OLATTACK.React.NoUses", { n: item.name }));
  }
}

/* ------------------------------------------------------------------ */
/*  Pulsar Maestría                                                     */
/* ------------------------------------------------------------------ */

async function pulsarMaestria(btn, message) {
  const fila = btn.closest("[data-clave]");
  const tokDoc = fila?.dataset.uuid ? fromUuidSync(fila.dataset.uuid) : null;
  const data = datosTarjeta(message);
  const atacante = data.actorUuid ? fromUuidSync(data.actorUuid) : game.actors.get(message.speaker?.actor);
  if (!atacante?.isOwner) return ui.notifications.warn(t("OLATTACK.Mastery.NotYours"));
  const tipo = btn.dataset.tipo;
  const clave = fila.dataset.clave;
  let texto = t(`OLATTACK.Mastery.Desc.${tipo}`);
  if (tipo === "topple" && tokDoc?.actor) {
    // Derribar: salvación de CON contra 8 + característica del ataque + competencia.
    const cd = safeNum(data.impacto?.maestriaCd, 10);
    const con = tokDoc.actor.system?.abilities?.con?.save;
    const bono = safeNum(typeof con === "object" ? con?.value : con, 0);
    const roll = await new Roll(`1d20 + ${bono}`).evaluate();
    await roll.toMessage({ speaker: ChatMessage.getSpeaker({ token: tokDoc }), flavor: t("OLATTACK.Mastery.ToppleSave", { cd }) });
    const falla = roll.total < cd;
    texto = t(falla ? "OLATTACK.Mastery.ToppleFail" : "OLATTACK.Mastery.ToppleOk", { n: tokDoc.name, r: roll.total, cd });
    if (falla) await operar({ type: "estado", tokenUuid: tokDoc.uuid, statusId: "prone" });
  }
  if (["sap", "vex"].includes(tipo)) {
    const combate = game.combats?.find((c) => c.started && c.combatants.some((x) => x.actor?.id === atacante.id));
    const m = { ...(leerFlag(atacante, FLAG_MAESTRIA) || {}) };
    m[clave] = { tipo, ronda: combate?.round ?? 0 };
    await escribirFlag(atacante, FLAG_MAESTRIA, m);
  }
  await operar({ type: "maestria", messageId: message.id, clave, texto });
}

/* ------------------------------------------------------------------ */
/*  Cambios en la tarjeta (los hace el GM activo)                       */
/* ------------------------------------------------------------------ */

/** Ejecuta la operación aquí si se es GM; si no, se la pide al GM activo. */
export async function operar(op) {
  if (game.user.isGM) return procesarOperacion(op);
  game.socket?.emit?.(SOCKET_NS, { type: "tarjetaOp", op });
}

/** Quita una maestría ya usada (Debilitar al atacar, Hostigar al aprovecharla). */
export async function borrarMaestria(actor, clave) {
  const m = { ...(leerFlag(actor, FLAG_MAESTRIA) || {}) };
  if (!actor || !m[clave]) return;
  delete m[clave];
  await borrarFlag(actor, FLAG_MAESTRIA);
  if (Object.keys(m).length) await escribirFlag(actor, FLAG_MAESTRIA, m);
}

export async function procesarOperacion(op) {
  if (!op || !game.user.isGM) return;
  if (op.type === "estado") {
    const tokDoc = fromUuidSync(op.tokenUuid);
    if (tokDoc?.actor) await setStatusOnSubject({ actor: tokDoc.actor, token: tokDoc, statusId: op.statusId, active: true });
    return;
  }
  if (op.type === "borrarMaestria") return borrarMaestria(fromUuidSync(op.actorUuid), op.clave);

  const message = game.messages.get(op.messageId);
  if (!message) return;
  const data = foundry.utils.deepClone(datosTarjeta(message));
  const doc = new DOMParser().parseFromString(`<div id="ol-raiz">${message.content}</div>`, "text/html");
  const fila = doc.querySelector(`[data-clave="${CSS.escape(op.clave)}"]`);
  if (!fila) return;

  if (op.type === "reaccion") {
    const ev = data.impacto?.objetivos?.[op.clave];
    const tokDoc = fromUuidSync(op.tokenUuid);
    if (!ev || !tokDoc?.actor) return;
    const r = op.reaccion;
    if (r.ca) {
      ev.caExtra = safeNum(ev.caExtra, 0) + r.ca;
      ev.F = factorConCa(data.impacto, ev, ev.caExtra);
      ev.solido = esSolido(ev.F);
    }
    data.reacciones = { ...(data.reacciones || {}), [op.clave]: r };
    const final = previaImpacto(tokDoc.actor, data.damagePayload || [], ev.F, data.attackTags || [], r).applied;
    ev.final = final;
    const b = fila.querySelector(".ol-impacto-final");
    if (b) b.textContent = String(final);
    const efecto = r.ca ? `+${r.ca} ${t("OLATTACK.React.AcShort")} → ${fmtPct(ev.F)}` : r.mitad ? t("OLATTACK.Apply.Half") : r.menos ? t("OLATTACK.Apply.MinusShort", { n: r.menos }) : "";
    fila.querySelector(".ol-reaccion")?.remove();
    if (!ev.solido) fila.querySelector(".ol-maestria")?.remove();
    fila.insertAdjacentHTML("beforeend", `<small class="ol-reac-hecha"><i class="fa-solid fa-shield-halved" inert></i> ${t("OLATTACK.React.Done", { n: escapeHtml(r.nombre), e: escapeHtml(efecto), d: final })}</small>`);
    // Con un solo objetivo, el número grande es el suyo.
    const grande = doc.querySelector(".ol-chat-result b");
    if (doc.querySelectorAll("[data-clave]").length === 1 && grande) grande.textContent = String(final);
    await reaccionEnLedger({ messageId: message.id, tokenUuid: op.tokenUuid, F: ev.F, reaccion: r });
  }

  if (op.type === "maestria") {
    fila.querySelector(".ol-maestria")?.remove();
    fila.insertAdjacentHTML("beforeend", `<small class="ol-maestria-hecha"><i class="fa-solid fa-star" inert></i> ${escapeHtml(op.texto)}</small>`);
  }

  await message.update({ content: doc.getElementById("ol-raiz").innerHTML });
  await guardarTarjeta(message, data);
}

/** Engancha los botones de una tarjeta pintada. */
export function engancharBotonesObjetivo(el, message) {
  el.querySelectorAll("button.ol-reaccion").forEach((b) => b.addEventListener("click", (ev) => { ev.preventDefault(); pulsarReaccion(b, message); }));
  el.querySelectorAll("button.ol-maestria").forEach((b) => b.addEventListener("click", (ev) => { ev.preventDefault(); pulsarMaestria(b, message); }));
}
