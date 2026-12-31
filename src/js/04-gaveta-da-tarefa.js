/* ---------- gaveta da tarefa ---------- */
function openTask(id) { const t0 = task(id); if (t0 && boardOf(t0) !== board().id) { setBoard(boardOf(t0)); render(); } ui.drawer = id; ui.overlay = "drawer"; renderDrawer(); }
function closeLayer() { const was = ui.overlay === "drawer" ? ui.drawer : null; ui.tplForm = false; ui.dtabEdit = false; ui.drawer = null; ui.overlay = null; ui.armed = null; $("#layer").innerHTML = ""; if (was) setTimeout(() => { askTplSync(was); if (!ui.overlay) askXSync(was); }, 220); }
/* ===== Campos padrão do cartão: ocultar/restaurar por modelo ===== */
const BF = [["ticket", "Nº do chamado"], ["col", "Coluna"], ["board", "Quadro"], ["pri", "Prioridade"], ["due", "Prazo e hora"], ["rep", "Repetição"], ["tags", "Tags"], ["desc", "Descrição"], ["notes", "Observações"], ["check", "Checklist"], ["files", "Anexos"], ["extra", "Informações adicionais"], ["time", "Tempo"], ["block", "Bloco no calendário"]];
function applyBF(t) {
  const hide = modelOf(t).hide || [], seen = new Set();
  $$("#layer .drawer [data-bf]").forEach(el => { const k = el.dataset.bf;
    if (hide.includes(k)) return el.remove();
    if (seen.has(k)) return; seen.add(k);
    const b = document.createElement("button"); b.type = "button"; b.className = "bf-x"; b.dataset.act = "bfHide"; b.dataset.v = k; b.title = "Ocultar este campo neste modelo (dá para restaurar no fim da gaveta)"; b.setAttribute("aria-label", "Ocultar " + (BF.find(x => x[0] === k) || [, k])[1]); b.innerHTML = ic("x"); el.append(b); });
}
function bfRestore(t) {
  const m = modelOf(t), hide = (m.hide || []).filter(k => BF.some(x => x[0] === k)); if (!hide.length) return "";
  return `<div class="field bf-restore"><span class="lbl">Campos ocultos no modelo “${esc(m.name)}”</span><div class="tags">${hide.map(k => `<button class="tag on" data-act="bfShow" data-v="${k}" style="--h:190">+ ${(BF.find(x => x[0] === k) || [, k])[1]}</button>`).join("")}</div></div>`;
}
const repBlock2 = t => `<div class="field" data-bf="replies"><span class="lbl">Respostas prontas</span><div class="set-row"><select class="inp" id="d_reply" data-in="repPick" aria-label="Escolher resposta pronta"><option value="">Escolher uma resposta para copiar…</option>${state.replies.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</select></div><span class="meta">Preenche nome, chamado e máquina desta tarefa e copia com a sua assinatura.</span></div>`;
ui.dtab = ui.dtab || "geral";
const DTABS = { geral: "Geral", check: "Checklist", notas: "Notas", dados: "Dados", tempo: "Tempo" };
const dTabOrder = () => { const def = Object.keys(DTABS), o = (state.settings.dtabs || []).filter((k, i, a) => def.includes(k) && a.indexOf(k) === i); def.forEach(k => { if (!o.includes(k)) o.push(k); }); return o; };
function dTabsHtml(t) {
  const ord = dTabOrder();
  if (ui.dtabEdit) return `<div class="d-tabs-edit" role="group" aria-label="Ordenar as abas"><div class="meta">Toque nas setas para mudar a ordem das abas.</div>${ord.map((k, i) => `<div class="dte-row"><b>${DTABS[k]}</b><span class="spacer"></span><button type="button" class="btn sm" data-act="dtabMove" data-v="${k}" data-d="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir ${DTABS[k]}">▲</button><button type="button" class="btn sm" data-act="dtabMove" data-v="${k}" data-d="1" ${i === ord.length - 1 ? "disabled" : ""} aria-label="Descer ${DTABS[k]}">▼</button></div>`).join("")}<div class="set-row"><button type="button" class="btn sm main" data-act="dtabEdit">Pronto</button><button type="button" class="btn sm ghost" data-act="dtabReset">Ordem original</button></div></div>`;
  const bd = { check: t.check.length ? t.check.filter(c => c.d).length + "/" + t.check.length : "", dados: (t.files.length + t.extra.length) || "", tempo: t.block ? "●" : "" };
  return `<div class="d-tabs" role="tablist" aria-label="Seções da tarefa">${ord.map(k => `<button type="button" role="tab" id="dt_${k}" class="${ui.dtab === k ? "on" : ""}" aria-selected="${ui.dtab === k}" data-act="dTab" data-v="${k}">${DTABS[k]}${bd[k] ? `<i>${bd[k]}</i>` : ""}</button>`).join("")}<button type="button" class="d-tabs-ord" data-act="dtabEdit" title="Reordenar as abas" aria-label="Reordenar as abas">⇅</button></div>`;
}
function renderDrawer() {
  const t = task(ui.drawer); if (!t) return closeLayer();
  const run = state.timer && state.timer.id === t.id, [dd, dt] = [t.due.slice(0, 10), t.due.slice(11)], bk = blockOf(t);
  const keep = document.activeElement && document.activeElement.id, oldBody = $("#layer .d-body"), st = oldBody ? oldBody.scrollTop : 0;
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><aside class="drawer p${t.priority}" role="dialog" aria-label="Editar tarefa">
  <div class="d-head p${t.priority}"><span class="lbl">Tarefa</span><span class="spacer"></span><button class="btn sm" data-act="mdExport" data-id="${t.id}" title="Baixar a tarefa como nota Markdown para o Obsidian">${ic("note")}Exportar .md</button><button class="btn sm" data-act="dup" data-id="${t.id}">${ic("copy")}Duplicar</button><button class="btn sm danger" data-act="del" data-id="${t.id}">${ic("trash")}Apagar</button><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div>
  <div class="d-body">
    <textarea class="inp title-inp" id="d_title" rows="2" data-in="tTitle" aria-label="Título">${esc(t.title)}</textarea>
    ${stBar(t)}
    ${dNotesLink(t)}
    <div class="d-rem">${remPanel("t", t.id)}</div>
    <div class="field tipo-f tipo-top"><label for="d_tipo">Modelo do card <span class="meta">tags, campos, checklist, status e mensagem</span></label><div class="tipo-row"><select class="inp" id="d_tipo" data-in="tplApply" aria-label="Tipo de serviço (carrega campos, checklist e mensagem)"><option value="">Escolha: Formatação, Certificado…</option>${state.templates.slice().sort((a, b) => a.name.localeCompare(b.name)).map(tp => `<option value="${tp.id}" ${t.tplId === tp.id ? "selected" : ""}>${esc(tp.name.replace(/^Exemplo:\s*/i, ""))} (${tp.items.length})</option>`).join("")}<option value="__new">＋ Inserir novo tipo…</option><option value="__edit">✎ Editar tipos de serviço…</option></select><button type="button" class="btn sm tipo-ed" data-act="tiposOpen" data-id="${t.id}" title="Editar este tipo: campos, checklist e mensagem">✎ Editar tipo</button></div>${(() => { const tp = state.templates.find(x => x.id === t.tplId), r = tp && state.replies.find(x => x.id === tp.reply); return r ? `<button class="btn sm tipo-msg" data-act="tipoMsg" data-id="${t.id}" title="Copia a mensagem já preenchida">✉ Copiar mensagem: ${esc(r.name)}</button>` : ""; })()}</div>
    ${dTabsHtml(t)}
    <div class="dtab" data-tab="geral" ${ui.dtab === "geral" ? "" : "hidden"}>
        <div class="row"><div class="field" data-bf="ticket"><label for="d_ticket">Nº do chamado</label><input class="inp mono" id="d_ticket" data-in="tTicket" value="${esc(t.ticket)}" placeholder="CH-00000"></div>
      <div class="field" data-bf="col"><label for="d_col">Coluna</label><select class="inp" id="d_col" data-in="tCol">${cols(boardOf(t)).map(c => `<option value="${c.id}" ${c.id === t.col ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div></div>
    ${state.boards.length > 1 ? `<div class="field" data-bf="board"><label for="d_board">Quadro</label><select class="inp" id="d_board" data-in="tBoard">${state.boards.map(b => `<option value="${b.id}" ${b.id === boardOf(t) ? "selected" : ""}>${esc(b.name)}</option>`).join("")}</select></div>` : ""}
    <div class="field" data-bf="pri"><span class="lbl">Prioridade</span><div class="pri-seg">${PRI.map((p, i) => `<button class="p${i} ${t.priority === i ? "on" : ""}" data-act="tPri" data-v="${i}">${p}</button>`).join("")}</div></div>
    <div class="row"><div class="field" data-bf="due"><label for="d_due">Prazo</label><input class="inp" type="date" id="d_due" data-in="tDue" value="${dd}"></div>
      <div class="field" data-bf="due"><label for="d_time">Hora (opcional)</label><input class="inp" type="time" id="d_time" data-in="tDueTime" value="${dt}" ${dd ? "" : "disabled"}></div></div>
    ${repBlock(t)}
    <div class="field" data-bf="tags"><span class="lbl">Tags <button type="button" class="btn sm ghost" data-act="tagsEdit" title="Renomear, trocar a cor ou apagar tags" style="margin-left:6px">✎ Editar tags</button></span><div class="tags">${tagsSorted().map(g => `<button class="tag ${t.tags.includes(g.id) ? "on" : ""}" style="--h:${g.hue}" data-act="tTag" data-v="${g.id}">${esc(g.name)}</button>`).join("")}<input class="inp" id="d_newtag" style="width:130px;padding:2px 8px" placeholder="+ nova tag" data-in="tNewTag"></div></div>
    <div class="field" data-bf="desc"><label for="d_desc">Descrição</label><textarea class="inp" id="d_desc" data-in="tDesc" placeholder="Contexto, passos, observações…">${esc(t.desc)}</textarea></div>
    </div>
    <div class="dtab" data-tab="check" ${ui.dtab === "check" ? "" : "hidden"}>
    <div class="field" data-bf="check"><span class="lbl">Checklist ${t.check.length ? t.check.filter(c => c.d).length + "/" + t.check.length : ""}</span>
      <div class="chk-list">${t.check.map(c => ckRow(t, c)).join("")}</div>
      <input class="inp" id="d_newck" placeholder="+ Adicionar item e pressionar Enter" data-in="ckNew">${tplRow(t)}</div>
    ${depBlock(t)}
    ${repBlock2(t)}
    </div>
    <div class="dtab" data-tab="notas" ${ui.dtab === "notas" ? "" : "hidden"}>
    <div class="field" data-bf="notes"><span class="lbl">Observações e diário</span>
      ${rtBar()}
      <div class="rt" id="d_notes" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Observações" data-in="tNotes" data-ph="Anote o andamento, o que foi tentado, com quem falou… Use Agora para carimbar data e hora.">${cleanHTML(t.notes)}</div></div>
    ${diaryBlock(t)}
    </div>
    <div class="dtab" data-tab="dados" ${ui.dtab === "dados" ? "" : "hidden"}>
    ${modelBlock(t)}
    ${state.fields.map(f => `<div class="field"><label for="cf_${f.id}">${esc(f.name)}</label><input class="inp" id="cf_${f.id}" type="${f.type}" data-in="tCustom" data-v="${f.id}" value="${esc(t.custom[f.id] ?? "")}"></div>`).join("")}
    ${filesBlock(t)}
    <div class="field" data-bf="extra">${foldHead("extra", "Informações adicionais", t.extra.length)}<div class="fold-body" ${FOLD.extra ? "hidden" : ""}>
      ${t.extra.map(x => `<div class="xrow"><input class="inp" id="xk_${x.id}" data-in="xKey" data-x="${x.id}" placeholder="Nome do campo" value="${esc(x.k)}" title="${esc(x.k)}" aria-label="Nome do campo"><input class="inp" id="xv_${x.id}" data-in="xVal" data-x="${x.id}" placeholder="Informação" value="${esc(x.v)}" aria-label="Informação"><button class="icon-btn" data-act="xDel" data-v="${x.id}" aria-label="Apagar campo">${ic("x")}</button></div>`).join("")}
      <div><button class="btn sm" data-act="xAdd">${ic("plus")}Adicionar campo</button></div></div></div>
    </div>
    <div class="dtab" data-tab="tempo" ${ui.dtab === "tempo" ? "" : "hidden"}>
    <div class="field" data-bf="time"><span class="lbl">Tempo</span><div class="timer"><b data-timer="${t.id}" data-clock="1">${fmtClock(spent(t))}</b><button class="btn" data-act="timer" data-id="${t.id}">${ic(run ? "pause" : "play")}${run ? "Pausar" : "Iniciar"}</button>${t.timeMs && !run ? `<button class="btn ghost sm" data-act="timeReset">Zerar</button>` : ""}</div></div>
    <div class="field" data-bf="block"><span class="lbl">Bloco de tempo no calendário${t.block ? " · reservado" : ""}</span>
      <div class="row3"><input class="inp" type="date" id="d_bd" data-in="tBlock" data-k="d" value="${bk.d}" aria-label="Dia do bloco"><input class="inp" type="time" id="d_bs" data-in="tBlock" data-k="s" value="${bk.s}" aria-label="Início"><select class="inp" id="d_bm" data-in="tBlock" data-k="m" aria-label="Duração">${[15, 30, 45, 60, 90, 120, 180, 240].map(m => `<option value="${m}" ${bk.m === m ? "selected" : ""}>${m < 60 ? m + " min" : (m / 60 + " h").replace(".", ",")}</option>`).join("")}</select></div>
      <div class="set-row"><a class="btn main" id="d_outlook" target="_blank" rel="noopener" href="${esc(outlookUrl(t))}">${ic("cal")}Abrir no Outlook</a>${EMBED ? "" : `<button class="btn" data-act="ics">Baixar .ics</button>`}${t.block ? `<button class="btn ghost sm" data-act="blockClear">Remover bloco</button>` : ""}</div></div>
    </div>
    ${bfRestore(t)}
    <div class="meta">Criada em ${fmtDT(t.createdAt)}${t.doneAt ? " · Concluída em " + fmtDT(t.doneAt) : ""}</div>
  </div></aside>`;
  if (st) { const nb = $("#layer .d-body"); if (nb) nb.scrollTop = st; }
  if (keep) { const el = document.getElementById(keep); if (el) { const pn = el.closest(".dtab"); if (pn && pn.hidden) acts.dTab({ dataset: { v: pn.dataset.tab } }); el.focus(); } }
  applyBF(t); fillThumbs(); $$(".lbl-inp").forEach(fitName); [80, 350, 700].forEach(ms => setTimeout(() => $$(".lbl-inp").forEach(fitName), ms));
}

/* ---------- paleta de comandos ---------- */
const COMMANDS = () => [
  { n: "Ver tarefas arquivadas", run: () => openArchive() },
  { n: "Nova tarefa", k: "N", run: () => acts.newTask() },
  { n: "Roda de cadernos 3D (navegar cadernos, seções e divisórias)", k: "Ctrl+Alt+N", run: () => nbWheelOpen() },
  { n: "Personalizar a roda do card (comandos rápidos)", k: "", run: () => rwcPanel() },
  { n: "Nova nota", run: () => nbNew() },
  { n: "Diário de hoje", run: () => nbDaily() },
  ...viewsVis().map(([k, n], i) => ({ n: "Ir para " + n, k: String(i + 1), run: () => { location.hash = k; } })),
  ...(state.boards.length > 1 ? state.boards.filter(b => b.id !== board().id).map(b => ({ n: "Abrir quadro " + b.name, run: () => transit("turn", () => { setBoard(b.id); render(); }) })) : []),
  { n: "Novo quadro", run: () => acts.boardAdd() },
  { n: "Mostrar só atrasadas", run: () => { ui.f.due = "over"; render(); } },
  { n: "Limpar filtros", run: () => acts.fClear() },
  { n: "Bloquear o app", k: "Alt L", run: () => acts.lock() },
  { n: "Escolher tema (cores e fontes)", run: () => { openSettings(); setTimeout(() => { const e = $("#sec-skins"); if (e) e.scrollIntoView({ block: "start" }); }, 50); } },
  { n: "Alternar tema claro/escuro", run: () => { if (state.settings.skin) { const ids = ["", ...Object.keys(SKIN_DEF)], i = ids.indexOf(state.settings.skin); state.settings.skin = ids[(i + 1) % ids.length]; save(); applySettings(); render(); return toast("Tema: " + (SKIN_DEF[state.settings.skin] ? SKIN_DEF[state.settings.skin].n : "Padrão")); } const dark = getComputedStyle(document.documentElement).colorScheme.includes("dark"); state.settings.theme = dark ? "light" : "dark"; save(); applySettings(); } },
  { n: "Escolher ícone do app", run: () => { openSettings(); setTimeout(() => { const e = $("#sec-icon"); if (e) e.scrollIntoView({ block: "start" }); }, 50); } },
  { n: "Salvar filtro atual como atalho", run: () => acts.fSave() },
  { n: "Importar chamados (texto ou CSV)", run: () => openImport() },
  { n: "Ajustes do quadro: SLA, assinatura, filtros (configurar)", run: () => { openSettings(); setTimeout(() => { const e = $("#sec-desk"); if (e) e.scrollIntoView({ block: "start" }); }, 50); } },
  ...state.templates.map(tp => ({ n: "Nova tarefa do modelo: " + tp.name.replace(/^Exemplo:\s*/i, ""), run: () => acts.tplNew({ dataset: { id: tp.id } }) })),
  { n: "Nova coluna", run: () => acts.colAdd() },
  { n: state.timer ? "Pausar cronômetro" : "Cronometrar a próxima sugerida", run: () => { const t = state.timer ? task(state.timer.id) : nextUp(); if (t) toggleTimer(t.id); } },
  { n: "Ver pendências", run: () => acts.bell() }, { n: "Copiar resumo do relatório", run: () => acts.copyRep() },
  { n: "Baixar backup (JSON)", run: () => acts.exportJson() }, { n: "Baixar CSV", run: () => acts.csv() },
  { n: "Abrir configurações", run: () => acts.settings() }, { n: "Atalhos de teclado", run: () => acts.help() }
];
function fuzzy(q, s) { if (!q) return 1; const i = s.indexOf(q); if (i === 0) return 100; if (i > 0) return 60 - Math.min(i, 30); let j = 0; for (const ch of s) if (ch === q[j]) j++; return j === q.length ? 10 : 0; }
function palItems(q) {
  const k = norm(q.replace(/^#/, "")), out = [];
  if (/^[\d\s+\-*/().,%^]+$/.test(q) && /[+\-*/^%]/.test(q.replace(/^\s*-/, "")) && /\d/.test(q)) { try { const v = Function('"use strict";return (' + q.replace(/,/g, ".").replace(/\^/g, "**").replace(/(\d+(?:\.\d+)?)%/g, "($1/100)") + ')')(); if (typeof v === "number" && isFinite(v)) out.push({ sec: "Calculadora", calc: String(+v.toFixed(10)).replace(".", ",") }); } catch (e) {} }
  const ts = state.tasks.map(t => { const tg = t.tags.map(tag).filter(Boolean).map(g => g.name).join(" "); const s = Math.max(norm(t.ticket) === k && k ? 200 : 0, fuzzy(k, norm(t.ticket)) * 1.2, fuzzy(k, norm(t.title)), fuzzy(k, norm(tg)) * .7, k.length > 2 && norm(t.desc + " " + plain(t.notes) + " " + t.extra.map(x => x.k + " " + x.v).join(" ")).includes(k) ? 20 : 0, k.length > 1 && norm(Object.values(t.info || {}).map(x => typeof x === "string" && x.includes("<") ? plain(x) : x).join(" ") + " " + (t.diary || []).map(e => (e.theme || "") + " " + plain(e.html)).join(" ")).includes(k) ? 60 : 0, k.length > 1 && norm(t.check.map(c => c.t).join(" ") + " " + (t.files || []).map(f => f.name).join(" ") + " " + kids(t).map(x => x.title).join(" ")).includes(k) ? 30 : 0); return { t, s: s - (t.archived ? 5 : 0) }; }).filter(x => x.s > 0).sort((a, b) => b.s - a.s || score(b.t) - score(a.t)).slice(0, k ? 8 : 5);
  ts.forEach(({ t }) => out.push({ sec: "Tarefas", t }));
  if (k.length > 1) nbLive().map(n => ({ n, s: Math.max(fuzzy(k, norm(nbTitle(n))) * 1.1, k.length > 2 && norm(n.body).includes(k) ? 35 : 0) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 4).forEach(({ n }) => out.push({ sec: "Notas", c: { n: (n.icon || "📝") + " " + nbTitle(n), run: () => nbShow(n.id) } }));
  COMMANDS().map(c => ({ c, s: fuzzy(k, norm(c.n)) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k ? 6 : 20).forEach(({ c }) => out.push({ sec: "Ações", c }));
  if (k) out.push({ sec: "Criar", c: { n: `Criar tarefa “${q}”`, run: () => { const p = parseQuick(q); if (p.title) { const t = addTask(null, p); render(); openTask(t.id); } } } });
  return out;
}
function openPalette() { ui.overlay = "pal"; ui.drawer = null; ui.pal = { q: "", i: 0, items: [] }; $("#layer").innerHTML = `<div class="scrim spl-scrim" data-act="close"></div><div class="modal spl" role="dialog" aria-label="Buscar"><div class="spl-bar">${ic("search")}<input class="pal-in" id="pal-in" placeholder="Buscar tarefas, chamados, tags ou comandos" autocomplete="off" spellcheck="false" data-in="pal"><kbd>esc</kbd></div><div class="pal-list" id="pal-list"></div><div class="pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> navegar</span><span><kbd>↩</kbd> abrir</span><span>Dica: digite uma conta, como 12*8+4</span></div></div>`; renderPal(); $("#pal-in").focus(); }
function renderPal() {
  const p = ui.pal; p.items = palItems(p.q); p.i = clamp(p.i, 0, p.items.length - 1); let sec = "";
  const tile = (n, c) => `<span class="pi-t"${c ? ` style="--tc:${c}"` : ""}>${ic(n)}</span>`;
  $("#pal-list").innerHTML = p.items.map((it, i) => { let h = "", lab = (i === 0 && p.q.trim() && !it.calc) ? "Melhor resultado" : it.sec; if (lab !== sec) { sec = lab; h += `<div class="pal-sec">${sec}</div>`; }
    const on = i === p.i ? "on" : "";
    if (it.calc) h += `<button class="pal-item ${on}" data-act="palRun" data-v="${i}">${`<span class="pi-t eq" style="--tc:var(--accent)">=</span>`}<span class="pi-b"><b>${esc(it.calc)}</b><small>Resultado · Enter para copiar</small></span><kbd class="pi-k">↩</kbd></button>`;
    else if (it.t) { const di = dueInfo(it.t); h += `<button class="pal-item p${it.t.priority} ${on}" data-act="palRun" data-v="${i}">${tile("check", "var(--pc, var(--accent))")}<span class="pi-b"><b>${it.t.ticket ? `<span class="tk">#${esc(it.t.ticket)}</span> ` : ""}${esc(it.t.title)}</b><small>${state.boards.length > 1 ? esc(bname(it.t)) + " · " : ""}${esc(col(it.t.col).name)}${di && !isDone(it.t) ? " · " + di.label : ""}${it.t.archived ? " · arquivada" : ""}</small></span><kbd class="pi-k">↩</kbd></button>`; }
    else h += `<button class="pal-item ${on}" data-act="palRun" data-v="${i}">${it.c.e ? `<span class="pi-t pi-e">${it.c.e}</span>` : tile(it.sec === "Criar" ? "plus" : "gear", it.sec === "Criar" ? "var(--accent)" : "")}<span class="pi-b"><b>${esc(it.c.n)}</b><small>${it.c.d ? esc(it.c.d) : it.sec === "Criar" ? "Criar nova tarefa" : it.sec === "Páginas" ? "Página" : "Ação"}</small></span>${it.c.k ? `<kbd class="pi-k">${it.c.k}</kbd>` : `<kbd class="pi-k">↩</kbd>`}</button>`;
    return h; }).join("") || `<div class="pal-sec">Nada encontrado</div>`;
  const on = $(".pal-item.on"); if (on) on.scrollIntoView({ block: "nearest" });
}
function palRun(i) { const it = ui.pal.items[i]; if (!it) return; if (it.calc) { try { navigator.clipboard.writeText(it.calc); } catch {} closeLayer(); return toast("Copiado: " + it.calc); } closeLayer(); if (it.t) { if (it.t.archived) { it.t.archived = false; save(); render(); } openTask(it.t.id); } else it.c.run(); }

/* ===================== NOTEBOOK ===================== */
const NB_EMO_CATS = [
  ["TI e suporte", ["💻", "🖥️", "⌨️", "🖱️", "🖨️", "🖲️", "💾", "💽", "💿", "📀", "🔌", "🔋", "🪫", "📡", "🛰️", "🌐", "📶", "🛜", "☁️", "🗄️", "🖧", "🔒", "🔓", "🔐", "🔑", "🗝️", "🛡️", "🧑‍💻", "👨‍💻", "👩‍💻", "🐞", "🐛", "🦠", "🧪", "⚙️", "🛠️", "🔧", "🔩", "🪛", "🧰", "🤖", "👾", "📱", "📲", "☎️", "📞", "📟", "📠", "🎧", "🎙️", "📷", "📹", "🎫", "🎟️", "🪪", "🆔", "🚨", "⚠️", "⛔", "🚫", "✅", "❌", "🔄", "🔁", "⏳", "⏱️", "🧯", "🚧", "🏢", "🖇️", "📦", "🧩", "🔍", "🔎", "🧾", "📜", "#️⃣", "🆘", "🆗", "🆕", "💡", "🧠", "📈", "📉", "📊", "🔗", "🧬", "🪄", "⚡", "🔥"]],
  ["Trabalho", ["💼", "📌", "📍", "📎", "📋", "📁", "📂", "🗂️", "🗃️", "🗓️", "📅", "📆", "🕒", "⏰", "🎯", "🏁", "🚀", "📣", "📢", "✉️", "📧", "📨", "📬", "🤝", "👥", "🧑‍🤝‍🧑", "🗣️", "💬", "🗨️", "🏷️", "💰", "💵", "💳", "🧮", "📐", "📏", "✏️", "🖊️", "🖋️", "🖌️", "🖍️", "✂️", "🗑️", "🏆", "🥇", "🎖️"]],
  ["Estudos e notas", ["📝", "📓", "📔", "📒", "📕", "📗", "📘", "📙", "📚", "📖", "🔖", "🎓", "🏫", "🧑‍🏫", "🔬", "🔭", "🧮", "🌍", "🗺️", "🧭", "💭", "❓", "❗", "⭐", "🌟", "✨", "💎", "🎨", "🎭", "🎵", "🎬"]],
  ["Pessoal", ["🏡", "❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🌱", "🌿", "🌻", "🌙", "☀️", "🌈", "✈️", "🚗", "🏖️", "🏕️", "🍳", "☕", "🍕", "🛒", "🎁", "🎉", "🏋️", "🚴", "⚽", "🎮", "🐶", "🐱", "🧘", "💤", "🩺", "💊", "👶", "🙂", "😎", "🤓", "🙏", "👍"]],
  ["Carinhas", ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "🙃", "😉", "😊", "😇", "🥰", "😍", "🤩", "😘", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🤫", "🤔", "🫡", "🤐", "🤨", "😐", "😑", "😶", "🫥", "😏", "😒", "🙄", "😬", "😮‍💨", "🤥", "😌", "😔", "😪", "🤤", "😴", "😷", "🤒", "🤕", "🤢", "🤮", "🥵", "🥶", "🥴", "😵", "😵‍💫", "🤯", "🤠", "🥳", "🥸", "😎", "🤓", "🧐", "😕", "🫤", "😟", "🙁", "😮", "😯", "😲", "😳", "🥺", "🥹", "😦", "😧", "😨", "😰", "😥", "😢", "😭", "😱", "😖", "😣", "😞", "😓", "😩", "😫", "🥱", "😤", "😡", "😠", "🤬", "😈", "👿", "💀", "☠️", "💩", "🤡", "👻", "👽", "🤖", "😺", "😸", "😹", "😻", "😼", "😽", "🙀", "😿", "😾"]],
  ["Gestos e pessoas", ["👍", "👎", "👌", "🤌", "🤏", "✌️", "🤞", "🫰", "🤟", "🤘", "🤙", "👈", "👉", "👆", "👇", "☝️", "✋", "🤚", "🖐️", "🖖", "👋", "🤝", "🙏", "👏", "🙌", "🫶", "👐", "💪", "🦾", "✍️", "🤳", "💅", "👀", "🧠", "🫀", "🙋", "🙆", "🙅", "🤷", "🤦", "🙇", "💁", "🧑‍💼", "🧑‍🔧", "🧑‍🎓", "🧑‍🍳", "🧑‍🚀", "🥷", "🦸", "🧙", "👶", "👪"]],
  ["Símbolos e status", ["✅", "☑️", "✔️", "❌", "❎", "➕", "➖", "➗", "✖️", "♾️", "‼️", "⁉️", "❓", "❔", "❕", "⚠️", "🚫", "⛔", "🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "🟤", "⚫", "⚪", "🟥", "🟧", "🟨", "🟩", "🟦", "🟪", "⬛", "⬜", "🔶", "🔷", "🔺", "🔻", "💯", "🆕", "🆗", "🆙", "🆒", "🆓", "🔝", "🔜", "🔙", "🔛", "♻️", "⚡", "🔥", "💥", "💫", "🌀", "🎉", "🎊", "🏆", "🥇", "🥈", "🥉", "🏅", "🎖️", "🔔", "🔕", "📈", "📉", "📊", "⏳", "⌛", "⏱️", "⏲️", "🕐", "🔄", "🔁", "🔀", "▶️", "⏸️", "⏹️", "⏺️", "⏭️", "⏮️"]],
  ["Natureza e comida", ["🌸", "🌺", "🌷", "🌹", "🌼", "🍀", "🍁", "🍂", "🌵", "🌴", "🌲", "🌊", "⛰️", "🌋", "❄️", "☃️", "🌧️", "⛈️", "🌤️", "🌪️", "🦋", "🐝", "🐞", "🐢", "🦊", "🐼", "🐨", "🦁", "🐸", "🐙", "🦄", "🐉", "🍎", "🍓", "🍉", "🍌", "🥑", "🥕", "🌽", "🍔", "🍟", "🌮", "🍣", "🍜", "🍰", "🍩", "🍪", "🍫", "🍿", "🧃", "🍵", "🍺", "🥂"]],
];
const NB_EMO = [...new Set(["📝", "📓", "📔", "📌", "💡", "🎯", "📚", "🎓", "💼", "🏡", "❤️", "⭐", "🔥", "🧠", "🛠️", "💻", "🌱", "✈️", "🍳", "💰", "📞", "🗓️", "✅", "🎨", "🚀", "🔒", "🎧", "🏋️", ...NB_EMO_CATS.flatMap(c => c[1])])];
function nbEmoGrid(act, idAttr, big) {
  const t = NB.emoCat ?? 0, c = NB_EMO_CATS[t] || NB_EMO_CATS[0];
  return `<div class="nb-emo-g nb-emo-c${big ? " big" : ""}"><div class="nb-emo-tabs" role="tablist">${NB_EMO_CATS.map(([nm], i) => `<button type="button" role="tab" aria-selected="${i === t}" class="${i === t ? "on" : ""}" data-act="nbEmoCat" data-v="${i}">${nm}</button>`).join("")}</div><div class="nb-emo-list">${c[1].map(e => `<button type="button" data-act="${act}"${idAttr} data-v="${e}" aria-label="${e}">${e}</button>`).join("")}</div>${big ? `<div class="nb-emo-ft"><button type="button" class="btn sm" data-act="${act}" data-v="">Padrão</button></div>` : ""}</div>`;
}
const NB_COV = [190, 260, 320, 20, 80, 140, 40, 220];
const NB_TPL = [
  { k: "blank", n: "Em branco", i: "📝", body: "" },
  { k: "diario", n: "Diário", i: "📔", nb: "nb_diario", body: "## Como estou\n\n## 3 prioridades\n- [ ] \n- [ ] \n- [ ] \n\n## Tarefas de hoje\n{{tarefas-hoje}}\n\n## Anotações\n\n## Gratidão\n- \n" },
  { k: "reuniao", n: "Reunião", i: "👥", nb: "nb_trabalho", title: "Reunião - {{data}}", body: "> [!info] Reunião\n> **Data:** {{data}}\n> **Participantes:** \n\n## Pauta\n- \n\n## Decisões\n- \n\n## Ações\n- [ ] \n" },
  { k: "aula", n: "Aula / Faculdade", i: "🎓", nb: "nb_faculdade", title: "Aula - {{data}}", body: "**Disciplina:** \n**Data:** {{data}}\n\n## Resumo\n\n## Conceitos-chave\n- \n\n## Dúvidas\n- [ ] \n\n## Para estudar\n- [ ] \n" },
  { k: "ti", n: "Passo a passo (TI)", i: "🛠️", nb: "nb_trabalho", title: "Procedimento: ", body: "> [!tip] Procedimento\n> Sintoma: \n\n## Pré-requisitos\n- \n\n## Passos\n1. \n2. \n3. \n\n## Verificação\n- [ ] \n\n## Observações\n" },
  { k: "projeto", n: "Projeto", i: "🚀", title: "Projeto: ", body: "## Objetivo\n\n## Marcos\n- [ ] \n\n## Riscos\n\n## Notas\n" },
  { k: "leitura", n: "Livro / Artigo", i: "📚", title: "Leitura: ", body: "**Autor:** \n**Fonte:** \n\n## Ideias principais\n- \n\n## Citações\n> \n\n## O que vou aplicar\n- [ ] \n" }
];
const NB_CMDS = [
  { f: "h1", n: "Título grande", k: "h1 titulo cabecalho", i: "H1" }, { f: "h2", n: "Título médio", k: "h2 titulo", i: "H2" }, { f: "h3", n: "Subtítulo", k: "h3 subtitulo", i: "H3" },
  { f: "ul", n: "Lista", k: "lista bullet marcadores", i: "•" }, { f: "ol", n: "Lista numerada", k: "numerada 1", i: "1." }, { f: "todo", n: "Checklist", k: "tarefa todo caixa", i: "☑" },
  { f: "quote", n: "Citação", k: "quote citacao", i: "❝" }, { f: "callout", n: "Destaque (dica)", k: "callout destaque dica", i: "💡" }, { f: "warn", n: "Destaque (atenção)", k: "aviso atencao warn", i: "⚠️" },
  { f: "codeblock", n: "Bloco de código", k: "codigo code", i: "</>" }, { f: "table", n: "Tabela", k: "tabela table", i: "▦" }, { f: "hr", n: "Divisor", k: "linha divisor hr", i: "—" },
  { f: "date", n: "Data de hoje", k: "data hoje", i: "📅" }, { f: "time", n: "Hora agora", k: "hora", i: "🕒" }, { f: "wiki", n: "Ligar a outra nota", k: "link ligar nota wiki", i: "🔗" },
  { f: "task", n: "Criar tarefa desta linha", k: "tarefa cartao criar", i: "▢" }, { f: "live", n: "Tarefas de hoje (ao vivo)", k: "tarefas hoje ao vivo", i: "⚡" }
];
const NB = { sel: null, nb: "all", q: "", mode: null, pane: "list", graph: false, focus: false, cal: null, tpl: false, emo: false, menu: null, side: false, editBook: null, sec: "", editSec: null, tag: "", codes: [] };
/* ---------- hierarquia como no OneNote: Caderno › Seção › Divisória › Subdivisória ---------- */
const NB_LV = ["Seção", "Divisória", "Subdivisória"], nbLvName = d => NB_LV[Math.max(0, Math.min(2, d))];
const nbSecById = id => id ? state.nsec.find(x => x.id === id) || null : null;
const nbSecs = id => state.nsec.filter(x => x.nb === id), nbSecOf = n => n && n.sec ? nbSecById(n.sec) : null;
const nbKids = (nbId, p) => nbSecSorted(state.nsec.filter(x => x.nb === nbId && (x.parent || "") === (p || "")));
function nbDepth(s) { let d = 0, x = s; while (x && x.parent && d < 6) { x = nbSecById(x.parent); d++; } return d; }
function nbSecPath(id) { const r = []; let x = nbSecById(id), g = 0; while (x && g++ < 6) { r.unshift(x); x = x.parent ? nbSecById(x.parent) : null; } return r; }
function nbDesc(id) { const o = [], w = p => state.nsec.forEach(x => { if (x.parent === p && !o.includes(x.id)) { o.push(x.id); w(x.id); } }); w(id); return o; }
function nbTreeFlat(nbId) { const r = [], w = (p, d) => { if (d > 2) return; nbKids(nbId, p).forEach(x => { r.push([x, d]); w(x.id, d + 1); }); }; w("", 0); return r; }
const nbSubH = s => nbKids(s.nb, s.id).reduce((h, k) => Math.max(h, 1 + nbSubH(k)), 0);
/* páginas e subpáginas: ordem manual (ord) e recuo (lvl 0–2) dentro de cada seção, como no OneNote */
const nbFoldL = () => Array.isArray(state.settings.nbFold) ? state.settings.nbFold : (state.settings.nbFold = []);
const nbIsFold = id => nbFoldL().includes(id);
function nbFoldTog(id, v) { const f = nbFoldL(), i = f.indexOf(id), on = v === undefined ? i < 0 : v; if (on && i < 0) f.push(id); if (!on && i >= 0) f.splice(i, 1); save(); }
function nbPages(nbId, sec) { const a = nbLive().filter(n => n.nb === nbId && (n.sec || "") === (sec || "")).sort((x, y) => ((x.ord ?? 1e9) - (y.ord ?? 1e9)) || (x.created - y.created)); let p = -1; a.forEach(n => { let l = Math.max(0, Math.min(2, n.lvl | 0)); if (l > p + 1) l = p + 1; n.lvl = l; p = l; }); return a; }
const nbBlockEnd = (a, i) => { let j = i + 1; while (j < a.length && a[j].lvl > a[i].lvl) j++; return j; };
const nbReord = a => a.forEach((n, i) => { n.ord = i; });
const nbNextOrd = (nbId, sec) => nbPages(nbId, sec).reduce((m, n) => Math.max(m, (n.ord ?? 0) + 1), 0);
const nbHier = () => !!nbBook(NB.nb) && !!NB.sec && !NB.q.trim() && !NB.tag && nbPgSort() === "manual";
const nbCont = () => NB.sec === "none" ? "" : NB.sec;
function nbPgCtx(id) { const n = nbGet(id || NB.sel); if (!n || n.trashed) return null; const a = nbPages(n.nb, n.sec || ""), i = a.indexOf(n); return i < 0 ? null : { n, a, i, e: nbBlockEnd(a, i) }; }
function nbParents(n) { const c = nbPgCtx(n.id); if (!c) return []; const r = []; let lv = c.n.lvl; for (let k = c.i - 1; k >= 0 && lv > 0; k--) if (c.a[k].lvl < lv) { r.unshift(c.a[k]); lv = c.a[k].lvl; } return r; }
function nbPlace(n, afterId, lvl) { const a = nbPages(n.nb, n.sec || ""), k = a.indexOf(n); if (k >= 0) a.splice(k, 1); const t = a.findIndex(x => x.id === afterId); if (t < 0) a.push(n); else a.splice(nbBlockEnd(a, t), 0, n); n.lvl = lvl || 0; nbReord(a); }
function nbListRefresh(focusId) { const l = $("#nb-items"); if (l) l.innerHTML = nbItems(); const f = focusId && $(`.nb-item[data-id="${focusId}"]`); if (f) f.focus({ preventScroll: true }); }
function nbPgLv(id, d) {
  const c = nbPgCtx(id); if (!c) return toast("Abra uma seção para organizar as páginas"); const { n, a, i, e } = c;
  if (d > 0) { if (!i) return toast("A primeira página da seção não pode virar subpágina"); if (n.lvl >= 2) return toast("Limite: página › subpágina › sub-subpágina"); if (n.lvl > a[i - 1].lvl) return toast("Ela já é subpágina da página de cima");
    for (let k = i - 1; k >= 0; k--) if (a[k].lvl === n.lvl) { nbFoldTog(a[k].id, false); break; } for (let k = i; k < e; k++) a[k].lvl = Math.min(2, a[k].lvl + 1); }
  else { if (!n.lvl) return toast("Esta página já está no primeiro nível"); for (let k = i; k < e; k++) a[k].lvl = Math.max(0, a[k].lvl - 1); }
  nbReord(a); save(); nbListRefresh(n.id); nbCrumbRefresh();
}
function nbPgMv(id, d) {
  const c = nbPgCtx(id); if (!c) return; const { n, a, i, e } = c, blk = a.slice(i, e);
  if (d < 0) { let j = i - 1; while (j >= 0 && a[j].lvl > n.lvl) j--; if (j < 0 || a[j].lvl < n.lvl) return; a.splice(i, e - i); a.splice(j, 0, ...blk); }
  else { if (e >= a.length || a[e].lvl < n.lvl) return; const e2 = nbBlockEnd(a, e); a.splice(i, e - i); a.splice(e2 - blk.length, 0, ...blk); }
  nbReord(a); save(); nbListRefresh(n.id);
}
function nbPgDrop(id, tid, pos) {
  const n = nbGet(id), t = nbGet(tid); if (!n || !t || n === t || n.trashed) return;
  if (n.nb !== t.nb || (n.sec || "") !== (t.sec || "")) return nbMoveTo(n.id, t.nb, t.sec || "", false);
  const a = nbPages(t.nb, t.sec || ""), i = a.indexOf(n), e = nbBlockEnd(a, i), blk = a.slice(i, e); if (blk.includes(t)) return;
  const base = n.lvl; a.splice(i, e - i); const ti = a.indexOf(t); let at, lv;
  if (pos === "b") { at = ti; lv = t.lvl; } else if (pos === "c") { at = ti + 1; lv = Math.min(2, t.lvl + 1); nbFoldTog(t.id, false); } else { at = nbBlockEnd(a, ti); lv = t.lvl; }
  blk.forEach(x => { x.lvl = Math.max(0, Math.min(2, x.lvl - base + lv)); }); a.splice(at, 0, ...blk); nbReord(a); save(); render();
}
function nbCrumbRefresh() { const n = nbGet(NB.sel), c = $(".nb-crumb"); if (n && c) c.outerHTML = nbCrumb(n); }
function nbCrumb(n) {
  const b = nbBook(n.nb), path = nbSecPath(n.sec), par = nbParents(n);
  return `<nav class="nb-crumb" aria-label="Local da página"><button type="button" data-act="nbBook" data-id="${n.nb}" style="--ch:${b ? b.hue : 190}">${b ? b.icon + " " + esc(b.name) : "Caderno"}</button>${path.map(x => `<i>›</i><button type="button" data-act="nbSec" data-id="${x.id}" style="--ch:${x.hue}">${esc(x.name)}</button>`).join("")}${par.map(p => `<i>›</i><button type="button" class="pg" data-act="nbGo" data-id="${p.id}">${esc(nbTitle(p))}</button>`).join("")}</nav>`;
}
const nbLive = () => state.notes.filter(n => !n.trashed);
const nbBook = id => state.notebooks.find(b => b.id === id);
const nbGet = id => state.notes.find(n => n.id === id);
const nbTitle = n => (n.title || "").trim() || "Sem título";
const nbWords = s => (String(s).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
const unesc = s => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
const nbSlug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "nota";
function nbTagsOf(n) { const m = new Set((n.tags || []).map(x => String(x).toLowerCase())); (String(n.body).replace(/```[\s\S]*?```/g, "").match(/(?:^|[\s(])#([\p{L}][\p{L}\p{N}_-]*)/gu) || []).forEach(x => m.add(x.replace(/^[\s(]*#/, "").toLowerCase())); return [...m]; }
function nbLinkNames(n) { const r = []; String(n.body).replace(/\[\[([^\]\n#][^\]\n]*?)\]\]/g, (_, a) => { r.push(a.split("|")[0].trim()); return _; }); return r; }
function nbTaskRefs(n) { const r = []; String(n.body).replace(/\[\[#([^\]\n|]+)/g, (_, a) => { r.push(a.trim()); return _; }); return r; }
const nbResolve = name => { const k = norm(name.trim()); return k ? nbLive().find(n => norm(nbTitle(n)) === k) || null : null; };
function nbTaskFind(name) { const k = norm(String(name).trim().replace(/^#/, "")); if (!k) return null; return state.tasks.find(t => t.ticket && norm(t.ticket) === k) || state.tasks.find(t => !t.archived && norm(t.title) === k) || state.tasks.find(t => norm(t.title) === k) || null; }
const nbBack = n => { const k = norm(nbTitle(n)); return nbLive().filter(m => m.id !== n.id && nbLinkNames(m).some(x => norm(x) === k)); };
function nbUnlinked(n) { if (!(n.title || "").trim() || n.title.trim().length < 3) return []; const k = norm(n.title.trim()); return nbLive().filter(m => m.id !== n.id && norm(m.body).includes(k) && !nbLinkNames(m).some(x => norm(x) === k)).slice(0, 5); }
function nbPurge() { const lim = Date.now() - 30 * 864e5, old = state.notes.filter(n => n.trashed && n.trashed < lim); if (!old.length) return; tomb(...old.map(n => n.id)); state.notes = state.notes.filter(n => !old.includes(n)); save(); }
function nbSnip(n) { const l = String(n.body).replace(/!\[([^\]\n]*)\]\(nbpdf:[\w-]+\)/g, "📕 $1").replace(/^> \[!info\]- Texto do PDF[\s\S]*$/m, "").replace(/```[\s\S]*?```/g, "").split("\n").map(x => x.replace(/^[#>\-*+\s\d.]+(\[[ xX]\])?/, "").replace(/\[\/?(?:cor|fundo)(?:=[a-zà-ú]+)?\]/gi, "").replace(/[*_`~=]|\[\[|\]\]|\{\{.*?\}\}/g, "").trim()).filter(Boolean); return (l[0] || "Nota vazia").slice(0, 110); }
const nbWhen = ts => { const d = new Date(ts), n = new Date(); return dkey(d) === dkey(n) ? pad2(d.getHours()) + ":" + pad2(d.getMinutes()) : pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + (d.getFullYear() !== n.getFullYear() ? "/" + String(d.getFullYear()).slice(2) : ""); };
const nbDateLong = key => { const s = new Date(key + "T12:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };
const nbFill = s => s.replace(/\{\{data\}\}/g, new Date().toLocaleDateString("pt-BR")).replace(/\{\{hora\}\}/g, new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));

/* ---------- Markdown → HTML (tudo escapado antes) ---------- */
const NB_CORES = [["vermelho", "Vermelho", 25], ["laranja", "Laranja", 55], ["amarelo", "Amarelo", 95], ["verde", "Verde", 150], ["azul", "Azul", 250], ["roxo", "Roxo", 300], ["rosa", "Rosa", 350], ["cinza", "Cinza", 260]];
function nbInline(raw, ve) {
  const codes = []; let h = esc(raw);
  h = h.replace(/`([^`\n]+)`/g, (_, c) => "\u0001" + (codes.push(c) - 1) + "\u0002");
  h = h.replace(/\[\[#([^\]\n|]+?)(?:\|([^\]\n]+?))?\]\]/g, (_, a, b) => { const t = nbTaskFind(unesc(a)); if (ve) return `<span class="nb-tk${t && isDone(t) ? " dn" : ""}${t ? "" : " miss"}" contenteditable="false" data-ref="${a}"${b ? ` data-al="${b}"` : ""}${t ? ` data-act="open" data-id="${t.id}"` : ""}>${t ? (isDone(t) ? "✓" : "▢") + " " + (b || (t.ticket ? "#" + esc(t.ticket) + " " : "") + esc(t.title)) : b || a}</span>`; return t ? `<button type="button" class="nb-tk${isDone(t) ? " dn" : ""}" data-act="open" data-id="${t.id}">${isDone(t) ? "✓" : "▢"} ${b || (t.ticket ? "#" + esc(t.ticket) + " " : "") + esc(t.title)}</button>` : `<span class="nb-tk miss" title="Tarefa não encontrada">${b || a}</span>`; });
  h = h.replace(/\[\[([^\]\n]+?)\]\]/g, (_, a) => { const p = a.split("|"), nm = p[0].trim(), n = nbResolve(unesc(nm)); if (ve) return `<a class="nb-wl${n ? "" : " miss"}" contenteditable="false" data-wl="${nm}">${p[1] || nm}</a>`; return n ? `<a href="#notas" class="nb-wl" data-act="nbGo" data-id="${n.id}">${p[1] || nm}</a>` : `<a href="#notas" class="nb-wl miss" data-act="nbMake" data-v="${nm}" title="Nota ainda não existe: clique para criar">${p[1] || nm}</a>`; });
  h = h.replace(/!\[([^\]\n]*)\]\(nbimg:([\w-]+)\)/g, ve ? '<img class="nb-img nb-loc" data-nbimg="$2" alt="$1">' : '<img class="nb-img nb-loc" data-nbimg="$2" data-act="nbImgOpen" alt="$1" loading="lazy">');
  h = h.replace(/!\[([^\]\n]*)\]\((https?:\/\/[^)\s]+)\)/g, '<img class="nb-img" loading="lazy" alt="$1" src="$2">');
  h = h.replace(/\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const nbColRe = /\[(cor|fundo)=([a-zà-ú]+)\]([\s\S]*?)\[\/\1\]/gi;
  for (let r = 0; r < 3 && /\[(cor|fundo)=/i.test(h); r++) h = h.replace(nbColRe, (m, k, c, t) => NB_CORES.some(x => x[0] === c.toLowerCase()) ? `<span class="nb${k.toLowerCase() === "cor" ? "c" : "h"} nbk-${c.toLowerCase()}">${t}</span>` : m);
  h = h.replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<i>$2</i>").replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, "$1<i>$2</i>").replace(/~~([^~\n]+)~~/g, "<s>$1</s>").replace(/\+\+([^+\n]+)\+\+/g, "<u>$1</u>").replace(/==([^=\n]+)==/g, "<mark>$1</mark>");
  if (!ve) h = h.replace(/(^|[\s(>])#([\p{L}][\p{L}\p{N}_-]*)/gu, '$1<a href="#notas" class="nb-tg" data-act="nbTag" data-v="$2">#$2</a>');
  return h.replace(/\u0001(\d+)\u0002/g, (_, i) => "<code>" + codes[+i] + "</code>");
}
/* imagens coladas (Ctrl+V / arrastar) ficam guardadas no navegador; a nota guarda só a referência ![imagem](nbimg:ID) */
const nbImgUrls = new Map();
async function nbImgURL(id) { if (nbImgUrls.has(id)) return nbImgUrls.get(id); let b = null; try { b = await kvGet("nbimg_" + id); } catch {} if (!b) return null; const u = URL.createObjectURL(b); nbImgUrls.set(id, u); return u; }
function nbImgFill(root) { if (!root) return; $$("img[data-nbimg]", root).forEach(img => nbImgURL(img.dataset.nbimg).then(u => { if (u) img.src = u; else { img.removeAttribute("data-act"); img.classList.add("miss"); img.alt = "Imagem guardada em outro aparelho (não está aqui)"; } })); }
async function nbImgShrink(f) {
  if (!/^image\/(png|jpe?g|webp|bmp)$/.test(f.type) || f.size < 350 * 1024) return f;
  try { const bm = await createImageBitmap(f), sc = Math.min(1, 1800 / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * sc); c.height = Math.round(bm.height * sc);
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bm, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, "image/jpeg", .86)); return b && b.size < f.size ? b : f; } catch { return f; }
}
async function nbPasteImgs(ta, files) {
  const n = nbGet(NB.sel); if (!n || n.trashed) return; const refs = [], ids = [];
  for (const f of files) { if (f.size > 25 * 1048576) { toast("Imagem maior que 25 MB não foi colada"); continue; } const b = await nbImgShrink(f), id = uid();
    try { await kvSet("nbimg_" + id, b); } catch { toast("Não foi possível guardar a imagem neste navegador"); continue; } refs.push(`![imagem](nbimg:${id})`); ids.push(id); }
  if (!refs.length) return;
  if (!ta) { const ve = $("#nb-ve"); if (!ve) return; nbVeRestore(); document.execCommand("insertHTML", false, ids.map(id => `<img class="nb-img nb-loc" data-nbimg="${id}" alt="imagem">`).join("") + "<p><br></p>"); nbImgFill(ve); nbVeInput(); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {} return toast((refs.length > 1 ? "Imagens coladas" : "Imagem colada") + ". Duplo clique amplia"); }
  nbBlock(ta, refs.join("\n") + "\n"); nbPaint(true);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
  if (NB.mode === "edit") toast(`${refs.length > 1 ? "Imagens coladas" : "Imagem colada"}. Em “Escrever” aparece só o código`, "Ver", () => acts.nbMode({ dataset: { v: "read" } })); else toast(refs.length > 1 ? "Imagens coladas" : "Imagem colada");
}
const NB_AL = { centro: "center", direita: "right", justificar: "justify" }, NB_ALR = { center: "centro", right: "direita", justify: "justificar" };
function nbAlx(s) { const m = String(s).match(/^\[(centro|direita|justificar)\]\s?/); return m ? [` style="text-align:${NB_AL[m[1]]}"`, s.slice(m[0].length)] : ["", s]; }
function nbAlTok(el) { const a = (el.style && el.style.textAlign) || el.getAttribute("align") || ""; return NB_ALR[a] ? "[" + NB_ALR[a] + "] " : ""; }
const nbSep = s => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(s || "") && String(s).includes("-");
function nbMd(src) {
  NB.codes = []; const L = String(src).replace(/\r/g, "").split("\n"), o = []; let i = 0, num = {}, sty = {}, m;
  const gap = () => { if (o.length && o[o.length - 1] !== '<div class="nb-gap"></div>') o.push('<div class="nb-gap"></div>'); };
  const callMeta = { tip: ["💡", "Dica", 150], info: ["ℹ️", "Info", 225], warn: ["⚠️", "Atenção", 75], aviso: ["⚠️", "Aviso", 75], important: ["❗", "Importante", 300], importante: ["❗", "Importante", 300], note: ["📝", "Nota", 190], nota: ["📝", "Nota", 190], danger: ["⛔", "Perigo", 25], ok: ["✅", "Ok", 150] };
  while (i < L.length) {
    const ln = L[i];
    if (/^\s*```/.test(ln)) { const buf = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) buf.push(L[i++]); i++; NB.codes.push(buf.join("\n")); o.push(`<pre class="nb-code"><button type="button" class="nb-cp" data-act="nbCopy" data-i="${NB.codes.length - 1}">Copiar</button><code>${esc(buf.join("\n"))}</code></pre>`); continue; }
    if (!ln.trim()) { gap(); i++; num = {}; sty = {}; continue; }
    if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) { const [st, tx] = nbAlx(m[2]); o.push(`<h${m[1].length} class="nb-h"${st}>${nbInline(tx)}</h${m[1].length}>`); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) { o.push("<hr>"); i++; continue; }
    if ((m = ln.trim().match(/^\{\{(tarefas-hoje|concluidas-hoje)\}\}$/))) {
      const ts = state.tasks.filter(t => !t.archived), start = sod(Date.now());
      const list = m[1] === "tarefas-hoje" ? ts.filter(t => !isDone(t) && dueInfo(t) && dueInfo(t).day <= 0) : ts.filter(t => t.doneAt && t.doneAt >= start);
      o.push(`<div class="nb-live"><b>${m[1] === "tarefas-hoje" ? "⚡ Tarefas de hoje e atrasadas" : "✅ Concluídas hoje"}</b>${list.length ? list.slice(0, 15).map(t => `<button type="button" class="nb-tk${isDone(t) ? " dn" : ""}" data-act="open" data-id="${t.id}">${isDone(t) ? "✓" : "▢"} ${t.ticket ? "#" + esc(t.ticket) + " " : ""}${esc(t.title)}</button>`).join("") : `<span class="meta">Nada por aqui${m[1] === "tarefas-hoje" ? " — dia livre 🎉" : " ainda"}.</span>`}</div>`); i++; continue;
    }
    if (ln.includes("|") && nbSep(L[i + 1])) {
      const row = s => s.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()), hd = row(ln); i += 2; const rows = []; while (i < L.length && L[i].trim() && L[i].includes("|")) rows.push(row(L[i++]));
      o.push(`<div class="nb-tw"><table><thead><tr>${hd.map(c => `<th>${nbInline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${hd.map((_, j) => `<td>${nbInline(r[j] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`); continue;
    }
    if (/^\s*>/.test(ln)) {
      const buf = []; while (i < L.length && /^\s*>/.test(L[i])) buf.push(L[i++].replace(/^\s*>\s?/, ""));
      const c = buf[0].match(/^\[!(\w+)\]([-+]?)\s*(.*)$/);
      if (c) { const ty = c[1].toLowerCase(), meta = NB_CALL[ty] || callMeta[ty] || ["📝", c[1], 190], body = buf.slice(1).map(x => `<div>${nbInline(x) || "&nbsp;"}</div>`).join(""), ttl = `${meta[0]} ${nbInline(c[3] || meta[1])}`;
        o.push(c[2] ? `<details class="nb-call nb-fold" style="--ch:${meta[2]}"${c[2] === "+" ? " open" : ""}><summary class="nb-ct">${ttl}</summary>${body}</details>` : `<div class="nb-call" style="--ch:${meta[2]}"><div class="nb-ct">${ttl}</div>${body}</div>`); }
      else o.push(`<blockquote>${buf.map(x => `<div>${nbInline(x) || "&nbsp;"}</div>`).join("")}</blockquote>`);
      continue;
    }
    if ((m = ln.match(/^(\s*)([-*+]|\d+[.)])\s+(?:\[( |x|X)\]\s+)?(.*)$/))) {
      const lv = Math.min(Math.floor(m[1].replace(/\t/g, "  ").length / 2), 6), ord = /\d/.test(m[2]); let b = "•";
      Object.keys(num).forEach(k => +k > lv && delete num[k]); Object.keys(sty).forEach(k => +k > lv && delete sty[k]);
      { const tk = m[4].match(NBL_TK); if (tk) { sty[lv] = { s: tk[1], o: ord }; m[4] = m[4].slice(tk[0].length); } else if (sty[lv] && sty[lv].o !== ord) delete sty[lv]; }
      if (ord) num[lv] = (num[lv] || 0) + 1; b = nblMark(sty, num, lv, ord);
      if (m[3] !== undefined) { const on = m[3] !== " "; o.push(`<div class="nb-li nb-todo${on ? " on" : ""}" style="--lv:${lv}"><input type="checkbox" data-in="nbCk" data-ln="${i}" ${on ? "checked" : ""} aria-label="Marcar item"><span>${nbInline(m[4])}</span></div>`); }
      else o.push(`<div class="nb-li" style="--lv:${lv}"><span class="nb-b">${b}</span><span>${nbInline(m[4])}</span></div>`);
      i++; continue;
    }
    const buf = [ln]; i++;
    while (i < L.length && L[i].trim() && !/^\s*(```|#{1,6}\s|>|[-*+]\s|\d+[.)]\s|\{\{|\[(centro|direita|justificar)\])/.test(L[i]) && !(L[i].includes("|") && nbSep(L[i + 1]))) buf.push(L[i++]);
    { const [st, t0] = nbAlx(buf[0]); buf[0] = t0; o.push(`<p${st}>${buf.map(x => nbInline(x)).join("<br>")}</p>`); }
  }
  return o.join("") || `<p class="meta">Nada para mostrar ainda. Escreva à esquerda…</p>`;
}
