/* ===== Quadro na vertical (celular): colunas empilhadas, recolhíveis, e deslizar o card para trocar de coluna ===== */
const BV_MQ = matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 1000px)");
const bvOn = () => !!state.settings.boardVert && BV_MQ.matches;
function bvApply() { document.body.classList.toggle("bvert", bvOn() && ui.view === "quadro"); }
BV_MQ.addEventListener && BV_MQ.addEventListener("change", () => { bvApply(); if (ui.view === "quadro") render(); });
{ const _rb = renderBoard; renderBoard = function () {
  _rb.apply(this, arguments); bvApply(); if (!bvOn()) return;
  const coll = state.settings.vColl || {};
  $$(".board .col").forEach(c => { const id = c.dataset.col, h = $(".col-h", c); c.classList.toggle("vcoll", !!coll[id]);
    if (h && !$(".bv-tg", h)) h.insertAdjacentHTML("afterbegin", `<button type="button" class="bv-tg" data-act="bvColl" data-v="${id}" aria-expanded="${!coll[id]}" aria-label="${coll[id] ? "Abrir" : "Recolher"} a coluna">▾</button>`);
    const cs = $$(".card[data-id]", c); cs.forEach(k => { if (!$(".bv-bg", k)) k.insertAdjacentHTML("afterbegin", `<div class="bv-bg" aria-hidden="true"><span class="l"></span><span class="r"></span></div>`); });
  });
}; }
{ const _cn = colnav; colnav = function () { _cn.apply(this, arguments); const n = $("#colnav"); if (!n || ui.view !== "quadro") return; if (!$(".bv-or", n)) n.insertAdjacentHTML("afterbegin", `<button type="button" class="bv-or" data-act="bvOrient" aria-label="Trocar a direção do quadro" title="Trocar entre quadro na horizontal e na vertical">${bvOn() ? "⇆ Horizontal" : "⇅ Vertical"}</button>`); bvApply(); }; }
{ const _ca = colActive; colActive = function () { if (!bvOn()) return _ca.apply(this, arguments);
  const v = $("#view"), n = $("#colnav"); if (!v || !n || ui.view !== "quadro") return; const top = v.getBoundingClientRect().top + 60; let best = null;
  $$(".col", v).forEach(c => { if (c.getBoundingClientRect().top <= top) best = c; }); best = best || $(".col", v); if (!best) return;
  let on = null; $$("button[data-c]", n).forEach(b => { const a = b.dataset.c === best.dataset.col; b.classList.toggle("on", a); if (a) on = b; });
  if (on && n.dataset.act !== best.dataset.col) { n.dataset.act = best.dataset.col; n.scrollTo({ left: on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2, behavior: "smooth" }); } }; }
acts.bvOrient = () => { state.settings.boardVert = !state.settings.boardVert; save(); const n = $("#colnav"); if (n) n.dataset.key = ""; ui.enter = true; render(); $("#view").scrollTo(0, 0); toast(state.settings.boardVert ? "⇅ Quadro na vertical: as colunas ficam uma embaixo da outra. Deslize o card para os lados para trocar de coluna." : "⇆ Quadro na horizontal de volta"); haptic(10); };
acts.bvColl = el => { const id = el.dataset.v, m = state.settings.vColl = state.settings.vColl || {}; m[id] = !m[id]; save(); const c = $(`.col[data-col="${id}"]`); if (c) { c.classList.toggle("vcoll", m[id]); el.setAttribute("aria-expanded", !m[id]); } haptic(6); };
{ const _gc = acts.goCol; acts.goCol = el => { if (!bvOn()) return _gc(el); const id = el.dataset.v, c = $(`.col[data-col="${id}"]`); if (!c) return; const m = state.settings.vColl || {}; if (m[id]) { m[id] = false; save(); c.classList.remove("vcoll"); } const v = $("#view"); v.scrollTo({ top: v.scrollTop + c.getBoundingClientRect().top - v.getBoundingClientRect().top - 6, behavior: "smooth" }); }; }
/* arrastar com o dedo (toque longo): rola para cima/baixo perto das bordas */
{ const _dp = dragPlace; dragPlace = function (x, y, touch) { _dp.apply(this, arguments); if (!bvOn() || !drag || !drag.started) return; const m = $("#view"), r = m.getBoundingClientRect(), z = 80; if (y > r.bottom - z) m.scrollTop += 14; else if (y < r.top + z) m.scrollTop -= 14; }; }
/* deslizar o card: direita = próxima coluna, esquerda = coluna anterior */
const BVS = { c: null };
function bvNb(t, d) { const cs = cols(boardOf(t)), i = cs.findIndex(c => c.id === t.col); return cs[i + d] || null; }
$("#view").addEventListener("pointerdown", e => {
  if (!bvOn() || e.pointerType !== "touch" || ui.view !== "quadro") return; const k = e.target.closest(".card[data-id]"); if (!k || k.classList.contains("mini") || e.target.closest("button,input,label,a")) return;
  const t = task(k.dataset.id); if (!t) return;
  BVS.c = k; BVS.x = e.clientX; BVS.y = e.clientY; BVS.on = false; BVS.dx = 0; BVS.lvl = 0; BVS.pid = e.pointerId; BVS.w = k.offsetWidth;
  const nx = bvNb(t, 1), pv = bvNb(t, -1), bg = $(".bv-bg", k);
  if (bg) { $(".r", bg).innerHTML = nx ? (nx.done ? "✓ <b>Concluir</b>" : `➜ <b>${esc(nx.name)}</b>`) : "Última coluna"; $(".l", bg).innerHTML = pv ? `<b>${esc(pv.name)}</b> ⟵` : "Primeira coluna"; }
}, true);
window.addEventListener("pointermove", e => {
  const k = BVS.c; if (!k || e.pointerId !== BVS.pid) return; if (touchDrag || (hold && hold.fired)) { bvReset(k); BVS.c = null; return; }
  const dx = e.clientX - BVS.x, dy = e.clientY - BVS.y;
  if (!BVS.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { BVS.c = null; return; } if (Math.abs(dx) < 12) return; BVS.on = true; clearTimeout(hold && hold.t); hold = null; k.classList.add("bv-sw"); }
  const t = task(k.dataset.id), nb = t && bvNb(t, dx > 0 ? 1 : -1), lim = nb ? BVS.w * .8 : 40, x = Math.sign(dx) * Math.min(Math.abs(dx), lim);
  BVS.dx = dx; k.style.setProperty("--sx", x + "px"); k.classList.toggle("bv-r", dx > 0); k.classList.toggle("bv-l", dx < 0);
  const lvl = nb && Math.abs(dx) > Math.min(110, BVS.w * .3) ? 1 : 0; k.classList.toggle("bv-arm", !!lvl); k.style.setProperty("--sp", Math.min(1, Math.abs(x) / (BVS.w * .3)).toFixed(2));
  if (lvl !== BVS.lvl) { BVS.lvl = lvl; if (lvl) haptic(12); }
}, { passive: true });
function bvReset(k) { k.classList.add("bv-back"); k.style.setProperty("--sx", "0px"); k.classList.remove("bv-arm", "bv-r", "bv-l"); setTimeout(() => k.classList.remove("bv-back", "bv-sw"), 300); }
const bvEnd = e => {
  const k = BVS.c; if (!k || e.pointerId !== BVS.pid) return; BVS.c = null; if (!BVS.on) return;
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 80);
  const t = task(k.dataset.id), nb = t && bvNb(t, BVS.dx > 0 ? 1 : -1);
  if (!BVS.lvl || !nb || e.type === "pointercancel") return bvReset(k);
  k.classList.add("bv-go"); k.style.setProperty("--sx", (BVS.dx > 0 ? 1 : -1) * BVS.w * 1.1 + "px");
  setTimeout(() => { const was = isDone(t); snapshotUndo("Movido para " + nb.name); moveTask(t.id, nb.id); t.updated = Date.now(); save(); render(); if (typeof fxLand === "function") fxLand(t.id, !was && isDone(t)); }, 220);
};
window.addEventListener("pointerup", bvEnd, true); window.addEventListener("pointercancel", bvEnd, true);
addEventListener("hashchange", () => setTimeout(bvApply, 0));
