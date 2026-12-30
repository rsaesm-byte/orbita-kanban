/* ===== Foco do dia: deslizar o card — direita muda a etapa (longe = concluir), esquerda muda o prazo (longe = amanhã) ===== */
function foNext(t) { const cs = cols(boardOf(t)), i = cs.findIndex(c => c.id === t.col); return cs.slice(i + 1).find(() => true) || null; }
{ const _rf = renderFoco; renderFoco = function () {
  _rf.apply(this, arguments);
  const w = $(".fo-wrap"); if (!w) return;
  const h = $(".fo-head", w); if (h && !$(".fo-hint", w)) h.insertAdjacentHTML("afterend", `<p class="fo-hint"><span class="fo-hi">👉</span><span>Deslize o card para a <b>direita</b> para a próxima etapa (até o fim = concluir) · para a <b>esquerda</b> para mudar o prazo (até o fim = amanhã). Toque na etapa ▸ para escolher outra.</span></p>`);
  $$(".fo-card", w).forEach(c => { const m = $(".fo-main", c), id = m && m.dataset.id, t = id && task(id); if (!t) return; c.dataset.id = id;
    const cl = col(t.col), nx = foNext(t), meta = $(".meta", m);
    if (meta && cl) meta.insertAdjacentHTML("afterbegin", `<button type="button" class="fo-stage" data-act="foStage" data-id="${id}" title="Mudar a etapa">▸ ${esc(cl.name)}</button> `);
    const fg = document.createElement("div"); fg.className = "fo-fg"; while (c.firstChild) fg.appendChild(c.firstChild);
    c.innerHTML = `<div class="fo-bg r"><span class="fo-a1">${nx && !nx.done ? `➜ <b>${esc(nx.name)}</b>` : `✓ <b>Concluir</b>`}</span><span class="fo-a2">✓ <b>Concluir</b></span></div><div class="fo-bg l"><span class="fo-a1">📅 <b>Mudar prazo</b></span><span class="fo-a2">🌅 <b>Amanhã</b></span></div>`; c.appendChild(fg); c.classList.add("fo-sw");
  });
}; }
const FOS = { el: null };
function foAct(c, kind) {
  const id = c.dataset.id, t = task(id); if (!t) return;
  const fly = (dir, fn) => { const fg = $(".fo-fg", c); c.classList.add("fo-fly"); fg.style.transition = "transform .28s cubic-bezier(.4,0,.6,1), opacity .28s"; fg.style.transform = `translateX(${dir * 110}%)`; fg.style.opacity = "0"; c.style.setProperty("--fh", c.offsetHeight + "px"); setTimeout(() => { c.classList.add("fo-shrink"); }, 200); setTimeout(fn, 430); };
  if (kind === "next") { const nx = foNext(t); if (!nx || nx.done) return foAct(c, "done"); fly(1, () => { snapshotUndo("Movido para " + nx.name); moveTask(id, nx.id); t.updated = Date.now(); save(); render(); }); }
  else if (kind === "done") fly(1, () => acts.foDone({ dataset: { id } }));
  else if (kind === "tomorrow") fly(-1, () => foDue(t, 1, "Prazo: amanhã"));
  else if (kind === "pick") { foSnap(c); foSheet(c, t); }
  haptic && haptic(14);
}
function foDue(t, days, lab, exact) {
  const tm = (t.due || "").slice(11) || ""; snapshotUndo(lab);
  t.due = days == null && !exact ? "" : (exact || dkey(sod(Date.now()) + days * DAY)) + (tm ? "T" + tm : "");
  t.updated = Date.now(); save(); render(); if (lab) toast("📅 " + lab);
}
function foSnap(c) { const fg = $(".fo-fg", c); if (!fg) return; fg.style.transition = "transform .35s cubic-bezier(.2,1.4,.3,1)"; fg.style.transform = ""; c.classList.remove("arm1", "arm2", "dl", "dr"); }
function foSheetClose() { const s = $("#fo-sheet"); if (s) { s.classList.add("out"); setTimeout(() => s.remove(), 180); } }
function foSheet(c, t) {
  foSheetClose(); const nextMon = (() => { const d = new Date(sod(Date.now())); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return Math.round((d - sod(Date.now())) / DAY); })();
  const di = dueInfo(t), opts = [["📅", "Hoje", 0], ["🌅", "Amanhã", 1], ["📆", "Depois de amanhã", 2], ["🗓️", "Próxima segunda", nextMon], ["⏭️", "Daqui a 1 semana", 7]];
  const s = document.createElement("div"); s.id = "fo-sheet"; s.className = "fo-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-label", "Mudar prazo");
  s.innerHTML = `<div class="fo-sh-h"><b>📅 Novo prazo</b><small>${esc(t.title)}${di ? ` · agora: ${esc(di.label)}` : " · sem prazo"}</small></div>
    <div class="fo-sh-g">${opts.map(([e, l, d], i) => { const dd = new Date(sod(Date.now()) + d * DAY); return `<button type="button" style="--i:${i}" data-d="${d}" data-l="${l}"><span>${e}</span><b>${l}</b><small>${dd.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })}</small></button>`; }).join("")}
    <label class="fo-sh-pick" style="--i:5"><span>🔎</span><b>Escolher dia</b><input type="date" value="${(t.due || "").slice(0, 10)}" aria-label="Escolher dia do prazo"></label>
    ${t.due ? `<button type="button" class="fo-sh-x" style="--i:6" data-d="x"><span>✖️</span><b>Tirar o prazo</b><small class="nc">fica sem data</small></button>` : ""}</div>`;
  document.body.appendChild(s);
  const r = c.getBoundingClientRect(), mob = innerWidth < 640;
  if (!mob) { s.style.left = Math.max(10, Math.min(innerWidth - s.offsetWidth - 10, r.left + r.width - s.offsetWidth)) + "px"; const below = r.bottom + 8 + s.offsetHeight < innerHeight; s.style.top = (below ? r.bottom + 8 : Math.max(10, r.top - s.offsetHeight - 8)) + "px"; } else s.classList.add("mob");
  requestAnimationFrame(() => s.classList.add("in"));
  s.addEventListener("click", e => { const b = e.target.closest("button[data-d]"); if (!b) return; foSheetClose(); if (b.dataset.d === "x") foDue(t, null, "Prazo removido"); else foDue(t, +b.dataset.d, "Prazo: " + b.dataset.l.toLowerCase()); });
  $("input", s).addEventListener("change", e => { const v = e.target.value; if (!v) return; foSheetClose(); foDue(t, 0, "Prazo: " + new Date(v + "T12:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }), v); });
  setTimeout(() => { const off = e => { if (!s.contains(e.target)) { foSheetClose(); document.removeEventListener("pointerdown", off, true); } }; document.addEventListener("pointerdown", off, true); }, 0);
}
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#fo-sheet")) { e.stopPropagation(); foSheetClose(); } }, true);
acts.foStage = el => { const t = task(el.dataset.id); if (!t) return; if (typeof rwCardSub === "function" && typeof radOpen === "function") { const cs = cols(boardOf(t)); radOpen(rwCardSub(t.id, "Mudar a etapa", cs.map((c, i) => ({ ic: c.done ? "✅" : i === 0 ? "📥" : "📋", n: c.name, cur: c.id === t.col, d: c.done ? "Conclui a tarefa" : `Etapa ${i + 1} de ${cs.length}`, fn: () => { snapshotUndo("Movido para " + c.name); moveTask(t.id, c.id); t.updated = Date.now(); save(); render(); } })), cs.findIndex(c => c.id === t.col))); RW.cfg.back = null; } };
/* o gesto */
document.addEventListener("pointerdown", e => {
  if (ui.view !== "foco" || e.button > 0) return; const c = e.target.closest && e.target.closest(".fo-card.fo-sw"); if (!c || e.target.closest("button:not(.fo-main),input,a")) return;
  FOS.el = c; FOS.x = e.clientX; FOS.y = e.clientY; FOS.dx = 0; FOS.on = false; FOS.id = e.pointerId; FOS.w = c.offsetWidth; FOS.lvl = 0;
});
document.addEventListener("pointermove", e => {
  const c = FOS.el; if (!c || e.pointerId !== FOS.id) return; const dx = e.clientX - FOS.x, dy = e.clientY - FOS.y;
  if (!FOS.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { FOS.el = null; return; } if (Math.abs(dx) < 10) return; FOS.on = true; try { c.setPointerCapture(e.pointerId); } catch {} c.classList.add("dragging"); }
  e.preventDefault(); const fg = $(".fo-fg", c), max = FOS.w * .92, ease = Math.sign(dx) * Math.min(Math.abs(dx), max) ; FOS.dx = dx;
  fg.style.transition = "none"; fg.style.transform = `translateX(${ease}px) rotate(${(ease / FOS.w * 2).toFixed(2)}deg)`;
  const t1 = Math.min(90, FOS.w * .22), t2 = Math.max(t1 + 60, FOS.w * .55), a = Math.abs(dx), lvl = a > t2 ? 2 : a > t1 ? 1 : 0;
  c.classList.toggle("dr", dx > 0); c.classList.toggle("dl", dx < 0); c.classList.toggle("arm1", lvl === 1); c.classList.toggle("arm2", lvl === 2);
  c.style.setProperty("--sw", Math.min(1, a / t2).toFixed(3));
  if (lvl !== FOS.lvl) { FOS.lvl = lvl; if (lvl) haptic && haptic(lvl === 2 ? 18 : 8); }
}, { passive: false });
const foEnd = e => {
  const c = FOS.el; if (!c || (e && e.pointerId !== FOS.id)) return; FOS.el = null; c.classList.remove("dragging");
  if (!FOS.on) return; suppressClick = true; setTimeout(() => { suppressClick = false; }, 60);
  const lvl = FOS.lvl, dir = Math.sign(FOS.dx);
  if (!lvl || (e && e.type === "pointercancel")) return foSnap(c);
  if (dir > 0) foAct(c, lvl === 2 ? "done" : "next"); else foAct(c, lvl === 2 ? "tomorrow" : "pick");
};
document.addEventListener("pointerup", foEnd); document.addEventListener("pointercancel", foEnd);
