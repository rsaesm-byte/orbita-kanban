/* ===== Agenda (mês/semana) ===== */
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"], DSEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
ui.cal = { mode: "month", ref: ymd(new Date()) };
function renderAgenda() {
  const c = ui.cal, ref = new Date(c.ref + "T12:00:00"), today = ymd(new Date()), week = c.mode === "week";
  let a, n;
  if (week) { a = new Date(ref); a.setDate(a.getDate() - (a.getDay() + 6) % 7); n = 7; }
  else { const f = new Date(ref.getFullYear(), ref.getMonth(), 1); a = new Date(f); const f0 = (f.getDay() + 6) % 7; a.setDate(1 - f0); const last = new Date(ref.getFullYear(), ref.getMonth() + 1, 0); n = Math.ceil((f0 + last.getDate()) / 7) * 7; }
  const by = {}; live().filter(passes).forEach(t => { if (t.due) (by[t.due.slice(0, 10)] = by[t.due.slice(0, 10)] || []).push(t); });
  Object.values(by).forEach(l => l.sort((x, y) => (x.due.slice(11) || "99").localeCompare(y.due.slice(11) || "99") || x.priority - y.priority));
  const title = week ? `${dm(a)} a ${dm(new Date(+a + 6 * DAY))}` : `${MESES[ref.getMonth()][0].toUpperCase() + MESES[ref.getMonth()].slice(1)} de ${ref.getFullYear()}`;
  let cells = "";
  for (let i = 0; i < n; i++) { const d = new Date(a); d.setDate(a.getDate() + i); const k = ymd(d), l = by[k] || [], out = !week && d.getMonth() !== ref.getMonth(), max = week ? 99 : 3;
    cells += `<div class="ag-day ${k === today ? "today" : ""} ${out ? "out" : ""}" data-day="${k}"><div class="ag-n"><b>${d.getDate()}</b><span>${DSEM[d.getDay()]}</span><button class="ag-add" data-act="agAdd" data-day="${k}" aria-label="Nova tarefa em ${dm(d)}" title="Nova tarefa neste dia">+</button></div>`
      + l.slice(0, max).map(t => `<button class="ag-t p${t.priority} ${isDone(t) ? "done" : ""}" data-act="open" data-id="${t.id}" data-drag="${t.id}" title="${esc(t.title)}">${t.due.length > 10 ? `<i>${t.due.slice(11)}</i>` : ""}${esc(t.title)}</button>`).join("")
      + (l.length > max ? `<button class="ag-more" data-act="agWeek" data-day="${k}">+${l.length - max} mais</button>` : "") + `</div>`; }
  const nod = live().filter(t => !t.due && !isDone(t)).length;
  $("#view").innerHTML = `<div class="pad${ui.en}"><div class="ag-bar"><button class="btn sm" data-act="agNav" data-v="-1" aria-label="Anterior">‹</button><h2 class="ag-title">${title}</h2><button class="btn sm" data-act="agNav" data-v="1" aria-label="Próximo">›</button><button class="btn sm" data-act="agNav" data-v="0">Hoje</button><span class="spacer"></span><div class="seg"><button class="${week ? "" : "on"}" data-act="agMode" data-v="month">Mês</button><button class="${week ? "on" : ""}" data-act="agMode" data-v="week">Semana</button></div></div>
  <div class="ag-wd">${[...DSEM.slice(1), DSEM[0]].map(x => `<span>${x}</span>`).join("")}</div><div class="ag-grid ${week ? "wk" : ""}">${cells}</div>
  <p class="meta" style="margin:8px 2px 0">Arraste uma tarefa para outro dia para mudar o prazo (no celular, segure e arraste). ${nod ? nod + " tarefa(s) abertas sem prazo não aparecem aqui." : ""}</p></div>`;
}
(function agDrag() {
  let d = null;
  const dayAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest(".ag-day") : null; };
  const end = (cancel, ev) => { if (!d) return; clearTimeout(d.tm); if (d.ghost) { d.ghost.remove(); $$(".ag-day.over").forEach(x => x.classList.remove("over")); } const st = d; d = null; document.body.classList.remove("ag-dragging");
    if (!st.on || cancel) return; ui.noClick = Date.now(); const cell = dayAt(ev.clientX, ev.clientY), t = task(st.id); if (!cell || !t) return; const nd = cell.dataset.day; if (nd === t.due.slice(0, 10)) return;
    snapshotUndo("Prazo movido para " + dm(nd + "T12:00:00")); t.due = nd + (t.due.length > 10 ? "T" + t.due.slice(11) : ""); save(); render(); };
  document.addEventListener("pointerdown", e => { const b = e.target.closest && e.target.closest(".ag-t[data-drag]"); if (!b || e.button) return; d = { id: b.dataset.drag, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== "mouse", b };
    if (d.touch) d.tm = setTimeout(() => { if (d && !d.on) start(e.clientX, e.clientY); }, 380); });
  function start(x, y) { d.on = true; document.body.classList.add("ag-dragging"); d.ghost = d.b.cloneNode(true); d.ghost.className += " ag-ghost"; document.body.append(d.ghost); mv(x, y); if (navigator.vibrate) try { navigator.vibrate(12); } catch {} }
  function mv(x, y) { d.ghost.style.left = x + 8 + "px"; d.ghost.style.top = y + 8 + "px"; $$(".ag-day.over").forEach(z => z.classList.remove("over")); const c = dayAt(x, y); if (c) c.classList.add("over"); }
  document.addEventListener("pointermove", e => { if (!d) return; if (!d.on) { const m = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (d.touch) { if (m > 10) { clearTimeout(d.tm); d = null; } return; } if (m > 6) start(e.clientX, e.clientY); } else { e.preventDefault(); mv(e.clientX, e.clientY); } }, { passive: false });
  document.addEventListener("pointerup", e => end(false, e)); document.addEventListener("pointercancel", e => end(true, e));
  document.addEventListener("click", e => { if (ui.noClick && Date.now() - ui.noClick < 400 && e.target.closest && e.target.closest(".ag-t")) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener("touchmove", e => { if (d && d.on) e.preventDefault(); }, { passive: false });
})();
/* ===== Foco do dia ===== */
function renderFoco() {
  const all = live(), open = all.filter(t => !isDone(t)), nowD = new Date(), start = sod(Date.now());
  const over = open.filter(t => { const di = dueInfo(t); return di && di.ms < 0; }).sort((a, b) => score(b) - score(a));
  const tod = open.filter(t => { const di = dueInfo(t); return di && di.ms >= 0 && di.day === 0; }).sort((a, b) => score(b) - score(a));
  const rest = open.filter(t => !over.includes(t) && !tod.includes(t)).sort((a, b) => score(b) - score(a)).slice(0, 3);
  const doneToday = all.filter(t => t.doneAt && t.doneAt >= start).length, total = doneToday + over.length + tod.length;
  const card = t => { const di = dueInfo(t), run = state.timer && state.timer.id === t.id; return `<div class="fo-card p${t.priority}"><div class="fo-main" data-act="open" data-id="${t.id}" role="button" tabindex="0"><b>${esc(t.title)}</b><span class="meta">${t.ticket ? "#" + esc(t.ticket) + " · " : ""}${PRI[t.priority]}${t.check.length ? " · checklist " + t.check.filter(c => c.d).length + "/" + t.check.length : ""}</span></div>${di ? `<span class="due ${di.cls}">${di.label}</span>` : ""}<button class="btn sm ${run ? "on" : ""}" data-act="timer" data-id="${t.id}" aria-label="Cronômetro" title="Cronômetro">${ic("clock")}</button><button class="btn sm main" data-act="foDone" data-id="${t.id}" title="Concluir">${ic("check")}Concluir</button></div>`; };
  const sec = (h, l, e) => l.length ? `<section class="fo-sec"><h3>${h} <span class="meta">${l.length}</span></h3>${l.map(card).join("")}</section>` : "";
  const pct = total ? Math.round(doneToday / total * 100) : 100;
  $("#view").innerHTML = `<div class="pad${ui.en}"><div class="fo-wrap"><div class="fo-head"><div><h2 style="margin:0">Foco do dia</h2><span class="meta">${(x => x[0].toUpperCase() + x.slice(1))(nowD.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }))}</span></div><div class="fo-prog" title="Concluídas hoje"><b>${doneToday}</b><span class="meta">concluída(s) hoje</span><i><u style="width:${pct}%"></u></i></div></div>
  ${over.length || tod.length ? "" : `<p class="fo-empty">Nada atrasado nem para hoje. 🎉</p>`}${sec("⚠ Atrasadas", over)}${sec("📅 Para hoje", tod)}${sec("➡ Sugestão para adiantar", rest)}</div></div>`;
}
function reportData() {
  const N = ui.period, today = sod(Date.now()), start = today - (N - 1) * DAY, all = boardTasks(), open = all.filter(t => !t.archived && !isDone(t));
  const days = []; for (let i = 0; i < N; i++) days.push({ ts: start + i * DAY, c: 0, d: 0 });
  const idx = ts => Math.floor((sod(ts) - start) / DAY);
  let lead = 0, ln = 0;
  all.forEach(t => { const a = idx(t.createdAt); if (a >= 0 && a < N) days[a].c++; if (t.doneAt) { const b = idx(t.doneAt); if (b >= 0 && b < N) { days[b].d++; lead += t.doneAt - t.createdAt; ln++; } } });
  const created = days.reduce((a, d) => a + d.c, 0), done = days.reduce((a, d) => a + d.d, 0);
  const over = open.filter(t => { const d = dueInfo(t); return d && d.ms < 0; }).length;
  const byCol = cols().map(c => ({ name: c.name, hue: c.hue, n: all.filter(t => !t.archived && t.col === c.id).length }));
  const byPri = PRI.map((p, i) => ({ name: p, n: open.filter(t => t.priority === i).length }));
  const byTag = state.tags.map(g => ({ name: g.name, hue: g.hue, n: open.filter(t => t.tags.includes(g.id)).length })).filter(x => x.n).sort((a, b) => b.n - a.n);
  const time = all.reduce((a, t) => a + spent(t), 0);
  return { N, days, created, done, over, open: open.length, lead: ln ? lead / ln : 0, byCol, byPri, byTag, time };
}
function renderReports() {
  const r = reportData(), W = Math.max(320, $("#view").clientWidth - 62), H = 220, L = 30, B = 24, T = 10, max = Math.max(1, ...r.days.map(d => Math.max(d.c, d.d))), step = Math.ceil(max / 4), top = step * 4;
  const y = v => T + (H - T - B) * (1 - v / top), bw = (W - L) / r.N, w = Math.max(3, Math.min(14, bw / 2 - 2)), every = Math.ceil(r.N / 10);
  let g = ""; for (let i = 0; i <= 4; i++) { const yy = y(i * step); g += `<line x1="${L}" x2="${W}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/><text x="${L - 6}" y="${yy + 4}" text-anchor="end">${i * step}</text>`; }
  r.days.forEach((d, i) => {
    const cx = L + bw * i + bw / 2;
    if (d.c) g += `<rect x="${cx - w - 1}" y="${y(d.c)}" width="${w}" height="${y(0) - y(d.c)}" rx="2" fill="var(--s1)" data-tip="${dm(d.ts)} · Criadas: ${d.c}"/>`;
    if (d.d) g += `<rect x="${cx + 1}" y="${y(d.d)}" width="${w}" height="${y(0) - y(d.d)}" rx="2" fill="var(--s2)" data-tip="${dm(d.ts)} · Concluídas: ${d.d}"/>`;
    if (i % every === 0 || i === r.N - 1) g += `<text x="${cx}" y="${H - 6}" text-anchor="middle">${dm(d.ts)}</text>`;
  });
  const hb = (list, color) => { const m = Math.max(1, ...list.map(x => x.n)); return list.map(x => `<div class="hbar" data-tip="${esc(x.name)}: ${x.n}"><span>${esc(x.name)}</span><div><i style="width:${x.n / m * 100}%;--c:${color(x)}"></i></div><b>${x.n}</b></div>`).join(""); };
  const tot = r.byPri.reduce((a, x) => a + x.n, 0), C = 2 * Math.PI * 54; let off = 0, arcs = "";
  r.byPri.forEach((x, i) => { if (!x.n) return; const len = x.n / tot * C; arcs += `<circle cx="75" cy="75" r="54" fill="none" stroke="var(--p${i})" stroke-width="20" stroke-dasharray="${Math.max(0, len - 2)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)" data-tip="${x.name}: ${x.n}"/>`; off += len; });
  const leadTxt = r.lead ? (r.lead >= DAY ? (r.lead / DAY).toFixed(1).replace(".", ",") + " dias" : fmtDur(r.lead)) : "–";
  $("#view").innerHTML = `<div class="pad enter"><div class="rep-head"><h2>Relatório</h2><div class="seg">${[7, 14, 30].map(n => `<button class="${r.N === n ? "on" : ""}" data-act="period" data-v="${n}">${n} dias</button>`).join("")}</div><span class="spacer"></span><button class="btn" data-act="copyRep">${ic("copy")}Copiar resumo</button><button class="btn" data-act="repPdf">Relatório em PDF</button><button class="btn" data-act="repCsv">Relatório em CSV</button><button class="btn" data-act="csv">CSV das tarefas</button></div>
  <div class="kpis">
    <div class="kpi"><small>Abertas</small><b>${r.open}</b><span>em ${cols().filter(c => !c.done).length} colunas</span></div>
    <div class="kpi"><small>Concluídas</small><b>${r.done}</b><span>nos últimos ${r.N} dias</span></div>
    <div class="kpi"><small>Criadas</small><b>${r.created}</b><span>nos últimos ${r.N} dias</span></div>
    <div class="kpi ${r.over ? "alert" : ""}"><small>Atrasadas</small><b>${r.over}</b><span>${r.over ? "precisam de atenção" : "tudo em dia"}</span></div>
    <div class="kpi"><small>Tempo até concluir</small><b>${leadTxt}</b><span>média no período</span></div>
    <div class="kpi"><small>Tempo cronometrado</small><b>${fmtDur(r.time)}</b><span>total registrado</span></div>
  </div>
  <div class="grid">
    <div class="panel wide"><h3>Criadas e concluídas por dia</h3><p>Últimos ${r.N} dias</p><div class="legend"><span><i style="background:var(--s1)"></i>Criadas</span><span><i style="background:var(--s2)"></i>Concluídas</span></div>
      <div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tarefas criadas e concluídas por dia">${g}</svg></div>
      <details class="data"><summary>Ver os números em tabela</summary><div class="tbl-wrap"><table><thead><tr><th>Dia</th><th>Criadas</th><th>Concluídas</th></tr></thead><tbody>${r.days.map(d => `<tr><td>${dm(d.ts)}</td><td class="num">${d.c}</td><td class="num">${d.d}</td></tr>`).join("")}</tbody></table></div></details></div>
    <div class="panel"><h3>Tarefas por coluna</h3><p>Onde o trabalho está parado agora</p>${hb(r.byCol, x => `oklch(0.62 0.13 ${x.hue})`)}</div>
    <div class="panel"><h3>Abertas por prioridade</h3><p>${tot} tarefas abertas</p><div class="donut"><svg viewBox="0 0 150 150" role="img" aria-label="Abertas por prioridade"><circle cx="75" cy="75" r="54" fill="none" stroke="var(--surface2)" stroke-width="20"/>${arcs}<text x="75" y="82" text-anchor="middle" style="font:700 26px var(--display);fill:var(--ink)">${tot}</text></svg>
      <ul>${r.byPri.map((x, i) => `<li class="p${i}"><i></i>${x.name}<b>${x.n}</b></li>`).join("")}</ul></div></div>
    <div class="panel"><h3>Abertas por tag</h3><p>Uma tarefa pode ter mais de uma tag</p>${r.byTag.length ? hb(r.byTag, x => `oklch(0.62 0.13 ${x.hue})`) : `<div class="empty">Nenhuma tarefa aberta com tag</div>`}</div>
  </div></div>`;
}
function reportText() {
  const r = reportData(), nx = nextUp();
  return [`Relatório: ${board().name} (${new Date().toLocaleDateString("pt-BR")})`, `Período: últimos ${r.N} dias`, `Abertas: ${r.open} | Atrasadas: ${r.over}`, `Criadas: ${r.created} | Concluídas: ${r.done}`, `Tempo cronometrado: ${fmtDur(r.time)}`, "", "Por coluna:", ...r.byCol.map(x => `- ${x.name}: ${x.n}`), "", "Abertas por prioridade:", ...r.byPri.map(x => `- ${x.name}: ${x.n}`), "", ...(pending().length ? ["Pendências com prazo próximo:", ...pending().map(p => `- ${p.t.ticket ? "#" + p.t.ticket + " " : ""}${p.t.title} (${p.di.label})`)] : []), ...(nx ? ["", "Próxima sugerida: " + nx.title] : [])].join("\n");
}
function csvText() {
  const q = s => '"' + String(s ?? "").replace(/"/g, '""') + '"';
  const csvNames = [...new Set(state.models.flatMap(m => m.fields.map(f => f.name)))];
  const head = ["Quadro", "Chamado", "Tarefa", "Coluna", "Prioridade", "Prazo", "Tags", "Checklist", "Tempo (min)", "Criada em", "Concluída em", "Arquivada", "Observações", "Informações adicionais", "Modelo", ...csvNames, "Diário", ...state.fields.map(f => f.name)];
  return "﻿" + [head.map(q).join(";"), ...state.tasks.map(t => [bname(t), t.ticket, t.title, col(t.col).name, PRI[t.priority], t.due.replace("T", " "), t.tags.map(tag).filter(Boolean).map(g => g.name).join(", "), t.check.length ? t.check.filter(c => c.d).length + "/" + t.check.length : "", Math.round(spent(t) / 6e4), fmtDT(t.createdAt), t.doneAt ? fmtDT(t.doneAt) : "", t.archived ? "sim" : "", plain(t.notes), t.extra.filter(x => x.k || x.v).map(x => x.k + ": " + x.v).join(" | "), modelOf(t).name, ...csvNames.map(n => { const f = modelOf(t).fields.find(x => x.name === n); return f ? fieldText(f, (t.info || {})[f.id]) : ""; }), diaryOf(t).map(e => fmtD(e.date || "") + " " + (e.theme || "Geral") + ": " + plain(e.html)).join(" | "), ...state.fields.map(f => t.custom[f.id] ?? "")].map(q).join(";"))].join("\r\n");
}
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const fxOn = () => !calm.matches && !state.settings.calm && state.settings.depth > 0;
function transit(kind, fn) {   // troca de visão ou de quadro girando a cena em 3D
  const v = $("#view"), el = v.firstElementChild; ui.enter = true;
  if (!fxOn() || !el) return fn();
  const P = "perspective(1600px) ", o = () => (v.scrollLeft + v.clientWidth / 2) + "px " + (v.scrollTop + v.clientHeight * .4) + "px";
  const out = kind === "turn" ? "translateX(-22%) rotateY(62deg) scale(.9)" : "translateY(5%) rotateX(-46deg) scale(.92)", inn = kind === "turn" ? "translateX(22%) rotateY(-62deg) scale(.9)" : "translateY(-5%) rotateX(46deg) scale(.92)";
  el.style.transformOrigin = o();
  el.animate([{ transform: P, opacity: 1 }, { transform: P + out, opacity: 0 }], { duration: 190, easing: "ease-in", fill: "forwards" }).onfinish = () => {
    fn(); const n = v.firstElementChild; if (!n) return; n.style.transformOrigin = o();
    n.animate([{ transform: P + inn, opacity: 0 }, { transform: P, opacity: 1 }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }).onfinish = () => { n.style.transformOrigin = ""; };
  };
}
function burst(x, y) {
  const box = document.createElement("div"); box.className = "burst"; box.style.left = x + "px"; box.style.top = y + "px"; document.body.append(box);
  for (let i = 0; i < 26; i++) { const p = document.createElement("i"); p.style.background = `oklch(0.74 0.17 ${HUES[i % 8]})`; box.append(p); const a = Math.random() * 6.28, r = 90 + Math.random() * 170;
    p.animate([{ transform: "translate3d(0,0,0)", opacity: 1 }, { transform: `translate3d(${(Math.cos(a) * r).toFixed(0)}px,${(Math.sin(a) * r - 70).toFixed(0)}px,${(Math.random() * 320 - 120).toFixed(0)}px) rotate3d(${Math.random().toFixed(2)},${Math.random().toFixed(2)},.3,${(400 + Math.random() * 600).toFixed(0)}deg)`, opacity: 0 }], { duration: 850 + Math.random() * 500, easing: "cubic-bezier(.1,.7,.3,1)", fill: "forwards" }); }
  setTimeout(() => box.remove(), 1500);
}
function fxLand(id, done) {
  if (!fxOn()) return; const c = $(`.card[data-id="${id}"]`); if (!c) return;
  c.animate([{ transform: "translateY(-20px) scale(1.08)" }, { transform: "translateY(3px) scale(.98)", offset: .6 }, { transform: "none" }], { duration: 440, easing: "ease-out" });
  if (done) { $(".card-in", c).animate([{ transform: "rotateY(0deg) translateZ(50px)" }, { transform: "rotateY(360deg) translateZ(0px)" }], { duration: 750, easing: "cubic-bezier(.2,.8,.2,1)" }); const r = c.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2); }
}
/* ---------- Manual do Usuário ---------- */
const MANUAL = () => {
  const step = (...a) => `<ol class="man-steps">${a.map(x => `<li><span>${x}</span></li>`).join("")}</ol>`;
  const note = (kind, label, t) => `<div class="man-note ${kind}"><b>${label}</b><span>${t}</span></div>`;
  const tip = t => note("tip", "Dica", t), warn = t => note("warn", "Cuidado", t), trick = t => note("trick", "Truque", t);
  const go = (label, v) => `<button class="btn sm man-try" data-act="manDo" data-v="${v}">${label}<span aria-hidden="true">→</span></button>`;
  const k = t => `<kbd>${t}</kbd>`;
  const grid = (...a) => `<div class="man-grid">${a.map(([h, p]) => `<div class="man-card"><h4>${h}</h4><p>${p}</p></div>`).join("")}</div>`;
  const S = [];
  const add = (grp, id, icon, t, lead, html, bridge) => S.push({ grp, id, icon, t, lead, html, bridge });

  add("Começando", "comecar", "play", "Comece por aqui", "Em três minutos você cria, move e conclui sua primeira tarefa. O resto do manual é para quando você quiser ir mais fundo.",
    step(`Clique em <b>Adicionar tarefa</b> no pé de uma coluna (ou aperte ${k("N")}), escreva <i>Trocar toner</i> e aperte ${k("Enter")}.`,
      `<b>Arraste</b> o cartão para a coluna ao lado quando mudar de etapa. No celular, segure o dedo no cartão por um instante e arraste.`,
      `Clique no <b>círculo</b> do cartão quando terminar: ele vai sozinho para a coluna de concluídas.`,
      `Seus dados já estão salvos no navegador. Para ter segurança extra, veja o capítulo <a href="#" data-act="manJump" data-v="salvar">Salvar seus dados</a>.`)
    + tip("Pense no quadro como uma parede de post-its: cada coluna é uma etapa do trabalho e cada cartão é uma tarefa que anda da esquerda para a direita."),
    "Agora que você já mexeu em um cartão, vamos entender cada pedaço da tela.");

  add("Começando", "tela", "search", "Conhecendo a tela", "Tudo o que você precisa está em quatro áreas. Saber onde cada uma fica já resolve metade das dúvidas.",
    grid(["Barra do topo", "Nome do quadro (com a setinha para trocar ou criar quadros), as abas <b>Quadro, Órbita, Lista, Agenda, Foco do dia, Relatórios, Notebook e Manual</b>, busca, <b>Nova tarefa</b>, sino de pendências, olho (ver o fundo), Atualizar e o menu <b>⋯</b>. No <b>⋯</b> ficam Configurações, Bloquear, Modo calmo, Modo cena, Layout, <b>Colar chamado</b>, <b>Relatório do dia</b>, o Manual e o <b>tamanho dos cartões</b> (A− 100% A+)."],
      ["Faixa de filtros", "Mostra a <b>próxima tarefa</b> sugerida e três seletores: <b>🚩 Prioridade</b> (marque uma ou várias), <b>⏰ Prazo</b> (Atrasadas, Hoje ou Próximos 7 dias) e <b>🏷 Tags</b>. Cada um abre uma lista; <b>Limpar</b> tira o filtro."],
      ["Colunas", "Cada coluna é uma etapa. O número ao lado do nome é quantas tarefas ela tem. No celular, uma barra de chips no topo leva você de coluna em coluna."],
      ["Cartões", "Cada cartão resume uma tarefa: chamado, prioridade, título, tags, prazo, checklist e tempo. Clique nele para abrir tudo."])
    + trick(`Aperte ${k("?")} em qualquer tela para ver a lista rápida de atalhos.`),
    "A primeira coisa que você vai querer organizar são os quadros.");

  add("Começando", "quadros", "copy", "Quadros", "Um quadro é um espaço de trabalho inteiro, com suas próprias colunas e tarefas. Use um para o trabalho, outro para a faculdade, outro para a vida pessoal.",
    step(`Clique no <b>nome do quadro</b> ou na setinha ao lado dele.`, `Para criar, clique em <b>Novo quadro</b> (o botão em destaque). Para trocar, clique no nome do quadro na lista.`,
      `Em <b>Quadro atual</b> você encontra: <b>Renomear</b>, <b>Duplicar quadro</b> (copia colunas e tarefas abertas), <b>Arquivar tarefas concluídas</b>, o <b>Modelo padrão</b> das novas tarefas e <b>Apagar este quadro</b>.`)
    + tip("O nome do quadro também pode ser editado direto na barra do topo: clique nele, digite e saia do campo.")
    + warn("Apagar um quadro apaga as tarefas dele, mas aparece um aviso com o botão <b>Desfazer</b> por alguns segundos.")
    + `<p class="man-try-row">${go("Abrir o menu de quadros", "boards")}</p>`,
    "Dentro de cada quadro, as colunas contam a história do seu fluxo.");

  add("O dia a dia", "colunas", "chev", "Colunas", "As colunas são as etapas do seu fluxo. Você pode ter quantas quiser, com o nome e a cor que fizer sentido.",
    step(`Clique nos <b>três pontinhos</b> do cabeçalho da coluna.`, `Escolha uma <b>cor</b>, defina um <b>Limite (WIP)</b>, marque <b>Coluna de concluídas</b> ou apague.`, `Para <b>mudar a ordem</b>, segure a alça <b>⋮⋮</b> no início do cabeçalho e arraste a lista para onde quiser (o menu também tem Mover para a esquerda/direita).`, `Para criar outra, use <b>+ Nova coluna</b> no fim do quadro.`)
    + grid(["Limite (WIP)", "É o máximo de tarefas que você aceita ter ao mesmo tempo naquela etapa. Passou do limite, o contador fica em alerta. Serve para não começar mil coisas e não terminar nenhuma."],
      ["Coluna de concluídas", "Tudo o que cai nela conta como feito (aparece riscado e entra nos relatórios). Pode haver mais de uma."],
      ["Arquivar", "Na coluna de concluídas, o menu tem <b>Arquivar tarefas desta coluna</b>: elas saem do quadro, mas continuam na busca e nos relatórios."], ["Arquivamento automático", "Tarefas concluídas há mais de <b>7 dias</b> vão sozinhas para o arquivo (o app avisa e dá para <b>Desfazer</b>). Mude o prazo ou desligue em <b>Configurações → ☁ App e dados → Arquivamento automático</b>. Veja e restaure em <b>Ver arquivadas</b>, no menu do quadro ou no Ctrl+K."])
    + tip("Clique no nome da coluna para renomear. Sem precisar abrir menu."),
    "Com as colunas prontas, é hora de criar tarefas do jeito mais rápido possível.");

  add("O dia a dia", "criar", "plus", "Criando tarefas", "Existem três caminhos. Escolha o que combina com o momento.",
    grid(["Botão Adicionar tarefa", "No pé de cada coluna. Abre uma caixinha: digite o nome e aperte Enter. A caixa continua aberta para você cadastrar várias seguidas. Esc fecha."],
      ["Nova tarefa", `Botão verde no topo ou tecla ${k("N")}. Cria na primeira coluna e já abre a gaveta para você preencher os detalhes.`],
      ["Captura rápida", `Escreva tudo numa linha só, com marcadores, e o sistema separa os campos para você.`])
    + `<div class="man-code"><span class="mono">Trocar toner <mark>#CH-48300</mark> <mark>!alta</mark> <mark>@amanha</mark> <mark>+Hardware</mark></span></div>`
    + `<table class="man-table"><tr><th>Marcador</th><th>O que faz</th><th>Exemplos</th></tr>
    <tr><td class="mono">#</td><td>Número do chamado</td><td class="mono">#CH-48300</td></tr>
    <tr><td class="mono">!</td><td>Prioridade</td><td class="mono">!critica &nbsp; !alta &nbsp; !media &nbsp; !baixa &nbsp; (ou !1 a !4)</td></tr>
    <tr><td class="mono">@</td><td>Prazo</td><td class="mono">@hoje &nbsp; @amanha &nbsp; @+3 (em 3 dias) &nbsp; @25/12</td></tr>
    <tr><td class="mono">+</td><td>Tag (cria se não existir)</td><td class="mono">+Rede &nbsp; +Faculdade</td></tr></table>`
    + trick(`Funciona também no campo de busca (${k("Ctrl")} ${k("K")}): digite a frase e escolha <b>Criar tarefa</b>.`),
    "Criada a tarefa, vamos ver o que cada pedaço do cartão quer dizer.");

  add("O dia a dia", "cartao", "note", "Entendendo o cartão", "O cartão é um resumo vivo da tarefa. Cada detalhe tem um significado.",
    `<div class="man-anat"><div class="man-card-demo"><div class="mcd-top"><span class="mono">#CH-48213</span><span class="mcd-pri">● CRÍTICA</span></div><div class="mcd-t"><i></i>Instalar certificado digital</div><div class="mcd-tags"><b>Suporte</b></div><div class="mcd-meta"><span>⏱ Vence hoje 17:00</span><span>☑ 1/3 · 33%</span></div><div class="mcd-ck"><i></i>Validar com o usuário<em>FALTA</em></div></div>
    <ul class="man-legend"><li><b>Cor da lateral e etiqueta</b> mostram a prioridade (crítica, alta, média, baixa).</li><li><b>Círculo</b> conclui a tarefa; clique de novo para reabrir.</li><li><b>Prazo</b> fica vermelho se atrasou, laranja se é hoje e amarelo se está perto.</li><li><b>1/3 · 33%</b> é o progresso do checklist.</li><li><b>Faixa do checklist</b> passa um item por vez, mostrando o que está <i>feito</i> e o que <i>falta</i>.</li><li><b>Ícone de virar</b> ⟲ mostra o verso do cartão, com o checklist completo.</li></ul></div>`
    + tip("<b>Marque itens sem abrir o cartão:</b> clique no item que está passando na faixa do checklist. Um clique marca, outro desmarca, e o ciclo pausa uns segundos para você conferir.")
    + trick("Botão direito no cartão abre um menu rápido: prioridade, prazo, mover de coluna, tags, cronômetro, duplicar, arquivar e apagar."),
    "Para editar de verdade, abra a gaveta da tarefa.");

  add("O dia a dia", "gaveta", "clip", "A gaveta da tarefa", "Clique em qualquer cartão e abre um painel com tudo sobre a tarefa, dividido em 5 abas: <b>Geral</b> (tipo, chamado, prioridade, prazo, tags, descrição), <b>Checklist</b> (passos, subtarefas e respostas prontas), <b>Notas</b> (observações e diário), <b>Dados</b> (modelo e campos do cartão, anexos e informações adicionais) e <b>Tempo</b> (cronômetro e calendário). A aba escolhida fica lembrada e você pode mudar a ordem das abas no botão <b>⇅</b>, ao lado delas. No celular, para <b>fechar</b> o painel ou qualquer janela (Configurações, Temas…), arraste para baixo a partir do topo do conteúdo. Para <b>trocar de aba rápido</b>: gire a roda do mouse em cima das abas, deslize dois dedos para os lados no touchpad ou, no celular, arraste o dedo para a esquerda ou direita no meio do painel. Tudo salva sozinho enquanto você digita.",
    grid(["Tarefa", "Título, número do chamado e descrição."], ["Prioridade e prazo", "Quatro níveis de prioridade; prazo com data e hora opcional."],
      ["Status", "Mostra em que pé está o atendimento (Novo, Em atendimento, Aguardando usuário…). Fica no topo do cartão aberto, em qualquer aba, e aparece colorido no cartão do quadro; clique nele no quadro para trocar rápido. Em <b>✎ Editar status</b> (ou Configurações → 🧩 Tipos e tags) você renomeia, troca a cor, muda a ordem arrastando pela alça ⠿ ou com ↑ ↓, cria e apaga status. Cada status pode ter uma <b>coluna</b> ligada (escolher o status move o cartão; mover o cartão troca o status), um <b>limite em horas</b> (o cartão mostra ⚠ quando passar) e <b>Pausa o prazo</b>: enquanto estiver nele, o prazo fica parado e é empurrado para frente quando sair (ex.: Aguardando usuário)."],
      ["Tags", "Etiquetas coloridas para busca e referência (Rede, Hardware, Faculdade…), sempre em ordem alfabética. Crie novas na hora; para renomear, trocar a cor ou apagar, use <b>✎ Editar tags</b> na tarefa ou <b>Configurações → 🧩 Tipos e tags</b>."], ["Checklist", "Passos da tarefa, com progresso automático no cartão."],
      ["Modelo e campos", "Campos extras de acordo com o modelo do cartão. Veja o capítulo Modelos."], ["Observações e diário", "Texto formatado (negrito, listas, cores) e o diário por tema e dia."],
      ["Anexos", "Imagens e arquivos. Clique na miniatura para ampliar."], ["Tempo e calendário", "Cronômetro e bloco de tempo no Outlook ou arquivo .ics."])
    + tip(`Na parte de baixo da gaveta ficam <b>Duplicar</b>, <b>Exportar .md</b> (para o Obsidian) e <b>Apagar</b>. Apagou sem querer? Use o <b>Desfazer</b> que aparece.`)
    + `<p class="man-try-row">${go("Criar uma tarefa e abrir a gaveta", "newTask")}</p>`,
    "A parte mais usada da gaveta é o checklist.");

  add("O dia a dia", "checklist", "check", "Checklist e modelos de checklist", "Quebre a tarefa em passos pequenos e acompanhe o progresso sem esforço.",
    step(`Na gaveta, em <b>Checklist</b>, digite um passo e aperte Enter. Repita para os outros.`, `Marque cada item ao concluir: a barra e o percentual do cartão atualizam na hora.`, `Ou marque direto no cartão, clicando no item da faixa que passa.`)
    + grid(["Tipos de serviço (modelos de card)", "Abra pelo botão <b>✎ Editar tipo</b> na tarefa (ou Configurações → Tipos de serviço). À esquerda ficam os tipos; clique em um para editar à direita, em 3 passos: <b>1. Campos do card</b> (os campos da aba Dados: renomeie, troque o tipo, tire com ✕, crie um novo ou use um que já existe), <b>2. Checklist</b> (adicione com Enter, reordene com ↑ ↓, apague com ✕) e <b>3. Mensagem de finalização</b>. <b>+ Novo tipo</b> pede o nome e deixa começar <i>em branco</i> ou <i>copiando um tipo existente</i> como base. <b>Duplicar</b> e <b>Apagar</b> ficam ao lado do nome. Na tarefa, escolha o Tipo de tarefa e a aba Dados mostra só os campos dele."], ["Largura do painel da tarefa", "No computador, arraste a <b>borda esquerda</b> do painel da tarefa (a barrinha no meio da borda) para deixá-lo mais largo ou mais estreito. O tamanho fica salvo. Dois cliques na borda voltam ao padrão."], ["Calendário", "Ao escolher uma data, o calendário abre com a semana começando na <b>segunda-feira</b>. A Agenda e o calendário do Notebook também começam na segunda."], ["Tamanho dos cartões", "Na tela do quadro, use os botões <b>A−</b> e <b>A+</b> na faixa de filtros (o número do meio volta ao padrão) ou arraste a <b>borda direita</b> de qualquer coluna. Também em <b>Configurações → Aparência → Tamanho</b>, arraste de 70% a 160% para deixar os cartões e as colunas menores ou maiores. Atalhos: <kbd>Alt</kbd> + <kbd>+</kbd> e <kbd>Alt</kbd> + <kbd>−</kbd>."], ["Modelo de checklist", "Um <b>Tipo de tarefa</b> (Formatação, Descarte, Certificado digital…) com os passos prontos. Na gaveta, escolha o tipo em <b>Tipo de tarefa</b> e o checklist vem junto; se o tipo tiver <b>mensagem de finalização</b>, o botão para copiá-la aparece logo abaixo (e ao concluir a tarefa o app oferece copiá-la). As <b>tags</b> ficam só para busca e referência."], ["Como criar", "Monte um checklist na gaveta e use <b>Salvar como modelo</b>. Crie, edite e apague tipos em <b>Configurações → Tipos de tarefa</b> (ou pela própria lista <b>Tipo de tarefa</b> na gaveta, com “Inserir novo tipo” e “Editar, renomear ou apagar”): ao criar, o app pede o nome, os itens do checklist e a mensagem de finalização (escolha da lista ou crie uma nova)."])
    + tip("Ótimo para rotinas repetidas, como o preventivo de uma sala ou a instalação de um equipamento: monte uma vez, reaproveite sempre."),
    "Se cada tipo de tarefa pede campos diferentes, use os modelos de cartão.");

  add("O dia a dia", "modelos", "pin", "Modelos de cartão e campos", "Um modelo define quais campos aparecem na gaveta. Chamado de TI precisa de máquina e patrimônio; matéria da faculdade precisa de professor e nota. Cada um tem seu modelo.",
    grid(["Trabalho JBS", "Máquina antiga e nova, patrimônio, Service Tag, pacote Office, licença 365, usuário, senha de rede, e-mail, ramal e celular."],
      ["Faculdade", "Curso/matéria, datas, aula atual e próxima, professor, notas das atividades e da prova, observações e dificuldade em estrelas. Tem <b>diário de anotações</b>."])
    + step(`Abra uma tarefa e, no topo dos dados, escolha o <b>Modelo</b>.`, `Preencha os campos. Eles salvam sozinhos.`, `Se você criar um campo novo em <b>Informações adicionais</b> que não existe no modelo, ao fechar a tarefa o app pergunta se quer <b>Adicionar ao modelo</b> (o campo e o valor passam para o modelo) ou deixar <b>Só nesta tarefa</b>. Use o botão <b>⚙ Modelo</b> para renomear o modelo, ligar o diário, definir como padrão do quadro, criar um modelo em branco, duplicar ou apagar.`)
    + `<h4 class="man-h4">Mexendo nos campos</h4>` + grid(["Renomear", "Clique no nome do campo e digite."], ["Reordenar", "Arraste pela alça <b>⋮⋮</b> para cima ou para baixo."], ["Apagar", "Botão ×. Há Desfazer."],
      ["Criar", "<b>+ Novo campo</b>, escolhendo o tipo: texto, número, data, estrelas, lista, telefone, e-mail, link, sim/não ou texto formatado."], ["Alfinete 📌", "Marca o campo para aparecer no cartão do quadro (ex.: data da prova, ramal)."], ["Vale para todos", "Mudou um campo? Muda em todos os cartões que usam aquele modelo."])
    + tip("O modelo padrão do quadro vale para as <b>novas</b> tarefas. Por isso o quadro da faculdade pode nascer já no modelo Faculdade: abra o menu do quadro e escolha em <b>Modelo padrão</b>.")
    + `<p class="man-try-row">${go("Ver os modelos nas Configurações", "settings")}</p>`,
    "Modelos com diário têm um recurso extra para registrar o dia a dia.");

  add("O dia a dia", "diario", "note", "Diário de anotações", "Um caderno dentro do cartão. Perfeito para aulas, atendimentos e qualquer coisa que evolui ao longo dos dias.",
    step(`No fim da gaveta, em <b>Diário de anotações</b>, clique em adicionar entrada.`, `Escolha o <b>dia</b>, escreva o <b>tema</b> (ex.: Banco de dados) e o texto formatado.`, `As entradas ficam <b>agrupadas por tema</b>, com as mais recentes primeiro. Use o filtro para ver só um tema.`)
    + tip("O diário só aparece em modelos com a opção ligada (o Faculdade já vem com ele). Ligue em <b>⚙ Modelo → Diário de anotações</b>.")
    + trick("O diário entra na busca (Ctrl K), no CSV e no .md do Obsidian, organizado por tema e data."),
    "Para sentir o ritmo do trabalho, use o cronômetro.");

  add("O dia a dia", "mover", "flip", "Arrastar, soltar e mover", "Mover cartões é a ação mais importante do quadro. Há mais de um jeito.",
    grid(["Mouse", "Clique, segure e arraste o cartão até a coluna desejada e solte."], ["Celular", "Segure o dedo no cartão por um instante (ele levanta e, se o aparelho permitir, vibra); depois arraste. Os chips de coluna no topo levam você de uma coluna à outra."],
      ["Menu do botão direito", "Em <b>Mover para</b>, escolha a coluna sem arrastar."], ["Círculo do cartão", "Conclui (vai para a coluna de concluídas) e reabre (volta para a primeira coluna aberta)."])
    + tip("A ordem dentro da coluna também vale: solte o cartão entre dois outros para posicionar."),
    "Quanto tempo uma tarefa leva? O cronômetro responde.");

  add("O dia a dia", "tempo", "clock", "Cronômetro e prazos", "Meça o tempo real das tarefas e nunca mais perca um prazo.",
    step(`No verso do cartão ou na gaveta, clique em <b>Cronometrar</b>. O contador aparece no cartão e só uma tarefa por vez fica correndo.`, `Clique em <b>Pausar</b> para parar. O tempo acumula entre as sessões.`, `Defina o <b>prazo</b> (e a hora, se quiser). O cartão muda de cor conforme o prazo chega.`)
    + grid(["Sino de pendências", "Lista as tarefas atrasadas e as que vencem nas próximas horas. A janela de aviso (24 h por padrão) é ajustável em Configurações."], ["Avisos do navegador", "Em Configurações → Avisos de prazo, ative para receber notificações com o app aberto."], ["Sons dos alertas", "Tocam em eventos como tarefa atrasada ou concluída. Dá para ajustar o volume ou desligar tudo no modo calmo."])
    + tip("Em <b>Relatórios</b> você vê o tempo total cronometrado e o tempo médio até concluir."),
    "Tem tarefa que volta todo dia ou toda semana? Veja como repetir.");
  add("O dia a dia", "repetir", "cal", "Tarefas que se repetem", "Rotinas como preventivo, relatório semanal ou pagamento mensal voltam sozinhas. Você define uma vez.",
    step(`Abra a tarefa e, em <b>Repetir</b>, escolha: todo dia, dias úteis, dias da semana que você marcar, toda semana, quinzenal, todo mês, todo ano a cada N dias, <b>Personalizado</b> (a cada 2 semanas, 3 meses… com os dias da semana que quiser) ou <b>Em datas que eu escolher</b>. Em todas dá para definir <b>Repetir até</b>.`, `Se a tarefa ainda não tinha prazo, o sistema usa hoje como ponto de partida.`, `Ao <b>concluir</b> (marcar o ✓ ou arrastar para Concluído), a próxima nasce na primeira coluna, com o prazo certo e o checklist zerado.`)
    + grid(["Cartão com ↻", "Mostra a regra de repetição, por exemplo <i>Toda semana</i> ou <i>seg qua sex</i>."], ["Concluiu sem querer?", "Reabra a tarefa: a cópia criada é removida e a repetição volta ao cartão original."], ["Atrasada?", "A próxima data é sempre depois de hoje: o sistema não cria o acúmulo de tarefas perdidas."])
    + tip("Para parar a repetição, abra o cartão e escolha <b>Não repetir</b>."),
    "Com muitas tarefas, filtros e busca poupam tempo.");

  add("O dia a dia", "busca", "search", "Filtros, busca e comandos", "Achar rápido é metade da produtividade.",
    grid(["Filtros da faixa", "Prioridade, prazo (Atrasadas, Hoje, 7 dias) e <b>🏷 Tags</b>: toque no botão Tags para abrir a lista com caixas de seleção (tem busca) e marque quantas quiser; as marcadas aparecem ao lado e tocar nelas tira o filtro. Combine quantos quiser. Para limpar, clique de novo ou use o comando <b>Limpar filtros</b>."], ["Filtros salvos", "Com algum filtro ligado, toque em <b>★ Salvar filtro</b>: ele vira um botão fixo na faixa (ex.: ★ Alta + Hoje). Renomeie ou apague em <b>Configurações</b>, na aba do quadro. Cada quadro tem os seus filtros."], ["Busca e comandos", `${k("Ctrl")} ${k("K")} (ou ${k("/")}) abre a busca. Digite parte do título, o número do chamado (#CH-48213), tag ou até texto de campos e do diário.`])
    + step(`Aperte ${k("Ctrl")} ${k("K")}.`, `Digite o que procura. Use ↑ ↓ para escolher e Enter para abrir.`, `Para executar uma ação, digite o nome dela: <i>tema</i>, <i>novo quadro</i>, <i>backup</i>, <i>csv</i>, <i>configurações</i>…`)
    + grid(["Atalhos da busca", "Comece com <code>&gt;</code> para ver <b>só comandos</b>, <code>/</code> para <b>só páginas do Notebook</b>, <code>#</code> para <b>só tarefas e chamados</b> e <code>?</code> para a <b>ajuda</b>. Os botões no rodapé da busca fazem o mesmo."], ["Recentes", "Com a busca vazia aparecem as tarefas e páginas que você abriu por último."], ["Páginas, cadernos e seções", "A busca acha páginas pelo título, pelas tags e por um trecho do texto (mostra o pedaço encontrado), e também cadernos, seções e divisórias para abrir direto."], ["Temas, ícones e colunas", "Digite <i>tema noir</i> ou <i>ícone prazo</i> para aplicar na hora, ou o nome de uma coluna para pular até ela no quadro."], ["Contas", "<i>12*8+4</i> ou <i>15% de 200</i>: Enter copia o resultado."], ["Criar", "Escreva um título e escolha <b>Criar tarefa</b> ou <b>Criar página</b>."])
    + trick("A busca também <b>cria</b> tarefas: escreva a frase com marcadores e escolha Criar tarefa.")
    + `<p class="man-try-row">${go("Abrir a busca agora", "palette")}</p>`,
    "Além do quadro, o sistema tem outras formas de enxergar as mesmas tarefas.");

  add("Visões", "orbita", "play", "Visão Órbita", "As mesmas tarefas, vistas como um sistema solar. Boa para decidir o que fazer agora sem se perder em listas.",
    grid(["Distância do sol = prazo", "Quanto mais perto do centro, mais urgente. O núcleo reúne atrasadas e de hoje."], ["Tamanho = prioridade", "Planeta grande pede mais atenção. Crítica é o maior."], ["Anel = checklist", "O anel ao redor do planeta enche conforme você marca os itens."], ["Cor", "Segue a prioridade: vermelho, laranja, amarelo e azul-acinzentado."])
    + step(`<b>Arraste</b> o espaço para girar e inclinar; solte e ele continua girando com inércia.`, `<b>Clique num planeta</b> para abrir a tarefa.`, `Passe o mouse (ou toque) na legenda dos painéis laterais para destacar os planetas correspondentes.`, `Use <b>Rever abertura</b> para rever a animação de entrada.`)
    + tip("A Órbita é desenhada pela <b>placa de vídeo (WebGL)</b> em alta resolução: fundo com nebulosas e estrelas cintilando, sol de plasma com manchas e coroa, e planetas 3D. Se o aparelho não tiver WebGL, ela usa automaticamente o modo anterior.")
    + tip("Cada planeta é uma esfera 3D desenhada em tempo real: tem relevo, faixas, nuvens ou oceanos, gira devagar e recebe a luz do sol (o lado oposto fica na sombra). O anel <b>até 3 dias</b> esquenta e solta uma fumacinha leve; o núcleo <b>agora</b> solta fumaça, brasas e chamas; e as <b>atrasadas</b> ficam em brasa, com rachaduras de lava.")
    + tip("O painel da direita mostra a <b>Próxima da fila</b>: a tarefa que o sistema sugere atacar primeiro.")
    + `<p class="man-try-row">${go("Ir para a Órbita", "view:orbita")}</p>`,
    "Se você prefere números e filtros, a Lista é o seu lugar.");

  add("Visões", "lista", "check", "Visão Lista", "Uma tabela com todas as tarefas, ótima para ordenar, conferir e achar prioridades.",
    step(`Clique no <b>título de uma coluna</b> da tabela (Chamado, Tarefa, Coluna, Prioridade, Prazo, Tempo) para ordenar. Clique de novo para inverter.`, `Clique em uma linha para abrir a tarefa.`, `Os filtros da faixa do topo também valem aqui.`)
    + tip("Quer levar a tabela para o Excel? Use o comando <b>Baixar CSV</b> na busca (Ctrl K) ou em Configurações → Dados.")
    + `<p class="man-try-row">${go("Ir para a Lista", "view:lista")}</p>`,
    "E para ver o todo, com gráficos, existem os Relatórios.");

  add("Visões", "agenda", "cal", "Agenda (calendário)", "Veja os prazos no mês ou na semana e remarque arrastando.",
    grid(["Mês e Semana", "Os botões no canto alternam a visão. As setas ‹ › andam no tempo e <b>Hoje</b> volta para a data atual."], ["Arrastar para remarcar", "Arraste uma tarefa para outro dia e o prazo muda (a hora é mantida). No celular, <b>segure</b> a tarefa por meio segundo e arraste. Aparece um aviso com <b>Desfazer</b>."], ["Nova tarefa no dia", "O <b>+</b> no canto de cada dia cria uma tarefa já com aquele prazo."], ["Filtros", "Os filtros da faixa também valem aqui. Tarefas sem prazo não aparecem."])
    + tip("Dias com muitas tarefas mostram <i>+N mais</i>: toque para abrir a semana daquele dia.")
    + `<p class="man-try-row">${go("Ir para a Agenda", "view:agenda")}</p>`,
    "Para decidir o que fazer agora, use o Foco do dia.");

  add("Visões", "foco", "check", "Foco do dia", "Uma tela só com o que importa hoje, sem distração.",
    grid(["Atrasadas e Para hoje", "Listas ordenadas por urgência. Cada tarefa tem <b>Concluir</b> (move para a coluna de concluídas) e cronômetro."], ["Sugestão para adiantar", "Até 3 tarefas abertas que valem adiantar se sobrar tempo."], ["Progresso", "O contador mostra quantas tarefas você concluiu hoje, com uma barra de progresso."], ["Quadro atual", "A tela mostra o quadro que está aberto. Troque de quadro para ver o foco dos outros."])
    + tip("Se tudo estiver em dia, a tela mostra 🎉. Atalho: aperte a tecla <b>5</b> para abri-la.")
    + `<p class="man-try-row">${go("Ir para o Foco do dia", "view:foco")}</p>`,
    "Agora um assunto importante: onde seus dados ficam guardados.");

  add("Visões", "relatorios", "bell", "Relatórios", "Números e gráficos para entender seu ritmo e mostrar resultado.",
    tip(`Relatórios e este Manual não ficam mais nas abas do topo, para deixar a barra mais limpa: abra <b>Configurações</b> (⚙) e use os botões <b>📊 Relatórios</b> e <b>📘 Manual do Usuário</b> logo no alto, ou procure por eles no ${k("Ctrl")} ${k("K")}.`) +
    grid(["Cartões de números", "Abertas, atrasadas, concluídas, criadas, tempo até concluir e tempo cronometrado."], ["Gráficos", "Abertas por prioridade e por tag, criadas e concluídas por dia, tarefas por coluna. Passe o mouse nas barras para ver o valor."])
    + tip(`Use o comando <b>Copiar resumo do relatório</b> (${k("Ctrl")} ${k("K")}) para colar um resumo pronto em e-mail ou chamado.`)
    + grid(["Relatório em PDF", "Botão <b>Relatório em PDF</b> no topo: gera um arquivo com os números, as tarefas concluídas no período, as atrasadas e as dos próximos 7 dias. Pronto para anexar em e-mail ou chamado."], ["Relatório em CSV", "Botão <b>Relatório em CSV</b>: os mesmos números em planilha (Excel). O botão <b>CSV das tarefas</b> continua baixando a lista completa de tarefas."])
    + tip("O período do relatório (7, 14 ou 30 dias) é o que está selecionado na tela quando você clica em baixar.")
    + `<p class="man-try-row">${go("Ir para os Relatórios", "view:relatorios")}</p>`,
    "Agora um assunto importante: onde seus dados ficam guardados.");

  add("Visões", "notebook", "book", "Notebook (estilo OneNote)", "Um caderno completo dentro do app, organizado como o OneNote: cadernos, seções, divisórias, subdivisórias e páginas com subpáginas, ligadas entre si e às suas tarefas.",
    step(`Abra a aba <b>Notebook</b>. À esquerda fica a <b>árvore</b>: <b>Caderno › Seção › Divisória › Subdivisória</b>. A setinha ▸ abre e fecha cada nível; o <b>＋</b> ao lado de um item cria um nível abaixo dele e o <b>✎</b> renomeia, troca a cor, move (↑ ↓ ⇤ ⇥) ou exclui.`, `No topo de cada página, as <b>abas coloridas</b> mostram onde ela está (Caderno › Seção › Divisória › Subdivisória), como as divisórias do OneNote: clique numa aba para ir até ela ou em <b>＋ Seção / ⇄ Trocar</b> para mudar a página de lugar. O ícone da página tem categorias de emojis, incluindo <b>TI e suporte</b>. No topo da lista, as <b>abas coloridas</b> são as seções do caderno. Ao escolher uma seção aparecem as <b>Divisórias</b> e <b>Subdivisórias</b> dela em pílulas, com <b>＋</b> para criar mais.`, `Toque em <b>＋ Página</b> (ou <b>Nova página</b>; a seta ▾ abre <b>modelos</b>). Digite o título e escreva: tudo é salvo sozinho.`)
    + grid(["Páginas e subpáginas", "Dentro de uma seção as páginas ficam em ordem manual, como no OneNote. Use <b>＋ Subpágina</b>, os botões <b>⇤ ⇥</b> (promover / tornar subpágina) e <b>↑ ↓</b>, ou, com a página selecionada na lista, <b>Tab</b>, <b>Shift+Tab</b> e <b>Alt+↑/↓</b>. Arraste uma página sobre outra: metade de cima coloca antes, metade de baixo depois, e mais para a direita vira subpágina. A setinha ▸ recolhe as subpáginas."], ["Editor visual", "O texto aparece já formatado enquanto você escreve. A faixa de cima tem <b>Estilo</b> (Normal, Títulos, Citação, Código), <b>N I S ab</b>, <b>marca-texto</b> 🖍 e <b>cor do texto</b> A (a setinha ▾ escolhe a cor), limpar formatação, marcadores, numeração, lista de tarefas ☑, recuo, destaque 💡, tabela, linha, código, ligar página e transformar a linha em tarefa."], ["Atalhos de escrita", "Comece a linha com <code>#</code>, <code>##</code>, <code>-</code>, <code>1.</code>, <code>[]</code> ou <code>&gt;</code> e um espaço para virar título, lista, checklist ou citação. <b>/</b> abre os blocos. Ctrl+B/I/U, Ctrl+Shift+X riscado, Ctrl+Alt+H marca-texto, Ctrl+Alt+1/2/3 títulos (0 volta ao normal), Ctrl+1 checklist, Ctrl+. marcadores, Ctrl+/ numeração. Tab recua listas e, na tabela, vai para a próxima célula (na última cria uma linha)."], ["Grifos que se ligam", "O marca-texto é contínuo: trechos grifados lado a lado viram uma faixa só, mesmo quebrando a linha. No rodapé de cada página aparecem os <b>Grifos desta página</b>, e em <b>🖍 Grifos de todas as páginas</b> (lateral) você vê tudo o que marcou, por cor, com link para a página de origem."], ["Ligações automáticas", "<code>[[</code> abre a lista de páginas para ligar (e <code>[[#</code> liga tarefas do quadro). Além disso, quando você escreve o <b>título de outra página</b>, ele vira link sozinho ao sair do texto (desligue no menu ⋯ em <b>Ligar menções automaticamente</b>). Clique num link para abrir a página."], ["Conexões (como no Obsidian)", "No rodapé de cada página, <b>🕸️ Conexões</b> desenha a página no centro, as que ela liga (seta cheia), as que ligam para ela (tracejado), as tarefas e um 2º nível mais claro. Clique num ponto para abrir. <b>Mapa completo</b> mostra todas as páginas."], ["Janelas ajustáveis", "Arraste as <b>bordas entre as colunas</b> (cadernos, lista de páginas e texto) para mudar a largura, como no OneNote. Arrastando até o fim a coluna some; o ☰ ou o <b>‹ Páginas</b> trazem de volta. Duplo clique na borda volta ao tamanho padrão."], ["Visual ou Markdown", "No topo da página, <b>Visual</b> é o editor formatado e <b>Markdown</b> mostra o texto puro (com Escrever, Dividir e Ler). Os dois editam a mesma página, e o arquivo exportado continua em .md (compatível com Obsidian)."])
    + grid(["Guias horizontais ou painel lateral", "Escolha como ver o Notebook. <b>Painel lateral</b> (padrão): a árvore de cadernos fica à esquerda. <b>Guias horizontais</b>, como no OneNote: os cadernos viram pílulas no topo e as seções viram <b>guias coloridas</b> logo abaixo, deixando mais espaço para escrever; o ☰ abre tags, calendário e ferramentas. Troque no seletor <b>Visualização</b> (com ícones animados): no modo painel ele fica no alto da lista de páginas; no modo guias, à direita da faixa dos cadernos. Também dá pelo Ctrl+K."], ["Ligar página e card", "Numa página, toque em <b>🔗 Vincular a um card</b> (ao lado da data de criação) e escolha o card. No topo da página aparece a faixa <b>Card do quadro</b> com o título, nº do chamado, <b>status</b>, coluna, prioridade, prazo e checklist, e os botões para <b>mudar o status</b> ali mesmo, abrir o card, trocar ou desvincular. No card, a linha <b>📓 Notebook</b> (logo abaixo do status) mostra as páginas ligadas e tem <b>🔗 Vincular página</b> e <b>＋ Nova página</b>, que já cria a página ligada ao card."], ["Animação do diário", "Ao entrar no Notebook, a tela inteira vira uma mesa com um diário de capa azul-marinho e detalhes dourados: ele abre, as folhas viram, no alto da página da direita aparece o nome do caderno que você usou por último e uma caneta esferográfica escreve a data de hoje à mão e só então o Notebook aparece (cerca de 3 segundos; um toque pula a animação). Em <b>Configurações → Aparência</b> você escolhe o <b>título</b> e uma <b>frase</b> para a capa (ou deixa em branco), testa com <b>▶ Ver</b> ou desliga a animação. Ela não aparece no <b>modo calmo</b> nem quando o sistema pede menos movimento."])
    + tip(`<b>Botão direito</b> numa página: abrir, favoritar, recortar, copiar, colar, <b>nova subpágina</b>, tornar subpágina, mover para qualquer seção, divisória ou subdivisória, exportar e excluir. Numa seção ou divisória: nova página, nova divisória dentro, renomear, subir, descer, mudar de nível e excluir (as páginas vão para o nível de cima, nada se perde). Arraste uma página para um item da árvore para movê-la (as subpáginas vão junto); segure <b>Ctrl</b> para copiar.`)
    + tip(`<b>Diário:</b> <b>Diário de hoje</b> ou um dia do <b>calendário</b> criam (ou abrem) a página do dia. <b>Imagens:</b> cole com Ctrl+V ou arraste para o texto; duplo clique amplia. Elas ficam guardadas neste navegador. <b>Arquivos .md/.txt</b> arrastados para o Notebook viram páginas. O botão ⛶ abre o <b>modo escrita</b> (Esc sai).`)
    + warn("As notas ficam salvas com o resto dos dados (navegador, arquivo e GitHub). Elas não têm senha própria: use o bloqueio do app para proteger.")
    + `<p class="man-try-row">${go("Abrir o Notebook", "view:notas")}</p>`,
    "Veja também subtarefas e dependências.");

  add("Visões", "subtarefas", "tick", "Subtarefas e dependências", "Quebre uma tarefa grande em partes e avise quando uma depende de outra.",
    step("Abra uma tarefa e, no bloco <b>Subtarefas</b>, escreva o título e pressione <b>Enter</b>. Cada subtarefa vira um cartão normal, ligado à tarefa principal.", "Marque a caixinha ao lado da subtarefa para concluí-la. No cartão principal aparece o andamento, como <b>⤷ 2/3</b>.")
    + grid(["Depende de", "No mesmo bloco, escolha a tarefa que precisa terminar antes. O cartão mostra <b>🔒 aguarda 1</b> enquanto ela estiver aberta."], ["Aviso, não bloqueio", "Se você concluir uma tarefa cujas dependências ainda estão abertas, o app avisa, mas deixa concluir."])
    + tip("Clique no nome da subtarefa ou da dependência para abri-la direto."),
    "Veja também como adiar avisos.");

  add("Ajustes", "avisos2", "bell", "Resumo do dia, soneca e silêncio", "Menos barulho, mais controle sobre os avisos de prazo.",
    grid(["Resumo do dia", "Ao abrir o app pela primeira vez no dia, ele mostra quantas tarefas vencem hoje e quantas estão atrasadas, com atalho para o <b>Foco do dia</b>. Desligue em <b>Configurações → Avisos</b>."], ["Soneca", "No sino, cada aviso tem <b>1 h</b>, <b>3 h</b> e <b>Amanhã 8h</b>. A tarefa some dos avisos até lá."])
    + grid(["Horário de silêncio", "Em <b>Configurações → Avisos</b> escolha o intervalo (ex.: 22:00 até 07:00). Nesse período não há sons nem notificações."], ["Busca melhor", "A busca (Ctrl+K) agora também encontra texto de checklist, nomes de anexos e subtarefas."])
    + warn("Sem servidor, os avisos só funcionam com o app aberto (ou instalado e ativo). Fechado por completo, o aparelho não consegue avisar."),
    "Para os ajustes de segurança, veja a lixeira.");

  add("Dados e segurança", "salvar", "tick", "Salvar seus dados", "O sistema salva sozinho a cada alteração. Entender onde ajuda a escolher o nível de segurança.",
    grid(["1. Neste navegador", "Sempre ativo. Se você limpar os dados do navegador, perde. Por isso existem as camadas abaixo."], ["2. Arquivo de dados", "No Chrome ou Edge do computador, conecte um arquivo .json em <b>Configurações → Dados</b>. Cada alteração é gravada nele (Ctrl+S grava na hora). Em uma pasta do OneDrive ou Google Drive, ele sincroniza entre computadores."],
      ["3. GitHub (nuvem)", "Veja o próximo capítulo: seus dados num Gist privado, acessível de qualquer máquina."], ["Backups", "<b>Baixar backup (JSON)</b> a qualquer momento e <b>Restaurar backup</b> para voltar no tempo. Sem arquivo conectado, o computador baixa cópias automáticas a cada 10 minutos com alterações. Além disso, o app guarda 10 versões no navegador e uma lixeira de 30 dias (capítulo Lixeira e backups)."])
    + warn("Se o indicador do topo disser <i>Salvo só no navegador. Reconecte o arquivo</i>, clique em Reconectar. O navegador pede permissão de novo a cada sessão.")
    + tip("O indicador do topo (abaixo do nome do quadro) mostra o estado: <i>Salvo no navegador às 19:31</i>, <i>Sincronizado com o GitHub</i>, etc."),
    "Para usar em mais de um computador, sincronize com o GitHub.");

  add("Dados e segurança", "sync", "cal", "Sincronizar entre computadores (GitHub)", "Abra o mesmo link em qualquer máquina e veja os mesmos dados. É gratuito e seus dados ficam num Gist <b>privado</b> da <b>sua</b> conta.",
    step(`Vá em <b>Configurações → Sincronizar entre computadores</b> e clique em <b>1. Criar token no GitHub</b>.`, `No GitHub, escolha <b>Generate token (classic)</b>, deixe marcada <b>somente</b> a caixa <b>gist</b> e gere. Copie o código (começa com <span class="mono">ghp_</span>).`, `Volte ao app, cole no campo e clique em <b>Conectar</b>. Pronto: o topo mostra <i>Sincronizado com o GitHub</i>.`, `Em outro computador, abra o link, repita só os passos 2 e 3 com <b>o mesmo token</b> ou gere outro na mesma conta. Seus dados aparecem.`)
    + grid(["Como funciona", "Cada alteração sobe em segundos. Mudanças de outros computadores chegam em até 1 minuto ou ao voltar para a aba."], ["Conflitos", "Se dois computadores mudarem ao mesmo tempo, os dados são combinados. Nada some; excluídos continuam excluídos."], ["Botões extras", "<b>Sincronizar agora</b>, <b>Enviar deste aparelho</b>, <b>Baixar do GitHub</b> e <b>Desconectar</b>."])
    + warn("O token é como uma senha para seus Gists. Nunca o compartilhe. Se outra pessoa for usar o sistema, ela deve criar o token <b>da conta dela</b>: os dados dela ficam separados dos seus.")
    + grid(["🔒 Criptografia com senha", "Depois de conectar, ligue <b>Criptografia</b> e crie uma senha (mín. 8 caracteres). Tudo é embaralhado neste aparelho (AES-256) antes de ir para o GitHub, então os dados dos colaboradores não ficam legíveis no Gist. Nos outros computadores, conecte o token e digite a mesma senha uma vez."], ["Esqueci a senha", "Os dados do GitHub não abrem sem ela. Os de cada aparelho continuam lá: desligue a criptografia e ligue de novo com uma senha nova para regravar o Gist."])
    + tip("Perdeu o token ou quer revogar? Apague em github.com/settings/tokens e conecte de novo com outro."),
    "Quer levar tarefas para outros programas? Veja as exportações.");

  add("Dados e segurança", "exportar", "note", "Exportar e integrar", "Seus dados são seus. Leve-os para onde precisar.",
    grid(["CSV (Excel)", "Todas as tarefas em planilha, com os campos de todos os modelos."], ["Markdown (.md)", "Por tarefa, pronto para o Obsidian, com propriedades no topo, campos, observações e diário por tema e data. Use <b>Exportar .md</b> na gaveta ou no botão direito."],
      ["Outlook e calendário", "Reserve um <b>bloco de tempo</b> na gaveta: abre o Outlook na web (conta de trabalho ou pessoal) ou baixa um arquivo .ics para qualquer calendário."], ["Backup JSON", "Cópia completa para restaurar em outro lugar."])
    + tip("Escolha a conta do Outlook em <b>Configurações → Calendário</b>."),
    "Para deixar o sistema com a sua cara, passe pela aparência.");

  add("Ajustes", "aparencia", "gear", "Aparência e conforto", "Deixe o sistema do seu jeito, em Configurações.",
    grid(["Tema e cor", "Automático, claro ou escuro, e cor de destaque (muda botões, barras e planetas). Veja também os <b>Temas</b> prontos logo abaixo."], ["Efeito 3D", "Desligado, Suave ou Total. Menos efeito = mais rápido em computadores simples."], ["Vidro e luz", "O brilho e a transparência dos cartões."], ["Cartões", "Confortável ou compacto (mais cartões por tela)."],
      ["Aberturas", "As animações de entrada do Quadro e da Órbita: sempre, só na 1ª vez ou desligadas. Clique em qualquer lugar ou Esc para pular."], ["Sons", "Liga, desliga, volume e botões para ouvir cada som."])
    + `<div class="man-hero-note"><div class="man-ico">${ic("leaf")}</div><div><h4>Modo calmo</h4><p>O botão de folha na barra do topo <b>desliga todas as animações e todos os sons</b> de uma vez, e achata o 3D. Ideal para concentração, computadores lentos ou quem se distrai com movimento. Clique de novo para voltar.</p>${go("Ligar ou desligar o modo calmo", "calm")}</div></div>`
    + `<div class="man-hero-note"><div class="man-ico">${ic("scene")}</div><div><h4>Modo cena</h4><p>O botão de <b>imagem</b> na barra do topo (ou <b>Alt+S</b>; <b>Alt+V</b> também funciona) recolhe todas as colunas, deixando só o título e a contagem, e as deixa <b>quase transparentes</b>. Assim dá para ver a animação de fundo dos temas (como <i>Metrópole</i>, <i>Terra</i> ou <i>Via Láctea</i>). Toque de novo para as tarefas voltarem.</p></div></div>`
    + `<h4 class="man-h4">🎨 Temas</h4><p>Em <b>Configurações → Temas</b> (ou Ctrl K → <i>Escolher tema</i>) há 56 temas completos, em duas abas: <b>🖼 Estáticos</b> (fundo parado, leves e econômicos) e <b>✨ Animados</b> (cenas em movimento no fundo). Dentro de cada aba eles ficam separados em <b>Escuros</b> e <b>Claros</b>. Cada um troca cores, fundo, fonte, arredondamento dos cartões e a cor do item selecionado. Toque no cartão do tema para aplicar na hora, sem fechar, e experimente à vontade.</p>`
    + grid(["Fliperama (escuro)", "Synthwave anos 80 em WebGL: sol listrado, montanhas neon, céu estrelado e grade em perspectiva correndo até o horizonte."], ["Terminal (escuro)", "Monitor antigo de fósforo verde: fonte de código, letras com brilho e linhas de varredura."], ["Abissal (escuro)", "Fundo do oceano em WebGL: raios de luz vindos da superfície, plâncton brilhante em várias profundidades e águas-vivas luminosas pulsando."], ["Bauhaus (claro)", "Formas primárias, contornos pretos grossos e sombras chapadas, estilo pôster."], ["Gelato (claro)", "Pastel de sorveteria: cada coluna ganha um sabor (cor) próprio."], ["Pérola (claro)", "Holográfico: fundo iridescente, cartões de vidro fosco e botões que mudam de cor."], ["Invadido (escuro)", "Hacker: a tela foi tomada. Janelas com logs suspeitos, alerta vermelho de ACESSO NÃO AUTORIZADO com contagem regressiva, origem sendo rastreada e falhas de imagem rasgando a tela, num monitor de tubo."], ["Clássico 95 (claro)", "Windows dos anos 90: área de trabalho verde-azulada com ícones, Bloco de notas digitando as tarefas, janela Copiando… com papéis voando e barra em blocos, aviso divertido, cursor e barra de tarefas com Iniciar e relógio. Bordas cinza em relevo."], ["Luna XP (claro)", "Windows dos anos 2000: céu com nuvens passando, colina verde com grama balançando, janela azul com painel de tarefas, botão verde iniciar e balões de aviso na bandeja."], ["Fluent 11 (escuro)", "Windows moderno: flor de luz azul girando, widgets de vidro fosco com relógio, clima e tarefas, barra centralizada e notificações deslizando no canto."], ["Commit (escuro)", "Programação: o histórico do git ao vivo, com ramos coloridos nascendo e se juntando ao main, commits com código e mensagem, e um terminal fazendo push, rodando os testes com ✓ verde, compilando e publicando."], ["Matrix Arco-Íris (escuro)", "A chuva de código do Matrix em todas as cores: cada coluna cai num tom do arco-íris que vai girando com o tempo, com a ponta brilhando. Colunas com borda em arco-íris animada e títulos com gradiente."], ["Matrix (escuro)", "Chuva de código verde de verdade (caracteres japoneses e números) em três camadas de profundidade, com a ponta de cada coluna brilhando em branco e brilho feito pela placa de vídeo."], ["Matrix Claro", "O Construto do filme: sala branca infinita com a chuva de código caindo em verde suave e um chão que some no horizonte."], ["Cyberpunk Claro", "A tela amarela do menu do jogo, animada: faixas de alerta correndo, mostradores circulares girando, dados mudando, letreiro rolando e falhas de imagem."],  ["Boot Linux (escuro)", "Sistema operacional: um computador ligando de verdade, com mensagens do kernel, serviços subindo com [ OK ] verde e a tela de login no final. Efeito de monitor de tubo com curvatura, linhas de varredura e brilho."], ["Terra (escuro)", "A Terra vista da órbita em alta resolução, desenhada pela placa de vídeo: continentes, oceanos com reflexo do sol, nuvens que se movem, luzes das cidades no lado da noite, atmosfera azul e o sol nascendo atrás do horizonte com raios e reflexos de lente. Um satélite passa de vez em quando."], ["Via Láctea (escuro)", "O céu de uma noite bem escura: núcleo dourado da galáxia, faixas de poeira, nebulosas rosa e azuis, milhares de estrelas cintilando, estrelas cadentes e silhueta de montanhas com um observatório. O céu gira devagar."], ["Braindance (claro)", "Editor de memórias: cena escaneada em nuvem de pontos 3D girando com efeito RGB, linha de varredura, timecode gravando e trilhas vermelha, ciana e amarela correndo."], ["Sonoma (escuro)", "Estilo macOS: colinas ao anoitecer, cada coluna é uma janela com os três botões coloridos e vidro translúcido."], ["Big Sur (escuro)", "macOS com as ondas do Big Sur em azul, magenta e coral, e destaque laranja."], ["Sequoia (claro)", "macOS claro atual: ondas pastel, janelas de vidro e o azul da Apple."], ["Aqua (claro)", "O Mac OS X de 2001: fundo listrado, botões de gel azul brilhante e semáforo de bolinhas."])
    + tip("Os temas novos aparecem com a etiqueta <b>Novo</b> no seletor. Se o computador for simples, prefira a aba <b>Estáticos</b>: temas como Bauhaus, Solar, Nórdico e Matcha são os mais leves.")
    + grid(["Obsidiana (escuro)", "Roxo-grafite de cofre de notas, destaque lilás e brilho violeta no fundo."], ["Nórdico (escuro)", "Noite polar: azul-ardósia frio, azul-gelo e verde musgo, calmo e sem brilho forte."], ["Vampiro (escuro)", "Paleta de programador: ameixa, rosa-choque, roxo e verde neon, números em fonte de código."], ["Lousa (escuro)", "Quadro-negro com marcas de apagador, títulos em letra de giz e cartões contornados a giz."], ["Código Escuro (escuro)", "Inspirado no VS Code: colunas como abas de arquivo com linha azul, números de linha nos cartões, títulos em fonte de código, etiquetas como texto entre aspas e barra de status azul no rodapé."], ["Código Claro (claro)", "A mesma ideia do Código Escuro, na versão clara do editor."], ["Planta Baixa (escuro)", "Cópia heliográfica de arquiteto: azul de cianotipia, grade técnica, colunas como pranchas e cartões com marcas de cota."], ["Observatório (escuro)", "Azul-quase-preto com constelações discretas, detalhes em latão dourado e nomes das colunas em letra clássica."], ["Risografia (claro)", "Zine impresso em risografia: papel creme, rosa-fluorescente e azul, retícula de pontinhos e sombras desalinhadas."], ["Herbário (claro)", "Caderno de botânica: papel de aquarela, folhas prensadas no fundo, verde-sálvia e títulos em serifa itálica."], ["Noir Tiffany (escuro)", "Preto e branco de cinema com detalhes em azul Tiffany. Azul-turquesa clássico das caixinhas de joalheria nas abas, botões, contornos e no cartão crítico."], ["Noir Rosa (escuro)", "Preto e branco de cinema com detalhes em rosa. Rosa-chiclete vibrante nas abas, botões, contornos e no cartão crítico."], ["Noir Roxo (escuro)", "Preto e branco de cinema com detalhes em roxo. Roxo-ametista nas abas, botões, contornos e no cartão crítico."], ["Noir Dourado (escuro)", "Preto e branco de cinema com detalhes em dourado. Dourado art déco de hotel antigo nas abas, botões, contornos e no cartão crítico."], ["Noir Rubi (escuro)", "Preto e branco de cinema com detalhes em vermelho-rubi. Vermelho-rubi de batom de cinema nas abas, botões, contornos e no cartão crítico."], ["Noir Esmeralda (escuro)", "Preto e branco de cinema com detalhes em verde-esmeralda. Verde-esmeralda de luminária de banco nas abas, botões, contornos e no cartão crítico."], ["Noir Persiana (escuro)", "Escritório de detetive à noite: luz âmbar de abajur passando pela persiana em faixas, fichas de caso e letra de máquina de escrever."], ["Noir Chuva (escuro)", "Cidade molhada depois da meia-noite: azul quase preto, reflexos de letreiro vermelho e ciano e riscos de chuva no fundo."], ["Noir Sépia (escuro)", "Foto antiga de arquivo policial: tons de café e caramelo, cartões com moldura de foto envelhecida e serifa elegante."], ["Noir Jornal (claro)", "Página de jornal policial dos anos 40: papel off-white, colunas com fios pretos, manchetes pesadas e vermelho só no urgente."], ["Post-it (claro)", "Parede de cortiça com cada cartão virando um bloquinho adesivo, colorido pela prioridade e levemente torto."], ["Papel Kraft (claro)", "Papel pardo, cartões como etiquetas com furinho e letras de máquina de escrever."], ["Solar (claro)", "Creme quente com texto azul-acinzentado e acentos que não cansam a vista, ótimo para o dia todo."], ["Mediterrâneo (claro)", "Paredes caiadas, cabeçalhos azul-cobalto, contagem em terracota e azulejos sutis no fundo."], ["Matcha (claro)", "Casa de chá: verde suave, papel de arroz e cantos bem redondos."], ["Oceano", "Escuro azul-marinho, destaque azul e seleção dourada."], ["Dólar", "Claro, com destaque verde."], ["Ônix", "Preto puro, verde-menta e fonte Space Grotesk."], ["Lavanda", "Claro, com toque lilás e destaque roxo suave."], ["Lagoa", "Claro, com verde-água e fundo gelo."], ["Rosé", "Claro e acolhedor, com rosa queimado."], ["Floresta", "Escuro verde-musgo com destaque verde-folha."], ["Grafite", "Escuro cinza neutro e sóbrio, com azul-gelo."], ["Ártico", "Escuro azul-petróleo com ciano gelado."], ["Aurora", "Aurora boreal animada: cortinas de luz verde e violeta dançando sobre montanhas, céu estrelado e reflexo no lago."], ["Padrão", "O visual original do Órbita (claro, escuro ou automático)."])
    + tip("O tema escolhido é guardado nas configurações, então vai junto na sincronização com o GitHub e já abre certo, sem piscar. As fontes dos temas são baixadas só quando o tema é usado e ficam guardadas para funcionar sem internet.")
    + tip("O sistema também respeita a configuração do seu aparelho de <i>reduzir movimento</i>."),
    "Quer usar como aplicativo no celular ou no computador?");

  add("Ajustes", "app", "plus", "Instalar como aplicativo", "O Órbita Kanban pode virar um app, com ícone próprio, janela sem barra do navegador e uso sem internet.",
    step(`No computador (Chrome ou Edge), abra <b>Configurações → Aplicativo</b> e clique em <b>Instalar app</b>, ou use o ícone de instalar na barra de endereços.`, `No celular (Android), abra o menu do navegador e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.`, `Para pegar a versão mais nova do sistema, use <b>Atualizar app</b> nas mesmas configurações.`)
    + tip("O app confere sozinho se há versão nova (ao abrir, a cada 5 minutos e quando você volta para ele). Quando houver, aparece um aviso no topo: toque em <b>Atualizar agora</b>. Em <b>Depois</b> o aviso some por 4 horas, e o botão de atualizar fica piscando.")
    + warn("Se o app não mostrar uma novidade, toque em <b>Atualizar app</b>. Ele busca a versão nova do GitHub e recarrega, sem apagar seus dados."),
    "Se algo não saiu como esperado, olhe as respostas rápidas.");

  add("Ajuda", "faq", "bell", "Problemas comuns e soluções", "Respostas rápidas para as dúvidas mais frequentes.",
    `<div class="man-faq">${[
      ["Meus dados sumiram. E agora?", "Primeiro, confira se está no quadro certo (setinha ao lado do nome). Depois veja se há filtros ativos na faixa do topo. Se você conectou GitHub ou arquivo, use <b>Baixar do GitHub</b> ou <b>Restaurar backup</b> em Configurações."],
      ["O app não atualiza.", "Configurações → Aplicativo → <b>Atualizar app</b>. O GitHub Pages também pode levar alguns minutos para publicar."],
      ["Arrastar não funciona no celular.", "Segure o dedo sobre o cartão até sentir a vibração; só então arraste. Ou use o botão direito/menu do cartão para escolher a coluna."],
      ["Está lento ou travando.", "Ligue o <b>Modo calmo</b> (folha no topo) ou reduza o <b>Efeito 3D</b> em Configurações."],
      ["Não quero som nem animação.", "Clique na folha do topo (Modo calmo). Ele desliga os dois."],
      ["Excluí algo sem querer.", "Logo após excluir aparece um aviso com <b>Desfazer</b>. Aproveite na hora."],
      ["Tenho dois computadores.", "Use a sincronização com o GitHub (capítulo Sincronizar entre computadores) ou conecte o arquivo de dados em uma pasta do OneDrive/Google Drive."],
      ["Como limpar os exemplos?", "Configurações → Dados → <b>Remover tarefas de exemplo</b>."],
      ["O menu ficou atrás dos cartões.", "Recarregue com <b>Atualizar app</b>: esse problema foi corrigido na versão mais recente."],
      ["O token do GitHub deu erro.", "Confira se é um <b>token clássico</b> com a permissão <b>gist</b> e se foi copiado inteiro. Tokens expirados precisam ser recriados."]
    ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}</div>`,
    "Por fim, o resumo de atalhos e o glossário A a Z.");

  add("Ajustes", "bloqueio", "lock", "Bloqueio com senha ou padrão", "Deixe o app trancado para quem pegar seu computador ou celular.",
    step(`Abra <b>Configurações → 🔒 Bloqueio do app</b> e escolha <b>Definir senha</b> ou <b>Definir padrão</b> (ligar pontos, como no Android).`, `Digite ou desenhe duas vezes para confirmar. O padrão precisa de pelo menos 4 pontos; a senha, de 4 caracteres.`, `Pronto: o cadeado aparece na barra do topo. Toque nele (ou aperte ${k("Alt")} + ${k("L")}) para bloquear na hora.`)
    + grid(["Ver o fundo (botão do olho)", "O botão com o <b>olho</b>, ao lado de <b>Atualizar</b>, desliga a tela como uma TV e esconde o quadro, deixando só a animação do tema. Para voltar, toque de novo no <b>olho</b> (ele continua no mesmo lugar) ou aperte <kbd>Esc</kbd>. Toques no fundo são ignorados, então ele não volta sozinho."], ["Ao bloquear", "A tela desliga como uma TV de tubo e aparece um cadeado se fechando."], ["Ao abrir", "A TV liga na tela do cadeado. Com o código certo o cadeado abre e o app liga."], ["Bloqueio automático", "Só manual, ao sair do app ou depois de 1, 5 ou 15 minutos fora."], ["Tentativas", "Depois de 5 erros seguidos, espera 30 segundos."])
    + warn("É uma trava de privacidade na tela. Ela não criptografa os dados guardados no navegador, e não há como recuperar o código: se esquecer, é preciso limpar os dados do site. Mantenha a sincronização com o GitHub ou um arquivo de backup em dia.")
    + tip("Com o <b>modo calmo</b> ligado, ou se o aparelho pedir menos movimento, as animações de TV e cadeado são puladas, mas o bloqueio funciona igual.")
    + `<p class="man-try-row">${go("Abrir as configurações", "settings")}</p>`,
    "Atalhos e gestos para ir mais rápido.");
  add("Ajustes", "icone", "gear", "Trocar o ícone do app", "São 21 ícones à escolha: o original (Órbita) e mais 20, todos com animação — incluindo Caderno, Lembretes, Pena, Prazo, Ampulheta, Calendário, Checklist, Gráfico, Dados e Informações.",
    step(`Abra <b>Configurações → 🖼 Ícone do app</b> (ou ${k("Ctrl")} ${k("K")} e digite <i>ícone</i>).`, `Toque no ícone que quiser. Ele muda na hora no logo do app (onde ele se mexe: o foguete flutua, a chama tremula, o raio pisca…) e na aba do navegador.`, `Para voltar ao padrão, escolha <b>Órbita (original)</b>.`, `As animações param no <b>modo calmo</b> ou se o aparelho estiver com animações reduzidas.`)
    + warn("O ícone que já está na tela inicial do celular não muda sozinho. Remova o app da tela inicial e use <b>Adicionar à tela inicial</b> de novo para pegar o ícone novo.")
    + `<p class="man-try-row">${go("Abrir as configurações", "settings")}</p>`,
    "Mais um cuidado: sua segurança e seus dados.");

  add("Ajustes", "abas", "gear", "Configurações em abas", "As configurações ficam separadas em 5 abas para você achar tudo mais rápido.",
    grid(["🎨 Aparência", "Ícone do app, temas, cores, densidade e animações."], ["📋 Uma aba por quadro", "Cada quadro aparece com o seu próprio nome (Trabalho JBS, Faculdade…) e guarda os seus ajustes: nome, modelo padrão, importação de chamados, SLA, assinatura e filtros salvos."], ["🧩 Tipos e tags", "Tipos de tarefa (checklist e mensagem de finalização), respostas prontas, tags e campos personalizados."], ["🔒 Segurança", "Lixeira, backups, estado da sincronização e bloqueio do app com senha, padrão e biometria."], ["🔔 Avisos", "Avisos de prazo, sons dos alertas e conta de calendário."], ["☁ App e dados", "Atualizar o app, layout da tela, sincronização com o GitHub e arquivo de dados."])
    + tip("O app lembra a última aba aberta. Os comandos do Ctrl K (ex.: <i>ícone</i>, <i>tema</i>) já abrem na aba certa."),
    "Veja também como puxar a tela para atualizar.");

  add("Ajustes", "puxar", "bell", "Puxar para atualizar (celular)", "Para pegar a versão mais nova do app sem sair dele.",
    step(`No celular, com a tela no topo, <b>deslize o dedo para baixo</b> em uma área vazia (a barra do topo ou a faixa de filtros funcionam bem).`, `Quando o círculo ficar colorido, <b>solte</b>. O app limpa o cache antigo e recarrega já na versão nova.`)
    + tip("Seus dados não são apagados: só o cache do aplicativo é renovado. Antes de recarregar, o app salva tudo.")
    + warn("Não funciona começando em cima de cartões, campos de texto ou janelas abertas, para não atrapalhar o arrastar de tarefas."),
    "Veja também como trocar o ícone do app.");

  add("Ajustes", "biometria", "lock", "Desbloquear com biometria", "Use a digital ou o rosto do aparelho em vez de digitar o código.",
    step(`Ative o bloqueio por senha ou padrão em <b>Configurações → Bloqueio</b>.`, `No mesmo bloco, toque em <b>Ligar impressão digital / rosto</b> e confirme com a biometria do aparelho.`, `Ao abrir ou bloquear o app, ele já pede a biometria. O botão <b>Usar biometria</b> aparece na tela de bloqueio, e a senha ou o padrão continuam valendo.`)
    + warn("A biometria vale só <b>neste aparelho</b> e precisa de digital ou rosto já cadastrados no Android. Em outro aparelho, ligue de novo. O app precisa estar aberto pelo endereço https (o do GitHub Pages), não por arquivo.")
    + tip("Se a biometria falhar, é só digitar a senha ou desenhar o padrão."),
    "Veja também como trocar o ícone do app.");

  add("Dados e segurança", "lixeira", "trash", "Lixeira e backups automáticos", "Apagou sem querer? Quase nada se perde: o app guarda o que você apaga e faz cópias sozinho.",
    step(`Apague uma tarefa (ou um quadro inteiro) normalmente. Ela vai para a <b>lixeira</b> e fica lá por <b>30 dias</b>.`, `Abra <b>Configurações → 🛟 Segurança dos dados</b>. Em <b>Lixeira</b>, toque em <b>Restaurar</b> para a tarefa voltar para a coluna de onde saiu (ou para a primeira, se a coluna não existir mais).`, `Use o botão da lixeira ao lado para apagar de vez, ou <b>Esvaziar lixeira</b> (pede um segundo clique).`)
    + grid(["Backups automáticos", "O app guarda as <b>últimas 10 versões</b> neste aparelho: uma poucos segundos depois de abrir e depois no máximo uma por hora, se algo mudou."], ["Restaurar um backup", "Toque em <b>Restaurar</b> e confirme no segundo clique. O estado atual é guardado antes, e dá para <b>Desfazer</b> pelo aviso que aparece."], ["Estado da sincronização", "No topo da seção: <i>Sincronizado</i>, <i>Alterações pendentes</i> ou <i>Sem sincronizar</i>. Se dois aparelhos mudarem juntos, o app combina os dois lados sozinho."], ["Anexos", "Os arquivos anexados a tarefas na lixeira são mantidos até o fim dos 30 dias."])
    + warn("Os backups ficam só no navegador deste aparelho. Se você limpar os dados do site, eles vão junto. Mantenha também o arquivo de dados ou o GitHub.")
    + tip("Restaurar um backup antigo com o GitHub ligado pode trazer de volta tarefas novas de outro aparelho, porque os dois lados são combinados.")
    + `<p class="man-try-row">${go("Abrir as configurações", "settings")}</p>`,
    "Para atender chamados mais rápido, veja Atendimento.");

  add("O dia a dia", "chamado", "clip", "Colar chamado e relatório do dia", "Do e-mail do Service Desk para o quadro em segundos, e do quadro para o gestor no fim do dia.",
    step(`Copie o texto ou o e-mail do chamado.`, `Com o quadro aberto, aperte ${k("Ctrl")}+${k("V")} fora de qualquer campo (ou use <b>⋯ → Colar chamado</b>).`, `Confira o que o app achou: número, título, usuário, e-mail, ramal, máquina, patrimônio, prioridade e prazo. Ajuste o que quiser e clique em <b>Criar tarefa</b>.`)
    + grid(["Relatório do dia", "Em <b>⋯ → Relatório do dia</b> sai um texto pronto: concluídos hoje, em andamento, aguardando (com há quanto tempo), atrasados e o que vence hoje e amanhã, com a sua assinatura. Copie ou abra no e-mail."], ["Mudar a ordem das abas", "No computador, clique numa aba do topo (Quadro, Órbita, Lista…) e arraste para o lado. No celular, segure o dedo na aba por meio segundo até ela crescer e arraste. A nova ordem fica salva e vale também para os atalhos 1 a 8. Para voltar ao original: Configurações → Aparência → Abas do topo → Restaurar a ordem original."], ["Concluídos pequenos", "Os cartões concluídos viram uma linha só, com o título riscado e a data em que foram concluídos. Toque num deles para ver o cartão completo; toque de novo para abrir a tarefa, ou no ✕ para recolher. Para voltar ao tamanho normal: Configurações → Aparência → Concluídos → <b>Normais</b>."], ["Cartões Mínimo", "Em Configurações → Aparência → Cartões, a opção <b>Mínimo</b> mostra só status, título, nº do chamado e prazo. O resto aparece ao abrir."], ["Colunas grandes", "Colunas com muitas tarefas mostram as 40 primeiras e o botão <b>Mostrar mais</b>, para o quadro continuar leve."], ["Espaço usado", "Em Configurações → Dados, <b>💾 Espaço usado</b> mostra quanto o app ocupa no navegador e permite <b>Proteger contra limpeza automática</b>."])
    + tip("Os avisos da abertura (pendências, resumo do dia) agora chegam juntos num aviso só."),
    "Atalhos e gestos para ir mais rápido.");

  add("O dia a dia", "atendimento", "bell", "Atendimento: respostas prontas, SLA e importação", "Ferramentas para a rotina de chamados. O SLA, a assinatura e a importação se configuram por quadro, em <b>Configurações → aba com o nome do quadro</b>; as respostas prontas ficam em <b>Configurações → 🧩 Tipos e tags</b>.",
    grid(["Respostas prontas", "Na gaveta da tarefa, o campo <b>Respostas prontas</b> copia o texto já preenchido com o usuário, o nº do chamado e a máquina, mais a sua assinatura. É só colar no chamado."], ["Variáveis", "Nos textos use {nome} {chamado} {maquina} {patrimonio} {titulo} {assinatura}. O nome vem do campo Usuário da tarefa."], ["SLA por prioridade", "Ligue o <b>Prazo automático</b> e defina as horas de cada prioridade. Tarefas novas sem prazo ganham um prazo com hora. Quando faltam menos de 24h, o cartão mostra a contagem (<i>faltam 3h59</i>)."], ["Importar chamados", "Cole uma lista (<i>CH-48300 Trocar toner</i>) ou linhas de uma planilha com cabeçalho (Chamado, Título, Prioridade, Prazo, Usuário). Elas entram na 1ª coluna do quadro."])
    + step(`Abra <b>Configurações</b>: a assinatura fica na aba do quadro e as respostas em <b>🧩 Tipos e tags</b> (crie novas com <b>Nova resposta</b>).`, `Em qualquer tarefa, escolha a resposta no campo <b>Respostas prontas</b>: o texto é copiado na hora.`, `Para criar tarefas já com checklist, aperte ${k("Ctrl")} + ${k("K")} e escolha <b>Nova tarefa do modelo</b>.`)
    + tip("O aviso antes de vencer continua em <b>Avisos de prazo</b>: ele avisa quando faltar o número de horas que você definir.")
    + `<p class="man-try-row">${go("Abrir as configurações", "settings")}</p>`,
    "Atalhos e gestos para ir mais rápido.");

  add("Ajuda", "atalhos", "search", "Atalhos e gestos", "Para quem gosta de ser rápido.",
    `<table class="man-table"><tr><th>Atalho</th><th>O que faz</th></tr>
    <tr><td>${k("Ctrl")} ${k("K")} ou ${k("/")}</td><td>Buscar tarefas e executar comandos</td></tr><tr><td>${k("N")}</td><td>Nova tarefa</td></tr>
    <tr><td>${k("1")} ${k("2")} ${k("3")} ${k("4")} ${k("5")}</td><td>Quadro, Órbita, Lista, Relatórios, Manual</td></tr><tr><td>${k("Ctrl")} ${k("S")}</td><td>Gravar no arquivo de dados agora</td></tr>
    <tr><td>${k("?")}</td><td>Atalhos rápidos</td></tr><tr><td>${k("Esc")}</td><td>Fechar janelas, caixas de nova tarefa e pular aberturas</td></tr><tr><td>Botão direito</td><td>Menu rápido no cartão</td></tr>
    <tr><td>Roda do mouse</td><td>Com o mouse sobre as abas do topo (Quadro, Órbita, Lista…), gire a roda para trocar de tela</td></tr><tr><td>Deslizar</td><td>No celular, deslize a barra de abas para trocar de visão</td></tr></table>`,
    "");
  return S;
};
const GLOSS = [["Alfinete", "Marca um campo para aparecer no cartão do quadro."], ["Arquivar", "Tira do quadro sem apagar; continua na busca e nos relatórios."], ["Atrasada", "Tarefa com prazo vencido e ainda aberta."],
  ["Chamado", "Número do ticket (ex.: #CH-48213), usado na busca e no cartão."], ["Checklist", "Lista de passos da tarefa com progresso."], ["Coluna de concluídas", "Coluna cujo conteúdo conta como feito."], ["Cronômetro", "Mede o tempo real gasto em uma tarefa."],
  ["Diário", "Anotações por tema e dia dentro do cartão."], ["Gaveta", "Painel lateral com todos os detalhes da tarefa."], ["Gist", "Arquivo privado no GitHub usado para sincronizar seus dados."], ["Limite (WIP)", "Máximo de tarefas simultâneas numa coluna."],
  ["Modelo", "Conjunto de campos de um tipo de cartão (Trabalho JBS, Faculdade…)."], ["Modo calmo", "Desliga animações e sons."], ["Modo cena", "Recolhe as colunas e deixa quase transparentes para ver o fundo animado (Alt+S)."], ["Órbita", "Visão em formato de sistema solar."], ["Prioridade", "Crítica, alta, média ou baixa; define cor e tamanho."],
  ["Quadro", "Espaço de trabalho com colunas e tarefas próprias."], ["Tag", "Etiqueta colorida para agrupar tarefas."], ["Token", "Código que autoriza o app a usar seu Gist no GitHub."], ["Verso", "Lado de trás do cartão, com o checklist."]];

function renderManual() {
  const S = MANUAL(), groups = [...new Set(S.map(s => s.grp))];
  const toc = groups.map(g => `<div class="man-tg">${g}</div>` + S.filter(s => s.grp === g).map(s => `<a href="#" data-act="manJump" data-v="${s.id}" data-sec="${s.id}">${ic(s.icon)}<span>${s.t}</span></a>`).join("")).join("") + `<div class="man-tg">Consulta</div><a href="#" data-act="manJump" data-v="glossario" data-sec="glossario">${ic("book")}<span>Glossário A a Z</span></a>`;
  const body = S.map((s, i) => `<section class="man-sec" id="m-${s.id}" data-sec="${s.id}"><header><span class="man-num">${String(i + 1).padStart(2, "0")}</span><div><div class="man-grp">${s.grp}</div><h2>${s.t}</h2></div><span class="man-ico">${ic(s.icon)}</span></header><p class="man-lead">${s.lead}</p>${s.html}${s.bridge ? `<a href="#" class="man-next" data-act="manJump" data-v="${S[i + 1] ? S[i + 1].id : "glossario"}"><span>${s.bridge}</span><b>${S[i + 1] ? S[i + 1].t : "Glossário"} →</b></a>` : ""}</section>`).join("");
  const letters = [...new Set(GLOSS.map(g => g[0][0].toUpperCase()))];
  const gl = `<section class="man-sec" id="m-glossario" data-sec="glossario"><header><span class="man-num">A–Z</span><div><div class="man-grp">Consulta</div><h2>Glossário de A a Z</h2></div><span class="man-ico">${ic("book")}</span></header><p class="man-lead">Todos os termos do sistema, em ordem alfabética.</p><div class="man-az">${letters.map(l => `<a href="#" data-act="manLetter" data-v="${l}">${l}</a>`).join("")}</div>${GLOSS.map(([a, b]) => `<dl class="man-gl" data-l="${a[0].toUpperCase()}"><dt>${a}</dt><dd>${b}</dd></dl>`).join("")}</section>`;
  $("#view").innerHTML = `<div class="man${ui.en}"><aside class="man-toc" aria-label="Índice do manual"><div class="man-search">${ic("search")}<input id="man_q" data-in="manQ" placeholder="Buscar no manual…" autocomplete="off" aria-label="Buscar no manual"></div><nav>${toc}</nav></aside>
  <article class="man-main"><header class="man-hero"><span class="man-eyebrow">${ic("book")} Manual do Usuário</span><h1>Tudo sobre o Órbita Kanban, de A a Z</h1><p>Do primeiro cartão à sincronização entre computadores. Leia na ordem ou use o índice e a busca para ir direto ao ponto.</p>
  <div class="man-quick"><button class="man-q" data-act="manJump" data-v="comecar"><b>1</b><span>Comece em 3 minutos</span></button><button class="man-q" data-act="manJump" data-v="criar"><b>2</b><span>Criar tarefas rápido</span></button><button class="man-q" data-act="manJump" data-v="sync"><b>3</b><span>Usar em vários computadores</span></button><button class="man-q" data-act="manJump" data-v="faq"><b>?</b><span>Estou com dificuldade</span></button></div></header>
  <div class="man-empty" hidden>Nada encontrado. Tente outra palavra, como <i>prazo</i>, <i>checklist</i> ou <i>token</i>.</div>${body}${gl}<footer class="man-foot">Fim do manual. Dúvida que não está aqui? Aperte ${`<kbd>?</kbd>`} para os atalhos ou volte ao <a href="#" data-act="manJump" data-v="faq">FAQ</a>.</footer></article></div>`;
  manSpy();
}
function manSpy() {
  const v = $("#view"), man = $(".man", v); if (!man) return; man.classList.add("js");
  if (manSpy.io) manSpy.io.disconnect();
  const secs = $$(".man-sec", man), links = $$(".man-toc a[data-sec]", man);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add("in"); }), { root: v, threshold: .08 });
  secs.forEach(s => io.observe(s)); manSpy.io = io;
  const spy = () => { let cur = secs[0], top = v.getBoundingClientRect().top + 120; secs.forEach(s => { if (!s.hidden && s.getBoundingClientRect().top <= top) cur = s; }); links.forEach(a => a.classList.toggle("on", a.dataset.sec === cur.dataset.sec)); const on = $(".man-toc a.on", man); if (on && man.querySelector(".man-toc").scrollHeight > man.querySelector(".man-toc").clientHeight) { const t = man.querySelector(".man-toc"), r = on.getBoundingClientRect(), tr = t.getBoundingClientRect(); if (r.top < tr.top + 50 || r.bottom > tr.bottom - 20) t.scrollTop += r.top - tr.top - 80; } };
  v.onscroll = () => { cancelAnimationFrame(manSpy.r); manSpy.r = requestAnimationFrame(spy); }; spy();
}

function renderView() { ui.en = ui.enter ? " enter" : ""; ui.enter = false; document.body.dataset.view = ui.view; $("#view").onscroll = null; if (ui.view !== "orbita") ORB.lock = null; ({ quadro: renderBoard, orbita: renderOrbit, lista: renderList, agenda: renderAgenda, foco: renderFoco, relatorios: renderReports, notas: renderNotes, manual: renderManual }[ui.view])(); }
function render() { renderChrome(); renderView(); }
