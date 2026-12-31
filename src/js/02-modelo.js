/* ================= modelo ================= */
const task = id => state.tasks.find(t => t.id === id);
const col = id => state.columns.find(c => c.id === id);
const tag = id => state.tags.find(t => t.id === id);
const isDone = t => !!(col(t.col) && col(t.col).done);
const board = () => state.boards.find(b => b.id === ui.board) || (ui.board = state.boards[0].id, state.boards[0]);
const setBoard = id => { ui.board = id; try { localStorage.setItem(LSB, id); } catch {} };
const cols = (b = board().id) => state.columns.filter(c => c.board === b);
const boardOf = t => { const c = col(t.col); return c ? c.board : null; };
const bname = t => (state.boards.find(b => b.id === boardOf(t)) || {}).name || "";
const allLive = () => state.tasks.filter(t => !t.archived);
const boardTasks = () => { const b = board().id; return state.tasks.filter(t => boardOf(t) === b); };
const live = () => boardTasks().filter(t => !t.archived);
const spent = t => t.timeMs + (state.timer && state.timer.id === t.id ? Date.now() - state.timer.start : 0);
function dueInfo(t) {
  if (!t.due) return null;
  const hasT = t.due.length > 10, d = new Date(hasT ? t.due : t.due + "T23:59:59"), now = Date.now();
  if (isNaN(d)) return null;
  const ms = d - now, day = Math.round((sod(d) - sod(now)) / DAY), hm = hasT ? " " + t.due.slice(11) : "";
  let label, cls = "";
  if (ms < 0) { cls = "over"; label = day === 0 ? "Venceu hoje" + hm : "Atrasada " + (-day) + "d"; }
  else if (hasT && ms < 864e5) { const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); cls = ms < 36e5 * 4 ? "today" : "soon"; label = "faltam " + (h ? h + "h" + pad2(m) : m + "min"); }
  else if (day === 0) { cls = "today"; label = "Hoje" + hm; }
  else if (day === 1) { cls = "soon"; label = "Amanhã" + hm; }
  else if (day <= 7) { cls = day <= 3 ? "soon" : ""; label = "em " + day + " dias"; }
  else label = dm(d);
  return { d, ms, day, label, cls };
}
function score(t) { const di = dueInfo(t); let s = (4 - t.priority) * 10; if (di) s += di.ms < 0 ? 50 : di.day === 0 ? 35 : di.day <= 3 ? 20 : di.day <= 7 ? 10 : 0; if (cols(boardOf(t)).indexOf(col(t.col)) > 0) s += 4; return s; }
const nextUp = () => live().filter(t => !isDone(t)).sort((a, b) => score(b) - score(a))[0];
function passes(t) {
  const f = ui.f;
  if (f.pri.size && !f.pri.has(t.priority)) return false;
  if (f.tags.size && !t.tags.some(x => f.tags.has(x))) return false;
  if (f.due) { const di = dueInfo(t); if (isDone(t)) return false; if (f.due === "over" && !(di && di.ms < 0)) return false; if (f.due === "today" && !(di && di.day === 0)) return false; if (f.due === "week" && !(di && di.day <= 7)) return false; }
  return true;
}
function stopTimer() { if (!state.timer) return; const t = task(state.timer.id); if (t) t.timeMs += Date.now() - state.timer.start; state.timer = null; }
function toggleTimer(id) { const was = state.timer && state.timer.id; stopTimer(); if (was !== id) state.timer = { id, start: Date.now() }; playSound("timer"); save(); render(); if (ui.drawer) renderDrawer(); }
const REPS = [["", "Não repetir"], ["custom", "Personalizado…"], ["dates", "Em datas que eu escolher"], ["daily", "Todos os dias"], ["weekdays", "Dias úteis (seg a sex)"], ["days", "Dias da semana que eu escolher"], ["weekly", "Toda semana"], ["biweekly", "A cada 2 semanas (quinzenal)"], ["monthly", "Todo mês"], ["yearly", "Todo ano"], ["every", "A cada N dias"]];
const WD = ["D", "S", "T", "Q", "Q", "S", "S"], WDN = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const UNITS = [["d", "dias"], ["w", "semanas"], ["m", "meses"], ["y", "anos"]];
function repLabel(r) {
  if (!r) return "";
  const dn = a => a.slice().sort((x, y) => (x || 7) - (y || 7)).map(d => WDN[d]).join(" ");
  if (r.k === "days") return (r.days || []).length ? dn(r.days) : "Dias da semana";
  if (r.k === "every") return "A cada " + (r.n || 2) + " dias";
  if (r.k === "dates") return "Em " + (r.dates || []).length + " data" + ((r.dates || []).length === 1 ? "" : "s");
  if (r.k === "custom") { const n = r.n || 1, u = r.u || "w", nm = { d: ["dia", "dias"], w: ["semana", "semanas"], m: ["mês", "meses"], y: ["ano", "anos"] }[u]; return "A cada " + (n > 1 ? n + " " + nm[1] : nm[0]) + (u === "w" && (r.days || []).length ? " (" + dn(r.days) + ")" : ""); }
  return { daily: "Todo dia", weekdays: "Dias úteis", weekly: "Toda semana", biweekly: "Quinzenal", monthly: "Todo mês", yearly: "Todo ano" }[r.k] || "";
}
function repNext(r, due) {                         // próxima data (aaaa-mm-dd[Thh:mm]) depois do prazo atual e depois de hoje; null = acabou
  const today = sod(Date.now()), base = due ? new Date(due.slice(0, 10) + "T12:00:00") : new Date(today + 12 * 36e5), tm = due && due.length > 10 ? due.slice(10) : "";
  const thr = Math.max(sod(base), today); let d = new Date(base);
  const monthly = (n, mo) => { const day = base.getDate(); let i = 0; do { i++; d = new Date(base.getFullYear() + (mo ? 0 : i * n), base.getMonth() + (mo ? i * n : 0), 1, 12); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } while (sod(d) <= thr); };
  const step = { daily: 1, weekly: 7, biweekly: 14, every: Math.max(1, Math.min(365, +r.n || 2)) }[r.k];
  if (r.k === "dates") { const nx = (r.dates || []).filter(x => sod(x + "T12:00:00") > thr).sort()[0]; if (!nx) return null; d = new Date(nx + "T12:00:00"); }
  else if (r.k === "custom") {
    const n = Math.max(1, Math.min(365, +r.n || 1)), u = r.u || "w", set = r.days || [];
    if (u === "d") { do d.setDate(d.getDate() + n); while (sod(d) <= thr); }
    else if (u === "w" && !set.length) { do d.setDate(d.getDate() + 7 * n); while (sod(d) <= thr); }
    else if (u === "w") { const ws = x => { const y = new Date(x); y.setHours(12, 0, 0, 0); y.setDate(y.getDate() - (y.getDay() + 6) % 7); return y.getTime(); }, b0 = ws(base); let g = 0; do { d.setDate(d.getDate() + 1); g++; } while ((sod(d) <= thr || !set.includes(d.getDay()) || Math.round((ws(d) - b0) / (7 * DAY)) % n !== 0) && g < 3000); }
    else monthly(n, u === "m");
  }
  else if (step) { do d.setDate(d.getDate() + step); while (sod(d) <= thr); }
  else if (r.k === "weekdays" || r.k === "days") { const set = r.k === "weekdays" ? [1, 2, 3, 4, 5] : (r.days && r.days.length ? r.days : [base.getDay()]); do d.setDate(d.getDate() + 1); while (sod(d) <= thr || !set.includes(d.getDay())); }
  else monthly(1, r.k === "monthly");
  if (r.end && dkey(d) > r.end) return null;
  return dkey(d) + tm;
}
function repSpawn(t) {                              // ao concluir uma tarefa que repete, nasce a próxima
  const r = t.rep; if (!r) return;
  const nd = repNext(r, t.due); if (!nd) { t.repSaved = r; t.rep = null; toast("Fim da repetição: não há próxima data"); return; }
  const k = JSON.parse(JSON.stringify(t)), cs = cols(boardOf(t)), c0 = cs.find(c => !c.done) || cs[0];
  k.id = uid(); k.due = nd; k.rep = r; k.repNext = null; k.repSaved = null; k.doneAt = null; k.timeMs = 0; k.block = null; k.createdAt = Date.now(); k.archived = false; k.demo = false; k.diary = []; k.files = []; k.col = c0.id;
  (k.check || []).forEach(c => { c.id = uid(); c.d = false; });
  state.tasks.push(k); t.repNext = k.id; t.repSaved = r; t.rep = null;
  toast("Repete: próxima em " + fmtD(k.due.slice(0, 10)));
}
function setCol(t, colId, noSt) { const was = isDone(t), prevCol = t.col; t.col = colId; if (!noSt && prevCol !== colId && state.settings.stLink !== false) { const c = col(colId), cur = stOf(t); if (c && !(cur && cur.col && norm(cur.col) === norm(c.name))) { const x = (state.statuses || []).find(y => y.col && norm(y.col) === norm(c.name)); if (x) stApply(t, x.id, true); } } const now = isDone(t); if (now && !was && blockedBy(t).length) toast("Atenção: depende de “" + blockedBy(t)[0].title + "”, ainda em aberto"); if (now && !was) { t.doneAt = Date.now(); playSound("done"); if (t.rep) repSpawn(t); if (state.timer && state.timer.id === t.id) stopTimer(); } if (!now) { t.doneAt = null; if (was && t.repNext) { const n = state.tasks.find(x => x.id === t.repNext); if (n && !isDone(n)) state.tasks.splice(state.tasks.indexOf(n), 1); t.rep = t.repSaved || null; t.repNext = null; t.repSaved = null; } } }
function moveTask(id, colId, beforeId) {
  const t = task(id); if (!t) return;
  state.tasks.splice(state.tasks.indexOf(t), 1); setCol(t, colId);
  const i = beforeId ? state.tasks.findIndex(x => x.id === beforeId) : -1;
  if (i >= 0) state.tasks.splice(i, 0, t); else state.tasks.push(t);
  save();
  const cc = col(colId), tp = t.tplId && state.templates.find(x => x.id === t.tplId), rp = tp && state.replies.find(x => x.id === tp.reply);
  if (cc && cc.done && rp) setTimeout(() => toast(`Tarefa concluída. Enviar “${rp.name}” ao cliente?`, "Copiar mensagem", () => acts.tipoMsg({ dataset: { id: t.id } })), 350);
}
function parseQuick(text) {
  const o = { title: text, ticket: "", priority: 2, due: "", tags: [] };
  o.title = o.title.replace(/(^|\s)#(\S+)/, (m, a, b) => { o.ticket = b; return a; });
  o.title = o.title.replace(/(^|\s)!(\S+)/, (m, a, b) => { const k = norm(b); const i = ["critica", "alta", "media", "baixa"].findIndex(x => x.startsWith(k)); if (i >= 0) o.priority = i; else if (/^[1-4]$/.test(b)) o.priority = +b - 1; else return m; return a; });
  o.title = o.title.replace(/(^|\s)@(\S+)/, (m, a, b) => { const k = norm(b), n = new Date(); let d = null; if (k === "hoje") d = n; else if (k === "amanha") d = new Date(+n + DAY); else if (/^\+\d+$/.test(k)) d = new Date(+n + (+k.slice(1)) * DAY); else { const r = k.match(/^(\d{1,2})\/(\d{1,2})$/); if (r) { d = new Date(n.getFullYear(), r[2] - 1, +r[1]); if (sod(d) < sod(n) - 180 * DAY) d.setFullYear(d.getFullYear() + 1); } } if (!d) return m; o.due = dkey(d); return a; });
  o.title = o.title.replace(/(^|\s)\+(\S+)/g, (m, a, b) => { let tg = state.tags.find(x => norm(x.name) === norm(b)); if (!tg) { tg = { id: uid(), name: b, hue: HUES[state.tags.length % HUES.length] }; state.tags.push(tg); } o.tags.push(tg.id); return a; });
  o.title = o.title.replace(/\s+/g, " ").trim();
  return o;
}
function addTask(colId, props) {
  const t = Object.assign({ id: uid(), title: "Nova tarefa", desc: "", ticket: "", info: {}, diary: [], model: boardModelId(), priority: 2, due: "", tags: [], check: [], extra: [], files: [], notes: "", custom: {}, timeMs: 0, createdAt: Date.now(), doneAt: null, archived: false }, props);
  if (!t.due && !(props && props.due)) t.due = slaDue(t.priority, (col(colId) || {}).board);
  t.col = colId || cols()[0].id; if (isDone(t)) t.doneAt = Date.now();
  state.tasks.push(t); save(); return t;
}

/* ================= renderização ================= */
function applySettings() {
  const r = document.documentElement, s = state.settings; lkMirror(); r.toggleAttribute("data-scene", !!s.scene);
  if (applySettings.host === undefined) applySettings.host = r.getAttribute("data-theme") || "";
  if (s.skin && !SKIN_DEF[s.skin]) s.skin = "";
  if (s.skin && SKIN_DEF[s.skin]) skinApply(s.skin);
  else { r.removeAttribute("data-skin"); { const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", "#000000"); }
    if (s.theme === "auto") { if (applySettings.host) r.setAttribute("data-theme", applySettings.host); else r.removeAttribute("data-theme"); } else r.setAttribute("data-theme", s.theme); }
  try { localStorage.setItem("orbita_skin", s.skin && SKIN_DEF[s.skin] ? s.skin : ""); } catch {}
  if (applySettings.icon !== (s.appIcon || "orbita")) { applySettings.icon = s.appIcon || "orbita"; applyIcon(); }
  r.style.setProperty("--ah", s.accent); r.dataset.density = s.density; if (+s.drawerW) r.style.setProperty("--dw", Math.round(+s.drawerW) + "px"); else r.style.removeProperty("--dw"); r.style.setProperty("--cs", ((+s.cardSize || 100) / 100).toFixed(2)); r.dataset.depth = s.calm ? 0 : s.depth; r.dataset.calm = s.calm ? "on" : "off"; r.dataset.glass = s.glass === "off" ? "off" : "on";
}
function pending() {
  const h = (state.settings.notifyHours || 24) * 36e5, out = [];
  allLive().forEach(t => { if (isDone(t) || (t.snooze && t.snooze > Date.now())) return; const di = dueInfo(t); if (!di) return; if (di.ms < 0) out.push({ t, di, st: "over" }); else if (di.ms <= h || di.day === 0) out.push({ t, di, st: "soon" }); });
  return out.sort((a, b) => a.di.ms - b.di.ms);
}
function renderChrome() {
  if (document.activeElement !== $("#board-name")) $("#board-name").value = board().name;
  $("#board-sum").innerHTML = ic("chev");
  { const cb = board(), n = b => state.tasks.filter(t => !t.archived && boardOf(t) === b.id && !isDone(t)).length;
    $("#board-list").innerHTML = `<div class="bm-h">Seus quadros</div>` + state.boards.map(b => `<button class="${b.id === cb.id ? "on" : ""}" data-act="boardGo" data-id="${b.id}">${esc(b.name)}<small>${n(b)} abertas</small></button>`).join("")
    + `<button class="bm-new" data-act="boardAdd"><span class="qa-ico">${ic("plus")}</span>Novo quadro</button><hr><div class="bm-h">Quadro atual: <b>${esc(cb.name)}</b></div>`
    + `<button data-act="boardRename">${ic("note")}Renomear</button><button data-act="boardDup">${ic("copy")}Duplicar quadro</button><button data-act="boardArchive">${ic("check")}Arquivar tarefas concluídas</button><button data-act="archView">${ic("note")}Ver arquivadas (${state.tasks.filter(t => t.archived).length})</button>`
    + `<label class="bm-sel">Modelo padrão das novas tarefas<select class="inp" data-in="boardModelSel" id="bm_model">${state.models.map(m => `<option value="${m.id}" ${boardModelId() === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>`
    + (state.boards.length > 1 ? `<hr><button class="danger" data-act="boardDel">${ic("trash")}${ui.armed === "board" ? "Clique de novo para apagar" : "Apagar este quadro"}</button>` : ""); }
  tabOrderApply();
  $("#tabs").innerHTML = VIEWS.filter(([k]) => !TAB_HIDE.has(k)).map(([k, n]) => `<a href="#${k}" data-k="${k}" draggable="false" title="Arraste para mudar a ordem" class="${ui.view === k ? "on" : ""}">${k === "manual" ? `Manual<span class="tab-x"> do Usuário</span>` : k === "foco" ? `Foco<span class="tab-x"> do dia</span>` : k === "relatorios" ? `Relat<span class="tab-x">órios</span><span class="tab-s">.</span>` : k === "notas" ? `<span class="tl-l">Notebook</span><span class="tl-s">Notas</span>` : n}</a>`).join("");
  $("#btn-search").innerHTML = `${ic("search")}<span>Buscar ou executar…</span><kbd>Ctrl K</kbd>`;
  $("#btn-new").innerHTML = `${ic("plus")}Nova tarefa`;
  const n = pending().length;
  { const sb = $("#btn-scene"), so = !!state.settings.scene; if (sb) { sb.innerHTML = ic("scene"); sb.classList.toggle("on", so); sb.setAttribute("aria-pressed", so); sb.title = so ? "Modo cena ligado: colunas recolhidas e transparentes para ver o fundo. Clique para voltar" : "Modo cena: recolhe as colunas e deixa quase transparentes para ver a animação do fundo (Alt+S)"; } }
  { const cb = $("#btn-calm"), on = !!state.settings.calm; cb.innerHTML = ic("leaf"); cb.classList.toggle("on", on); cb.setAttribute("aria-pressed", on); cb.title = on ? "Modo calmo ligado: sem animações e sem sons. Clique para desligar" : "Modo calmo: tira todas as animações e todos os sons"; }
  $("#btn-bell").innerHTML = ic("bell") + (n ? `<span class="badge">${n}</span>` : "");
  $("#btn-set").innerHTML = ic("gear"); $("#btn-lock").innerHTML = ic("lock"); $("#btn-tkp").innerHTML = ic("clip"); $("#btn-dr").innerHTML = ic("note"); 
  { const t = $("#tm-cs"); if (t) t.innerHTML = `<span class="lbl">Tamanho dos cartões</span><span class="cs-ctl" title="Alt + / Alt −. Também dá para arrastar a borda direita de uma coluna."><button class="chip" data-act="csDown" aria-label="Diminuir cartões">A−</button><button class="chip cs-v" data-act="cardSizeReset" title="Voltar ao tamanho padrão">${+state.settings.cardSize || 100}%</button><button class="chip" data-act="csUp" aria-label="Aumentar cartões">A+</button></span>`; }
  $("#btn-upd").innerHTML = `${ic("ref")}<span>Atualizar</span>`; $("#btn-rest").innerHTML = ic("eye");
  { const m = localStorage.getItem("orbita_layout") || "auto", lb = $("#btn-lay"), eff = m === "auto" ? (matchMedia("(max-width: 720px)").matches ? "mobile" : "desktop") : m;
    lb.innerHTML = ic(eff === "mobile" ? "mob" : "mon") + `<i class="lay-b">${m === "auto" ? "A" : m === "mobile" ? "C" : "PC"}</i>`; lb.dataset.m = m;
    lb.title = { auto: "Layout automático (o navegador decide). Toque para fixar em Celular", mobile: "Layout de celular fixo. Toque para fixar em Computador", desktop: "Layout de computador fixo. Toque para voltar ao automático" }[m]; }
  const nx = nextUp(), f = ui.f, any = f.pri.size || f.tags.size || f.due;
  let h = "";
  if (nx) { const di = dueInfo(nx); h += `<button class="next p${nx.priority}" data-act="open" data-id="${nx.id}" title="Sugestão calculada por prioridade e prazo"><small>Próxima</small><b>${esc(nx.title)}</b>${nx.ticket ? `<span class="tk">#${esc(nx.ticket)}</span>` : ""}${di ? `<span class="due ${di.cls}">${di.label}</span>` : ""}</button>`; }
  const pl = [...f.pri].sort(), priL = !pl.length ? "Prioridade" : pl.length === 1 ? PRI[pl[0]] : "Prioridade <b>" + pl.length + "</b>", dueL = (DUE_F.find(x => x[0] === f.due) || [0, "Prazo"])[1];
  h += `<div class="chips"><button class="chip fbtn ${pl.length ? "on" : ""}" data-act="fPop" data-v="pri" aria-haspopup="true" title="Filtrar por prioridade">${pl.length === 1 ? `<i class="pd p${pl[0]}"></i>` : "🚩 "}${priL} ▾</button>` +
    `<button class="chip fbtn ${f.due ? "on" : ""}" data-act="fPop" data-v="due" aria-haspopup="true" title="Filtrar por prazo">⏰ ${dueL} ▾</button>` +
    `<button class="chip tagbtn ${f.tags.size ? "on" : ""}" data-act="tagPop" aria-haspopup="true" title="Escolher tags para filtrar">🏷 Tags${f.tags.size ? ` <b>${f.tags.size}</b>` : ""} ▾</button>` +
    tagsSorted().filter(t => f.tags.has(t.id)).map(t => `<button class="tag on" style="--h:${t.hue}" data-act="fTag" data-v="${t.id}" title="Tirar este filtro">${esc(t.name)} ✕</button>`).join("") +
    state.settings.savedF.filter(x => !x.board || x.board === ui.board).map(x => { const on = !!any && x.due === f.due && x.pri.length === f.pri.size && x.pri.every(i => f.pri.has(i)) && x.tags.length === f.tags.size && x.tags.every(i => f.tags.has(i)); return `<button class="chip saved ${on ? "on" : ""}" data-act="fApply" data-id="${x.id}" title="Filtro salvo">★ ${esc(x.name)}</button>`; }).join("") + (any ? `<button class="chip" data-act="fSave" title="Guardar este filtro como atalho">★ Salvar filtro</button><button class="chip" data-act="fClear">Limpar filtros</button>` : "") + `</div><span class="spacer"></span><button class="btn sm" id="reconnectBtn" data-act="fileReconnect" hidden>Reconectar arquivo</button><span id="sync" class="sync"></span>`;
  $("#strip").innerHTML = h; setSaveStatus();
}
/* ---------- seletores de prioridade e prazo do filtro (como o de tags) ---------- */
const DUE_F = [["over", "Atrasadas"], ["today", "Hoje"], ["week", "Próximos 7 dias"]];
function fPopFill() {
  const p = $("#fpop"); if (!p || p.hidden) return; const k = p.dataset.k, f = ui.f, L = p.querySelector(".tp-list");
  if (k === "pri") { L.innerHTML = PRI.map((n, i) => `<button type="button" class="tp-row${f.pri.has(i) ? " on" : ""}" role="menuitemcheckbox" aria-checked="${f.pri.has(i)}" data-act="fPri" data-v="${i}"><span class="tp-ck">${f.pri.has(i) ? "✓" : ""}</span><i class="pd p${i}"></i><span class="tp-n">${n}</span><small class="meta">${live().filter(t => t.priority === i && !isDone(t)).length}</small></button>`).join(""); p.querySelector(".tp-cnt").textContent = f.pri.size ? f.pri.size + " selecionada" + (f.pri.size > 1 ? "s" : "") : "Todas as prioridades"; }
  else { L.innerHTML = [["", "Qualquer prazo"], ...DUE_F].map(([v, n]) => `<button type="button" class="tp-row${f.due === v ? " on" : ""}" role="menuitemradio" aria-checked="${f.due === v}" data-act="fDueSet" data-v="${v}"><span class="tp-ck">${f.due === v ? "●" : ""}</span><span class="tp-n">${n}</span></button>`).join(""); p.querySelector(".tp-cnt").textContent = f.due ? "1 filtro de prazo" : "Sem filtro de prazo"; }
}
function fPopClose() { const p = $("#fpop"); if (p) p.hidden = true; }
function fPopOpen(btn, k) {
  let p = $("#fpop"); if (!p) { p = document.createElement("div"); p.id = "fpop"; p.className = "tagpop"; p.setAttribute("role", "dialog"); p.innerHTML = `<div class="tp-h"></div><div class="tp-list" role="menu"></div><div class="tp-foot"><span class="tp-cnt meta"></span><button type="button" class="btn sm ghost" data-act="fPopClear">Limpar</button><button type="button" class="btn sm" data-act="fPopClose">Pronto</button></div>`; document.body.appendChild(p); }
  tagPopClose(); p.dataset.k = k; p.querySelector(".tp-h").textContent = k === "pri" ? "Prioridade" : "Prazo"; p.hidden = false; fPopFill(); const r = btn.getBoundingClientRect(); p.style.left = "0px"; p.style.top = "0px";
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, Math.max(8, innerHeight - p.offsetHeight - 8)) + "px";
}
document.addEventListener("click", e => { const p = $("#fpop"); if (p && !p.hidden && !e.target.closest("#fpop, [data-act='fPop']")) fPopClose(); }, true);
document.addEventListener("keydown", e => { if (e.key === "Escape") fPopClose(); });
/* ---------- seletor de tags do filtro (lista com caixas de seleção) ---------- */
function tagPopFill() {
  const p = $("#tagpop"); if (!p || p.hidden) return; const q = norm(($("#tagpopq") || {}).value || ""), l = p.querySelector(".tp-list");
  const all = tagsSorted(), list = all.filter(t => !q || norm(t.name).includes(q));
  l.innerHTML = list.length ? list.map(t => `<button type="button" class="tp-row${ui.f.tags.has(t.id) ? " on" : ""}" role="menuitemcheckbox" aria-checked="${ui.f.tags.has(t.id)}" data-act="tagPopT" data-v="${t.id}"><span class="tp-ck">${ui.f.tags.has(t.id) ? "✓" : ""}</span><i style="background:oklch(.72 .13 ${t.hue})"></i><span class="tp-n">${esc(t.name)}</span></button>`).join("") : `<p class="meta" style="padding:8px">${all.length ? "Nenhuma tag com esse nome." : "Ainda não há tags."}</p>`;
  p.querySelector(".tp-cnt").textContent = ui.f.tags.size ? ui.f.tags.size + " selecionada" + (ui.f.tags.size > 1 ? "s" : "") : "Nenhuma selecionada";
}
function tagPopClose() { const p = $("#tagpop"); if (p) p.hidden = true; const b = $("[data-act='tagPop']"); if (b) b.setAttribute("aria-expanded", "false"); }
function tagPopOpen(btn) {
  let p = $("#tagpop"); if (!p) { p = document.createElement("div"); p.id = "tagpop"; p.className = "tagpop"; p.innerHTML = `<input id="tagpopq" data-in="tagPopQ" type="search" placeholder="Buscar tag…" autocomplete="off"><div class="tp-list" role="menu"></div><div class="tp-foot"><span class="tp-cnt meta"></span><button type="button" class="btn sm ghost" data-act="tagPopClear">Limpar</button><button type="button" class="btn sm" data-act="tagPopClose">Pronto</button></div>`; document.body.appendChild(p); }
  p.hidden = false; $("#tagpopq").value = ""; tagPopFill(); const r = btn.getBoundingClientRect(); p.style.left = "0px"; p.style.top = "0px";
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, Math.max(8, innerHeight - p.offsetHeight - 8)) + "px"; btn.setAttribute("aria-expanded", "true");
  setTimeout(() => { if (matchMedia("(hover:hover)").matches) $("#tagpopq").focus(); }, 30);
}
document.addEventListener("click", e => { const p = $("#tagpop"); if (p && !p.hidden && !e.target.closest("#tagpop, [data-act='tagPop']")) tagPopClose(); }, true);
document.addEventListener("keydown", e => { if (e.key === "Escape") tagPopClose(); });
const INFO = [["maqAntiga", "Máquina antiga"], ["maqNova", "Máquina nova"], ["patrimonio", "Patrimônio"], ["serviceTag", "Service Tag"], ["office", "Pacote Office"], ["lic365", "Licença 365"], ["usuario", "Usuário"], ["rede", "Senha rede"], ["email", "E-mail"], ["ramal", "Ramal"], ["celular", "Celular"]];
const FTYPES = [["text", "Texto"], ["number", "Número"], ["date", "Data"], ["stars", "Estrelas (1 a 5)"], ["select", "Lista de opções"], ["tel", "Telefone / ramal"], ["email", "E-mail"], ["url", "Link"], ["check", "Sim / Não"], ["rich", "Texto formatado"]];
const typeFor = id => id === "email" ? "email" : (id === "ramal" || id === "celular") ? "tel" : "text";
function defaultModels(infoFields) {
  const work = { id: "m_jbs", name: "Trabalho JBS", diary: false, fields: (infoFields || INFO.map(([id, name]) => ({ id, name }))).map(f => ({ id: f.id, name: f.name, type: typeFor(f.id), pin: f.id === "ramal" || f.id === "celular" })) };
  const F = (id, name, type, pin) => ({ id, name, type, pin: !!pin });
  const fac = { id: "m_fac", name: "Faculdade", diary: true, fields: [F("fa_curso", "Nome do curso / matéria", "text"), F("fa_inicio", "Data de início", "date"), F("fa_aula", "Nº da aula atual", "number"), F("fa_aula_d", "Data da aula atual", "date"), F("fa_prox", "Nº da próxima aula", "number"), F("fa_prox_d", "Data da próxima aula", "date", 1), F("fa_prof", "Professor", "text"), F("fa_n1", "Nota atividade 1", "number"), F("fa_n2", "Nota atividade 2", "number"), F("fa_n3", "Nota atividade 3", "number"), F("fa_n4", "Nota atividade 4", "number"), F("fa_prova", "Dia da prova", "date", 1), F("fa_pnota", "Nota da prova", "number"), F("fa_obs", "Observações", "rich"), F("fa_dif", "Dificuldade", "stars", 1)] };
  return [work, fac];
}
const modelOf = t => state.models.find(m => m.id === t.model) || state.models[0];
const boardModelId = () => { const m = board().model; return state.models.some(x => x.id === m) ? m : undefined; };
const starTxt = n => "⭐".repeat(Math.max(0, Math.min(5, Math.round(+n || 0))));
const fmtD = v => /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(8, 10) + "/" + v.slice(5, 7) + "/" + v.slice(0, 4) : String(v);
function fieldText(f, v) { if (v == null || v === "" || v === false || v === 0 && f.type !== "number") return ""; switch (f.type) { case "stars": return +v ? starTxt(v) : ""; case "date": return fmtD(v); case "check": return v === "nao" ? "Não" : v ? "Sim" : ""; case "rich": return plain(v); default: return String(v); } }
const infoOf = t => modelOf(t).fields.filter(f => f.type !== "rich").map(f => [f.id, f.name, fieldText(f, (t.info || {})[f.id]), f]).filter(x => x[2] !== "");
const richOf = t => modelOf(t).fields.filter(f => f.type === "rich").map(f => [f, cleanHTML((t.info || {})[f.id] || "")]).filter(([, h]) => plain(h));
const diaryOf = t => (t.diary || []).filter(e => plain(e.html));
let tInfo_t = 0;
const rtBar = () => `<div class="rt-bar" role="toolbar" aria-label="Formatação">
        <button data-act="rt" data-v="bold" title="Negrito (Ctrl+B)" aria-label="Negrito"><b>N</b></button><button data-act="rt" data-v="italic" title="Itálico (Ctrl+I)" aria-label="Itálico"><i>I</i></button><button data-act="rt" data-v="underline" title="Sublinhado (Ctrl+U)" aria-label="Sublinhado"><u>S</u></button><button data-act="rt" data-v="strikeThrough" title="Riscado" aria-label="Riscado"><s>R</s></button>
        <span class="sep"></span>${[["#e5484d", "vermelho"], ["#e8590c", "laranja"], ["#2f9e44", "verde"], ["#1c7ed6", "azul"], ["#7950f2", "roxo"]].map(([c, n]) => `<button class="sw" style="--c:${c}" data-act="rt" data-v="foreColor" data-c="${c}" title="Texto ${n}" aria-label="Texto ${n}"></button>`).join("")}
        <span class="sep"></span>${[["rgba(255,212,0,.4)", "amarelo"], ["rgba(64,192,87,.35)", "verde"], ["rgba(255,107,107,.35)", "vermelho"]].map(([c, n]) => `<button class="sw" style="--c:${c};border-radius:4px" data-act="rt" data-v="hiliteColor" data-c="${c}" title="Marca-texto ${n}" aria-label="Marca-texto ${n}"></button>`).join("")}
        <span class="sep"></span><button data-act="rt" data-v="insertUnorderedList" title="Lista" aria-label="Lista">• Lista</button><button data-act="rt" data-v="insertOrderedList" title="Lista numerada" aria-label="Lista numerada">1.</button>
        <button data-act="rt" data-v="removeFormat" title="Limpar formatação" aria-label="Limpar formatação">Limpar</button><button data-act="rt" data-v="stamp" title="Inserir data e hora de agora" aria-label="Inserir data e hora">${ic("clock")} Agora</button>
      </div>`;
function infoField(t, f) {
  const k = f.id, v = (t.info || {})[k], ek = esc(k), nm = esc(f.name); let ctl;
  if (f.type === "stars") ctl = `<div class="stars" role="radiogroup" aria-label="${nm}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= (+v || 0) ? "on" : ""}" data-act="starSet" data-v="${n}" data-f="${ek}" role="radio" aria-checked="${n === +v}" title="${n} ${n > 1 ? "estrelas" : "estrela"}">★</button>`).join("")}</div>`;
  else if (f.type === "select") ctl = `<select class="inp" id="i_${ek}" data-in="tInfo" data-v="${ek}" aria-label="${nm}"><option value=""></option>${(f.opts || []).map(o => `<option ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("")}</select>`;
  else if (f.type === "check") { const yn = v === "nao" ? "nao" : v ? "sim" : ""; ctl = `<div class="yn" role="radiogroup" aria-label="${esc(f.name)}"><button type="button" role="radio" class="yn-s${yn === "sim" ? " on" : ""}" aria-checked="${yn === "sim"}" data-act="tInfoYN" data-v="${ek}" data-x="sim">✓ Sim</button><button type="button" role="radio" class="yn-n${yn === "nao" ? " on" : ""}" aria-checked="${yn === "nao"}" data-act="tInfoYN" data-v="${ek}" data-x="nao">✕ Não</button></div>`; }
  else if (f.type === "rich") ctl = rtBar() + `<div class="rt rt-sm" id="i_${ek}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${nm}" data-in="tRich" data-v="${ek}" data-ph="Escreva aqui…">${cleanHTML(v || "")}</div>`;
  else ctl = `<input class="inp" id="i_${ek}" type="${f.type === "number" ? "number" : f.type === "date" ? "date" : f.type === "email" ? "email" : f.type === "url" ? "url" : "text"}"${f.type === "number" ? ' step="any" inputmode="decimal"' : ""}${f.type === "tel" ? ' inputmode="tel"' : ""} autocomplete="off" data-in="tInfo" data-v="${ek}" aria-label="${nm}" value="${esc(v ?? "")}"${k === "celular" ? ' placeholder="(15) 99999-0000"' : k === "ramal" ? ' placeholder="4700"' : ""}>`;
  const wide = f.type === "rich" ? " wide" : "";
  return `<div class="field info-row${wide}" data-k="${ek}"><span class="grip" title="Arraste para mudar a ordem" aria-label="Arrastar ${nm}">⋮⋮</span><textarea class="lbl-inp" rows="1" spellcheck="false" data-in="infoName" data-v="${ek}" placeholder="Nome do campo" aria-label="Nome do campo" title="${nm} (toque para renomear)" autocomplete="off">${nm}</textarea><div class="info-val">${f.type === "select" ? `<input class="inp opts" data-in="infoOpts" data-v="${ek}" value="${esc((f.opts || []).join(", "))}" placeholder="Opções separadas por vírgula" aria-label="Opções da lista">` : ""}${ctl}</div>
    <div class="info-side"><select class="ftype" data-in="infoType" data-v="${ek}" aria-label="Tipo do campo" title="Tipo do campo">${FTYPES.map(([x, l]) => `<option value="${x}" ${x === f.type ? "selected" : ""}>${l}</option>`).join("")}</select><button class="info-pin${f.pin ? " on" : ""}" data-act="infoPin" data-v="${ek}" title="${f.pin ? "Aparece no cartão do quadro (clique para tirar)" : "Mostrar no cartão do quadro"}" aria-pressed="${!!f.pin}">${ic("pin")}</button><button class="info-del" data-act="infoDel" data-v="${ek}" title="${t.tplId ? "Tirar este campo do tipo de serviço" : "Apagar este campo"}" aria-label="${t.tplId ? "Tirar do tipo o campo" : "Apagar campo"} ${nm}">${ic("x")}</button></div></div>`;
}
function fitName(el) { el.style.height = "auto"; el.style.height = Math.max(38, el.scrollHeight + 2) + "px"; }
function renderDrawerRepHint(t) { const h = $(".rep-hint"); if (!h || !t.rep) return; const nx = repNext(t.rep, t.due); h.innerHTML = nx ? `Ao concluir, a próxima aparece em <b>${fmtD(nx.slice(0, 10))}</b>, na primeira coluna e com o checklist zerado.` : `Não há próxima data: esta é a <b>última</b> vez.`; }
function repBlock(t) {
  const r = t.rep || {}, days = r.k === "days" || (r.k === "custom" && r.u === "w"), nx = t.rep ? repNext(t.rep, t.due) : "";
  const chips = `<div class="rep-days" role="group" aria-label="Dias da semana">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button type="button" class="${(r.days || []).includes(d) ? "on" : ""}" data-act="repDay" data-v="${d}" aria-pressed="${(r.days || []).includes(d)}" title="${WDN[d]}">${WD[d]}</button>`).join("")}</div>`;
  return `<div class="field rep-f" data-bf="rep"><label for="d_rep">Repetir</label><select class="inp" id="d_rep" data-in="tRep">${REPS.map(([v, l]) => `<option value="${v}" ${v === (r.k || "") ? "selected" : ""}>${l}</option>`).join("")}</select>
    ${r.k === "custom" ? `<div class="rep-n"><span>A cada</span><input class="inp" type="number" min="1" max="365" inputmode="numeric" value="${r.n || 1}" data-in="repCn" aria-label="Quantidade"><select class="inp" data-in="repU" aria-label="Unidade">${UNITS.map(([v, l]) => `<option value="${v}" ${v === (r.u || "w") ? "selected" : ""}>${l}</option>`).join("")}</select></div>${(r.u || "w") === "w" ? `<p class="meta rep-sub">Em quais dias da semana? (vazio = no mesmo dia do prazo)</p>` : ""}` : ""}
    ${days ? chips : ""}
    ${r.k === "every" ? `<div class="rep-n"><span>A cada</span><input class="inp" type="number" min="1" max="365" inputmode="numeric" value="${r.n || 2}" data-in="repN" aria-label="Número de dias"><span>dias</span></div>` : ""}
    ${r.k === "dates" ? `<div class="rep-dates">${(r.dates || []).slice().sort().map(x => `<span class="rep-d">${fmtD(x)}<button type="button" data-act="repDateDel" data-v="${x}" aria-label="Remover ${fmtD(x)}">×</button></span>`).join("")}<div class="rep-n"><input class="inp" type="date" id="rep_date" aria-label="Nova data"><button class="btn sm" data-act="repDateAdd">+ Adicionar data</button></div></div>` : ""}
    ${t.rep ? `<div class="rep-end"><label for="rep_end">Repetir até (opcional)</label><input class="inp" type="date" id="rep_end" data-in="repEnd" value="${esc(r.end || "")}"></div>
    <p class="meta rep-hint">${nx ? `Ao concluir, a próxima aparece em <b>${fmtD(nx.slice(0, 10))}</b>, na primeira coluna e com o checklist zerado.` : `Não há próxima data: esta é a <b>última</b> vez.`}</p>` : ""}</div>`;
}
const FOLD = (() => { try { return JSON.parse(localStorage.getItem("orbita_fold")) || {}; } catch { return {}; } })();
const foldHead = (k, title, n, hint) => `<button type="button" class="fold-h" data-act="fold" data-v="${k}" aria-expanded="${!FOLD[k]}"><span class="fold-ch">${ic("chev")}</span><span class="fold-t">${title}</span><span class="fold-n">${n}</span>${hint ? `<em class="hint">${hint}</em>` : ""}</button>`;
const CK_GROUPS = [
  ["Destaque", ["⭐", "🔥", "❗", "⚠️", "✅", "❌", "❓", "💡", "🚩", "📌", "🎯", "⏰", "⏳", "🏁", "🆗", "🔔"]],
  ["Contato", ["📞", "📧", "💬", "📱", "🗣️", "👤", "👥", "🤝", "📣", "✉️", "📨", "🎧"]],
  ["TI", ["💻", "🖥️", "🖨️", "⌨️", "🖱️", "🔑", "🔒", "🔓", "🔧", "🛠️", "⚙️", "🔌", "🔋", "📶", "📡", "💾", "☁️", "🌐", "🧩", "🐞", "🛡️", "📷", "📺", "🎤"]],
  ["Documentos", ["📎", "📄", "📝", "📋", "📁", "🗂️", "📅", "📆", "🧾", "📊", "📈", "📦", "🏷️", "🔍", "📖", "✏️"]],
  ["Dia a dia", ["🛒", "💰", "💳", "🏠", "🚗", "✈️", "🍽️", "☕", "🧹", "🛏️", "🏥", "💊", "📚", "🎓", "🏃", "🎁", "🎉", "❤️", "🌱", "☀️"]]
];
const CK_ICONS = CK_GROUPS.flatMap(g => g[1]);
const ckHue = c => (c.color != null && c.color !== "") ? `--ckc:oklch(.68 .14 ${+c.color})` : "";
function ckRow(t, c) {
  const open = ui.ckStyle === c.id, st = ckHue(c);
  return `<div class="chk-wrap" data-ck="${c.id}"><div class="chk-row ${c.d ? "dn" : ""}${st ? " hasc" : ""}" data-ck="${c.id}" style="${st}"><span class="grip" title="Arraste para mudar a ordem" aria-label="Arrastar item">⋮⋮</span><input type="checkbox" data-in="ck" data-id="${t.id}" data-ck="${c.id}" ${c.d ? "checked" : ""} aria-label="Concluir item"><button type="button" class="ck-ic ${c.icon ? "has" : ""}" data-act="ckStyle" data-v="${c.id}" aria-expanded="${open}" title="Cor e ícone deste item">${c.icon || "◍"}</button><input type="text" id="ck_${c.id}" value="${esc(c.t)}" data-in="ckText" data-ck="${c.id}" aria-label="Item"><button class="icon-btn" data-act="ckDel" data-v="${c.id}" aria-label="Apagar item">${ic("x")}</button></div>${open ? `<div class="ck-style"><div class="ck-sw" role="group" aria-label="Cor do item"><button type="button" class="none ${c.color == null || c.color === "" ? "on" : ""}" data-act="ckColor" data-id="${c.id}" data-v="" title="Sem cor" aria-label="Sem cor">∅</button>${HUES.map(h => `<button type="button" class="${c.color === h ? "on" : ""}" style="--h:${h}" data-act="ckColor" data-id="${c.id}" data-v="${h}" aria-label="Cor ${h}"></button>`).join("")}</div><div class="ck-icons" role="group" aria-label="Ícone do item"><div class="ck-ih"><button type="button" class="none ${c.icon ? "" : "on"}" data-act="ckIcon" data-id="${c.id}" data-v="" title="Sem ícone" aria-label="Sem ícone">∅</button><input class="inp" maxlength="12" placeholder="Outro emoji: cole ou digite aqui" data-in="ckIconCustom" data-id="${c.id}" aria-label="Outro emoji" value="${c.icon && !CK_ICONS.includes(c.icon) ? esc(c.icon) : ""}"></div><div class="ck-scroll">${CK_GROUPS.map(([g, l]) => `<div class="ck-gl">${g}</div><div class="ck-gi">${l.map(i => `<button type="button" class="${c.icon === i ? "on" : ""}" data-act="ckIcon" data-id="${c.id}" data-v="${i}">${i}</button>`).join("")}</div>`).join("")}</div></div></div>` : ""}</div>`;
}
function modelBlock(t) {
  const tp = t.tplId && state.templates.find(x => x.id === t.tplId), m = tp ? tpModel(tp) : modelOf(t), lim = tp && Array.isArray(tp.fields) ? new Set(tp.fields) : null, inf = t.info || {};
  const ord = lim ? [...tp.fields.map(id => m.fields.find(f => f.id === id)).filter(Boolean), ...m.fields.filter(f => !lim.has(f.id))] : m.fields, vis = lim && !ui.allFields ? ord.filter(f => lim.has(f.id) || fieldText(f, inf[f.id]) !== "") : ord, hid = m.fields.length - vis.length;
  const tpSel = `<select class="inp" data-in="tplApply" aria-label="Modelo do card"><option value="">Escolha o modelo do card…</option>${state.templates.slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${x.id}" ${t.tplId === x.id ? "selected" : ""}>${esc(x.name.replace(/^Exemplo:\s*/i, ""))}</option>`).join("")}<option value="__new">＋ Novo tipo…</option></select>`;
  return `<div class="field info-grp">
    <div class="tp-bar">${tp ? `<span>Campos de <b>${esc(tp.name.replace(/^Exemplo:\s*/i, ""))}</b>${lim ? ` · ${vis.length} de ${m.fields.length}` : ` · <b>todos os ${m.fields.length}</b>. Este tipo ainda não tem campos escolhidos: toque no ✕ dos que não usa ou em <i>Escolher campos</i>.`}</span><span class="tp-bar-b">${lim && (hid || ui.allFields) ? `<button class="btn sm ghost" data-act="allFields">${ui.allFields ? "Só os do tipo" : `Mostrar todos (${hid})`}</button>` : ""}<button class="btn sm" data-act="tpFieldsEdit">✎ ${lim ? "Editar campos do tipo" : "Escolher campos"}</button></span>` : `<span>Sem tipo de serviço: aparecem todos os campos. Escolha o <b>Tipo de serviço</b> lá em cima para ver só os dele.</span>`}</div>
    ${foldHead("campos", "Campos", vis.length, "toque no nome para renomear · ⋮⋮ ordena · alfinete mostra no cartão")}
    <div class="fold-body" ${FOLD.campos ? "hidden" : ""}><div class="info-list">${vis.map(f => infoField(t, f)).join("") || `<p class="meta" style="margin:0">${lim ? "Nenhum campo escolhido para este tipo." : "Modelo sem campos. Adicione abaixo."}</p>`}</div>

    <div class="add-field"><select class="inp" id="nf_type" aria-label="Tipo do novo campo">${FTYPES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select><button class="btn sm" data-act="infoAdd">+ Novo campo</button></div></div>
    <details class="dados-adv"><summary class="meta">Mais opções</summary><label class="chk"><input type="checkbox" data-in="mDiary" ${m.diary ? "checked" : ""}> Mostrar o diário de anotações (por tema e dia) nas tarefas</label></details></div>`;
}
function entryHTML(e) {
  return `<div class="dentry" data-e="${e.id}"><div class="dhead"><input class="inp" type="date" value="${esc(e.date || "")}" data-in="dDate" data-e="${e.id}" aria-label="Dia da anotação"><input class="inp" list="d_themes" value="${esc(e.theme || "")}" placeholder="Tema" data-in="dTheme" data-e="${e.id}" aria-label="Tema da anotação"><button class="icon-btn" data-act="dDel" data-e="${e.id}" aria-label="Apagar anotação">${ic("x")}</button></div>${rtBar()}<div class="rt rt-sm" id="de_${e.id}" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Anotação" data-in="dHtml" data-e="${e.id}" data-ph="Escreva aqui o que viu, dúvidas, ideias…">${cleanHTML(e.html || "")}</div></div>`;
}
function diaryBlock(t) {
  if (!modelOf(t).diary) return "";
  const list = t.diary || [], themes = [...new Set(list.map(e => e.theme || "Geral"))], f = ui.dTheme && themes.includes(ui.dTheme) ? ui.dTheme : "", groups = {};
  (f ? list.filter(e => (e.theme || "Geral") === f) : list).forEach(e => (groups[e.theme || "Geral"] = groups[e.theme || "Geral"] || []).push(e));
  return `<div class="field diary"><div class="diary-head"><span class="lbl">Diário de anotações</span><button class="btn sm main" data-act="dAdd">+ Nova anotação</button></div>
    ${themes.length > 1 ? `<div class="tags dthemes"><button class="tag ${f ? "" : "on"}" data-act="dFilter" data-v="">Todos</button>${themes.map(x => `<button class="tag ${f === x ? "on" : ""}" data-act="dFilter" data-v="${esc(x)}">${esc(x)}</button>`).join("")}</div>` : ""}
    <datalist id="d_themes">${themes.map(x => `<option value="${esc(x)}">`).join("")}</datalist>
    ${Object.keys(groups).sort((a, b) => a.localeCompare(b)).map(th => `<details class="dgroup" open><summary><b>${esc(th)}</b> <span class="n">${groups[th].length}</span></summary>${groups[th].slice().sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.at || 0) - (a.at || 0)).map(entryHTML).join("")}</details>`).join("") || `<p class="meta">Nenhuma anotação ainda. Use “+ Nova anotação” para registrar o que viu, por tema e por dia.</p>`}</div>`;
}
function pinChips(t) {
  const i = t.info || {};
  return modelOf(t).fields.filter(f => f.pin && fieldText(f, i[f.id]) !== "").map(f => {
    const v = i[f.id], tx = fieldText(f, v), sn = f.name.replace(/^(data|dia|n[º°o]\.?)( d[aeo]s?)? /i, ""), nm = sn.length > 15 ? sn.slice(0, 14) + "…" : sn;
    if (f.type === "tel") return phoneChip(tx, tx.replace(/\D/g, "").length < 8);
    if (f.type === "stars") return `<span class="pinf stars-c" title="${esc(f.name)}: ${+v} de 5">${starTxt(v)}</span>`;
    if (f.type === "date") return `<span class="pinf" title="${esc(f.name)}: ${esc(tx)}">${esc(nm)} ${tx.slice(0, 5)}</span>`;
    if (f.type === "number" || f.type === "check") return `<span class="pinf" title="${esc(f.name)}">${esc(nm)} ${esc(tx)}</span>`;
    return `<span class="pinf" title="${esc(f.name)}: ${esc(tx)}">${esc(tx.length > 22 ? tx.slice(0, 21) + "…" : tx)}</span>`;
  }).join("");
}
function phoneChip(p, ramal) {
  const d = String(p).replace(/\D/g, ""), txt = esc(p);
  return !ramal && d.length >= 8 ? `<a class="tel" href="tel:${p.trim().startsWith("+") ? "+" : ""}${d}" title="Ligar para ${txt}">${ic("phone")}${txt}</a>` : `<span class="tel" title="${ramal ? "Ramal" : "Celular"} ${txt}">${ic("phone")}${ramal ? "R. " : ""}${txt}</span>`;
}
function infoLine(t) {
  const i = t.info || {}, a = [], has = id => modelOf(t).fields.some(f => f.id === id);
  if (has("usuario") && i.usuario) a.push(`<span title="Usuário">${esc(i.usuario)}</span>`);
  if (has("maqAntiga") && (i.maqAntiga || i.maqNova)) a.push(`<span title="Máquina antiga → nova">${esc(i.maqAntiga || "?")} → ${esc(i.maqNova || "?")}</span>`);
  return a.length ? `<div class="c-info">${a.join("<i>·</i>")}</div>` : "";
}
/* ---- cartões: ciclo do checklist (feitas e não feitas) ---- */
const CKL = { n: 0, t: null };
function cklShow(el, k) { const its = [...el.querySelectorAll(".ckl-i")], dots = [...el.querySelectorAll(".ckl-dots i")], prev = its.findIndex(x => x.classList.contains("on")); its.forEach((x, i) => { x.classList.toggle("on", i === k); x.classList.toggle("out", i === prev && prev !== k); }); dots.forEach((d, i) => d.classList.toggle("on", i === k)); el._k = k; }
function cklInit() {
  /* só os checklists que estão na tela giram e piscam (com centenas de cards o resto fica parado) */
  if (!CKL.io && window.IntersectionObserver) { CKL.vis = new Set(); CKL.io = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle("vis", e.isIntersecting); e.isIntersecting ? CKL.vis.add(e.target) : CKL.vis.delete(e.target); })); }
  $$(".ckl").forEach(el => { const its = el.querySelectorAll(".ckl-i"), p = [...its].findIndex(x => !x.classList.contains("d")); cklShow(el, p < 0 ? 0 : p); if (CKL.io) CKL.io.observe(el); else el.classList.add("vis"); });
  if (CKL.vis) CKL.vis.forEach(el => { if (!el.isConnected) { CKL.vis.delete(el); CKL.io.unobserve(el); } });
  if (CKL.t || !fxOn()) return;
  CKL.t = setInterval(() => { if (document.hidden || !fxOn()) return; CKL.n++; (CKL.vis ? [...CKL.vis] : $$(".ckl")).forEach((el, ci) => { if (!el.isConnected) return; const n = el.querySelectorAll(".ckl-i").length; if (n > 1 && (CKL.n + ci) % 3 === 0 && !(el._hold > Date.now())) cklShow(el, ((el._k || 0) + 1) % n); }); }, 750);
}
/* ---- abertura do Quadro ---- */
const BD = { seen: false, until: 0, endT: 0, live: false };
function bdEnd() { BD.live = false; BD.until = 0; clearTimeout(BD.endT); const b = $(".board.cine"); if (b) b.classList.remove("cine"); $$(".bd-fx").forEach(e => e.remove()); $$(".count[data-fin]").forEach(e => { e.textContent = e.dataset.fin; delete e.dataset.fin; }); }
function bdPlay() {
  const v = $("#view"); BD.seen = true; BD.live = true; BD.until = Date.now() + 1900; clearTimeout(BD.endT);
  const cols = ["var(--accent)", "var(--p1)", "var(--s2)", "var(--s1)"];
  const sp = Array.from({ length: 22 }, (_, i) => `<i style="--x:${(8 + Math.random() * 84).toFixed(1)}%;--y:${(20 + Math.random() * 66).toFixed(1)}%;--s:${(3 + Math.random() * 4).toFixed(1)}px;--d:${(.5 + Math.random() * 1.6).toFixed(2)}s;--c:${cols[i % 4]}"></i>`).join("");
  v.insertAdjacentHTML("beforeend", `<div class="bd-fx" aria-hidden="true"><div class="bd-sweep"></div><div class="bd-wave"></div><div class="bd-sp">${sp}</div></div>`);
  $$(".board .count", v).forEach((el, i) => { const m = /^(\d+)(.*)$/.exec(el.textContent.trim()); if (!m || !+m[1]) return; el.dataset.fin = el.textContent; const to = +m[1], tail = m[2], t0 = performance.now() + 900 + i * 100, dur = 800; el.textContent = "0" + tail; const step = now => { if (!BD.live || !el.isConnected) return; const u = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = Math.round(to * (1 - Math.pow(1 - u, 3))) + tail; if (u < 1) requestAnimationFrame(step); else delete el.dataset.fin; }; requestAnimationFrame(step); });
  BD.endT = setTimeout(bdEnd, 1900);
}
function cardHTML(t, j) {
  const di = dueInfo(t), done = isDone(t), ck = t.check.length, ckd = t.check.filter(c => c.d).length, run = state.timer && state.timer.id === t.id, sp = spent(t);
  if (done && state.settings.doneMini !== "off" && ui.doneOpen !== t.id) { const da = t.doneAt ? new Date(t.doneAt) : null;
    return `<article class="card mini done p${t.priority}" data-id="${t.id}" style="--j:${j || 0};--p:${t.priority}" tabindex="0" aria-label="${esc(t.title)} (concluída). Toque para abrir o cartão" title="Toque para ver o cartão completo"><div class="card-in"><div class="face front"><button class="c-done" data-act="toggleDone" data-id="${t.id}" aria-label="Reabrir tarefa">${ic("tick")}</button><h3>${esc(t.title)}</h3>${da ? `<span class="mini-d">${String(da.getDate()).padStart(2, "0")}/${String(da.getMonth() + 1).padStart(2, "0")}</span>` : ""}</div></div></article>`; }
  const tags = t.tags.map(tag).filter(Boolean).map(g => `<span class="tag" style="--h:${g.hue}">${esc(g.name)}</span>`).join("");
  const meta = `${kids(t).length ? `<span class="pct${kids(t).every(isDone) ? " all" : ""}" title="Subtarefas">⤷ ${kids(t).filter(isDone).length}/${kids(t).length}</span>` : ""}${blockedBy(t).length && !done ? `<span class="due soon" title="Aguardando: ${esc(blockedBy(t).map(x => x.title).join(", "))}">🔒 aguarda ${blockedBy(t).length}</span>` : ""}${t.parent && task(t.parent) ? `<span class="pct" title="Subtarefa de ${esc(task(t.parent).title)}">↳ ${esc(task(t.parent).title.slice(0, 18))}</span>` : ""}${t.ticket ? `<span class="tk">#${esc(t.ticket)}</span>` : ""}${t.priority !== 2 ? `<span class="pri">${PRI[t.priority]}</span>` : ""}${di && !done ? `<span class="due ${di.cls}">${ic("clock")}${di.label}</span>` : ""}${ck ? `<span class="pct${ckd === ck ? " all" : ""}" title="Checklist: ${ckd} de ${ck} itens">${ic("check")}${ckd}/${ck} · ${Math.round(ckd / ck * 100)}%</span>` : ""}${pinChips(t)}${t.files.length ? `<span title="Anexos">${ic("clip")}${t.files.length}</span>` : ""}${t.notes || (t.diary || []).length || t.extra.some(x => x.k || x.v) ? `<span title="Tem observações ou informações adicionais">${ic("note")}</span>` : ""}${sp >= 6e4 || run ? `<span>${ic("timer")}<span ${run ? `data-timer="${t.id}"` : ""}>${run ? fmtClock(sp) : fmtDur(sp)}</span></span>` : ""}
      ${t.block && !done ? `<span title="Bloco reservado no calendário">${ic("cal")}${t.block.d.slice(8)}/${t.block.d.slice(5, 7)} ${t.block.s}</span>` : ""}${t.rep && !done ? `<span class="repb" title="Repete: ${esc(repLabel(t.rep))}">↻ ${esc(repLabel(t.rep))}</span>` : ""}`;
  return `<article class="card p${t.priority}${ui.flipped.has(t.id) ? " flipped" : ""}${done ? " done" : ""}${done && ui.doneOpen === t.id ? " done-open" : ""}${run ? " running" : ""}${di && di.ms < 0 && !done ? " late" : ""}" data-id="${t.id}" style="--j:${j || 0};--p:${t.priority}" tabindex="0" aria-label="${esc(t.title)}">
  <div class="card-in"><div class="face front">
    ${stOf(t) ? (() => { const x = stOf(t), ov = stOver(t), ag = x.lim || t.pauseAt ? " · " + fmtAge(stAge(t)) : ""; return `<button type="button" class="c-st${ov ? " over" : ""}" style="--h:${x.hue}" data-act="stQuick" data-id="${t.id}" title="Status: ${esc(x.name)} há ${fmtAge(stAge(t))}${x.lim ? " (limite " + x.lim + " h)" : ""}${t.pauseAt ? " · prazo pausado" : ""}. Clique para trocar" aria-label="Status: ${esc(x.name)}${ov ? ", passou do limite" : ""}. Trocar status"><i></i>${t.pauseAt ? "⏸ " : ""}${esc(x.name)}${ag}${ov ? " ⚠" : ""}</button>`; })() : ""}${t.rem && !t.remDone ? `<span class="c-rem" title="Lembrete: ${esc(remFmt(t.rem))}">🔔 ${esc(remFmt(t.rem))}</span>` : ""}
    <div class="c-head"><button class="c-done" data-act="toggleDone" data-id="${t.id}" aria-label="${done ? "Reabrir tarefa" : "Concluir tarefa"}">${ic("tick")}</button><h3>${esc(t.title)}</h3>${done && ui.doneOpen === t.id ? `<button class="icon-btn" data-act="doneFold" title="Recolher cartão concluído" aria-label="Recolher cartão concluído">${ic("x")}</button>` : ""}<button class="icon-btn" data-act="flip" data-id="${t.id}" title="Virar o cartão" aria-label="Virar o cartão">${ic("flip")}</button></div>${tags ? `<div class="tags">${tags}</div>` : ""}${infoLine(t)}
    ${meta.trim() ? `<div class="c-meta">${meta}</div>` : ""}
    ${ck ? `<div class="ckl"><div class="ckl-dots" aria-hidden="true">${t.check.map(c => `<i class="${c.d ? "d" : ""}" style="${ckHue(c)}"></i>`).join("")}</div><div class="ckl-view">${t.check.map(c => `<button type="button" class="ckl-i ${c.d ? "d" : ""}" style="${ckHue(c)}" data-act="ckTap" data-id="${t.id}" data-ck="${c.id}" title="${c.d ? "Desmarcar" : "Marcar como feito"}" aria-label="${c.d ? "Desmarcar" : "Marcar"}: ${esc(c.t)}"><b>${c.d ? ic("tick") : ""}</b><span>${c.icon ? c.icon + " " : ""}${esc(c.t)}</span><em>${c.d ? "feito" : "falta"}</em></button>`).join("")}</div></div>` : ""}
    ${ck ? `<div class="bar"><i style="width:${Math.round(ckd / ck * 100)}%"></i></div>` : ""}
  </div><div class="face back">
    <div class="c-top"><span class="lbl">${ck ? "Checklist" : "Detalhes"}</span><button class="icon-btn" data-act="flip" data-id="${t.id}" title="Desvirar" aria-label="Desvirar">${ic("flip")}</button></div>
    ${ck ? `<ul>${t.check.map(c => `<li style="${ckHue(c)}"><label><input type="checkbox" data-in="ck" data-id="${t.id}" data-ck="${c.id}" ${c.d ? "checked" : ""}> <span>${c.icon ? c.icon + " " : ""}${esc(c.t)}</span></label></li>`).join("")}</ul>` : ""}
    ${t.desc ? `<p>${esc(t.desc.slice(0, 220))}</p>` : (!ck ? `<p>Sem descrição nem checklist. Clique no cartão para adicionar.</p>` : "")}
    <div class="c-meta"><button class="btn sm" data-act="timer" data-id="${t.id}">${ic(run ? "pause" : "play")}${run ? "Pausar" : "Cronometrar"}</button></div>
  </div></div></article>`;
}
const COL_STEP = 40, colLim = id => (ui.colShow && ui.colShow[id]) || COL_STEP;
function renderBoard() {
  const tasks = live(), cs = cols();
  const bmode = state.settings.boardIntro || "always"; let cine = !!ui.en && fxOn() && bmode !== "off";
  if (ui.bdReplay) { cine = fxOn(); ui.bdReplay = false; } else if (cine && bmode === "first" && BD.seen) cine = false;
  $("#view").innerHTML = `<div class="board${ui.en}${cine && !ui.en ? " enter" : ""}${cine ? " cine" : ""}"><div class="stage" style="--bx:${ui.bx || 0}deg;--by:${ui.by || 0}deg">` + cs.map((c, i) => {
    const all = tasks.filter(t => t.col === c.id), list = all.filter(passes);
    return `<section class="col" data-col="${c.id}" style="--ch:${c.hue};--i:${i}">
    <header class="col-h"><span class="col-grip" title="Arraste para mudar a posição desta lista" aria-label="Arrastar lista" role="img">⋮⋮</span><span class="col-dot"></span><input class="col-name" value="${esc(c.name)}" data-in="colName" data-id="${c.id}" aria-label="Nome da coluna">
      <span class="count ${c.wip && all.length > c.wip ? "warn" : ""}" title="${c.wip ? "Limite de tarefas em andamento" : "Tarefas"}">${all.length}${c.wip ? "/" + c.wip : ""}</span>
      <details class="menu"><summary aria-label="Opções da coluna">${ic("dots")}</summary><div class="menu-body">
        <div class="hues">${HUES.map(h => `<button class="hue ${c.hue === h ? "on" : ""}" style="--h:${h}" data-act="colHue" data-id="${c.id}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div>
        <label>Limite (WIP) <input class="inp" type="number" min="0" value="${c.wip || 0}" data-in="colWip" data-id="${c.id}"></label>
        <label>Coluna de concluídas <input type="checkbox" data-in="colDone" data-id="${c.id}" ${c.done ? "checked" : ""}></label>
        <button data-act="colMove" data-id="${c.id}" data-v="-1" ${i ? "" : "disabled"}>Mover para a esquerda</button>
        <button data-act="colMove" data-id="${c.id}" data-v="1" ${i < cs.length - 1 ? "" : "disabled"}>Mover para a direita</button>
        ${c.done ? `<button data-act="archive" data-id="${c.id}">Arquivar tarefas desta coluna</button>` : ""}
        <button class="danger" data-act="colDel" data-id="${c.id}">${ui.armed === "col" + c.id ? "Clique de novo para apagar" : "Apagar coluna"}</button>
      </div></details></header>
    <div class="col-list">${list.slice(0, colLim(c.id)).map((t, j) => cardHTML(t, j)).join("") || `<div class="empty">${all.length ? "Nada com esses filtros" : "Solte uma tarefa aqui"}</div>`}${list.length > colLim(c.id) ? `<button type="button" class="btn sm ghost col-more" data-act="colMore" data-id="${c.id}">Mostrar mais ${Math.min(COL_STEP, list.length - colLim(c.id))} de ${list.length - colLim(c.id)} restantes</button>` : ""}</div>
    <form class="quick" data-col="${c.id}"><button type="button" class="qa-btn" data-act="qaOpen"><span class="qa-ico">${ic("plus")}</span>Adicionar tarefa</button><div class="qa-box"><input id="q_${c.id}" aria-label="Nova tarefa em ${esc(c.name)}" placeholder="Nome da tarefa…" autocomplete="off"><div class="qa-hint"><b>#</b>chamado  <b>!</b>alta  <b>@</b>amanha  <b>+</b>tag</div><div class="qa-row"><button type="button" class="btn sm ghost" data-act="qaClose">Cancelar</button><button type="submit" class="btn sm main">Adicionar</button></div></div></form>
    </section>`;
  }).join("") + `<button class="col-add" data-act="colAdd">+ Nova coluna</button></div></div>`;
  cklInit(); if (cine) bdPlay();
  if (ui.fresh) { const c = $(`.card[data-id="${ui.fresh}"]`); ui.fresh = null; if (c && fxOn()) c.animate([{ transform: "perspective(600px) rotateX(-85deg) scale(.7)", opacity: 0 }, { transform: "perspective(600px) rotateX(12deg) scale(1.03)", opacity: 1, offset: .7 }, { transform: "none" }], { duration: 480, easing: "ease-out" }); }
  if (ui.refocus) { const el = $("#q_" + ui.refocus); if (el) { el.closest(".quick").classList.add("open"); el.focus(); } ui.refocus = null; }
}
const ORB = { sd: 0, stars: null, raf: 0, seen: false, t0: performance.now(), until: 0, lock: null };
const RING_NAMES = ["Atrasada ou hoje", "até 3 dias", "até 7 dias", "até 30 dias", "sem prazo"];
const RING_INFO = [["Núcleo · agora", "Atrasadas e as de hoje giram coladas no sol e soltam fumaça e brasas, como se começassem a queimar (as atrasadas queimam mais). Comece por aqui."], ["Até 3 dias", "Prazo curto: ainda dá tempo, mas já está no radar."], ["Até 7 dias", "Esta semana. Hora de decidir quando fazer."], ["Até 30 dias", "No mês. Longe o bastante para não tirar o foco."], ["Sem prazo ou além", "A órbita distante. Sem pressa, mas não esqueça."]];
const RING_COL = ["#ff6b6f", "#ffa04d", "#5fd6b8", "#5aa9ff", "#a493ff"];
const PRI_INFO = ["O maior planeta. Para ontem.", "Grande. Importante e próxima.", "Médio. Segue o fluxo normal.", "Pequeno. Quando sobrar tempo."];
function orbSkip() { ORB.until = 0; ui.en = ""; renderOrbit(); }
function renderOrbit() {
  const v = $("#view"), vw = v.clientWidth, wide = vw >= 1080, mode = state.settings.orbIntro || "always";
  const old = $(".lay.spin", v); if (old) { const a = parseFloat(getComputedStyle(old).getPropertyValue("--spin")); if (isFinite(a)) ORB.sd = ((a % 360) + 360) % 360 / 360 * 320; }
  const replay = ui.orbReplay; ui.orbReplay = false;
  let cine = !!ui.en && fxOn() && mode !== "off"; let cs = .55;
  if (replay && fxOn()) { cine = true; cs = .7; } else if (cine && mode === "first" && ORB.seen) cine = false; else if (cine && ORB.seen) cs = .35;
  if (cine) { ORB.seen = true; ORB.until = Date.now() + 3600 * cs; }
  const S = Math.max(320, Math.min(wide ? vw - 32 - 500 - 28 - 32 : vw - 32 - 20, 900));
  const rings = [[], [], [], [], []], sizes = [44, 36, 29, 23], open = live().filter(t => !isDone(t) && passes(t));
  open.forEach(t => { const di = dueInfo(t); rings[!di ? 4 : (di.ms < 0 || di.day === 0) ? 0 : di.day <= 3 ? 1 : di.day <= 7 ? 2 : di.day <= 30 ? 3 : 4].push(t); });
  const R = i => (S / 2) * (0.25 + i * 0.18), sd = ORB.sd.toFixed(2);
  let base = "", spin = "", n = 0;
  for (let i = 4; i >= 0; i--) base += `<div class="ring r${i}" style="--r:${R(i)}px;--rc:${RING_COL[i]};--ri:${i}"></div><div class="bb" style="--x:0px;--y:${R(i)}px;--rc:${RING_COL[i]};--ri:${i}"><span class="ring-l">${RING_NAMES[i]}${rings[i].length ? " · " + rings[i].length : ""}</span></div>`;
  base += `<div class="sun-glow"></div><div class="sun-rays"></div><div class="sun-ping"></div><div class="bb" style="--x:0px;--y:0px"><div class="sun" title="Tarefas atrasadas ou para hoje"><span class="cnt" data-to="${rings[0].length}">${rings[0].length}</span><small>agora</small></div></div>`;
  rings.forEach((list, i) => { if (list.length > 40) list = list.slice().sort((a, b) => score(b) - score(a)).slice(0, 40); /* no máximo 40 planetas por anel: o número do anel mostra o total */ const fit = Math.max(2, Math.floor(2 * Math.PI * R(i) / 210));
    list.forEach((t, j) => { const a = (j / list.length) * Math.PI * 2 + i * 1.1 + 0.5, x = Math.cos(a) * R(i), y = Math.sin(a) * R(i), di = dueInfo(t), ck = t.check.length, pct = ck ? Math.round(t.check.filter(c => c.d).length / ck * 100) : 0, k = n++, late = i === 0 && di && di.ms < 0;
      spin += `<button class="bb planet p${t.priority} t${k % 4}${list.length > fit ? " nolabel" : ""}${ck ? " ck" : ""}${late ? " late" : ""}" data-r="${i}" data-p="${t.priority}" style="--x:${x.toFixed(1)}px;--y:${y.toFixed(1)}px;--ux:${Math.cos(a).toFixed(3)};--uy:${Math.sin(a).toFixed(3)};--o0:${(k * 67) % 300}px;--d:${sizes[t.priority]}px;--k:${k}" data-act="open" data-id="${t.id}" data-tip="${esc(t.title + " · " + PRI[t.priority] + " · " + (di ? di.label : "sem prazo") + " · " + col(t.col).name + (ck ? " · checklist " + pct + "%" : ""))}"><span>${esc(t.title)}</span>${t.ticket ? `<em>#${esc(t.ticket)}</em>` : ""}<i style="--pct:${pct}%"><canvas class="pcv" aria-hidden="true"></canvas><u class="sph"></u></i></button>`; }); });
  const total = open.length, byPri = [0, 1, 2, 3].map(p => open.filter(t => t.priority === p).length);
  const next = open.slice().sort((a, b) => { const da = dueInfo(a), db = dueInfo(b); return (da ? da.ms : Infinity) - (db ? db.ms : Infinity) || a.priority - b.priority; })[0], nd = next && dueInfo(next);
  const left = `<aside class="obs-side L" aria-label="Distância e prazo"><h4>Distância = prazo</h4><p class="obs-lead"><b>${total}</b> ${total === 1 ? "tarefa aberta orbita" : "tarefas abertas orbitam"} o seu dia. Quanto mais perto do sol, mais perto do prazo.</p><ul>${RING_INFO.map((r, i) => `<li><button type="button" class="obs-item" data-ring="${i}" style="--rc:${RING_COL[i]};--i:${i}" aria-pressed="false"><span class="sw"></span><span class="tx"><b>${r[0]}</b><small>${r[1]}</small></span><span class="n cnt" data-to="${rings[i].length}">${rings[i].length}</span></button></li>`).join("")}</ul></aside>`;
  const right = `<aside class="obs-side R" aria-label="Prioridade e navegação"><h4>Tamanho = prioridade</h4><p class="obs-lead">Planetas maiores pedem mais atenção. O anel ao redor mostra o progresso do checklist.</p><ul>${PRI.map((p, i) => `<li><button type="button" class="obs-item" data-pri="${i}" style="--pc:var(--p${i});--i:${i}" aria-pressed="false"><span class="dot" style="--d:${Math.round(sizes[i] * .5)}px"></span><span class="tx"><b>${p}</b><small>${PRI_INFO[i]}</small></span><span class="n cnt" data-to="${byPri[i]}">${byPri[i]}</span></button></li>`).join("")}</ul>
    ${next ? `<div class="obs-next"><h4>Próxima da fila</h4><button class="obs-nextbtn" data-act="open" data-id="${next.id}"><b>${esc(next.title)}</b><small>${nd ? nd.label : "sem prazo"} · ${esc(col(next.col).name)}</small></button></div>` : ""}
    <div class="obs-how"><h4>Como navegar</h4><ul><li>Arraste o espaço para girar e inclinar.</li><li>Clique num planeta para abrir a tarefa.</li><li>Passe o mouse (ou toque) na legenda para destacar.</li></ul><button class="btn sm" data-act="orbReplay">↻ Rever abertura</button></div></aside>`;
  const scene = `<div class="orbit" style="--S:${S}px;height:${Math.round(S * 0.6 + 90)}px;--so:${ui.so || 0}deg;--tilt:${ui.tilt || 62}deg;--sd:${sd}s"><div class="obs-flash"></div><div class="obs-wave"></div><div class="space"><div class="lay">${base}</div><div class="lay spin">${spin}</div></div><div class="obs-hint">Arraste para girar · clique num planeta para abrir</div></div>`;
  v.innerHTML = `<div class="orbit-wrap"><div class="obs${wide ? " wide" : ""}${cine ? " cine" : ""}" style="--cs:${cs}"><canvas class="obs-stars" aria-hidden="true"></canvas>${cine ? `<button class="obs-skip" data-act="orbSkip" aria-label="Pular a abertura">Pular ⏎</button>` : ""}
    <div class="obs-grid">${wide ? left + scene + right : scene}</div>${wide ? "" : `<details class="obs-more" style="margin:0 10px 10px"${ORB.more ? " open" : ""}><summary>Como ler esta tela</summary><div class="obs-notes">${left}${right}</div></details>`}</div></div>`;
  const obs = $(".obs", v); if (!obs) return;
  orbStars($(".obs-stars", obs), cs, cine); if (!orbGL(obs)) orbPlanets(obs);
  clearTimeout(ORB.endT); if (cine) ORB.endT = setTimeout(() => { const o = $(".obs.cine"); if (o) o.classList.remove("cine"); }, 3800 * cs + 300);
  if (cine) $$(".cnt", obs).forEach(el => { const to = +el.dataset.to; if (!to) return; el.textContent = "0"; const t0 = performance.now() + 2100 * cs, dur = 900 * cs + 250; const step = now => { const u = Math.min(1, Math.max(0, (now - t0) / dur)); el.textContent = Math.round(to * (1 - Math.pow(1 - u, 3))); if (u < 1 && el.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  if (ORB.lock) { obs.dataset[ORB.lock.k] = ORB.lock.v; if (window.orbPaint) orbPaint(); }
}
/* Órbita em WebGL: fundo do espaço, sol de plasma e planetas 3D (superfície, luz, lava, fogo, fumaça e brasas) desenhados pela placa de vídeo.
   Os botões e textos continuam em HTML por cima (cliques, rótulos, legenda); o WebGL lê a posição de cada um a cada quadro. */
const OGL = { st: null };
function orbGL(obs) {
  if (OGL.st) { cancelAnimationFrame(OGL.st.raf); OGL.st = null; }
  if (state.settings.orbGL === "off") return false;
  const cv = document.createElement("canvas"); cv.className = "obs-gl"; cv.setAttribute("aria-hidden", "true");
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return false;
  const HEAD = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform float T;\n"
    + "float h1(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n"
    + "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n"
    + "float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n"
    + "float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }\n"
    + "float fbm4(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }\n";
  const VS_FULL = "attribute vec2 a; varying vec2 vp; void main(){ vp = a; gl_Position = vec4(a, 0., 1.); }";
  const VS_QUAD = "attribute vec2 a; uniform vec2 R, C; uniform float Q; varying vec2 vp; void main(){ vp = a; gl_Position = vec4((C + a * Q) / R * 2. - 1., 0., 1.); }";
  const FS_BAKE = HEAD + "uniform vec2 R; varying vec2 vp; void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; vec3 c = vec3(.012, .016, .045) + vec3(.03, .04, .1) * smoothstep(1.1, 0., length(uv));"
    + " float n = fbm(vec3(uv * 2.2, 3.)), m = fbm(vec3(uv * 4. + 7., 1.)); c += vec3(.22, .1, .42) * pow(n, 3.) * .55 + vec3(.05, .22, .42) * pow(m, 4.) * .55;"
    + " float bd = exp(-pow(dot(uv, normalize(vec2(-.45, 1.))), 2.) * 22.); c += vec3(.35, .38, .55) * bd * fbm4(vec3(uv * 6., 9.)) * .22;"
    + " for (int l = 0; l < 4; l++) { float fl = float(l), sc = 70. + fl * fl * 80.; vec2 g = uv * sc, id = floor(g), f = fract(g) - .5; float r = h1(id + fl * 17.31), th = .94 - bd * .08 + fl * .01; if (r > th) { vec2 o = vec2(h1(id + 3.1), h1(id + 5.7)) - .5; float b = (r - th) / (1. - th), d = length(f - o * .7); c += mix(vec3(.65, .78, 1.), vec3(1., .85, .65), h1(id + 9.)) * smoothstep((.05 + .08 * b) / (1. + fl * .6), 0., d) * b * (1.5 - fl * .25); } }"
    + " gl_FragColor = vec4(c, 1.); }";
  const FS_BG = "precision mediump float; uniform sampler2D S; uniform vec2 R; uniform float T, A; float h1(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); } void main(){ vec2 u = gl_FragCoord.xy / R; vec3 c = texture2D(S, u).rgb; float l = dot(c, vec3(.33)); float tw = 1. + .45 * sin(T * (1.5 + h1(floor(gl_FragCoord.xy / 3.)) * 3.) + h1(floor(gl_FragCoord.xy / 3.) + 7.) * 60.) * smoothstep(.25, .6, l); gl_FragColor = vec4(c * tw * A, A); }";
  const FS_SUN = HEAD + "uniform float K; varying vec2 vp; void main(){ vec2 p = vp * K; float r = length(p); vec4 o = vec4(0.);"
    + " float a = atan(p.y, p.x); float cor = exp(-max(r - 1., 0.) * 2.6) * .75 + exp(-max(r - 1., 0.) * 9.) * .6; float ray = pow(.5 + .5 * sin(a * 12. + T * .12) * sin(a * 7. - T * .09 + 1.), 5.) * exp(-max(r - 1., 0.) * 1.6) * .55;"
    + " float pr = smoothstep(.55, .85, fbm4(vec3(a * 3., r * 3. - T * .25, 4.))) * exp(-max(r - 1., 0.) * 7.) * .9; vec3 cc = vec3(1., .62, .2) * cor + vec3(1., .8, .45) * ray + vec3(1., .4, .12) * pr;"
    + " float fade = smoothstep(K, K * .55, r); o = vec4(cc * fade, min(1., (cor + ray + pr) * fade) * .8) * step(.98, r);"
    + " if (r < 1.02) { vec3 n = vec3(p, sqrt(max(0., 1. - r * r))); float g = fbm(vec3(n.xy * 6. / (n.z + .4), T * .12)); float g2 = fbm4(vec3(n.xy * 18. / (n.z + .4), T * .3 + 5.)); float spot = smoothstep(.72, .8, fbm4(n * 2.5 + vec3(3., 3., T * .02)));"
    + " vec3 c = mix(vec3(.95, .3, .02), vec3(1., .86, .5), pow(n.z, .7)) * (.62 + .55 * g + .25 * g2) * (1. - spot * .6); c += vec3(1., .55, .15) * pow(1. - n.z, 3.) * .4; float al = smoothstep(1.02, .99, r); o = vec4(c, 1.) * al + o * (1. - al); }"
    + " gl_FragColor = o; }";
  const FS_PL = HEAD + "uniform float K, heat, type, seed, rot, px, dim; uniform vec3 PD, PC, PL, L; varying vec2 vp;"
    + " vec3 pc(float t){ t = clamp(t, 0., 1.); return t < .5 ? mix(PD, PC, t * 2.) : mix(PC, PL, (t - .5) * 2.); }"
    + " void main(){ vec2 p = vp * K; float r = length(p); vec4 o = vec4(0.);"
    + " vec3 gc = heat > .5 ? mix(vec3(1., .6, .25), vec3(1., .32, .08), heat / 3.) : PC; float ga = heat > .5 ? .16 + .14 * heat : .16; float gw = exp(-max(r - 1., 0.) * 3.2) * step(1., r) * ga; o += vec4(gc * gw, gw * .7);"
    + " if (heat > .5) { float top = heat > 2.5 ? 1.15 : heat > 1.5 ? .95 : .85; float s2 = p.y - top; float wd = .45 + max(s2, 0.) * .55; float cm = exp(-p.x * p.x / (wd * wd)); float sm = fbm4(vec3(p.x * 1.7, p.y * 1.3 - T * (heat > 1.5 ? .45 : .22), seed + 5.)); float dn = smoothstep(heat > 1.5 ? .42 : .36, .7, sm) * cm * smoothstep(-.35, .3, s2) * smoothstep(K, K * .55, length(p)); float sa = dn * (heat > 2.5 ? .6 : heat > 1.5 ? .4 : .34); vec3 sc = heat > 2.5 ? vec3(.2, .17, .16) : vec3(.62, .6, .58); o = vec4(sc * sa, sa) + o * (1. - sa); }"
    + " if (r < 1. + px) { vec3 n = vec3(p / max(r, 1.) , 0.); n.z = sqrt(max(0., 1. - dot(n.xy, n.xy))); float tl = seed * .7 - .35, ct = cos(tl), st = sin(tl); vec3 m = vec3(n.x * ct - n.y * st, n.x * st + n.y * ct, n.z); float ca = cos(rot), sa = sin(rot); m = vec3(m.x * ca + m.z * sa, m.y, -m.x * sa + m.z * ca); vec3 q = m * 1.7 + seed * 7.3; vec3 c;"
    + " if (type < .5) { float v = fbm(q * 1.3), d2 = fbm4(q * 5.); c = pc((v - .5) * 2.5 + .5 + (d2 - .5) * .55); float cr = fbm4(q * 3. + 11.); c = mix(c, PD, smoothstep(.62, .7, cr) * .55); c *= .9 + .2 * smoothstep(.6, .62, cr) * smoothstep(.7, .62, cr); }"
    + " else if (type < 1.5) { float w = fbm4(q * 1.2), b = .5 + .5 * sin((m.y * 7. + w * 2.6) * 3.1416), f = fbm4(q * 3.); c = pc(.12 + (b * .72 + f * .28) * .82); vec3 sp = normalize(vec3(.45, .22, .86)); float sd = length(m - sp); c = mix(c, mix(PL, PC, .35 + .25 * sin(sd * 45. - T * .6)), smoothstep(.3, .1, sd) * .85); }"
    + " else if (type < 2.5) { vec3 w = vec3(fbm4(q), fbm4(q + 4.), fbm4(q + 8.)); float v = fbm(q + w * 1.5); c = pc((v - .5) * 2.6 + .5); }"
    + " else { float v = fbm(q); float land = smoothstep(.51, .54, v); c = mix(mix(PD, PC, clamp(v * 1.3 - .15, 0., 1.)), mix(PC, PL, clamp((v - .52) * 5., 0., 1.)), land); float cl = smoothstep(.55, .75, fbm4(q * 1.5 + vec3(T * .015, 0., 0.))); c = mix(c, vec3(.93, .96, .98), max(cl * .8, smoothstep(.78, .92, abs(m.y)))); }"
    + " float dl = dot(n, L), lit = smoothstep(-.15, .95, dl); vec3 col = c * (.06 + 1.12 * lit); vec3 H = normalize(L + vec3(0., 0., 1.)); col += vec3(1.) * pow(max(dot(n, H), 0.), 32.) * lit * (type > 2.5 ? .5 : .18);"
    + " float rim = pow(1. - n.z, 2.6); col += mix(vec3(.45, .65, 1.), PL, .35) * rim * (.12 + .9 * lit) * .55;"
    + " if (heat > .5 && heat < 1.5) { col += vec3(1., .45, .15) * pow(1. - n.z, 3.) * .75 + vec3(.05, .012, 0.); }"
    + " if (heat > 1.5) { float lv = pow(clamp(1. - abs(fbm4(q * 2.3 + 3.) * 2. - 1.) * 5., 0., 1.), 1.5); float fl = .78 + .22 * sin(T * 3. + seed * 9.) * sin(T * 5.3 + q.x * 4.); col *= heat > 2.5 ? .4 : .74; float e = heat > 2.5 ? pow(lv, .65) * 1.35 + .3 * fbm4(q * 4. + T * .2) : lv * (1. - lit * .5); col += vec3(1., .42, .1) * e * fl * 1.25 + vec3(1., .35, .06) * pow(1. - n.z, 2.) * (heat > 2.5 ? 1.35 : .7) * fl; }"
    + " float al = smoothstep(1. + px, 1. - px, r); o = vec4(col * al, al) + o * (1. - al); }"
    + " if (heat > 1.5) { float s = r - 1.; float up = p.y / max(r, .001); float cov = heat > 2.5 ? smoothstep(-.95, .1, up) : smoothstep(-.1, .75, up); float hg = (heat > 2.5 ? 1.1 : .7) * cov;"
    + " float ns = fbm4(vec3(p.x * 3.4, p.y * 2.3 - T * 2.4, seed * 3.)); float tg = .5 + .5 * sin(atan(p.x, p.y) * (heat > 2.5 ? 9. : 7.) + ns * 4. + T * .8); float f = clamp(ns * 1.5 + tg * .25 - .42 - s / max(hg, .04), 0., 1.) * smoothstep(-.12, .02, s) * step(.01, hg);"
    + " vec3 fc = mix(vec3(.85, .12, .02), mix(vec3(1., .55, .08), vec3(1., .96, .75), smoothstep(.55, .95, f)), smoothstep(.12, .5, f)); float fa = smoothstep(0., .32, f); o.rgb += fc * fa * 1.15; o.a = max(o.a, fa * .9);"
    + " for (int i = 0; i < 8; i++) { float fi = float(i), hh = h1(vec2(fi, seed)), sp = .3 + .4 * hh; float t = fract(T * sp + hh * 5.); vec2 ep = vec2((h1(vec2(fi, seed + 3.)) - .5) * 1.5 + sin(T * 2. + fi) * .08 * t, .55 + t * (K - .7)); float d = length(p - ep); float b = (1. - t) * (.6 + .4 * sin(T * 20. + fi * 3.)) * step(fi, heat > 2.5 ? 7. : 4.); o.rgb += vec3(1., .62, .22) * exp(-d * d * 900.) * b * 1.6; o.a = max(o.a, exp(-d * d * 900.) * b); } }"
    + " o *= smoothstep(1., .88, max(abs(vp.x), abs(vp.y))) * dim; gl_FragColor = o; }";
  const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  let P;
  try { P = { bake: prog(VS_FULL, FS_BAKE), bg: prog(VS_FULL, FS_BG), sun: prog(VS_QUAD, FS_SUN), pl: prog(VS_QUAD, FS_PL) }; } catch (e) { console.warn("Órbita WebGL", e); return false; }
  const old = $(".obs-gl", obs); if (old) old.remove(); obs.insertBefore(cv, $(".obs-stars", obs).nextSibling); obs.classList.add("gl-on");
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(), fb = gl.createFramebuffer(); let W = 0, H = 0, dpr = 1;
  const size = () => { const r = obs.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.25) * (document.documentElement.dataset.perf === "lite" ? .75 : 1) * (OGL.q || 1); const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr)); if (w === W && h === H) return; W = w; H = h; cv.width = W; cv.height = H;
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.viewport(0, 0, W, H); gl.useProgram(P.bake.p); gl.uniform2f(P.bake.u.R, W, H); gl.uniform1f(P.bake.u.T, 0); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const PAL = PL_PAL.map(c => c.map(v => v.map(x => x / 255)));
  const motion = fxOn(), t0 = performance.now(); let lt = 0, bgA = obs.classList.contains("cine") ? 0 : 1;
  const frame = now => {
    if (!cv.isConnected) { OGL.st = null; return; }
    OGL.st.raf = requestAnimationFrame(frame); if (document.hidden) return; const tg = !motion ? 200 : document.documentElement.dataset.perf === "lite" ? 40 : 30; if (now - lt < tg) return; const gap = lt ? now - lt : tg; lt = now; OGL.fs = (OGL.fs || 0) + Math.max(0, gap - tg); if ((OGL.fq = (OGL.fq || 0) + 1) >= 45) { if (OGL.fs / 45 > 14 && (OGL.q || 1) > .55) OGL.q = (OGL.q || 1) * .8; OGL.fq = 0; OGL.fs = 0; }
    size(); const T = motion ? (now - t0) / 1000 : 30, or = obs.getBoundingClientRect(), hr = obs.dataset.hr, hp = obs.dataset.hp;
    bgA = obs.classList.contains("cine") ? Math.min(.35, bgA + .004) : Math.min(1, bgA + .03);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
    gl.useProgram(P.bg.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(P.bg.u.S, 0); gl.uniform2f(P.bg.u.R, W, H); gl.uniform1f(P.bg.u.T, T); gl.uniform1f(P.bg.u.A, bgA); gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const sunEl = $(".sun", obs), sr = sunEl && sunEl.getBoundingClientRect(), sx = sr ? (sr.left + sr.width / 2 - or.left) * dpr : W / 2, sy = sr ? (or.bottom - sr.top - sr.height / 2) * dpr : H / 2, srad = sr ? sr.width / 2 * dpr : 0;
    const pls = $$(".planet", obs).map((el, k) => { const s = $(".sph", el); if (!s) return null; const r = s.getBoundingClientRect(); if (!r.width) return null; return { el, k, x: (r.left + r.width / 2 - or.left) * dpr, y: (or.bottom - r.top - r.height / 2) * dpr, rad: r.width / 2 * dpr }; }).filter(Boolean);
    const drawPl = p => { const el = p.el, ring = +el.dataset.r, pri = +el.dataset.p || 0, heat = ring === 0 ? (el.classList.contains("late") ? 3 : 2) : ring === 1 ? 1 : 0, K = heat >= 2 ? 2.7 : heat === 1 ? 2.2 : 1.45, type = +((/\bt(\d)\b/.exec(el.className) || [0, 0])[1]);
      const dx = sx - p.x, dy = sy - p.y, dl = Math.hypot(dx, dy) || 1, n = Math.hypot(1, .55), dim = (hr !== undefined && String(ring) !== hr) || (hp !== undefined && String(pri) !== hp) ? .16 : 1;
      const u = P.pl.u; gl.uniform2f(u.C, p.x, p.y); gl.uniform1f(u.Q, p.rad * K); gl.uniform1f(u.K, K); gl.uniform1f(u.heat, heat); gl.uniform1f(u.type, type); gl.uniform1f(u.seed, (p.k * 1.618) % 7 + 1); gl.uniform1f(u.rot, T * (.14 + (p.k % 5) * .02) + p.k); gl.uniform1f(u.px, 1.5 / Math.max(4, p.rad)); gl.uniform1f(u.dim, dim);
      gl.uniform3f(u.PD, ...PAL[pri][0]); gl.uniform3f(u.PC, ...PAL[pri][1]); gl.uniform3f(u.PL, ...PAL[pri][2]); gl.uniform3f(u.L, dx / dl / n, dy / dl / n, .55 / n); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    const back = pls.filter(p => p.y >= sy).sort((a, b) => b.y - a.y), front = pls.filter(p => p.y < sy).sort((a, b) => b.y - a.y);
    gl.useProgram(P.pl.p); gl.uniform2f(P.pl.u.R, W, H); gl.uniform1f(P.pl.u.T, T); back.forEach(drawPl);
    if (srad) { gl.useProgram(P.sun.p); gl.uniform2f(P.sun.u.R, W, H); gl.uniform2f(P.sun.u.C, sx, sy); gl.uniform1f(P.sun.u.Q, srad * 3.4); gl.uniform1f(P.sun.u.K, 3.4); gl.uniform1f(P.sun.u.T, T); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    gl.useProgram(P.pl.p); gl.uniform2f(P.pl.u.R, W, H); gl.uniform1f(P.pl.u.T, T); front.forEach(drawPl);
  };
  OGL.st = { raf: requestAnimationFrame(frame) };
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(OGL.st && OGL.st.raf); obs.classList.remove("gl-on"); cv.remove(); orbPlanets(obs); });
  return true;
}
/* planetas: cada um é desenhado num canvas próprio — esfera 3D com textura girando, luz vinda do sol,
   calor (lava, brilho) e fogo/fumaça/brasas feitos de partículas */
const PLN = { tex: {}, spr: null };
const PL_PAL = [[[46, 8, 14], [176, 38, 46], [255, 150, 120]], [[56, 24, 6], [206, 108, 30], [255, 204, 140]], [[38, 32, 8], [166, 140, 40], [240, 220, 140]], [[10, 26, 40], [62, 126, 150], [190, 230, 240]]];
function plNoise(seed) {
  const P = 256, g = new Float32Array(P * P); let s = (seed * 48271) % 2147483647 || 1;
  for (let i = 0; i < g.length; i++) { s = s * 16807 % 2147483647; g[i] = s / 2147483647; }
  return (x, y, px) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), X0 = ((xi % px) + px) % px, X1 = (X0 + 1) % px, Y0 = yi & 255, Y1 = (yi + 1) & 255, a = g[Y0 * P + X0], b = g[Y0 * P + X1], c = g[Y1 * P + X0], d = g[Y1 * P + X1]; return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy; };
}
const plFbm = (n, u, v, F, oct) => { let a = .5, s = 0, t = 0; for (let o = 0; o < oct; o++) { const f = F << o; s += a * n(u * f, v * f * .5 + o * 31.7, f); t += a; a *= .5; } return s / t; };
function plTex(type, pri) {
  const key = type + "|" + pri; if (PLN.tex[key]) return PLN.tex[key];
  const TW = 256, TH = 128, out = new Uint8ClampedArray(TW * TH * 4), n1 = plNoise(11 + type * 7 + pri * 3), n2 = plNoise(97 + type * 5 + pri), n3 = plNoise(331 + type + pri * 13), [D, M, L] = PL_PAL[pri];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], cl = t => t < 0 ? 0 : t > 1 ? 1 : t;
  const ramp = t => (t = cl(t)) < .5 ? mix(D, M, t * 2) : mix(M, L, (t - .5) * 2);
  const su = .2 + ((pri * 37 + type * 23) % 60) / 100, sv = .58 + ((pri + type) % 3) * .07;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const u = x / TW, v = y / TH; let c;
    if (type === 0) { /* rochoso: relevo + crateras escuras */
      const h = plFbm(n1, u, v, 4, 5), d2 = plFbm(n2, u, v, 16, 3); c = ramp((h - .5) * 2.3 + .5 + (d2 - .5) * .5);
      const cr = plFbm(n3, u, v, 12, 2); if (cr > .62) c = mix(c, D, cl((cr - .62) * 6) * .6);
    } else if (type === 1) { /* gasoso: faixas + tempestade */
      const w = plFbm(n1, u, v, 4, 4), b = .5 + .5 * Math.sin((v * 10 + w * 2.8) * Math.PI), f = plFbm(n2, u, v, 8, 3);
      c = ramp(.12 + (b * .72 + f * .28) * .82);
      let du = Math.abs(u - su); du = Math.min(du, 1 - du); const e = (du / .075) ** 2 + ((v - sv) / .055) ** 2;
      if (e < 1) { const sw = .5 + .5 * Math.sin(Math.sqrt(e) * 9 + Math.atan2(v - sv, du) * 2); c = mix(c, mix(L, M, sw * .6), (1 - e) * .9); }
    } else if (type === 2) { /* marmorizado com redemoinhos */
      const q = plFbm(n1, u, v, 3, 4), r = plFbm(n1, u + q * .5, v + q * .5, 3, 5), h = plFbm(n2, u + r * .7, v + r * .5, 4, 4);
      c = ramp((h - .5) * 2.5 + .5);
    } else { /* oceano, continentes, nuvens e polos */
      const h = plFbm(n1, u, v, 3, 5), land = h > .53;
      c = land ? mix(M, L, cl((h - .53) * 5)) : mix(D, M, cl(h * 1.25 - .1));
      const cld = plFbm(n2, u, v, 5, 4), pv = Math.abs(v - .5), pole = pv > .4 ? cl((pv - .4) * 14) : 0;
      c = mix(c, [238, 244, 248], Math.min(.88, Math.max(pole, cl((cld - .55) * 3))));
    }
    const lv = Math.pow(cl(1 - Math.abs(plFbm(n3, u, v, 6, 4) * 2 - 1) * 6), 1.5);
    const i = (y * TW + x) * 4; out[i] = c[0]; out[i + 1] = c[1]; out[i + 2] = c[2]; out[i + 3] = lv * 255;
  }
  return PLN.tex[key] = out;
}
function plSphere(D, dpr, tilt) {
  const TW = 256, TH = 128, N = Math.ceil(D * dpr) + 2, R = D * dpr / 2, c = N / 2, ct = Math.cos(tilt), st = Math.sin(tilt), A = { idx: [], u0: [], vr: [], nx: [], ny: [], nz: [], al: [] };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (x + .5 - c) / R, dy = (y + .5 - c) / R, r = Math.hypot(dx, dy), a = Math.min(1, Math.max(0, (1 - r) * R + .5)); if (a <= 0) continue;
    const s = r > 1 ? 1 / r : 1, X = dx * s, Y = dy * s, Z = Math.sqrt(Math.max(0, 1 - X * X - Y * Y)), xr = X * ct - Y * st, yr = X * st + Y * ct;
    const lat = Math.asin(Math.max(-1, Math.min(1, -yr))), lon = Math.atan2(xr, Z);
    A.idx.push((y * N + x) * 4); A.u0.push((lon / (2 * Math.PI) + .5) * TW); A.vr.push(Math.min(TH - 1, Math.max(0, Math.round((.5 - lat / Math.PI) * (TH - 1)))) * TW); A.nx.push(X); A.ny.push(Y); A.nz.push(Z); A.al.push(a * 255);
  }
  return { N, idx: Int32Array.from(A.idx), u0: Float32Array.from(A.u0), vr: Int32Array.from(A.vr), nx: Float32Array.from(A.nx), ny: Float32Array.from(A.ny), nz: Float32Array.from(A.nz), al: Float32Array.from(A.al) };
}
function plSprites() {
  if (PLN.spr) return PLN.spr;
  const cv = () => { const c = document.createElement("canvas"); c.width = c.height = 64; return c; };
  const soft = (rgb, mid, ma) => { const c = cv(), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(mid, `rgba(${rgb},${ma})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
  const puff = rgb => { const c = cv(), x = c.getContext("2d"); [[32, 32, 27, .5], [23, 28, 17, .45], [41, 29, 16, .45], [29, 41, 16, .4], [40, 39, 15, .4]].forEach(([a, b, r, o]) => { const g = x.createRadialGradient(a, b, 0, a, b, r); g.addColorStop(0, `rgba(${rgb},${o})`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }); return c; };
  const st = [[255, 252, 230], [255, 232, 140], [255, 184, 60], [255, 124, 28], [222, 66, 16], [150, 32, 10], [70, 16, 8]], fire = [];
  for (let i = 0; i < 16; i++) { const t = i / 15 * (st.length - 1), a = Math.floor(t), f = t - a, s0 = st[a], s1 = st[Math.min(st.length - 1, a + 1)]; fire.push(soft(s0.map((v, j) => Math.round(v + (s1[j] - v) * f)).join(","), .4, .5)); }
  return PLN.spr = { fire, smokeL: puff("205,198,194"), smokeD: puff("78,70,68"), dot: soft("255,226,150", .25, .6) };
}
function orbPlanets(obs) {
  cancelAnimationFrame(ORB.praf);
  const els = $$(".planet", obs); if (!els.length) return;
  const dpr = Math.min(devicePixelRatio || 1, 2), motion = fxOn(), spr = plSprites(), sun = $(".sun", obs);
  const P = els.map((el, k) => {
    const cv = $(".pcv", el); if (!cv) return null;
    const D = parseFloat(el.style.getPropertyValue("--d")) || 30, box = D + 104, r = +el.dataset.r, pri = +el.dataset.p || 0, type = +((/\bt(\d)\b/.exec(el.className) || [0, 0])[1]);
    cv.width = cv.height = Math.round(box * dpr);
    const sp = plSphere(D, dpr, (((k * 37) % 50) - 25) * Math.PI / 180), off = document.createElement("canvas"); off.width = off.height = sp.N;
    const octx = off.getContext("2d");
    return { k, el, cv, ctx: cv.getContext("2d"), D, R: D / 2, box, pri, heat: r === 0 ? (el.classList.contains("late") ? 3 : 2) : r === 1 ? 1 : 0, tex: plTex(type, pri), sp, off, octx, img: octx.createImageData(sp.N, sp.N), rot: (k * 53) % 256, rs: 256 / (52000 + (k % 5) * 9000), parts: [], acc: [Math.random(), Math.random(), Math.random()], L: [-.6, -.3, .74] };
  }).filter(Boolean);
  const light = () => { if (!sun) return; const s = sun.getBoundingClientRect(), sx = s.left + s.width / 2, sy = s.top + s.height / 2; P.forEach(p => { const r = p.cv.getBoundingClientRect(), dx = sx - (r.left + r.width / 2), dy = sy - (r.top + r.height / 2), len = Math.hypot(dx, dy) || 1, n = Math.hypot(1, .5); p.L = [dx / len / n, dy / len / n, .5 / n]; }); };
  const shade = (p, t) => {
    const { sp, tex, img } = p, d = img.data, [lx, ly, lz] = p.L, h = p.heat, rot = p.rot, fl = .78 + .22 * Math.sin(t * .006 + p.k) * Math.sin(t * .0137 + p.k * 2);
    const hn = Math.hypot(lx, ly, lz + 1), hx = lx / hn, hy = ly / hn, hz = (lz + 1) / hn, chr = h === 3 ? .42 : h === 2 ? .75 : 1, spec = p.pri === 3 ? 90 : 45;
    for (let i = 0, n = sp.idx.length; i < n; i++) {
      let u = (sp.u0[i] + rot) % 256; if (u < 0) u += 256;
      const ti = (sp.vr[i] + (u | 0)) * 4, nx = sp.nx[i], ny = sp.ny[i], nz = sp.nz[i], dd = nx * lx + ny * ly + nz * lz;
      let lit = (dd + .12) / 1.05; lit = lit < 0 ? 0 : lit > 1 ? 1 : lit; lit = lit * lit * (3 - 2 * lit);
      const sh = (.045 + 1.12 * lit) * chr, rim = 1 - nz, rim3 = rim * rim * rim;
      let r = tex[ti] * sh, g = tex[ti + 1] * sh, b = tex[ti + 2] * sh;
      const hd = nx * hx + ny * hy + nz * hz; if (hd > .9) { const s = Math.pow((hd - .9) * 10, 6) * spec * lit; r += s; g += s; b += s; }
      const at = rim3 * (.12 + .88 * lit) * 150; r += at * .5; g += at * .72; b += at;
      if (h === 1) { const w = rim3 * 170 * (.55 + .45 * lit); r += w; g += w * .42; b += w * .1; r += 10; g += 3; }
      else if (h > 1) {
        const lv = tex[ti + 3] / 255, e = (h === 3 ? Math.pow(lv, .65) * 1.2 : lv * (1 - lit * .55)) * fl * 255; r += e; g += e * .45; b += e * .1;
        const w = rim * rim * (h === 3 ? 260 : 150) * fl; r += w; g += w * .36; b += w * .06;
      }
      const o = sp.idx[i]; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = sp.al[i];
    }
    p.octx.putImageData(img, 0, 0);
  };
  const RATE = [null, [0, 1.6, 0], [70, 3.4, 5], [140, 6, 12]];
  const emit = (p, kind) => {
    const R = p.R, h = p.heat, rnd = Math.random;
    if (kind === 0) { const a = (rnd() - .5) * (h === 3 ? 4.6 : 2.5), rr = R * .9; p.parts.push({ k: 0, x: Math.sin(a) * rr, y: -Math.cos(a) * rr, vx: Math.sin(a) * R * .35 + (rnd() - .5) * R * .3, vy: -R * (1.5 + rnd() * 1.1) * (h === 3 ? 1.25 : 1), l: 0, m: .35 + rnd() * .38, s: R * (.26 + rnd() * .17) * (h === 3 ? 1.15 : 1), sd: rnd() * 99 }); }
    else if (kind === 1) { const a = (rnd() - .5) * 1.4, y0 = h === 1 ? -R * .85 : -R * (1.3 + rnd() * .3); p.parts.push({ k: 1, x: Math.sin(a) * R * .6, y: y0, vx: (rnd() - .5) * R * .15, vy: -R * (h === 1 ? .32 + rnd() * .18 : .75 + rnd() * .4), l: 0, m: h === 1 ? 4.5 + rnd() * 2 : 2.3 + rnd() * 1.2, s: R * (h === 1 ? .3 : .45), g: R * (h === 1 ? 1 : 1.5), a: h === 1 ? .3 : h === 2 ? .32 : .44, sd: rnd() * 99, rt: rnd() * 6.28 }); }
    else { const a = (rnd() - .5) * 2.6; p.parts.push({ k: 2, x: Math.sin(a) * R * .9, y: -Math.cos(a) * R * .9, vx: (rnd() - .5) * R * 1.3, vy: -R * (1.6 + rnd() * 1.8), l: 0, m: .9 + rnd() * 1.1, s: .9 + rnd() * 1.1, sd: rnd() * 99 }); }
  };
  const glowC = [null, "255,150,60", "255,110,30", "255,80,20"], glowA = [0, .3, .42, .62], baseC = PL_PAL.map(p => p[1].join(","));
  const draw = (p, t, dt) => {
    const c = p.ctx, W = p.cv.width, half = p.box / 2, R = p.R, h = p.heat, fl = .85 + .15 * Math.sin(t * .008 + p.k);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.clearRect(0, 0, W, W);
    c.setTransform(dpr, 0, 0, dpr, half * dpr, half * dpr);
    const g = c.createRadialGradient(0, 0, R * .7, 0, 0, R * (h ? 2.1 : 1.6)), gc = h ? glowC[h] : baseC[p.pri], ga = h ? glowA[h] * (h === 3 ? fl : 1) : .2;
    g.addColorStop(0, `rgba(${gc},${ga})`); g.addColorStop(1, `rgba(${gc},0)`); c.globalCompositeOperation = "lighter"; c.fillStyle = g; c.fillRect(-half, -half, p.box, p.box);
    c.globalCompositeOperation = "source-over";
    c.setTransform(1, 0, 0, 1, 0, 0); const o = Math.round(half * dpr - p.sp.N / 2); c.drawImage(p.off, o, o);
    c.setTransform(dpr, 0, 0, dpr, half * dpr, half * dpr);
    if (!motion || !h) return;
    const rt = RATE[h]; for (let q = 0; q < 3; q++) { p.acc[q] += rt[q] * dt; while (p.acc[q] >= 1) { p.acc[q]--; if (p.parts.length < 260) emit(p, q); } }
    const top = -half + 4, fade = y => Math.min(1, Math.max(0, (y - top) / 18));
    p.parts = p.parts.filter(q => (q.l += dt) < q.m);
    c.globalCompositeOperation = "lighter";
    for (const q of p.parts) if (q.k === 0) {
      q.x += (q.vx + Math.sin(t * .011 + q.sd) * R * .45) * dt; q.y += q.vy * dt; q.vx *= .93;
      const u = q.l / q.m, s = q.s * (1 - u * .7), a = (u < .12 ? u / .12 : 1) * Math.pow(1 - u, .7) * .7 * fade(q.y);
      if (a <= 0) continue; c.globalAlpha = a; c.drawImage(spr.fire[Math.min(15, (u * 16) | 0)], q.x - s, q.y - s * 1.35, s * 2, s * 2.6);
    }
    c.globalCompositeOperation = "source-over";
    for (const q of p.parts) if (q.k === 1) {
      q.vx += Math.sin(t * .0016 + q.sd) * R * .12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy *= 1 - .12 * dt;
      const u = q.l / q.m, s = q.s + (q.g - q.s) * Math.sqrt(u), a = q.a * Math.sin(Math.PI * Math.min(1, u * 1.15)) * fade(q.y - s * .5);
      if (a <= 0) continue; c.globalAlpha = a; c.save(); c.translate(q.x, q.y); c.rotate(q.rt + u * .8); c.drawImage(h === 3 ? spr.smokeD : spr.smokeL, -s, -s, s * 2, s * 2); c.restore();
    }
    c.globalCompositeOperation = "lighter";
    for (const q of p.parts) if (q.k === 2) {
      q.vx += Math.sin(t * .02 + q.sd) * R * 2 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy *= 1 - .4 * dt;
      const u = q.l / q.m, a = (1 - u) * (.55 + .45 * Math.sin(t * .045 + q.sd * 7)) * fade(q.y), s = q.s * 2.4;
      if (a <= 0) continue; c.globalAlpha = a; c.drawImage(spr.dot, q.x - s, q.y - s, s * 2, s * 2);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  };
  let last = performance.now(), fc = 0;
  const frame = now => {
    if (!obs.isConnected) return;
    if (motion) ORB.praf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (fc % 8 === 0) light();
    const sph = !motion || fc % 2 === 0; fc++;
    for (const p of P) { if (motion) p.rot += p.rs * dt * 1000; if (sph) shade(p, now); draw(p, now, dt); }
  };
  if (motion) ORB.praf = requestAnimationFrame(frame); else requestAnimationFrame(frame);
}
/* céu: estrelas em profundidade; na abertura viram a "dobra espacial" e depois só flutuam */
function orbStars(cv, cs, cine) {
  cancelAnimationFrame(ORB.raf); if (!cv) return;
  const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 1.25), r0 = cv.getBoundingClientRect(), W = Math.max(1, r0.width), H = Math.max(1, r0.height);
  cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (ORB.ro) ORB.ro.disconnect();
  if (window.ResizeObserver && cv.parentElement) { ORB.ro = new ResizeObserver(() => { cancelAnimationFrame(ORB.rz); ORB.rz = requestAnimationFrame(() => { const r = cv.getBoundingClientRect(); if (cv.isConnected && (Math.abs(r.width - W) > 4 || Math.abs(r.height - H) > 4)) orbStars(cv, cs, false); }); }); ORB.ro.observe(cv.parentElement); }
  const N = Math.round(Math.min(260, Math.max(110, W * H / 5200)));
  if (!ORB.stars || ORB.stars.length < N) ORB.stars = Array.from({ length: 260 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() * .96 + .04, tw: Math.random() * 6.28, c: Math.random() }));
  const stars = ORB.stars.slice(0, N), motion = fxOn(), t0 = performance.now(), cx = W / 2, cy = H * .44, sc = Math.max(W, H) * .5;
  let last = t0, shoot = null, nextShoot = t0 + 5000 + Math.random() * 5000;
  const warp = ms => { if (!cine) return 0; const u = ms / (cs * 1000); return u < .15 ? u / .15 : u < .9 ? 1 : u < 2.2 ? 1 - (u - .9) / 1.3 : 0; };
  const col = s => s.c < .1 ? "255,233,176" : s.c < .45 ? "205,222,255" : "255,255,255";
  const proj = (s, z, rot) => { const c = Math.cos(rot), sn = Math.sin(rot), x = s.x * c - s.y * sn, y = s.x * sn + s.y * c; return [cx + x / z * sc * .36, cy + y / z * sc * .36]; };
  const frame = now => {
    if (!cv.isConnected) return;
    if (motion) ORB.raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    if (now - (ORB.lf || 0) < (Date.now() < (ORB.until || 0) ? 15 : document.documentElement.dataset.perf === "lite" ? 45 : 33)) return; ORB.lf = now;
    const dt = Math.min(50, now - last); last = now; const w = warp(now - t0), rot = (ui.so || 0) * .004;
    ctx.clearRect(0, 0, W, H);
    const speed = motion ? (.00005 + w * w * .0021) * dt : 0;
    for (const s of stars) {
      const zp = s.z; s.z -= speed * (.45 + s.c);
      if (s.z <= .03) { s.z = 1; s.x = Math.random() * 2 - 1; s.y = Math.random() * 2 - 1; continue; }
      const [px, py] = proj(s, s.z, rot); if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
      const tw = .72 + .28 * Math.sin(now * .002 + s.tw), a = Math.min(1, (.3 + .7 * (1 - s.z)) * tw + w * .35);
      ctx.strokeStyle = ctx.fillStyle = `rgba(${col(s)},${a.toFixed(3)})`;
      if (w > .05) { const [qx, qy] = proj(s, Math.min(1.2, zp + speed * 3.2 + .0005), rot); ctx.lineWidth = .6 + (1 - s.z) * 1.4; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke(); }
      else { const r = Math.max(.1, .35 + (1 - s.z) * 1.35); ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill(); }
    }
    if (motion && !cine || motion && w === 0) {
      if (!shoot && now > nextShoot) { const a = Math.random() * .6 + .25; shoot = { x: Math.random() * W * .7, y: Math.random() * H * .35, vx: Math.cos(a) * .9, vy: Math.sin(a) * .9, life: 0 }; nextShoot = now + 6000 + Math.random() * 9000; }
      if (shoot) { shoot.life += dt; shoot.x += shoot.vx * dt; shoot.y += shoot.vy * dt; const k = 1 - shoot.life / 650; if (k <= 0) shoot = null; else { const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 110, shoot.y - shoot.vy * 110); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(1, "rgba(255,255,255,0)"); ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(shoot.x, shoot.y); ctx.lineTo(shoot.x - shoot.vx * 110, shoot.y - shoot.vy * 110); ctx.stroke(); } }
    }
  };
  frame(performance.now());
}
/* listas longas: mostra um pedaço e um botão “Mostrar mais” (evita travar com centenas de itens) */
const MORE_STEP = { list: 150, foco: 20, nb: 120 };
const moreLim = k => (ui.more && ui.more[k]) || MORE_STEP[k];
function moreBtn(k, total, pre = "", pos = "") { const l = moreLim(k); return total > l ? `${pre}<button type="button" class="btn sm more-btn" data-act="moreRows" data-v="${k}">Mostrar mais ${Math.min(MORE_STEP[k], total - l)} <span class="meta">(${total - l} restantes)</span></button>${pos}` : ""; }
function renderList() {
  const { k, dir } = ui.sort, ci = t => state.columns.indexOf(col(t.col));
  const val = { ticket: t => t.ticket || "~", title: t => norm(t.title), col: ci, priority: t => t.priority, due: t => { const d = dueInfo(t); return d ? +d.d : Infinity; }, time: t => spent(t) };
  const rows = live().filter(passes).sort((a, b) => { const x = val[k](a), y = val[k](b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  const th = (key, l) => `<th><button data-act="sort" data-v="${key}">${l}${k === key ? (dir > 0 ? " ↑" : " ↓") : ""}</button></th>`;
  $("#view").innerHTML = `<div class="pad${ui.en}"><div class="tbl-wrap"><table><thead><tr>${th("ticket", "Chamado")}${th("title", "Tarefa")}${th("col", "Coluna")}${th("priority", "Prioridade")}${th("due", "Prazo")}<th>Tags</th><th>Checklist</th>${th("time", "Tempo")}</tr></thead><tbody>` +
    (rows.slice(0, moreLim("list")).map((t, n) => { const di = dueInfo(t), dn = isDone(t); return `<tr data-act="open" data-id="${t.id}" class="p${t.priority}" style="--n:${Math.min(n, 24)}"><td class="mono">${t.ticket ? "#" + esc(t.ticket) : ""}</td><td class="wrap">${esc(t.title)}</td><td>${esc(col(t.col).name)}</td><td><span class="pri">${PRI[t.priority]}</span></td><td class="due ${dn || !di ? "" : di.cls}">${di ? (dn ? dm(di.d) : di.label) : ""}</td><td><div class="tags">${t.tags.map(tag).filter(Boolean).map(g => `<span class="tag" style="--h:${g.hue}">${esc(g.name)}</span>`).join("")}</div></td><td class="num">${t.check.length ? t.check.filter(c => c.d).length + "/" + t.check.length : ""}</td><td class="num">${spent(t) >= 6e4 ? fmtDur(spent(t)) : ""}</td></tr>`; }).join("") + moreBtn("list", rows.length, `<tr class="more-row"><td colspan="9">`, `</td></tr>`) || `<tr><td colspan="8">Nenhuma tarefa com esses filtros.</td></tr>`) + `</tbody></table></div></div>`;
}