"use strict";
/* ================= utilidades ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
const norm = s => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DAY = 864e5;
const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
const pad2 = n => String(n).padStart(2, "0");
const dkey = d => { d = new Date(d); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); };
const dm = d => { d = new Date(d); return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1); };
const fmtDT = ts => new Date(ts).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
function fmtDur(ms) { const m = Math.round(ms / 6e4); if (m < 1) return "0min"; const h = Math.floor(m / 60); return h ? h + "h" + (m % 60 ? " " + (m % 60) + "min" : "") : m + "min"; }
function fmtClock(ms) { const s = Math.floor(ms / 1000); return pad2(Math.floor(s / 3600)) + ":" + pad2(Math.floor(s / 60) % 60) + ":" + pad2(s % 60); }
const ICONS = {
  eye: '<path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8s-2.4 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2.1"/>', eyeoff: '<path d="M2.5 2.5l11 11M6.3 3.8A6.7 6.7 0 0 1 8 3.5c4.1 0 6.5 4.5 6.5 4.5a12 12 0 0 1-1.9 2.4M10.2 12.1A6.4 6.4 0 0 1 8 12.5C3.9 12.5 1.5 8 1.5 8a12 12 0 0 1 2.3-2.8"/><path d="M6.6 6.6a2.1 2.1 0 0 0 2.8 2.8"/>',
  mob: '<rect x="4.5" y="1.5" width="7" height="13" rx="1.7"/><path d="M7 12.3h2"/>', mon: '<rect x="1.8" y="2.8" width="12.4" height="8.4" rx="1.5"/><path d="M5.5 14h5M8 11.2V14"/>', ref: '<path d="M13.2 8a5.2 5.2 0 1 1-1.7-3.8M13.2 2.4v3.2H10"/>',
  scene: '<rect x="2.2" y="3.2" width="11.6" height="9.6" rx="2"/><path d="M3.2 11.6l3.1-3.3 2.2 2.2 1.7-1.7 2.6 2.6"/><circle cx="10.4" cy="6.3" r="1.1"/>',
  lock: '<rect x="3.2" y="7" width="9.6" height="6.8" rx="1.8"/><path d="M5.3 7V5.2a2.7 2.7 0 0 1 5.4 0V7"/>',
  tick: '<path d="m3.5 8.5 3 3 6-7"/>', pin: '<path d="M6 2.2h4l-.7 3.6 2.1 2.2H4.6l2.1-2.2zM8 8.2v5.6"/>', phone: '<path d="M3.2 2.2h2.4l1.1 3-1.6 1.2a8.2 8.2 0 0 0 3.8 3.8l1.2-1.6 3 1.1v2.4a1.3 1.3 0 0 1-1.4 1.3C6.5 13.1 2.9 9.5 1.9 3.6A1.3 1.3 0 0 1 3.2 2.2z"/>',
  leaf: '<path d="M3 13c0-6 3-9.5 10-10 0 6.5-3 10-9 10zM3 13l5-5"/>', book: '<path d="M3 3.5h4.3a1.7 1.7 0 0 1 1.7 1.7V13a1.5 1.5 0 0 0-1.5-1.5H3zM13 3.5H9.7A1.7 1.7 0 0 0 8 5.2V13a1.5 1.5 0 0 1 1.5-1.5H13z"/>',
  search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>', plus: '<path d="M8 3v10M3 8h10"/>',
  bell: '<path d="M4 11V7a4 4 0 0 1 8 0v4l1.2 1.5H2.8zM6.5 14h3"/>', gear: '<circle cx="8" cy="8" r="2.2"/><path d="M8 1.8v2M8 12.2v2M1.8 8h2M12.2 8h2M3.6 3.6 5 5M11 11l1.4 1.4M12.4 3.6 11 5M5 11l-1.4 1.4"/>',
  clock: '<circle cx="8" cy="8" r="5.5"/><path d="M8 5v3l2 1.5"/>', check: '<rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="m5.5 8 2 2 3.2-3.8"/>',
  flip: '<path d="M3 6a5 5 0 0 1 9.5-1.5M13 3v2.5h-2.5M13 10a5 5 0 0 1-9.5 1.5M3 13v-2.5h2.5"/>', play: '<path d="M5 3.5v9l7-4.5z"/>', pause: '<path d="M5 3.5v9M11 3.5v9"/>',
  trash: '<path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5"/>', copy: '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M3 10.5V3h7.5"/>',
  x: '<path d="m4 4 8 8M12 4l-8 8"/>', chev: '<path d="m4 6 4 4 4-4"/>', clip: '<path d="M10.5 5 6 9.5a1.4 1.4 0 0 0 2 2l4.6-4.6a2.6 2.6 0 0 0-3.7-3.7L4.2 7.9a3.8 3.8 0 0 0 5.4 5.4l3.4-3.4"/>', note: '<path d="M4 2.5h8v11H4zM6 5.5h4M6 8h4M6 10.5h2.5"/>', cal: '<rect x="2.5" y="3.5" width="11" height="10" rx="2"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3"/>', dots: '<circle cx="3.5" cy="8" r=".9"/><circle cx="8" cy="8" r=".9"/><circle cx="12.5" cy="8" r=".9"/>', timer: '<circle cx="8" cy="9" r="4.8"/><path d="M8 6.5V9M6.5 2h3"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true">${ICONS[n]}</svg>`;
const PRI = ["Crítica", "Alta", "Média", "Baixa"];
const HUES = [25, 60, 95, 150, 190, 240, 290, 340];
/* status do atendimento: lista editável (nome, cor, ordem) */
const DEF_STATUS = () => [["st_novo", "Novo", 240, "", 0, 0], ["st_atend", "Em atendimento", 190, "", 0, 0], ["st_usuario", "Aguardando usuário", 60, "", 48, 1], ["st_terc", "Aguardando terceiros", 290, "", 72, 1], ["st_ok", "Resolvido", 150, "", 0, 0]].map(([id, name, hue, col, lim, pause]) => ({ id, name, hue, col, lim, pause: !!pause }));
const stOf = t => t && t.status ? (state.statuses || []).find(x => x.id === t.status) || null : null;
const fmtAge = ms => ms < 36e5 ? Math.max(1, Math.round(ms / 6e4)) + "min" : ms < 864e5 ? Math.round(ms / 36e5) + "h" : Math.round(ms / 864e5) + "d";
const stAge = t => Date.now() - (t.stAt || t.createdAt || Date.now());
const stOver = t => { const x = stOf(t); return !!(x && x.lim && !isDone(t) && stAge(t) > x.lim * 36e5); };
function dueShift(t, ms) { if (!t.due || ms < 6e4) return; if (t.due.length <= 10) { const d = new Date(t.due + "T12:00"); d.setDate(d.getDate() + Math.round(ms / 864e5)); t.due = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; } else { const d = new Date(new Date(t.due).getTime() + ms); t.due = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; } }
const stColOf = (x, t) => x && x.col ? cols(boardOf(t) || ui.board).find(c => norm(c.name) === norm(x.col)) : null;
function stApply(t, v, fromCol) {
  v = v || ""; if ((t.status || "") === v) return; const old = stOf(t), now = Date.now();
  if (old && old.pause && t.pauseAt) { dueShift(t, now - t.pauseAt); delete t.pauseAt; }
  t.status = v; t.stAt = now; const x = stOf(t); if (x && x.pause && !isDone(t) && t.due) t.pauseAt = now;
  if (!fromCol && state.settings.stLink !== false) { const c = stColOf(x, t); if (c && c.id !== t.col) setCol(t, c.id, true); }
}
const stChip = (x, cls = "") => `<span class="st-badge ${cls}" style="--h:${x.hue}"><i></i>${esc(x.name)}</span>`;
function stEdHtml() {
  return `<div class="st-ed"><p class="meta">Arraste pela alça ⠿ ou use ↑ ↓ para mudar a ordem. Em cada status dá para ligar uma <b>coluna</b> (escolher o status move o cartão, e mover o cartão troca o status), um <b>limite</b> em horas (o cartão avisa quando passar) e <b>pausar o prazo</b> (útil em “Aguardando usuário”).</p><div class="set-row"><button type="button" class="btn sm ${state.settings.stLink !== false ? "on" : ""}" data-act="stLinkTog">${state.settings.stLink !== false ? "✓ Status e colunas ligados" : "Status e colunas independentes"}</button></div>${(state.statuses || []).map((x, i, a) => `<div class="st-row" draggable="true" data-st="${x.id}"><span class="st-grip" aria-hidden="true" title="Arraste para reordenar">⠿</span><span class="st-dot" style="--h:${x.hue}"></span><input class="inp" value="${esc(x.name)}" data-in="stName" data-id="${x.id}" aria-label="Nome do status"><div class="hues">${HUES.map(h => `<button type="button" class="hue ${x.hue === h ? "on" : ""}" style="--h:${h}" data-act="stHue" data-id="${x.id}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div><button type="button" class="icon-btn" data-act="stMove" data-id="${x.id}" data-d="-1" aria-label="Subir" ${i ? "" : "disabled"}>↑</button><button type="button" class="icon-btn" data-act="stMove" data-id="${x.id}" data-d="1" aria-label="Descer" ${i < a.length - 1 ? "" : "disabled"}>↓</button><button type="button" class="icon-btn" data-act="stDel" data-id="${x.id}" aria-label="Apagar status ${esc(x.name)}">${ic("trash")}</button><div class="st-opts"><label title="Ao escolher este status o cartão vai para esta coluna; ao mover o cartão para ela, o status muda sozinho">Coluna <select class="inp" data-in="stCol" data-id="${x.id}" aria-label="Coluna ligada a ${esc(x.name)}"><option value="">— nenhuma —</option>${[...new Set(state.columns.map(c => c.name))].map(nm => `<option ${norm(nm) === norm(x.col || "") ? "selected" : ""}>${esc(nm)}</option>`).join("")}</select></label><label title="Avisa no cartão quando a tarefa ficar mais tempo que isso neste status (0 = sem limite)">Limite <input class="inp" type="number" min="0" max="9999" value="${x.lim || 0}" data-in="stLim" data-id="${x.id}" aria-label="Limite em horas"> h</label><label title="Enquanto estiver neste status, o prazo da tarefa fica parado e é empurrado para frente quando sair"><input type="checkbox" data-in="stPause" data-id="${x.id}" ${x.pause ? "checked" : ""}> Pausa o prazo</label></div></div>`).join("") || `<p class="meta">Nenhum status. Crie o primeiro.</p>`}<div class="st-add"><input class="inp" id="st_new" placeholder="Nome do novo status e Enter" data-in="stNewName" aria-label="Novo status"><button type="button" class="btn sm" data-act="stAdd">${ic("plus")}Adicionar</button>${(state.statuses || []).length ? "" : `<button type="button" class="btn sm ghost" data-act="stDefaults">Usar os padrões</button>`}</div></div>`;
}
function stBar(t) {
  const L = state.statuses || [], cur = stOf(t);
  return `<div class="st-bar" style="--h:${cur ? cur.hue : 220}"><div class="st-top"><span class="lbl">Status</span>${cur ? stChip(cur, "big") + `<span class="meta">há ${fmtAge(stAge(t))}${cur.lim ? " · limite " + cur.lim + " h" + (stOver(t) ? " ⚠ passou" : "") : ""}${t.pauseAt ? " · ⏸ prazo pausado" : ""}</span>` : `<span class="meta">sem status</span>`}<span class="spacer"></span><button type="button" class="btn sm ghost" data-act="stEdTog" aria-expanded="${!!ui.stEd}">${ui.stEd ? "Fechar edição" : "✎ Editar status"}</button></div>
  <div class="st-chips" role="radiogroup" aria-label="Status">${L.map(x => `<button type="button" role="radio" aria-checked="${t.status === x.id}" class="st-c${t.status === x.id ? " on" : ""}" style="--h:${x.hue}" data-act="stSet" data-id="${t.id}" data-v="${x.id}"><i></i>${esc(x.name)}</button>`).join("")}${t.status ? `<button type="button" class="st-c none" data-act="stSet" data-id="${t.id}" data-v="" title="Tirar o status">✕</button>` : ""}</div>${ui.stEd ? stEdHtml() : ""}</div>`;
}
function stRefresh() { save(); render(); if (ui.overlay === "drawer" && ui.drawer) renderDrawer(); else if ($(".modal .st-ed")) openSettings(); }
const ACCENTS = [[190, "Petróleo"], [250, "Cobalto"], [300, "Violeta"], [350, "Magenta"], [150, "Verde"]];
const VIEWS = [["quadro", "Quadro"], ["orbita", "Órbita"], ["lista", "Lista"], ["agenda", "Agenda"], ["foco", "Foco do dia"], ["relatorios", "Relatórios"], ["notas", "Notebook"], ["manual", "Manual do Usuário"]];
const VIEWS_ORIG = VIEWS.map(v => v[0]);
function tabOrderApply() { const o = (typeof state !== "undefined" && state && state.settings && Array.isArray(state.settings.tabOrder)) ? state.settings.tabOrder : VIEWS_ORIG; const ix = k => { const i = o.indexOf(k); return i < 0 ? 100 + VIEWS_ORIG.indexOf(k) : i; }; VIEWS.sort((a, b) => ix(a[0]) - ix(b[0])); }
const LS = "orbita-kanban-v1", LSN = "orbita-kanban-avisos", LSB = "orbita_kanban_quadro";

/* ================= estado ================= */
function demoState() {
  const now = Date.now(), c = ["c_in", "c_todo", "c_doing", "c_wait", "c_done"];
  const due = (days, hm) => dkey(now + days * DAY) + (hm ? "T" + hm : "");
  const T = (o) => Object.assign({ id: uid(), desc: "", ticket: "", info: {}, diary: [], priority: 2, due: "", tags: [], check: [], extra: [], files: [], notes: "", custom: {}, timeMs: 0, createdAt: now, doneAt: null, archived: false, demo: true }, o);
  const ck = (...a) => a.map(([t, d]) => ({ id: uid(), t, d: !!d }));
  return {
    v: 1, updatedAt: 0, deleted: {}, boards: [{ id: "b_main", name: "Meu quadro" }],
    columns: [
      { id: c[0], name: "Entrada", hue: 240, wip: 0, done: false }, { id: c[1], name: "A fazer", hue: 290, wip: 0, done: false },
      { id: c[2], name: "Em andamento", hue: 60, wip: 3, done: false }, { id: c[3], name: "Aguardando", hue: 340, wip: 0, done: false },
      { id: c[4], name: "Concluído", hue: 150, wip: 0, done: true }
    ].map(x => Object.assign(x, { board: "b_main" })),
    tags: [{ id: "t_sup", name: "Suporte", hue: 190 }, { id: "t_rede", name: "Rede", hue: 240 }, { id: "t_hw", name: "Hardware", hue: 60 }, { id: "t_fac", name: "Faculdade", hue: 290 }, { id: "t_pes", name: "Pessoal", hue: 340 }],
    fields: [{ id: "f_sol", name: "Solicitante", type: "text" }],
    templates: [{ id: "tpl_fmt", name: "Exemplo: formatação de máquina", items: ["Fazer backup dos arquivos do usuário", "Anotar patrimônio e nome da máquina", "Formatar e instalar o sistema", "Instalar drivers e atualizações", "Ingressar no domínio", "Instalar os programas padrão", "Restaurar os arquivos", "Validar com o usuário"] }],
    settings: { theme: "auto", skin: "", accent: 190, density: "normal", depth: 2, glass: "on", orbIntro: "always", boardIntro: "always", calm: false, obsidian: "", sound: "on", volume: 60, outlook: "work", notifyHours: 24 },
    timer: null,
    tasks: [
      T({ title: "Exemplo: instalar certificado digital no financeiro", ticket: "CH-48213", priority: 0, due: due(0, "17:00"), tags: ["t_sup"], col: c[2], createdAt: now - 2 * DAY, timeMs: 25 * 6e4, check: ck(["Acessar a máquina remotamente", 1], ["Instalar o certificado"], ["Validar com o usuário"]), custom: { f_sol: "Financeiro" }, desc: "Cartão de exemplo. Clique para editar ou use o botão de virar para ver o verso." }),
      T({ title: "Exemplo: liberar acesso à rede de visitantes", ticket: "CH-48240", priority: 1, due: due(1), tags: ["t_rede"], col: c[1], createdAt: now - 1 * DAY }),
      T({ title: "Exemplo: trocar fonte do notebook da recepção", ticket: "CH-48102", priority: 2, due: due(-1), tags: ["t_hw"], col: c[3], createdAt: now - 5 * DAY, desc: "Aguardando a peça chegar." }),
      T({ title: "Exemplo: preventivo das salas de reunião", ticket: "CH-48255", priority: 2, due: due(5), tags: ["t_sup", "t_hw"], col: c[1], createdAt: now - 3 * DAY, check: ck(["Testar TV e cabo HDMI"], ["Testar câmera e microfone"], ["Conferir controle e pilhas"]) }),
      T({ title: "Exemplo: revisar matéria para a prova", priority: 1, due: due(9), tags: ["t_fac"], col: c[0], createdAt: now - 1 * DAY }),
      T({ title: "Exemplo: organizar a pasta de downloads", priority: 3, tags: ["t_pes"], col: c[0], createdAt: now - 6 * DAY }),
      T({ title: "Exemplo: reinstalar impressora do 2º andar", ticket: "CH-48077", priority: 2, tags: ["t_hw"], col: c[4], createdAt: now - 6 * DAY, doneAt: now - 4 * DAY, timeMs: 40 * 6e4 }),
      T({ title: "Exemplo: resetar senha de usuário", ticket: "CH-48190", priority: 3, tags: ["t_sup"], col: c[4], createdAt: now - 3 * DAY, doneAt: now - 2 * DAY, timeMs: 10 * 6e4 }),
      T({ title: "Exemplo: configurar e-mail no celular do gestor", ticket: "CH-48201", priority: 1, tags: ["t_sup"], col: c[4], createdAt: now - 2 * DAY, doneAt: now - 1 * DAY, timeMs: 30 * 6e4 })
    ]
  };
}
const newCols = b => [["A fazer", 290, 0, false], ["Em andamento", 60, 3, false], ["Concluído", 150, 0, true]].map(([name, hue, wip, done]) => ({ id: uid(), name, hue, wip, done, board: b }));
function nbDefs() { return [{ id: "nb_diario", name: "Diário", icon: "📔", hue: 20 }, { id: "nb_trabalho", name: "Trabalho", icon: "💼", hue: 220 }, { id: "nb_pessoal", name: "Pessoal", icon: "🏡", hue: 140 }, { id: "nb_faculdade", name: "Faculdade", icon: "🎓", hue: 280 }]; }
function defaultState() { const d = demoState(); d.tasks = []; d.notebooks = nbDefs(); d.notes = []; return d; }
const DEF_REPLIES = () => [
  { id: "rp_ok", name: "Chamado resolvido", text: "Olá, {nome}!\n\nO chamado {chamado} ({titulo}) foi resolvido.\nSe precisar de algo mais ou o problema voltar, é só responder este chamado.\n\n{assinatura}" },
  { id: "rp_wait", name: "Aguardando retorno", text: "Olá, {nome}!\n\nSobre o chamado {chamado}: preciso de um retorno seu para continuar o atendimento. Pode me informar quando a máquina {maquina} estiver disponível?\n\n{assinatura}" },
  { id: "rp_info", name: "Pedir informações", text: "Olá, {nome}!\n\nPara seguir com o chamado {chamado}, preciso das informações abaixo:\n- Patrimônio / nome da máquina:\n- Descrição do problema:\n- Melhor horário para contato:\n\n{assinatura}" },
  { id: "rp_close", name: "Encerrando por falta de retorno", text: "Olá, {nome}!\n\nComo não tivemos retorno, o chamado {chamado} será encerrado. Caso ainda precise, abra um novo chamado ou responda esta mensagem.\n\n{assinatura}" },
  { id: "rp_sched", name: "Agendamento de atendimento", text: "Olá, {nome}!\n\nVamos atender o chamado {chamado} (máquina {maquina}). Podemos fazer o atendimento hoje? Me avise o melhor horário.\n\n{assinatura}" }
];
function normalize(s) {
  const d = defaultState();
  if (!s || !Array.isArray(s.columns) || !Array.isArray(s.tasks)) return d;
  if (!Array.isArray(s.boards) || !s.boards.length) s.boards = [{ id: "b_main", name: (s.board && s.board.name) || "Meu quadro" }];
  if (!Array.isArray(s.replies)) s.replies = DEF_REPLIES(); if (!Array.isArray(s.notebooks) || !s.notebooks.length) s.notebooks = nbDefs(); s.notebooks = s.notebooks.filter(b => b && b.id).map(b => Object.assign({ name: "Caderno", icon: "📓", hue: 190 }, b)); s.notes = (Array.isArray(s.notes) ? s.notes : []).filter(n => n && n.id).map(n => Object.assign({ title: "", body: "", nb: "nb_pessoal", tags: [], icon: "", cover: null, fav: false, pin: false, created: Date.now(), updated: Date.now() }, n)); s.nsec = (Array.isArray(s.nsec) ? s.nsec : []).filter(x => x && x.id && s.notebooks.some(b => b.id === x.nb)).map(x => Object.assign({ name: "Seção", hue: 190 }, x)); s.notes.forEach(n => { if (n.sec && !s.nsec.some(x => x.id === n.sec && x.nb === n.nb)) n.sec = ""; }); s.nsec.forEach(x => { x.parent = typeof x.parent === "string" && x.parent !== x.id && s.nsec.some(y => y.id === x.parent && y.nb === x.nb) ? x.parent : ""; }); s.nsec.forEach(x => { let d = 0, y = x; const seen = new Set(); while (y && y.parent) { if (seen.has(y.id) || d > 2) { x.parent = ""; break; } seen.add(y.id); y = s.nsec.find(z => z.id === y.parent); d++; } }); { const g = {}; s.notes.forEach(n => { n.lvl = Math.max(0, Math.min(2, n.lvl | 0)); const k = n.nb + "|" + (n.sec || ""); (g[k] = g[k] || []).push(n); }); Object.values(g).forEach(a => { if (a.every(n => typeof n.ord === "number")) return; let o = a.reduce((m, n) => typeof n.ord === "number" ? Math.max(m, n.ord + 1) : m, 0); a.filter(n => typeof n.ord !== "number").sort((x, y) => (+!!y.pin - +!!x.pin) || (y.updated - x.updated)).forEach(n => { n.ord = o++; }); }); } s.deleted = s.deleted || {}; s.trash = Array.isArray(s.trash) ? s.trash.filter(e => e && e.id && e.task) : []; s.templates = s.templates || []; s.tags = s.tags || []; s.fields = s.fields || [];
  if (!Array.isArray(s.infoFields)) { const ord = (Array.isArray(s.infoOrder) ? s.infoOrder : []).filter(k => INFO.some(i => i[0] === k)); INFO.forEach(([k]) => { if (!ord.includes(k)) ord.push(k); }); s.infoFields = ord.map(k => ({ id: k, name: INFO.find(i => i[0] === k)[1] })); }
  delete s.infoOrder; s.infoFields = s.infoFields.filter(f => f && f.id).map(f => ({ id: String(f.id), name: String(f.name || "Campo") }));
  if (!Array.isArray(s.models) || !s.models.length) s.models = defaultModels(s.infoFields);
  delete s.infoFields; const FT = FTYPES.map(x => x[0]);
  s.models = s.models.filter(m => m && m.id).map(m => ({ id: String(m.id), name: String(m.name || "Modelo"), diary: !!m.diary, fields: (Array.isArray(m.fields) ? m.fields : []).filter(f => f && f.id).map(f => ({ id: String(f.id), name: String(f.name || "Campo"), type: FT.includes(f.type) ? f.type : "text", pin: !!f.pin, ...(f.type === "select" ? { opts: Array.isArray(f.opts) ? f.opts.map(String) : [] } : {}) })) }));
  if (!s.models.length) s.models = defaultModels();
  s.boards.forEach(b => { if (b.model && !s.models.some(m => m.id === b.model)) delete b.model; });
  if (!Array.isArray(s.statuses)) s.statuses = DEF_STATUS(); s.statuses = s.statuses.filter(x => x && x.id).map(x => ({ id: String(x.id), name: String(x.name || "Status"), hue: Number.isFinite(+x.hue) ? +x.hue : 190, col: typeof x.col === "string" ? x.col : "", lim: Math.max(0, +x.lim || 0), pause: !!x.pause }));
  if (Array.isArray(s.tasks)) s.tasks.forEach(t => { if (typeof t.status !== "string" || (t.status && !s.statuses.some(x => x.id === t.status))) t.status = ""; });
  /* modelos de checklist = tipos de tarefa independentes (não ligados a tag nem a modelo de cartão) */
  s.templates.forEach(tp => { delete tp.tag; delete tp.model; });
  s.settings = Object.assign({}, d.settings, s.settings); if (!Array.isArray(s.settings.savedF)) s.settings.savedF = []; s.settings.quiet = Object.assign({ on: false, s: "22:00", e: "07:00" }, s.settings.quiet); if (s.settings.daily === undefined) s.settings.daily = true; s.settings.sla = Object.assign({ on: false, h: [4, 8, 24, 72] }, s.settings.sla); if (typeof s.settings.sig !== "string") s.settings.sig = "Ricardo Saes – Suporte de TI\nRamal: 4700 | Opção 1 > 2"; if (!s.settings.fx3) { s.settings.depth = 2; s.settings.fx3 = 1; } s.timer = s.timer || null;
  if (!s.columns.length) s.columns = d.columns;
  s.columns.forEach(c => { if (!s.boards.some(b => b.id === c.board)) c.board = s.boards[0].id; });
  s.boards.forEach(b => { if (!s.columns.some(c => c.board === b.id)) s.columns.push(...newCols(b.id)); });
  s.tasks.forEach(t => { t.tags = t.tags || []; t.extra = t.extra || []; t.files = t.files || []; t.notes = t.notes || ""; t.check = t.check || []; t.custom = t.custom || {}; t.info = t.info || {}; t.diary = Array.isArray(t.diary) ? t.diary : []; if (t.phone) { const k = String(t.phone).replace(/\D/g, "").length >= 8 ? "celular" : "ramal"; if (!t.info[k]) t.info[k] = t.phone; } delete t.phone; t.timeMs = t.timeMs || 0; if (!s.columns.some(c => c.id === t.col)) t.col = s.columns[0].id; });
  return s;
}
let state = defaultState();
let notified = {};
try { notified = JSON.parse(localStorage.getItem(LSN)) || {}; } catch {}
const ui = { board: (() => { try { return localStorage.getItem(LSB); } catch { return null; } })(), view: "quadro", drawer: null, overlay: null, flipped: new Set(), f: { pri: new Set(), tags: new Set(), due: "" }, sort: { k: "due", dir: 1 }, period: 14, pal: { q: "", i: 0, items: [] }, undo: null, refocus: null, sync: "local", armed: null };

/* ---------- salvamento automático em 3 camadas (+ nuvem quando aberto pelo Claude) ---------- */
const APP_BUILD = "20261214.1830";   /* trocado por release.py a cada publicação */
const EMBED = (() => { try { return window.self !== window.top; } catch { return true; } })();
const SAVE_CFG = { appId: "orbita-kanban", lsKey: "orbita_kanban_dados_v1", dbName: "orbita_kanban_db", arquivoSugerido: "orbita-kanban-dados.json",
  listas: ["boards", "tasks", "columns", "tags", "fields", "templates", "trash", "replies", "notes", "notebooks", "nsec"], debounceMs: 1500, conferirArquivoMs: 20000,
  AUTO_DOWNLOAD_SEM_API: !EMBED && !matchMedia("(pointer: coarse)").matches };
const FS_OK = !EMBED && !!(window.showSaveFilePicker && window.showOpenFilePicker);
let rev = 0, revAoAbrir = 0, localSalvoEm = "", lastBrowserSave = null;
let handle = null, pendingHandle = null, fileTimer = null, gravando = false;
let fileRev = -1, lastFileSha = null, lastFileMod = null, lastFileTime = null, overwriteNext = false;
let meta = (() => { try { return JSON.parse(localStorage.getItem(SAVE_CFG.lsKey + "_meta")) || {}; } catch { return {}; } })();
const saveMeta = () => { try { localStorage.setItem(SAVE_CFG.lsKey + "_meta", JSON.stringify(meta)); } catch {} };
const esperar = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

/* IndexedDB chave-valor */
let _idb;
function idb() { return _idb || (_idb = new Promise((res, rej) => { try { const r = indexedDB.open(SAVE_CFG.dbName, 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } })); }
async function kvGet(k) { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function kvKeys() { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction("kv").objectStore("kv").getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }
async function kvSet(k, v) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction("kv", "readwrite"); v === undefined ? t.objectStore("kv").delete(k) : t.objectStore("kv").put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); }
async function sha256(t) { try { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); } catch { return null; } }
function tomb(...ids) { state.deleted = state.deleted || {}; const t = new Date().toISOString(); ids.forEach(id => id && (state.deleted[id] = t)); }
const valido = d => d && Array.isArray(d.columns) && Array.isArray(d.tasks);

/* junta dois bancos por id; em conflito vale o principal (p); excluídos somem dos dois */
function repFill(txt, t) { const i = t.info || {}, v = { nome: i.usuario || "", chamado: t.ticket ? "#" + t.ticket : "", maquina: i.maqNova || i.maqAntiga || "", patrimonio: i.patrimonio || "", titulo: t.title || "", assinatura: bSig(bcfg(boardOf(t))) }; return txt.replace(/\{(\w+)\}/g, (m, k) => k in v ? v[k] : m).replace(/Olá, !/, "Olá!").replace(/[ \t]+\n/g, "\n").replace(/ {2,}/g, " "); }
async function copyText(x) { try { await navigator.clipboard.writeText(x); return true; } catch { const a = document.createElement("textarea"); a.value = x; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand("copy"); } catch {} a.remove(); return ok; } }
const tagsSorted = () => state.tags.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), "pt", { sensitivity: "base", numeric: true }));
const bcfg = id => state.boards.find(b => b.id === id) || state.boards[0];
const bSla = b => b.sla || state.settings.sla, bSig = b => (b.sig !== undefined ? b.sig : state.settings.sig) || "";
const slaDue = (p, bid) => { const sl = bSla(bcfg(bid || ui.board)), h = sl.h[p]; if (!sl.on || !h) return ""; const d = new Date(Date.now() + h * 36e5); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
function impParse(txt) {
  const L = txt.split(/\r?\n/).map(x => x.trim()).filter(Boolean); if (!L.length) return [];
  const sep = L[0].includes(";") ? ";" : L[0].includes("\t") ? "\t" : L[0].split(",").length > 2 ? "," : null;
  const cut = (l) => l.split(sep).map(x => x.trim().replace(/^"|"$/g, "")), pri = x => { const k = norm(x || ""), i = ["critica", "alta", "media", "baixa"].findIndex(y => k && y.startsWith(k.slice(0, 3))); return i < 0 ? 2 : i; };
  const dt = x => { x = (x || "").trim(); let m = x.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) return `${m[3].length < 4 ? "20" + m[3] : m[3]}-${pad2(m[2])}-${pad2(m[1])}`; m = x.match(/^\d{4}-\d{2}-\d{2}/); return m ? m[0] : ""; };
  if (sep) {
    const h = cut(L[0]).map(norm), ix = re => h.findIndex(x => re.test(x)), iT = ix(/titulo|assunto|resumo|descri|title|summary/), iN = ix(/chamado|ticket|numero|^id$|^key$/), iP = ix(/prior/), iD = ix(/prazo|venc|due|limite/), iU = ix(/usuario|solicitante|requerente|nome/);
    if (iT >= 0 || iN >= 0) return L.slice(1).map(l => { const c = cut(l); return { title: (c[iT] || c[iN] || "").trim(), ticket: (c[iN] || "").replace(/^#/, ""), priority: iP >= 0 ? pri(c[iP]) : 2, due: iD >= 0 ? dt(c[iD]) : "", user: iU >= 0 ? c[iU] : "", tags: [] }; }).filter(o => o.title);
  }
  return L.map(l => { const m = l.match(/^#?([A-Za-z]{1,5}-?\d{3,})\s*[:\-–—]?\s+(.+)$/); if (m && !/[#!@]/.test(l.slice(0, 1))) { const o = parseQuick(m[2]); o.ticket = o.ticket || m[1]; return o; } return parseQuick(l); }).filter(o => o.title);
}
const APP_ICONS = [
  ["orbita", "Órbita (original)", "<defs><linearGradient id=\"{p}g\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe08a\"/><stop offset=\"1\" stop-color=\"#d4961f\"/></linearGradient><linearGradient id=\"{p}b\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"0\"><stop offset=\"0\" stop-color=\"#2f7bff\"/><stop offset=\"1\" stop-color=\"#7cc4ff\"/></linearGradient><clipPath id=\"{p}c\"><circle cx=\"256\" cy=\"256\" r=\"146\"/></clipPath></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"#000\"/><g class=\"a-tw\" fill=\"#fff\"><circle cx=\"64\" cy=\"84\" r=\"3\"/><circle cx=\"150\" cy=\"46\" r=\"2\"/><circle cx=\"446\" cy=\"78\" r=\"3\"/><circle cx=\"478\" cy=\"210\" r=\"2\"/><circle cx=\"458\" cy=\"440\" r=\"3\"/><circle cx=\"360\" cy=\"468\" r=\"2\"/><circle cx=\"84\" cy=\"436\" r=\"3\"/><circle cx=\"36\" cy=\"290\" r=\"2\"/><circle cx=\"410\" cy=\"132\" r=\"2\"/><circle cx=\"118\" cy=\"388\" r=\"2\"/><circle cx=\"226\" cy=\"470\" r=\"2\"/></g><g fill=\"#ffe08a\"><path d=\"M96 150l4 10 10 4-10 4-4 10-4-10-10-4 10-4z\"/><path d=\"M420 380l3 8 8 3-8 3-3 8-3-8-8-3 8-3z\"/><path d=\"M400 66l3 8 8 3-8 3-3 8-3-8-8-3 8-3z\"/></g><g clip-path=\"url(#{p}c)\" fill=\"none\" stroke=\"url(#{p}b)\" stroke-width=\"7\" stroke-linecap=\"round\"><path d=\"M100 188Q180 176 256 188T412 188\"/><path d=\"M100 232Q180 244 256 232T412 232\"/><path d=\"M100 284Q180 272 256 284T412 284\"/><path d=\"M100 330Q180 342 256 330T412 330\"/></g><ellipse class=\"a-wob\" cx=\"322\" cy=\"258\" rx=\"26\" ry=\"14\" fill=\"none\" stroke=\"url(#{p}g)\" stroke-width=\"6\"/><circle cx=\"256\" cy=\"256\" r=\"146\" fill=\"none\" stroke=\"url(#{p}g)\" stroke-width=\"10\"/><path d=\"M62 330Q256 430 452 196\" fill=\"none\" stroke=\"url(#{p}g)\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-dasharray=\"2 12\"/><circle cx=\"452\" cy=\"196\" r=\"12\" fill=\"none\" stroke=\"url(#{p}b)\" stroke-width=\"6\"/>"],
  ["planeta", "Planeta", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3a1c71\"/><stop offset=\"1\" stop-color=\"#d76d77\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><circle cx=\"256\" cy=\"256\" r=\"118\" fill=\"#ffd8a8\"/><path d=\"M150 300a118 118 0 0 0 212-50 130 130 0 0 1-212 50z\" fill=\"#f08a4b\" opacity=\".6\"/><g class=\"a-sway\"><ellipse cx=\"256\" cy=\"262\" rx=\"206\" ry=\"52\" fill=\"none\" stroke=\"#fff\" stroke-width=\"16\" transform=\"rotate(-18 256 262)\"/></g><path d=\"M60 330a206 52 0 0 0 392-110\" fill=\"none\" stroke=\"#fff\" stroke-width=\"0\"/>"],
  ["quadro", "Quadro", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0f766e\"/><stop offset=\"1\" stop-color=\"#14b8a6\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g fill=\"#fff\"><rect class=\"a-grow\" style=\"animation-delay:0s\" x=\"86\" y=\"96\" width=\"94\" height=\"320\" rx=\"22\" opacity=\".95\"/><rect class=\"a-grow\" style=\"animation-delay:0.25s\" x=\"209\" y=\"96\" width=\"94\" height=\"240\" rx=\"22\" opacity=\".8\"/><rect class=\"a-grow\" style=\"animation-delay:0.5s\" x=\"332\" y=\"96\" width=\"94\" height=\"170\" rx=\"22\" opacity=\".6\"/></g><g fill=\"#0f766e\"><rect x=\"100\" y=\"116\" width=\"66\" height=\"30\" rx=\"9\"/><rect x=\"100\" y=\"160\" width=\"66\" height=\"30\" rx=\"9\"/><rect x=\"223\" y=\"116\" width=\"66\" height=\"30\" rx=\"9\"/><rect x=\"346\" y=\"116\" width=\"66\" height=\"30\" rx=\"9\"/></g>"],
  ["check", "Concluído", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#16a34a\"/><stop offset=\"1\" stop-color=\"#4ade80\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><circle cx=\"256\" cy=\"256\" r=\"150\" fill=\"none\" stroke=\"#fff\" stroke-width=\"26\"/><path class=\"a-draw\" pathLength=\"100\" d=\"M186 262l54 54 94-112\" fill=\"none\" stroke=\"#fff\" stroke-width=\"30\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"],
  ["raio", "Raio", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#4338ca\"/><stop offset=\"1\" stop-color=\"#a855f7\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path class=\"a-flash\" d=\"M290 70L150 290h96l-26 152 150-232h-98z\" fill=\"#fde047\" stroke=\"#fff\" stroke-width=\"10\" stroke-linejoin=\"round\"/>"],
  ["foguete", "Foguete", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0f172a\"/><stop offset=\"1\" stop-color=\"#1e3a8a\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g fill=\"#fff\" opacity=\".9\"><circle cx=\"90\" cy=\"100\" r=\"4\"/><circle cx=\"420\" cy=\"140\" r=\"3\"/><circle cx=\"110\" cy=\"400\" r=\"3\"/><circle cx=\"410\" cy=\"430\" r=\"4\"/></g><g class=\"a-bob\"><path d=\"M256 70c70 50 96 130 80 230H176c-16-100 10-180 80-230z\" fill=\"#f8fafc\"/><circle cx=\"256\" cy=\"190\" r=\"34\" fill=\"#38bdf8\" stroke=\"#1e3a8a\" stroke-width=\"10\"/><path d=\"M176 260l-52 70 56 8zM336 260l52 70-56 8z\" fill=\"#ef4444\"/><path class=\"a-flick\" d=\"M220 318h72l-36 100z\" fill=\"#fb923c\"/></g>"],
  ["alvo", "Alvo", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7f1d1d\"/><stop offset=\"1\" stop-color=\"#ef4444\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><circle cx=\"256\" cy=\"256\" r=\"170\" fill=\"#fff\"/><circle class=\"a-pulse\" cx=\"256\" cy=\"256\" r=\"124\" fill=\"#ef4444\"/><circle cx=\"256\" cy=\"256\" r=\"80\" fill=\"#fff\"/><circle class=\"a-pulse\" style=\"animation-delay:.3s\" cx=\"256\" cy=\"256\" r=\"38\" fill=\"#7f1d1d\"/>"],
  ["folha", "Folha", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#14532d\"/><stop offset=\"1\" stop-color=\"#65a30d\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g class=\"a-sway2\"><path d=\"M120 392C100 250 190 120 400 110c10 190-80 290-230 290\" fill=\"#ecfccb\"/><path d=\"M120 392C200 300 260 230 360 150\" fill=\"none\" stroke=\"#14532d\" stroke-width=\"14\" stroke-linecap=\"round\"/></g>"],
  ["chama", "Chama", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7c2d12\"/><stop offset=\"1\" stop-color=\"#f97316\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path class=\"a-flick\" d=\"M256 62c14 70 96 110 96 210a96 96 0 0 1-192 0c0-52 30-72 40-110 26 22 36 40 40 56 16-40 8-100 16-156z\" fill=\"#fde68a\"/><path class=\"a-flick\" style=\"animation-delay:.2s\" d=\"M256 232c8 38 52 58 52 110a52 52 0 0 1-104 0c0-34 36-50 52-110z\" fill=\"#f97316\"/>"],
  ["lua", "Lua", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0b1026\"/><stop offset=\"1\" stop-color=\"#312e81\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path class=\"a-float\" d=\"M330 90a170 170 0 1 0 92 270A150 150 0 0 1 330 90z\" fill=\"#fef3c7\"/><g class=\"a-tw\" fill=\"#fff\"><circle cx=\"396\" cy=\"130\" r=\"5\"/><circle cx=\"432\" cy=\"210\" r=\"4\"/><circle cx=\"360\" cy=\"70\" r=\"3\"/></g>"],
  ["gema", "Diamante", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0e7490\"/><stop offset=\"1\" stop-color=\"#22d3ee\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path class=\"a-shine\" d=\"M156 130h200l62 88-162 190L94 218z\" fill=\"#ecfeff\"/><path d=\"M94 218h324M200 130l-34 88 90 190 90-190-34-88\" fill=\"none\" stroke=\"#0e7490\" stroke-width=\"12\" stroke-linejoin=\"round\"/>"],
  ["caderno", "Caderno", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1e3a8a\"/><stop offset=\"1\" stop-color=\"#3b82f6\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><rect x=\"128\" y=\"88\" width=\"256\" height=\"336\" rx=\"28\" fill=\"#f8fafc\"/><rect x=\"128\" y=\"88\" width=\"46\" height=\"336\" rx=\"20\" fill=\"#bfdbfe\"/><g fill=\"none\" stroke=\"#1e3a8a\" stroke-width=\"10\" stroke-linecap=\"round\"><path d=\"M114 140h40M114 204h40M114 268h40M114 332h40M114 396h40\"/></g><g stroke=\"#93c5fd\" stroke-width=\"10\" stroke-linecap=\"round\"><path d=\"M206 168h138M206 222h138M206 276h100\"/></g><g class=\"a-bob\"><path d=\"M330 360l70-150 26 12-70 150-34 18z\" fill=\"#fbbf24\" stroke=\"#1e3a8a\" stroke-width=\"8\" stroke-linejoin=\"round\"/><path d=\"M400 210l26 12 10-22-26-12z\" fill=\"#f472b6\" stroke=\"#1e3a8a\" stroke-width=\"8\" stroke-linejoin=\"round\"/></g>"],
  ["lembrete", "Lembretes", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#b45309\"/><stop offset=\"1\" stop-color=\"#fbbf24\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g class=\"a-float\"><rect x=\"150\" y=\"110\" width=\"232\" height=\"232\" rx=\"14\" fill=\"#fde68a\" transform=\"rotate(8 266 226)\"/></g><path d=\"M118 160h232v170l-62 62H118z\" fill=\"#fef9c3\"/><path d=\"M350 330h-62v62z\" fill=\"#fcd34d\"/><g stroke=\"#b45309\" stroke-width=\"12\" stroke-linecap=\"round\"><path d=\"M150 214h168M150 262h168M150 310h100\"/></g><circle class=\"a-pulse\" cx=\"234\" cy=\"150\" r=\"18\" fill=\"#ef4444\"/>"],
  ["pena", "Pena", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3b0764\"/><stop offset=\"1\" stop-color=\"#9333ea\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path class=\"a-draw\" pathLength=\"100\" d=\"M100 400c40-30 70 10 110-16s60-20 90 4\" fill=\"none\" stroke=\"#e9d5ff\" stroke-width=\"12\" stroke-linecap=\"round\"/><g class=\"a-sway2\"><path d=\"M180 360C200 230 290 120 412 92c-10 130-110 232-232 268z\" fill=\"#faf5ff\"/><path d=\"M180 360C250 270 320 190 400 104\" fill=\"none\" stroke=\"#7e22ce\" stroke-width=\"10\" stroke-linecap=\"round\"/><path d=\"M250 270l50 12M290 220l52 10M326 172l46 8\" stroke=\"#c084fc\" stroke-width=\"8\" stroke-linecap=\"round\"/></g>"],
  ["prazo", "Prazo", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0f172a\"/><stop offset=\"1\" stop-color=\"#ef4444\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><circle cx=\"256\" cy=\"270\" r=\"160\" fill=\"#fff\"/><circle cx=\"256\" cy=\"270\" r=\"160\" fill=\"none\" stroke=\"#fecaca\" stroke-width=\"14\"/><g fill=\"#0f172a\"><circle cx=\"256\" cy=\"134\" r=\"8\"/><circle cx=\"392\" cy=\"270\" r=\"8\"/><circle cx=\"256\" cy=\"406\" r=\"8\"/><circle cx=\"120\" cy=\"270\" r=\"8\"/></g><rect x=\"226\" y=\"70\" width=\"60\" height=\"30\" rx=\"10\" fill=\"#fff\"/><path d=\"M150 108l-34-30M362 108l34-30\" stroke=\"#fff\" stroke-width=\"18\" stroke-linecap=\"round\"/><path d=\"M256 270l58-44\" stroke=\"#0f172a\" stroke-width=\"16\" stroke-linecap=\"round\"/><rect class=\"a-spin\" x=\"249\" y=\"160\" width=\"14\" height=\"110\" rx=\"7\" fill=\"#ef4444\"/><circle cx=\"256\" cy=\"270\" r=\"16\" fill=\"#0f172a\"/>"],
  ["ampulheta", "Ampulheta", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#7c2d12\"/><stop offset=\"1\" stop-color=\"#ea580c\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g class=\"a-tip\"><rect x=\"140\" y=\"80\" width=\"232\" height=\"28\" rx=\"14\" fill=\"#fff\"/><rect x=\"140\" y=\"404\" width=\"232\" height=\"28\" rx=\"14\" fill=\"#fff\"/><path d=\"M168 108h176c0 90-70 110-70 148s70 58 70 148H168c0-90 70-110 70-148s-70-58-70-148z\" fill=\"#ffedd5\" opacity=\".95\"/><path d=\"M196 150h120c-10 40-50 60-60 80-10-20-50-40-60-80z\" fill=\"#fb923c\"/><path d=\"M256 260v100M200 392c10-30 40-42 56-42s46 12 56 42z\" fill=\"#fb923c\" stroke=\"#fb923c\" stroke-width=\"6\"/></g>"],
  ["calendario", "Calendário", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#0e7490\"/><stop offset=\"1\" stop-color=\"#06b6d4\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><rect x=\"96\" y=\"112\" width=\"320\" height=\"300\" rx=\"34\" fill=\"#fff\"/><path d=\"M96 146a34 34 0 0 1 34-34h252a34 34 0 0 1 34 34v44H96z\" fill=\"#f43f5e\"/><g stroke=\"#fff\" stroke-width=\"18\" stroke-linecap=\"round\"><path d=\"M176 84v56M336 84v56\"/></g><g fill=\"#cbd5e1\"><rect x=\"134\" y=\"226\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"200\" y=\"226\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"266\" y=\"226\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"332\" y=\"226\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"134\" y=\"290\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"200\" y=\"290\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"332\" y=\"290\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"134\" y=\"352\" width=\"44\" height=\"40\" rx=\"10\"/><rect x=\"200\" y=\"352\" width=\"44\" height=\"40\" rx=\"10\"/></g><rect class=\"a-pulse\" x=\"262\" y=\"284\" width=\"52\" height=\"52\" rx=\"12\" fill=\"#0e7490\"/><path d=\"M276 310l10 10 18-20\" fill=\"none\" stroke=\"#fff\" stroke-width=\"8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"],
  ["checklist", "Checklist", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#065f46\"/><stop offset=\"1\" stop-color=\"#10b981\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><rect x=\"112\" y=\"76\" width=\"288\" height=\"360\" rx=\"34\" fill=\"#ecfdf5\"/><rect x=\"200\" y=\"58\" width=\"112\" height=\"42\" rx=\"16\" fill=\"#065f46\"/><rect x=\"148\" y=\"130\" width=\"56\" height=\"56\" rx=\"14\" fill=\"#fff\" stroke=\"#10b981\" stroke-width=\"8\"/><path class=\"a-draw\" style=\"animation-delay:0s\" pathLength=\"100\" d=\"M160 158l14 14 22-26\" fill=\"none\" stroke=\"#065f46\" stroke-width=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M228 158h132\" stroke=\"#6ee7b7\" stroke-width=\"16\" stroke-linecap=\"round\"/><rect x=\"148\" y=\"222\" width=\"56\" height=\"56\" rx=\"14\" fill=\"#fff\" stroke=\"#10b981\" stroke-width=\"8\"/><path class=\"a-draw\" style=\"animation-delay:0.35s\" pathLength=\"100\" d=\"M160 250l14 14 22-26\" fill=\"none\" stroke=\"#065f46\" stroke-width=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M228 250h132\" stroke=\"#6ee7b7\" stroke-width=\"16\" stroke-linecap=\"round\"/><rect x=\"148\" y=\"314\" width=\"56\" height=\"56\" rx=\"14\" fill=\"#fff\" stroke=\"#10b981\" stroke-width=\"8\"/><path class=\"a-draw\" style=\"animation-delay:0.7s\" pathLength=\"100\" d=\"M160 342l14 14 22-26\" fill=\"none\" stroke=\"#065f46\" stroke-width=\"10\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M228 342h132\" stroke=\"#6ee7b7\" stroke-width=\"16\" stroke-linecap=\"round\"/>"],
  ["grafico", "Gráfico", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#312e81\"/><stop offset=\"1\" stop-color=\"#6366f1\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><path d=\"M106 96v312h312\" fill=\"none\" stroke=\"#c7d2fe\" stroke-width=\"14\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><g><rect class=\"a-grow\" x=\"146\" y=\"250\" width=\"50\" height=\"150\" rx=\"12\" fill=\"#a5b4fc\"/><rect class=\"a-grow\" style=\"animation-delay:.3s\" x=\"222\" y=\"190\" width=\"50\" height=\"210\" rx=\"12\" fill=\"#818cf8\"/><rect class=\"a-grow\" style=\"animation-delay:.6s\" x=\"298\" y=\"140\" width=\"50\" height=\"260\" rx=\"12\" fill=\"#e0e7ff\"/></g><path class=\"a-draw\" pathLength=\"100\" d=\"M140 220l84-60 70 30 96-96\" fill=\"none\" stroke=\"#fbbf24\" stroke-width=\"14\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle class=\"a-pulse\" cx=\"390\" cy=\"94\" r=\"18\" fill=\"#fbbf24\"/>"],
  ["dados", "Dados", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1f2937\"/><stop offset=\"1\" stop-color=\"#0ea5e9\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g fill=\"#e0f2fe\" stroke=\"#0ea5e9\" stroke-width=\"10\"><path d=\"M126 340v40c0 30 58 52 130 52s130-22 130-52v-40\"/><path d=\"M126 240v60c0 30 58 52 130 52s130-22 130-52v-60\"/><path d=\"M126 140v60c0 30 58 52 130 52s130-22 130-52v-60\"/><ellipse cx=\"256\" cy=\"140\" rx=\"130\" ry=\"52\"/></g><g class=\"a-tw\" fill=\"#0ea5e9\"><circle cx=\"340\" cy=\"212\" r=\"10\"/><circle cx=\"340\" cy=\"312\" r=\"10\" style=\"animation-delay:.6s\"/><circle cx=\"340\" cy=\"402\" r=\"10\" style=\"animation-delay:1.2s\"/></g>"],
  ["info", "Informações", "<defs><linearGradient id=\"{p}k\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#1d4ed8\"/><stop offset=\"1\" stop-color=\"#38bdf8\"/></linearGradient></defs><rect width=\"512\" height=\"512\" rx=\"112\" fill=\"url(#{p}k)\"/><g class=\"a-float\"><path d=\"M112 128a40 40 0 0 1 40-40h208a40 40 0 0 1 40 40v176a40 40 0 0 1-40 40H244l-78 66v-66h-14a40 40 0 0 1-40-40z\" fill=\"#fff\"/><circle class=\"a-pulse\" cx=\"256\" cy=\"150\" r=\"24\" fill=\"#1d4ed8\"/><rect x=\"232\" y=\"196\" width=\"48\" height=\"112\" rx=\"20\" fill=\"#1d4ed8\"/></g>"]
];
const iconSvg = (id, p) => { const x = APP_ICONS.find(i => i[0] === id) || APP_ICONS[0]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${x[2].replace(/\{p\}/g, p || "i")}</svg>`; };
const ICON_ORIG = { fav: null, touch: null, man: null, logo: null };
async function iconPng(id, px) { return new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement("canvas"); c.width = c.height = px; c.getContext("2d").drawImage(im, 0, 0, px, px); res(c.toDataURL("image/png")); }; im.onerror = () => res(null); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSvg(id, "x")); }); }
let iconSeq = 0;
async function applyIcon() {
  const id = state.settings.appIcon || "orbita", my = ++iconSeq, _m = (() => { try { localStorage.setItem("orbita_icon", id); } catch {} })(), fav = $('link[rel="icon"]'), tch = $('link[rel="apple-touch-icon"]'), man = $('link[rel="manifest"]'), logo = $(".logo");
  if (!ICON_ORIG.fav && fav) { ICON_ORIG.fav = fav.href; ICON_ORIG.touch = tch && tch.href; ICON_ORIG.man = man && man.getAttribute("href"); ICON_ORIG.logo = logo && logo.innerHTML; }
  if (logo) { logo.classList.toggle("ic-custom", id !== "orbita"); logo.innerHTML = id === "orbita" ? ICON_ORIG.logo : iconSvg(id, "lg"); }
  if (id === "orbita") { if (fav) fav.href = ICON_ORIG.fav; if (tch && ICON_ORIG.touch) tch.href = ICON_ORIG.touch; if (man) man.setAttribute("href", "manifest.webmanifest"); return; }
  if (fav) fav.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSvg(id, "f"));
  const [p180, p192, p512] = await Promise.all([iconPng(id, 180), iconPng(id, 192), iconPng(id, 512)]); if (my !== iconSeq || !p192) return;
  if (tch && p180) tch.href = p180;
  if (man && location.protocol !== "file:") man.setAttribute("href", "manifest-" + id + ".webmanifest");
  if (0) { const mf = { name: "Órbita Kanban", short_name: "Órbita", start_url: new URL("./orbita-kanban.html", location.href).href, scope: new URL("./", location.href).href, display: "standalone", background_color: "#000000", theme_color: "#000000", icons: [{ src: p192, sizes: "192x192", type: "image/png", purpose: "any" }, { src: p512, sizes: "512x512", type: "image/png", purpose: "any" }] }; man.setAttribute("href", URL.createObjectURL(new Blob([JSON.stringify(mf)], { type: "application/manifest+json" }))); }
}
const iconGrid = () => APP_ICONS.map(([id, n]) => `<button class="ic-opt ${(state.settings.appIcon || "orbita") === id ? "on" : ""}" data-act="iconSet" data-id="${id}" aria-pressed="${(state.settings.appIcon || "orbita") === id}" aria-label="Ícone ${n}"><span>${iconSvg(id, "g" + id)}</span><small>${n}</small></button>`).join("");
const kids = t => state.tasks.filter(x => x.parent === t.id && !x.archived);
const depsOf = t => (t.dep || []).map(task).filter(Boolean);
const blockedBy = t => depsOf(t).filter(d => !isDone(d) && !d.archived);
function depBlock(t) {
  const ks = kids(t), kd = ks.filter(isDone).length, dp = depsOf(t), par = t.parent && task(t.parent);
  const cand = allLive().filter(x => x.id !== t.id && !isDone(x) && !(t.dep || []).includes(x.id) && x.parent !== t.id && boardOf(x) === boardOf(t)).slice(0, 80);
  return `<div class="field" data-bf="deps"><span class="lbl">Subtarefas ${ks.length ? kd + "/" + ks.length : ""}</span>
    ${par ? `<span class="meta">Subtarefa de <button type="button" class="linkb" data-act="open" data-id="${par.id}">${esc(par.title)}</button></span>` : ""}
    ${ks.map(k => `<div class="set-row sub-row"><input type="checkbox" data-in="subDone" data-id="${k.id}" ${isDone(k) ? "checked" : ""} aria-label="Concluir subtarefa"><button type="button" class="linkb ${isDone(k) ? "dn" : ""}" data-act="open" data-id="${k.id}">${esc(k.title)}</button></div>`).join("")}
    <input class="inp" id="d_newsub" placeholder="+ Adicionar subtarefa e pressionar Enter" data-in="subNew">
    <span class="lbl" style="margin-top:8px">Depende de ${dp.length ? "(" + blockedBy(t).length + " em aberto)" : ""}</span>
    ${dp.map(d => `<div class="set-row sub-row"><span>${isDone(d) ? "✓" : "⏳"}</span><button type="button" class="linkb ${isDone(d) ? "dn" : ""}" data-act="open" data-id="${d.id}">${esc(d.title)}</button><button type="button" class="btn sm ghost" data-act="depDel" data-id="${d.id}" aria-label="Remover dependência">${ic("x")}</button></div>`).join("")}
    <select class="inp" data-in="depAdd" aria-label="Adicionar dependência"><option value="">+ Tarefa que precisa terminar antes…</option>${cand.map(x => `<option value="${x.id}">${x.ticket ? "#" + esc(x.ticket) + " " : ""}${esc(x.title.slice(0, 60))}</option>`).join("")}</select></div>`;
}
const inQuiet = () => { const q = state.settings.quiet; if (!q || !q.on) return false; const n = new Date(), m = n.getHours() * 60 + n.getMinutes(), f = x => { const [h, mi] = String(x).split(":").map(Number); return h * 60 + (mi || 0); }, a = f(q.s), b = f(q.e); return a <= b ? m >= a && m < b : m >= a || m < b; };
function dailySummary() {
  if (state.settings.daily === false || !LK.ready) return; const k = dkey(Date.now()); try { if (localStorage.getItem("orbita_daily") === k) return; } catch {}
  if (lkLocked() || inQuiet()) return void setTimeout(dailySummary, 20000);
  const o = allLive().filter(t => !isDone(t)), over = o.filter(t => { const d = dueInfo(t); return d && d.ms < 0; }).length, tod = o.filter(t => { const d = dueInfo(t); return d && d.ms >= 0 && d.day === 0; }).length;
  try { localStorage.setItem("orbita_daily", k); } catch {} if (!over && !tod) return;
  const h = new Date().getHours(), msg = `${h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}! Hoje: ${tod} para hoje e ${over} atrasada${over === 1 ? "" : "s"}.`;
  bootMsg("daily", msg, "Foco do dia", () => { location.hash = "foco"; }); try { if ("Notification" in window && Notification.permission === "granted") new Notification("Órbita Kanban", { body: msg }); } catch {}
}
/* ===== relatório em PDF (gerado aqui, sem bibliotecas) ===== */
function pdfDoc(items) {
  const W = 595, H = 842, M = 48, pages = [[]]; let y = H - M;
  const cl = x => String(x ?? "").replace(/[–—]/g, "-").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[•·]/g, "-").replace(/[^\x20-\x7E\xA0-\xFF]/g, "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
  const wrap = (t, sz, w) => { const max = Math.floor(w / (sz * .5)), out = []; let ln = ""; String(t).split(/\s+/).forEach(wd => { if ((ln + " " + wd).trim().length > max) { if (ln) out.push(ln); ln = wd; } else ln = (ln + " " + wd).trim(); }); if (ln) out.push(ln); return out.length ? out : [""]; };
  const need = h => { if (y - h < M) { pages.push([]); y = H - M; } }, cur = () => pages[pages.length - 1];
  items.forEach(it => {
    if (it.gap) { y -= it.gap; return; }
    if (it.bar) { need(16); const w = 200, v = it.max ? it.n / it.max * w : 0; cur().push(`BT /F1 9 Tf ${M} ${y - 9} Td (${cl(it.label).slice(0, 34)}) Tj ET`, `0.75 0.8 0.85 rg ${M + 170} ${y - 10} ${w} 9 re f`, `0.1 0.5 0.5 rg ${M + 170} ${y - 10} ${Math.max(v, it.n ? 2 : 0)} 9 re f`, `0 g BT /F2 9 Tf ${M + 380} ${y - 9} Td (${it.n}) Tj ET`); y -= 15; return; }
    const sz = it.h === 1 ? 18 : it.h === 2 ? 12.5 : 10, f = it.h ? "F2" : "F1", ind = it.li ? 12 : 0, lh = sz * 1.35;
    if (it.h === 2) { need(30); y -= 8; }
    wrap((it.li ? "- " : "") + it.t, sz, W - 2 * M - ind).forEach(l => { need(lh); y -= lh; cur().push(`BT /${f} ${sz} Tf ${M + ind} ${y + 3} Td (${cl(l)}) Tj ET`); });
    if (it.h) y -= 3;
  });
  const objs = [], add = o => objs.push(o) && objs.length; add("<< /Type /Catalog /Pages 2 0 R >>"); add(""); add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"); add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const kidsRef = [];
  pages.forEach((ops, i) => { const st = ops.concat([`BT /F1 8 Tf ${W - M - 40} 24 Td (Pagina ${i + 1}/${pages.length}) Tj ET`]).join("\n"), cid = objs.length + 2; kidsRef.push(objs.length + 1 + " 0 R"); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`); add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`); });
  objs[1] = `<< /Type /Pages /Kids [${kidsRef.join(" ")}] /Count ${pages.length} >>`;
  let out = "%PDF-1.4\n", xr = []; objs.forEach((o, i) => { xr.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xs = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + xr.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xs}\n%%EOF`;
  return Uint8Array.from(out, c => c.charCodeAt(0) & 255);
}
function reportItems() {
  const r = reportData(), today = sod(Date.now()), from = today - (r.N - 1) * DAY, all = boardTasks(), fmt = t => (t.ticket ? "#" + t.ticket + " " : "") + t.title;
  const doneL = all.filter(t => t.doneAt && t.doneAt >= from).sort((a, b) => a.doneAt - b.doneAt), overL = all.filter(t => !t.archived && !isDone(t) && (dueInfo(t) || {}).ms < 0), nextL = all.filter(t => !t.archived && !isDone(t) && dueInfo(t) && dueInfo(t).ms >= 0 && dueInfo(t).day <= 7).sort((a, b) => dueInfo(a).ms - dueInfo(b).ms);
  const bars = l => { const m = Math.max(1, ...l.map(x => x.n)); return l.map(x => ({ bar: 1, label: x.name, n: x.n, max: m })); };
  const lead = r.lead ? (r.lead >= DAY ? (r.lead / DAY).toFixed(1).replace(".", ",") + " dias" : fmtDur(r.lead)) : "-";
  return [{ h: 1, t: "Relatorio - " + board().name }, { t: `${new Date().toLocaleDateString("pt-BR")} - ultimos ${r.N} dias` }, { gap: 6 },
    { t: `Abertas: ${r.open}    Atrasadas: ${r.over}    Criadas: ${r.created}    Concluidas: ${r.done}` }, { t: `Tempo ate concluir (media): ${lead}    Tempo cronometrado: ${fmtDur(r.time)}` },
    { h: 2, t: "Tarefas por coluna" }, ...bars(r.byCol), { h: 2, t: "Abertas por prioridade" }, ...bars(r.byPri), ...(r.byTag.length ? [{ h: 2, t: "Abertas por tag" }, ...bars(r.byTag.slice(0, 8))] : []),
    { h: 2, t: `Concluidas no periodo (${doneL.length})` }, ...(doneL.length ? doneL.map(t => ({ li: 1, t: `${dm(t.doneAt)} - ${fmt(t)}` })) : [{ t: "Nenhuma." }]),
    { h: 2, t: `Atrasadas agora (${overL.length})` }, ...(overL.length ? overL.map(t => ({ li: 1, t: `${fmt(t)} - prazo ${t.due.replace("T", " ")}` })) : [{ t: "Nenhuma." }]),
    { h: 2, t: `Proximos 7 dias (${nextL.length})` }, ...(nextL.length ? nextL.map(t => ({ li: 1, t: `${fmt(t)} - ${t.due.replace("T", " ")}` })) : [{ t: "Nada com prazo." }])];
}
function reportCsv() {
  const r = reportData(), q = x => '"' + String(x ?? "").replace(/"/g, '""') + '"', L = [["Secao", "Item", "Valor"]];
  L.push(["Resumo", "Quadro", board().name], ["Resumo", "Periodo (dias)", r.N], ["Resumo", "Abertas", r.open], ["Resumo", "Atrasadas", r.over], ["Resumo", "Criadas", r.created], ["Resumo", "Concluidas", r.done], ["Resumo", "Tempo cronometrado (min)", Math.round(r.time / 6e4)]);
  r.byCol.forEach(x => L.push(["Por coluna", x.name, x.n])); r.byPri.forEach(x => L.push(["Por prioridade", x.name, x.n])); r.byTag.forEach(x => L.push(["Por tag", x.name, x.n])); r.days.forEach(d => L.push(["Criadas por dia", dkey(d.ts), d.c], ["Concluidas por dia", dkey(d.ts), d.d]));
  return "\ufeff" + L.map(l => l.map(q).join(";")).join("\r\n");
}
const TRASH_DAYS = 30;
function toTrash(t, from) { state.trash = state.trash || []; const c = col(t.col); state.trash.unshift({ id: "tr_" + uid(), deletedAt: Date.now(), from: from || "", colName: c ? c.name : "", task: JSON.parse(JSON.stringify(t)) }); if (state.trash.length > 300) { const gone = state.trash.splice(300); tomb(...gone.map(e => e.id)); } }
/* ---------- arquivamento automático das tarefas concluídas ---------- */
const AA = () => Object.assign({ on: true, days: 7 }, state.settings.autoArch || {});
function autoArchive(silent) {
  const a = AA(); if (!a.on || !(a.days >= 1)) return 0;
  const lim = Date.now() - a.days * DAY, old = state.tasks.filter(t => !t.archived && isDone(t) && t.doneAt && Math.max(t.doneAt, t.restoredAt || 0) <= lim && !(state.timer && state.timer.id === t.id) && kids(t).every(isDone));
  if (!old.length) return 0;
  if (silent === true) { old.forEach(t => { t.archived = true; t.archivedAt = Date.now(); }); save(); render(); return old.length; }
  snapshotUndo(`${old.length} tarefa${old.length > 1 ? "s concluídas" : " concluída"} há mais de ${a.days} dias ${old.length > 1 ? "foram arquivadas" : "foi arquivada"}. Continuam nos relatórios e na busca`);
  old.forEach(t => { t.archived = true; t.archivedAt = Date.now(); }); save(); render(); return old.length;
}
/* ===== colar um chamado (texto ou e-mail do Service Desk) e virar tarefa ===== */
function parseTicket(txt) {
  const T = String(txt || "").replace(/\r/g, "").replace(/\u00a0/g, " "), L = T.split("\n").map(x => x.trim()).filter(Boolean), f = re => { const m = T.match(re); return m ? m[1].trim() : ""; };
  const KV = /^(assunto|t[íi]tulo|resumo|subject|descri[çc][ãa]o( curta)?|solicitante|usu[áa]rio|requerente|nome|cliente|aberto por|requested for|contato|e-?mail|ramal|telefone|celular|m[áa]quina|computador|hostname|host|equipamento|patrim[ôo]nio|prioridade|urg[êe]ncia|prazo|vencimento|sla|data limite|chamado|ticket|incidente|n[úu]mero|protocolo|status|categoria|grupo|fila|local|unidade|setor|centro de custo)\s*[:\-–]/i;
  const o = { ticket: "", title: "", user: "", email: "", phone: "", machine: "", patrimonio: "", priority: 2, due: "", desc: T.trim() };
  o.ticket = f(/(?:chamado|ticket|incidente|requisi[çc][ãa]o|solicita[çc][ãa]o|protocolo|n[úu]mero|caso)\s*(?:n[º°o]\.?\s*)?[:#\-–]?\s*#?\s*([A-Z]{0,5}-?\d{4,})/i) || f(/\b((?:INC|REQ|RITM|SR|CHG|TKT|WO|CH|SD)-?\d{4,})\b/i) || f(/(?:^|\s)#(\d{4,})\b/);
  o.title = f(/^(?:assunto|t[íi]tulo|resumo|subject|descri[çc][ãa]o curta)\s*[:\-–]\s*(.+)$/im).replace(/^(?:RE|ENC|FW|FWD|RES)\s*:\s*/i, "");
  o.user = f(/^(?:solicitante|usu[áa]rio|requerente|nome(?: do usu[áa]rio)?|cliente|aberto por|requested for|contato)\s*[:\-–]\s*(.+)$/im);
  o.user = o.user.replace(/\s*[<(]?[\w.+-]+@[\w-]+\.[\w.-]+[>)]?\s*/, "").trim();
  o.email = f(/([\w.+-]+@[\w-]+\.[\w.-]+)/);
  o.phone = f(/(?:ramal|telefone|tel\.?|celular|whats(?:app)?)\s*[:\-–]?\s*(\+?[\d ()-]{4,}\d)/i);
  o.machine = f(/^(?:m[áa]quina|computador|hostname|host|equipamento|esta[çc][ãa]o|notebook|desktop)\s*[:\-–]\s*([^\s,;]+)/im) || f(/\b((?=[A-Z0-9_-]*\d)[A-Z]{2,6}[-_](?=[A-Z0-9_-]*[A-Z])[A-Z0-9]{2,}(?:[-_][A-Z0-9]+)*)\b/);
  if (o.machine && o.ticket && o.machine.replace(/\W/g, "").toUpperCase().includes(o.ticket.replace(/\W/g, "").toUpperCase())) o.machine = "";
  o.patrimonio = f(/patrim[ôo]nio\s*[:\-–]?\s*([A-Z0-9-]{3,})/i);
  const p = norm(f(/(?:prioridade|urg[êe]ncia|impacto)\s*[:\-–]?\s*([^\n]{1,20})/i)); if (p) o.priority = /crit|urgent|p1\b|\b1\b|altissima|muito alta/.test(p) ? 0 : /alta|high|p2\b|\b2\b/.test(p) ? 1 : /baixa|low|p4\b|\b4\b/.test(p) ? 3 : 2;
  const d = f(/(?:prazo|vencimento|sla|data limite|due|resolver at[ée])\s*[:\-–]?\s*(\d{1,2}\/\d{1,2}\/\d{2,4}(?:\s*(?:às|as|-)?\s*\d{1,2}[:h]\d{2})?)/i);
  if (d) { const m = d.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:\D+(\d{1,2})[:h](\d{2}))?/); if (m) o.due = `${m[3].length < 4 ? "20" + m[3] : m[3]}-${pad2(m[2])}-${pad2(m[1])}` + (m[4] ? `T${pad2(m[4])}:${m[5]}` : "T18:00"); }
  if (!o.title) { const ln = L.find(l => !KV.test(l) && l.length >= 6 && l.length <= 160 && !/^(ol[áa]|bom dia|boa tarde|boa noite|prezad|caro|att|atenciosamente|obrigad)/i.test(l) && !/@/.test(l)); o.title = (ln || L[0] || "").replace(/^(?:RE|ENC|FW|FWD|RES)\s*:\s*/i, "").slice(0, 140); }
  if (o.ticket) o.title = o.title.replace(new RegExp("^(?:chamado|ticket|incidente|requisi[çc][ãa]o)?\\s*(?:n[º°o]\\.?\\s*)?#?\\s*" + nbReEsc(o.ticket) + "\\s*[-–:]?\\s*", "i"), "").trim() || o.title;
  return o;
}
function tkPasteOpen(txt) {
  ui.overlay = "tkp"; ui.drawer = null; ui.tkp = Object.assign(parseTicket(txt), { raw: txt || "" });
  const cs = cols(), o = ui.tkp, F = (k, l, ph, type = "text") => `<label class="tkp-f"><span class="lbl">${l}</span><input class="inp" id="tkp_${k}" type="${type}" value="${esc(o[k] || "")}" placeholder="${ph}" aria-label="${l}"></label>`;
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal enter tkp" role="dialog" aria-label="Colar chamado"><div class="d-head" style="border-top:0"><h2>📋 Colar chamado</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body">
    <p class="meta" style="margin:0 0 6px">Cole o texto ou o e-mail do chamado. O app procura número, título, usuário, e-mail, ramal, máquina, patrimônio, prioridade e prazo. Confira e ajuste antes de criar. Dica: com o quadro aberto, é só apertar <kbd>Ctrl</kbd>+<kbd>V</kbd> fora de qualquer campo.</p>
    <textarea class="inp" id="tkp_raw" rows="6" placeholder="Cole aqui o chamado…" aria-label="Texto do chamado" data-in="tkpRaw">${esc(o.raw)}</textarea>
    <div class="tkp-g">${F("title", "Título", "Ex.: Impressora não imprime")}${F("ticket", "Chamado", "INC0012345")}${F("user", "Usuário", "Nome do colaborador")}${F("email", "E-mail", "nome@empresa.com", "email")}${F("phone", "Ramal / telefone", "4700")}${F("machine", "Máquina", "Hostname")}${F("patrimonio", "Patrimônio", "")}${F("due", "Prazo", "", "datetime-local")}
      <label class="tkp-f"><span class="lbl">Prioridade</span><select class="inp" id="tkp_priority">${PRI.map((p, i) => `<option value="${i}" ${o.priority === i ? "selected" : ""}>${p}</option>`).join("")}</select></label>
      <label class="tkp-f"><span class="lbl">Coluna</span><select class="inp" id="tkp_col">${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></label></div>
    <div class="set-row" style="margin-top:10px"><button class="btn main" data-act="tkpCreate">${ic("plus")}Criar tarefa</button><button class="btn ghost" data-act="close">Cancelar</button></div></div></div>`;
  setTimeout(() => { const r = $("#tkp_raw"); if (r && !txt) r.focus(); else { const t = $("#tkp_title"); if (t) t.focus(); } }, 60);
}
function tkpFill() { const o = parseTicket(($("#tkp_raw") || {}).value || ""); ["title", "ticket", "user", "email", "phone", "machine", "patrimonio", "due"].forEach(k => { const e = $("#tkp_" + k); if (e) e.value = o[k] || ""; }); const p = $("#tkp_priority"); if (p) p.value = o.priority; }
function tkpCreate() {
  const v = k => (($("#tkp_" + k) || {}).value || "").trim(), title = v("title"); if (!title) return toast("Dê um título para a tarefa");
  const info = {}; if (v("user")) info.usuario = v("user"); if (v("email")) info.email = v("email"); if (v("phone")) info[/^\+?[\d ()-]{8,}$/.test(v("phone")) && v("phone").replace(/\D/g, "").length >= 8 ? "celular" : "ramal"] = v("phone"); if (v("machine")) info.maqAntiga = v("machine"); if (v("patrimonio")) info.patrimonio = v("patrimonio");
  const props = { title, ticket: v("ticket").replace(/^#/, ""), priority: +v("priority") || 0, info, desc: ($("#tkp_raw") || {}).value || "" }; if (props.priority !== 0 && !v("priority")) props.priority = 2; if (v("due")) props.due = v("due");
  const t = addTask(v("col") || null, props); const c = col(t.col), x = c && (state.statuses || []).find(y => y.col && norm(y.col) === norm(c.name)); if (x && state.settings.stLink !== false) { stApply(t, x.id, true); save(); }
  closeLayer(); ui.fresh = t.id; render(); toast("Tarefa criada a partir do chamado", "Abrir", () => openTask(t.id)); haptic(10);
}
document.addEventListener("paste", e => {
  const tg = e.target; if (ui.overlay || ui.drawer || !["quadro", "lista"].includes(ui.view) || lkLocked && lkLocked()) return;
  if (tg && tg.closest && tg.closest("input, textarea, select, [contenteditable], .modal, .drawer")) return;
  const txt = e.clipboardData && e.clipboardData.getData("text/plain"); if (!txt || txt.trim().length < 12) return; e.preventDefault(); tkPasteOpen(txt);
});