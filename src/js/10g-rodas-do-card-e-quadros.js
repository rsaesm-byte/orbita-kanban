/* ===== Rodas rápidas do quadro: card (status, prioridade, coluna, prazo…) e troca de quadro ===== */
function rwCardId() {
  if (ui.overlay === "drawer" && ui.drawer && task(ui.drawer)) return ui.drawer;
  const a = document.activeElement, f = a && a.closest && a.closest(".card[data-id], tr[data-id], .planet[data-id]"); if (f && task(f.dataset.id)) return f.dataset.id;
  const h = $$(".card[data-id]:hover, tr[data-id]:hover, .planet[data-id]:hover").pop(); return h && task(h.dataset.id) ? h.dataset.id : null;
}
function rwAfter(t, moved) { t.updated = Date.now(); save(); render(); if (ui.overlay === "drawer" && ui.drawer === t.id) renderDrawer(); if (moved && typeof fxLand === "function") fxLand(t.id, moved === "done"); haptic && haptic(8); }
function rwT(t) { const s = String(t.title || "Tarefa"); return esc(s.length > 34 ? s.slice(0, 33) + "…" : s); }
function rwCardSub(id, title, items, idx) { return { title: `<b>${title}</b> · ${rwT(task(id))}`, items, idx, back: () => rwCardOpen(id), label: title }; }
function rwCardItems(id) {
  const t = task(id), st = state.statuses || [], bs = state.boards, done = isDone(t), run = state.timer && state.timer.id === id, di = dueInfo(t), cs = cols(boardOf(t));
  const L = [];
  if (st.length) L.push({ ic: "◉", n: "Status", d: `Agora: <b>${esc((stOf(t) || {}).name || "sem status")}</b>`, sub: () => rwCardSub(id, "Status", [
    ...st.map(x => ({ ic: "●", n: x.name, col: `hsl(${x.hue} 75% 62%)`, cur: t.status === x.id, d: x.col ? `Também move o card para <b>${esc(x.col)}</b>` : x.pause ? "Pausa o prazo enquanto estiver neste status" : "Troca o status do card", fn: () => acts.stSet({ dataset: { id, v: x.id } }) })),
    { ic: "○", n: "Sem status", cur: !t.status, d: "Tira o status do card", fn: () => acts.stSet({ dataset: { id, v: "" } }) }], Math.max(0, st.findIndex(x => x.id === t.status))) });
  L.push({ ic: "🪐", n: "Prioridade", d: `Agora: <b>${PRI[t.priority]}</b>`, sub: () => rwCardSub(id, "Prioridade", PRI.map((p, i) => ({ ic: "●", n: p, col: `var(--p${i})`, cur: t.priority === i, d: (typeof PRI_INFO !== "undefined" ? PRI_INFO[i] : ""), fn: () => { snapshotUndo("Prioridade: " + p); t.priority = i; rwAfter(t); } })), t.priority) });
  L.push({ ic: "⇄", n: "Mover", d: `Coluna atual: <b>${esc((col(t.col) || {}).name || "")}</b>`, sub: () => rwCardSub(id, "Mover para a coluna", cs.map((c, i) => ({ ic: c.done ? "✅" : i === 0 ? "📥" : "📋", n: c.name, cur: c.id === t.col, d: c.done ? "Conclui a tarefa" : `Coluna ${i + 1} de ${cs.length}`, fn: () => { const was = isDone(t); snapshotUndo("Movido para " + c.name); moveTask(id, c.id); rwAfter(t, !was && isDone(t) ? "done" : 1); } })), cs.findIndex(c => c.id === t.col)) });
  const due = (n, lab) => () => { const tm = t.due.slice(11); snapshotUndo(lab); t.due = n == null ? "" : dkey(Date.now() + n * DAY) + (tm ? "T" + tm : ""); rwAfter(t); };
  L.push({ ic: "⏰", n: "Prazo", d: di ? `Agora: <b>${esc(di.label)}</b>` : "Sem prazo", sub: () => rwCardSub(id, "Prazo", [
    { ic: "📅", n: "Hoje", d: "Vence hoje", fn: due(0, "Prazo: hoje") }, { ic: "🌅", n: "Amanhã", d: "Vence amanhã", fn: due(1, "Prazo: amanhã") },
    { ic: "📆", n: "+3 dias", d: "Daqui a 3 dias", fn: due(3, "Prazo: +3 dias") }, { ic: "🗓️", n: "+7 dias", d: "Daqui a uma semana", fn: due(7, "Prazo: +7 dias") },
    { ic: "✖️", n: "Sem prazo", d: "Tira o prazo", ok: !!t.due, fn: due(null, "Prazo removido") }, { ic: "🔎", n: "Escolher data", d: "Abre a tarefa para escolher o dia", fn: () => openTask(id) }]) });
  const dc = cs.find(c => c.done), oc = cs.find(c => !c.done);
  L.push(done ? { ic: "↩️", n: "Reabrir", d: `Volta para <b>${esc((oc || {}).name || "")}</b>`, ok: !!oc, fn: () => { snapshotUndo("Tarefa reaberta"); moveTask(id, oc.id); rwAfter(t, 1); } }
    : { ic: "✅", n: "Concluir", d: dc ? `Move para <b>${esc(dc.name)}</b>` : "Este quadro não tem coluna de concluídas", ok: !!dc, fn: () => { snapshotUndo("Tarefa concluída"); moveTask(id, dc.id); rwAfter(t, "done"); } });
  L.push({ ic: run ? "⏸️" : "⏱️", n: run ? "Pausar" : "Cronometrar", d: run ? "Pausa o cronômetro desta tarefa" : "Começa a contar o tempo desta tarefa", fn: () => toggleTimer(id) });
  if (bs.length > 1) L.push({ ic: "🧭", n: "Outro quadro", d: `Leva o card para outro quadro (está em <b>${esc(bname(t))}</b>)`, sub: () => rwCardSub(id, "Levar para o quadro", bs.slice(0, 10).map(b => { const c0 = cols(b.id)[0]; return { ic: "🗂️", n: b.name, cur: b.id === boardOf(t), ok: !!c0, d: c0 ? `Entra na coluna <b>${esc(c0.name)}</b>` : "Quadro sem colunas", fn: () => { snapshotUndo("Card levado para " + b.name); moveTask(id, c0.id); rwAfter(t, 1); } }; }), bs.findIndex(b => b.id === boardOf(t))) });
  L.push({ ic: "🔎", n: "Abrir", d: "Abre a tarefa completa", fn: () => openTask(id) });
  return L;
}
function rwCardOpen(id, hold) {
  const t = task(id); if (!t) return toast("Aponte para um card (ou abra um) e tente de novo");
  if (typeof closeCtx === "function") closeCtx();
  radOpen({ title: `<b>Card</b> · ${rwT(t)}`, items: rwCardItems(id), hold, holdCode: "KeyW", holdName: "Alt+W", label: "Roda do card" });
}
function rwBoardItems() {
  const bs = state.boards, cb = board().id, many = bs.length > 9, list = many ? bs.slice(0, 8) : bs;
  const go = id => () => { if (id === board().id) return; if (ui.view !== "quadro" && ui.view !== "lista") location.hash = "quadro"; transit("turn", () => { setBoard(id); render(); }); };
  const L = list.map(b => { const n = state.tasks.filter(t => boardOf(t) === b.id && !isDone(t)).length; return { ic: b.id === cb ? "🌟" : "🗂️", n: b.name, cur: b.id === cb, d: `${n} ${n === 1 ? "tarefa aberta" : "tarefas abertas"}`, fn: go(b.id) }; });
  if (many) L.push({ ic: "📚", n: "Todos", d: `Abre a lista com os ${bs.length} quadros`, fn: () => { const m = $("#board-menu"); if (m) m.open = true; } });
  L.push({ ic: "＋", n: "Novo quadro", d: "Cria um quadro vazio e já deixa o nome para editar", fn: () => acts.boardAdd() });
  return L;
}
function rwBoardOpen(hold) { radOpen({ title: "<b>Quadros</b>", items: rwBoardItems(), idx: state.boards.findIndex(b => b.id === board().id), hold, holdCode: "KeyW", holdName: "Alt+W", label: "Roda de quadros" }); }
acts.rwCard = el => rwCardOpen((el && el.dataset.id) || ctxId || rwCardId());
acts.rwBoards = () => { const m = $("#board-menu"); if (m) m.open = false; rwBoardOpen(false); };
/* Alt+W: no Notebook abre a roda de criar; no quadro abre a roda do card apontado (ou a de quadros). Shift+Alt+W: sempre a de quadros */
document.addEventListener("keydown", e => {
  if (RW.open || !e.altKey || e.ctrlKey || e.metaKey || e.code !== "KeyW") return;
  e.preventDefault(); e.stopPropagation();
  if (ui.view === "notas" && !e.shiftKey) return nbRadOpen("w");
  const id = !e.shiftKey && rwCardId(); id ? rwCardOpen(id, true) : rwBoardOpen(true);
}, true);
/* botão no menu de contexto do card e no menu de quadros */
{ const _oc = openCtx; openCtx = function (id, x, y) { _oc(id, x, y); const m = $("#ctx"), h = m && $(".ctx-t", m); if (h && !$(".ctx-rw", m)) h.insertAdjacentHTML("afterend", `<button class="ctx-rw" data-act="rwCard" data-id="${esc(id)}">◎ Roda rápida <kbd>Alt+W</kbd></button>`); }; }
document.addEventListener("toggle", e => { const m = e.target; if (m.id !== "board-menu" || !m.open) return; const l = $("#board-list"); if (l && !$(".bm-rw", l)) l.insertAdjacentHTML("afterbegin", `<button class="bm-rw" data-act="rwBoards">◎ Roda de quadros <kbd>Alt+W</kbd></button>`); }, true);
