/* ===== Quadro horizontal repaginado: visão geral com minimapa, cabeçalhos com termômetro, colunas recolhíveis em faixa ===== */
function bhStats(list) { let over = 0, today = 0, open = 0; list.forEach(t => { if (isDone(t)) return; open++; const di = dueInfo(t); if (di) { if (di.ms < 0) over++; else if (di.day === 0) today++; } }); return { over, today, open, n: list.length }; }
{ const _rb = renderBoard; renderBoard = function () {
  _rb.apply(this, arguments); if (bvOn()) return;
  const v = $("#view"), board = $(".board", v); if (!board) return;
  const tasks = live(), cs = cols(), coll = state.settings.vColl || {}, startD = sod(Date.now());
  let tot = { over: 0, today: 0, open: 0 }, doneToday = tasks.filter(t => t.doneAt && t.doneAt >= startD).length;
  const per = cs.map(c => { const l = tasks.filter(t => t.col === c.id).filter(passes), s = bhStats(l); tot.over += s.over; tot.today += s.today; tot.open += s.open; return { c, s, l }; });
  /* cabeçalho de cada coluna: recolher, termômetro e alertas */
  per.forEach(({ c, s }) => { const col = $(`.col[data-col="${c.id}"]`, board); if (!col) return; const h = $(".col-h", col); col.classList.toggle("vcoll", !!coll[c.id]);
    if (h && !$(".bv-tg", h)) h.insertAdjacentHTML("afterbegin", `<button type="button" class="bv-tg bh-tg" data-act="bvColl" data-v="${c.id}" aria-expanded="${!coll[c.id]}" title="${coll[c.id] ? "Abrir" : "Recolher"} a coluna" aria-label="${coll[c.id] ? "Abrir" : "Recolher"} a coluna">▾</button>`);
    const n = Math.max(1, s.n), wip = c.wip ? Math.min(1, s.n / c.wip) : 0;
    h.insertAdjacentHTML("afterend", `<div class="bh-meter" title="${s.over} atrasada(s) · ${s.today} para hoje · ${s.open - s.over - s.today} no prazo ou sem prazo${c.done ? "" : ""}"><i class="o" style="flex:${s.over}"></i><i class="t" style="flex:${s.today}"></i><i class="r" style="flex:${Math.max(0, s.n - s.over - s.today)}"></i>${c.wip ? `<b class="w${s.n > c.wip ? " x" : ""}" style="left:${wip * 100}%"></b>` : ""}</div>${s.over || s.today ? `<div class="bh-al">${s.over ? `<span class="o">⚠ ${s.over} atrasada${s.over > 1 ? "s" : ""}</span>` : ""}${s.today ? `<span class="t">📅 ${s.today} hoje</span>` : ""}</div>` : ""}`);
    col.insertAdjacentHTML("beforeend", `<button type="button" class="bh-strip" data-act="bvColl" data-v="${c.id}" title="Abrir a coluna ${esc(c.name)}"><span class="bh-sn">${esc(c.name)}</span><b>${s.n}</b>${s.over ? `<i class="o">${s.over}</i>` : ""}</button>`);
  });
  /* visão geral com minimapa no topo */
  const total = per.reduce((a, x) => a + x.s.n, 0), doneN = per.filter(x => x.c.done).reduce((a, x) => a + x.s.n, 0), pct = total ? Math.round(doneN / total * 100) : 0;
  const ov = document.createElement("div"); ov.className = "bh-ov" + (ui.en ? " enter" : "");
  ov.innerHTML = `<div class="bh-st"><span><b>${tot.open}</b> abertas</span>${tot.over ? `<span class="o"><b>${tot.over}</b> atrasadas</span>` : ""}${tot.today ? `<span class="t"><b>${tot.today}</b> para hoje</span>` : ""}<span class="d"><b>${doneToday}</b> concluídas hoje</span></div>
    <div class="bh-map" role="navigation" aria-label="Minimapa do quadro: toque numa coluna para ir até ela">${per.map(({ c, s }, i) => `<button type="button" class="bh-seg${coll[c.id] ? " cl" : ""}" data-act="goCol" data-v="${c.id}" style="--ch:${c.hue};flex:${s.n + 1};--i:${i}" title="${esc(c.name)}: ${s.n} tarefa(s)${s.over ? `, ${s.over} atrasada(s)` : ""}"><span>${esc(c.name)}</span><b>${s.n}</b>${s.over ? `<i></i>` : ""}</button>`).join("")}<span class="bh-win" aria-hidden="true"></span></div>
    <div class="bh-pc" title="${doneN} de ${total} tarefas na coluna de concluídas"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="p" cx="18" cy="18" r="15" style="stroke-dasharray:${(94.2 * pct / 100).toFixed(1)} 94.2"/></svg><b>${pct}%</b></div>`;
  v.insertBefore(ov, v.firstChild); requestAnimationFrame(bhWin);
}; }
function bhWin() { const v = $("#view"), w = $(".bh-win", v), map = $(".bh-map", v), b = $(".board", v); if (!w || !map || !b) return; const sw = b.scrollWidth || v.scrollWidth, f = Math.min(1, v.clientWidth / sw), x = v.scrollLeft / Math.max(1, sw); w.style.left = (x * 100).toFixed(2) + "%"; w.style.width = (f * 100).toFixed(2) + "%"; w.hidden = f >= .99; }
$("#view").addEventListener("scroll", () => { if (ui.view === "quadro" && !bvOn()) { cancelAnimationFrame(bhWin.r); bhWin.r = requestAnimationFrame(bhWin); } }, { passive: true });
addEventListener("resize", () => { if (ui.view === "quadro") bhWin(); });
/* roda do mouse no fundo do quadro rola para os lados */
$("#view").addEventListener("wheel", e => { if (ui.view !== "quadro" || bvOn() || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; if (e.target.closest(".col, .bh-ov, .menu, input, textarea")) return; const v = $("#view"); if (v.scrollWidth <= v.clientWidth) return; e.preventDefault(); v.scrollLeft += e.deltaY; }, { passive: false });
/* recolher na horizontal anima a largura */
{ const _bc = acts.bvColl; acts.bvColl = el => { _bc(el); if (!bvOn()) { const id = el.dataset.v, m = state.settings.vColl || {}, seg = $(`.bh-seg[data-v="${id}"]`); if (seg) seg.classList.toggle("cl", !!m[id]); const b = $(`.col[data-col="${id}"] .bh-tg`); if (b) b.setAttribute("aria-expanded", !m[id]); setTimeout(bhWin, 320); } }; }
{ const _g = acts.goCol; acts.goCol = el => { if (!bvOn()) { const id = el.dataset.v, m = state.settings.vColl || {}; if (m[id]) { m[id] = false; save(); const c = $(`.col[data-col="${id}"]`); if (c) c.classList.remove("vcoll"); const s = $(`.bh-seg[data-v="${id}"]`); if (s) s.classList.remove("cl"); setTimeout(() => _g(el), 260); return; } } _g(el); const c = $(`.col[data-col="${el.dataset.v}"]`); if (c && !bvOn()) { c.classList.remove("bh-flash"); void c.offsetWidth; c.classList.add("bh-flash"); } }; }
/* apagar coluna: um apagador passa por cima, como numa lousa, e a coluna some */
{ const _del = acts.colDel; acts.colDel = el => {
  const id = el.dataset.id, col = $(`.col[data-col="${id}"]`);
  if (cols().length < 2 || ui.armed !== "col" + id || !col || (typeof fxOn === "function" && !fxOn()) || matchMedia("(prefers-reduced-motion: reduce)").matches) return _del(el);
  if (col.classList.contains("erasing")) return;
  $$("details.menu[open]").forEach(d => d.open = false);
  const W = col.offsetWidth, H = Math.min(col.offsetHeight, innerHeight * 1.2), rows = Math.max(3, Math.min(6, Math.round(H / 110))), pad = document.createElement("div");
  pad.className = "er-pad"; pad.innerHTML = `<i class="er-eraser" aria-hidden="true"><b></b></i>`; { const cr = col.getBoundingClientRect(); Object.assign(pad.style, { position: "fixed", left: cr.left + "px", top: cr.top + "px", width: W + "px", height: H + "px" }); } document.body.appendChild(pad); col.classList.add("erasing"); haptic([8, 30, 8, 30, 8]);
  const er = $(".er-eraser", pad), kf = []; for (let r = 0; r <= rows; r++) { const y = r / rows * (H - 30) - 10, l = -30, ri = W - 50; kf.push({ transform: `translate(${r % 2 ? ri : l}px, ${y}px) rotate(${r % 2 ? 8 : -8}deg)` }, { transform: `translate(${r % 2 ? l : ri}px, ${y + (H / rows) * .45}px) rotate(${r % 2 ? -8 : 8}deg)` }); }
  const dur = 1250; er.animate(kf, { duration: dur, easing: "ease-in-out", fill: "forwards" });
  col.style.setProperty("--erd", dur + "ms");
  const dust = setInterval(() => { const r = er.getBoundingClientRect(), c = pad.getBoundingClientRect(); for (let i = 0; i < 3; i++) { const d = document.createElement("i"); d.className = "er-dust"; d.style.left = (r.left - c.left + Math.random() * r.width) + "px"; d.style.top = (r.top - c.top + r.height * .7 + Math.random() * 8) + "px"; d.style.setProperty("--dx", (Math.random() * 30 - 15).toFixed(0) + "px"); d.style.setProperty("--s", (.5 + Math.random()).toFixed(2)); pad.appendChild(d); setTimeout(() => d.remove(), 900); } }, 45);
  setTimeout(() => { clearInterval(dust); col.classList.add("er-gone"); }, dur);
  setTimeout(() => { pad.remove(); if (ui.armed === "col" + id) _del(el); }, dur + 380);
}; }
