/* ===== Quadro na vertical (celular): colunas empilhadas, recolhíveis, e deslizar o card para trocar de coluna ===== */
const BV_MQ = matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 1000px)");
const bvOn = () => !!state.settings.boardVert;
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
acts.bvOrient = () => { state.settings.boardVert = !state.settings.boardVert; save(); const n = $("#colnav"); if (n) n.dataset.key = ""; ui.enter = true; render(); $("#view").scrollTo(0, 0); toast(state.settings.boardVert ? (BV_MQ.matches ? "⇅ Quadro na vertical: as colunas ficam uma embaixo da outra. Deslize o card: direita = próxima fase, esquerda = ações rápidas." : "⇅ Quadro na vertical: colunas empilhadas e cards em grade. Arraste os cards entre as colunas; ▾ recolhe uma coluna.") : "⇆ Quadro na horizontal de volta"); haptic(10); };
acts.bvColl = el => { const id = el.dataset.v, m = state.settings.vColl = state.settings.vColl || {}; m[id] = !m[id]; save(); const c = $(`.col[data-col="${id}"]`); if (c) { c.classList.toggle("vcoll", m[id]); el.setAttribute("aria-expanded", !m[id]); } haptic(6); };
{ const _gc = acts.goCol; acts.goCol = el => { if (!bvOn()) return _gc(el); const id = el.dataset.v, c = $(`.col[data-col="${id}"]`); if (!c) return; const m = state.settings.vColl || {}; if (m[id]) { m[id] = false; save(); c.classList.remove("vcoll"); } const v = $("#view"); v.scrollTo({ top: v.scrollTop + c.getBoundingClientRect().top - v.getBoundingClientRect().top - 6, behavior: "smooth" }); }; }
/* arrastar com o dedo (toque longo): rola para cima/baixo perto das bordas */
{ const _dp = dragPlace; dragPlace = function (x, y, touch) { _dp.apply(this, arguments); if (!bvOn() || !drag || !drag.started) return; const m = $("#view"), r = m.getBoundingClientRect(), z = 80; if (y > r.bottom - z) m.scrollTop += 14; else if (y < r.top + z) m.scrollTop -= 14; }; }
/* deslizar o card: direita = próxima fase (até o fim = concluir); esquerda = ações rápidas (até o fim = fase anterior) */
const BVS = { c: null };
function bvNb(t, d) { const cs = cols(boardOf(t)), i = cs.findIndex(c => c.id === t.col); return cs[i + d] || null; }
function bvDoneCol(t) { return cols(boardOf(t)).find(c => c.done) || null; }
$("#view").addEventListener("pointerdown", e => {
  if (!bvOn() || e.pointerType !== "touch" || ui.view !== "quadro") return; const k = e.target.closest(".card[data-id]"); if (!k || k.classList.contains("mini") || e.target.closest("button,input,label,a")) return;
  const t = task(k.dataset.id); if (!t) return;
  BVS.c = k; BVS.x = e.clientX; BVS.y = e.clientY; BVS.on = false; BVS.dx = 0; BVS.lvl = 0; BVS.pid = e.pointerId; BVS.w = k.offsetWidth;
  const nx = bvNb(t, 1), pv = bvNb(t, -1), dc = bvDoneCol(t), bg = $(".bv-bg", k);
  if (bg) { $(".r", bg).innerHTML = `<i class="a1">${nx ? (nx.done ? "✓ <b>Concluir</b>" : `➜ <b>${esc(nx.name)}</b>`) : "Última fase"}</i><i class="a2">${dc && !isDone(t) ? "✓ <b>Concluir</b>" : nx ? `➜ <b>${esc(nx.name)}</b>` : "Última fase"}</i>`;
    $(".l", bg).innerHTML = `<i class="a1"><b>Ações rápidas</b> ⚡</i><i class="a2">${pv ? `<b>${esc(pv.name)}</b> ⟵` : "Primeira fase"}</i>`; }
}, true);
window.addEventListener("pointermove", e => {
  const k = BVS.c; if (!k || e.pointerId !== BVS.pid) return; if (touchDrag || (hold && hold.fired) || (typeof BVH !== "undefined" && BVH.active)) { bvReset(k); BVS.c = null; return; }
  const dx = e.clientX - BVS.x, dy = e.clientY - BVS.y;
  if (!BVS.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { BVS.c = null; return; } if (Math.abs(dx) < 12) return; BVS.on = true; clearTimeout(hold && hold.t); hold = null; if (typeof BVH !== "undefined") { clearTimeout(BVH.t); BVH.t = 0; } k.classList.add("bv-sw"); }
  const x = Math.sign(dx) * Math.min(Math.abs(dx), BVS.w * .9), a = Math.abs(dx), t1 = Math.min(100, BVS.w * .26), t2 = Math.max(t1 + 70, BVS.w * .58);
  const t = task(k.dataset.id); let lvl = a > t2 ? 2 : a > t1 ? 1 : 0;
  if (t && dx > 0 && lvl && !bvNb(t, 1)) lvl = 0; if (t && dx < 0 && lvl === 2 && !bvNb(t, -1)) lvl = 1;
  BVS.dx = dx; k.style.setProperty("--sx", x + "px"); k.classList.toggle("bv-r", dx > 0); k.classList.toggle("bv-l", dx < 0); k.classList.toggle("bv-arm", lvl === 1); k.classList.toggle("bv-arm2", lvl === 2); k.style.setProperty("--sp", Math.min(1, a / t2).toFixed(2));
  if (lvl !== BVS.lvl) { BVS.lvl = lvl; if (lvl) haptic(lvl === 2 ? 18 : 10); }
}, { passive: true });
function bvReset(k) { k.classList.add("bv-back"); k.style.setProperty("--sx", "0px"); k.classList.remove("bv-arm", "bv-arm2", "bv-r", "bv-l"); setTimeout(() => k.classList.remove("bv-back", "bv-sw"), 300); }
function bvMove(k, t, c, dir) { k.classList.add("bv-go"); k.style.setProperty("--sx", dir * BVS.w * 1.1 + "px"); setTimeout(() => { const was = isDone(t); snapshotUndo("Movido para " + c.name); moveTask(t.id, c.id); t.updated = Date.now(); save(); render(); if (typeof fxLand === "function") fxLand(t.id, !was && isDone(t)); }, 220); }
const bvEnd = e => {
  const k = BVS.c; if (!k || e.pointerId !== BVS.pid) return; BVS.c = null; if (!BVS.on) return;
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 80);
  const t = task(k.dataset.id), lvl = BVS.lvl, dir = Math.sign(BVS.dx);
  if (!t || !lvl || e.type === "pointercancel") return bvReset(k);
  if (dir > 0) { const dc = bvDoneCol(t), nx = bvNb(t, 1); return bvMove(k, t, lvl === 2 && dc && !isDone(t) ? dc : nx, 1); }
  if (lvl === 2) return bvMove(k, t, bvNb(t, -1), -1);
  bvReset(k); bvSheet(k, t);
};
window.addEventListener("pointerup", bvEnd, true); window.addEventListener("pointercancel", bvEnd, true);
/* folha de ações rápidas (esquerda) */
function bvSheet(k, t) {
  typeof foSheetClose === "function" && foSheetClose(); $("#bv-sheet") && $("#bv-sheet").remove();
  const id = t.id, di = dueInfo(t), pv = bvNb(t, -1), nx = bvNb(t, 1), dc = bvDoneCol(t), done = isDone(t), run = state.timer && state.timer.id === id, oc = cols(boardOf(t)).find(c => !c.done);
  const s = document.createElement("div"); s.id = "bv-sheet"; s.className = "fo-sheet bv-sheet mob"; s.setAttribute("role", "dialog"); s.setAttribute("aria-label", "Ações rápidas do card");
  const dues = [["Hoje", 0], ["Amanhã", 1], ["+3 dias", 3], ["+7 dias", 7]];
  s.innerHTML = `<div class="fo-sh-h"><b>⚡ Ações rápidas</b><small>${esc(t.title)} · ${esc((col(t.col) || {}).name || "")}${di ? " · " + esc(di.label) : ""}</small></div>
    <div class="bvs-l">Prioridade</div><div class="bvs-pr">${PRI.map((p, i) => `<button type="button" data-a="pri" data-v="${i}" class="${t.priority === i ? "on" : ""}" style="--pc:var(--p${i});--i:${i}"><i></i>${p}</button>`).join("")}</div>
    <div class="bvs-l">Prazo</div><div class="bvs-du">${dues.map(([l, d], i) => `<button type="button" data-a="due" data-v="${d}" style="--i:${i + 4}">${l}<small>${new Date(sod(Date.now()) + d * DAY).toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit" })}</small></button>`).join("")}<label style="--i:8">📅<input type="date" value="${(t.due || "").slice(0, 10)}" aria-label="Escolher dia"></label>${t.due ? `<button type="button" data-a="due" data-v="x" class="x" style="--i:9">Sem prazo</button>` : ""}</div>
    <div class="bvs-l">Fase e mais</div><div class="bvs-ac">
      <button type="button" data-a="prev" ${pv ? "" : "disabled"} style="--i:10"><span>⏮️</span>${pv ? esc(pv.name) : "Primeira fase"}</button>
      <button type="button" data-a="next" ${nx ? "" : "disabled"} style="--i:11"><span>⏭️</span>${nx ? esc(nx.name) : "Última fase"}</button>
      ${done ? `<button type="button" data-a="reopen" ${oc ? "" : "disabled"} style="--i:12"><span>↩️</span>Reabrir</button>` : `<button type="button" data-a="done" class="ok" ${dc ? "" : "disabled"} style="--i:12"><span>✅</span>Concluir</button>`}
      <button type="button" data-a="timer" style="--i:13"><span>${run ? "⏸️" : "⏱️"}</span>${run ? "Pausar" : "Cronometrar"}</button>
      <button type="button" data-a="open" style="--i:14"><span>🔎</span>Abrir</button>
      <button type="button" data-a="wheel" style="--i:15"><span>◎</span>Mais na roda</button></div>`;
  document.body.appendChild(s); requestAnimationFrame(() => s.classList.add("in")); haptic(8);
  const close = () => { s.classList.add("out"); setTimeout(() => s.remove(), 180); document.removeEventListener("pointerdown", off, true); };
  const off = e => { if (!s.contains(e.target)) close(); };
  setTimeout(() => document.addEventListener("pointerdown", off, true), 0);
  const fin = lab => { t.updated = Date.now(); save(); render(); if (lab) toast(lab); };
  s.addEventListener("click", e => { const b = e.target.closest("button[data-a]"); if (!b || b.disabled) return; const a = b.dataset.a, v = b.dataset.v; close();
    if (a === "pri") { snapshotUndo("Prioridade: " + PRI[+v]); t.priority = +v; fin(); }
    else if (a === "due") { const tm = (t.due || "").slice(11); snapshotUndo(v === "x" ? "Prazo removido" : "Prazo mudado"); t.due = v === "x" ? "" : dkey(sod(Date.now()) + +v * DAY) + (tm ? "T" + tm : ""); fin(); }
    else if (a === "prev" || a === "next" || a === "done" || a === "reopen") { const c = a === "prev" ? pv : a === "next" ? nx : a === "done" ? dc : oc, was = isDone(t); snapshotUndo((a === "done" ? "Tarefa concluída" : "Movido para " + c.name)); moveTask(id, c.id); fin(); if (typeof fxLand === "function") fxLand(id, !was && isDone(t)); }
    else if (a === "timer") toggleTimer(id); else if (a === "open") openTask(id); else if (a === "wheel") rwCardOpen(id);
  });
  $("input", s).addEventListener("change", e => { const v = e.target.value; if (!v) return; close(); const tm = (t.due || "").slice(11); snapshotUndo("Prazo mudado"); t.due = v + (tm ? "T" + tm : ""); fin(); });
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#bv-sheet")) { e.stopPropagation(); $("#bv-sheet").remove(); } }, true);
addEventListener("hashchange", () => setTimeout(bvApply, 0));

/* computador: botão ⇅/⇆ na faixa de filtros */
{ const _rc = renderChrome; renderChrome = function () { _rc.apply(this, arguments); const ch = $("#strip .chips"); if (ch && !$(".bv-or2", ch)) ch.insertAdjacentHTML("afterbegin", `<button class="chip bv-or2${bvOn() ? " on" : ""}" data-act="bvOrient" title="Trocar entre colunas lado a lado (horizontal) e empilhadas (vertical)">${bvOn() ? "⇆ Horizontal" : "⇅ Vertical"}</button>`); }; }
{ const _o = acts.bvOrient; acts.bvOrient = () => { _o(); renderChrome(); }; }
/* na vertical do computador os cards ficam em grade: coloca o espaço do card pelo x e pelo y */
{ const _dp2 = dragPlace; dragPlace = function (x, y, touch) { _dp2.apply(this, arguments); const d = drag; if (!bvOn() || !d || !d.started || !d.ph) return;
  const c = document.elementFromPoint(x, y), colEl = c && c.closest(".col"); if (!colEl) return; const list = $(".col-list", colEl), ks = $$(".card:not(.lifted)", list).filter(k => k !== d.ph);
  const before = ks.find(k => { const r = k.getBoundingClientRect(); return y < r.top || (y <= r.bottom && x < r.left + r.width / 2); }); if (before) { if (d.ph.nextSibling !== before) list.insertBefore(d.ph, before); } else if (list.lastElementChild !== d.ph) list.append(d.ph); }; }
