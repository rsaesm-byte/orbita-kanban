/* ===================== Notebook: guias horizontais, animação do diário, vínculo nota ↔ card ===================== */
const nbLayTabs = () => state.settings.nbLay === "tabs";
function nbLaySwitch() {
  const t = nbLayTabs();
  const icSide = `<svg class="nlv-ic nlv-side" viewBox="0 0 28 22" aria-hidden="true"><rect x="1" y="1" width="26" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><rect class="nlv-bar" x="3.5" y="3.5" width="6" height="15" rx="1.6" fill="currentColor"/><rect class="nlv-l1" x="12" y="5" width="12" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l2" x="12" y="10" width="9" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l3" x="12" y="15" width="11" height="2" rx="1" fill="currentColor" opacity=".55"/></svg>`;
  const icTabs = `<svg class="nlv-ic nlv-tabs" viewBox="0 0 28 22" aria-hidden="true"><rect x="1" y="5" width="26" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><rect class="nlv-t1" x="3" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor"/><rect class="nlv-t2" x="10.8" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor" opacity=".6"/><rect class="nlv-t3" x="18.6" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor" opacity=".35"/><rect class="nlv-l1" x="5" y="10" width="18" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l2" x="5" y="15" width="13" height="2" rx="1" fill="currentColor" opacity=".55"/></svg>`;
  return `<div class="nb-lay" role="radiogroup" aria-label="Forma de visualizar o Notebook"><span class="nb-lay-l">Visualização</span><div class="nb-lay-seg${t ? " r" : ""}"><i class="nb-lay-thumb" aria-hidden="true"></i><button type="button" role="radio" aria-checked="${!t}" class="${t ? "" : "on"}" data-act="nbLay" data-v="side" title="Cadernos e seções no painel à esquerda">${icSide}<span>Painel lateral</span></button><button type="button" role="radio" aria-checked="${t}" class="${t ? "on" : ""}" data-act="nbLay" data-v="tabs" title="Cadernos e seções em guias no topo, como no OneNote">${icTabs}<span>Guias no topo</span></button></div></div>`;
}
function nbTopBar() {
  const b = nbBook(NB.nb), books = [["all", "🗂️", "Todas"], ["fav", "⭐", "Favoritas"], ...nbBooksOrdered().map(x => [x.id, x.icon, x.name, x.hue]), ["trash", "🗑️", "Lixeira"]];
  return `<div class="nb-tb2"><button type="button" class="btn sm nb-ib" data-act="nbSide" title="Cadernos, tags, calendário e ferramentas" aria-label="Abrir o painel">☰</button><button type="button" class="btn sm nb-ib nb-wbtn" data-act="nbWheel" title="Roda de cadernos 3D (Ctrl+Alt+N)" aria-label="Abrir a roda de cadernos">${NB_WHEEL_IC}</button>
    <div class="nb-books" role="tablist" aria-label="Cadernos">${books.map(([id, i, n, h]) => `<button type="button" role="tab" aria-selected="${NB.nb === id}" class="nb-bk${NB.nb === id && !NB.graph ? " on" : ""}"${h != null ? ` style="--ch:${h}" data-sort="book" data-sid="${id}" data-ax="x"` : ""} data-act="nbBook" data-id="${id}"><span>${i}</span>${esc(n)}${h != null ? `<span class="srt-ed" role="button" tabindex="-1" data-act="renOpen" data-k="book" data-id="${id}" title="Renomear" aria-label="Renomear ${esc(n)}">✎</span>` : ""}</button>`).join("")}<button type="button" class="nb-bk add" data-act="nbBookAdd" title="Novo caderno" aria-label="Novo caderno">＋</button></div>${nbSortSel("book")}
    <span class="spacer"></span>${nbLaySwitch()}</div>
    ${b ? nbSecBar() : `<div class="nb-tabs nb-tabs-empty"><span class="meta">${NB.nb === "trash" ? "Lixeira" : "Escolha um caderno acima para ver as seções em guias"}</span></div>`}`;
}

/* animação: um diário de capa de couro abrindo */
let nbPrevV = null;
const NB_PEN = `<svg viewBox="0 0 220 40" aria-hidden="true"><defs><linearGradient id="nbpB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset=".45" stop-color="#e8eef8" stop-opacity=".55"/><stop offset="1" stop-color="#b9c6dc" stop-opacity=".7"/></linearGradient><linearGradient id="nbpC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b6be0"/><stop offset="1" stop-color="#10308f"/></linearGradient><linearGradient id="nbpM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient></defs><path d="M2 20 L14 16.5 L14 23.5 Z" fill="url(#nbpM)"/><circle cx="2.2" cy="20" r="1.6" fill="#555"/><path d="M14 15 L30 12 L30 28 L14 25 Z" fill="url(#nbpB)" stroke="#9fb0cc" stroke-width=".8"/><rect x="30" y="11" width="150" height="18" rx="2" fill="url(#nbpB)" stroke="#9fb0cc" stroke-width=".8"/><line x1="30" y1="16" x2="180" y2="16" stroke="#ffffff" stroke-opacity=".8" stroke-width="1.2"/><line x1="30" y1="24" x2="180" y2="24" stroke="#8496b8" stroke-opacity=".45" stroke-width="1"/><rect x="24" y="18.6" width="150" height="2.8" rx="1.4" fill="#1d3fa8" opacity=".85"/><text x="100" y="23.2" font-family="Arial, sans-serif" font-size="6.4" font-weight="700" fill="#1d3fa8" opacity=".6" text-anchor="middle" letter-spacing="1.2">ORBITA</text><rect x="178" y="10" width="38" height="20" rx="4" fill="url(#nbpC)"/><rect x="186" y="6" width="24" height="5" rx="2" fill="url(#nbpC)"/><rect x="214" y="12" width="4" height="16" rx="1.6" fill="#0c2370"/></svg>`;
function nbLastBook() {
  const ok = id => id && nbBook(id) ? nbBook(id) : null;
  let b = ok(state.settings.nbLastBook) || ok(NB.nb) || ok((nbGet(NB.sel) || {}).nb);
  if (!b) { const r = palRecent().find(x => x[0] === "n" && nbGet(x[1]) && !nbGet(x[1]).trashed); if (r) b = ok(nbGet(r[1]).nb); }
  if (!b) { const n = nbLive().slice().sort((x, y) => (y.updated || 0) - (x.updated || 0))[0]; if (n) b = ok(n.nb); }
  return b || state.notebooks[0] || null;
}
function nbBookAnim() {
  if (document.documentElement.dataset.calm === "on" || matchMedia("(prefers-reduced-motion: reduce)").matches || state.settings.nbAnim === "off") return;
  const old = $(".nb-open-anim"); if (old) old.remove();
  const o = document.createElement("div"); o.className = "nb-open-anim"; o.setAttribute("aria-hidden", "true");
  const d = new Date(), dt = d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" }), wd = d.toLocaleDateString("pt-BR", { weekday: "long" }).replace(/-feira$/, "");
  const bk = nbLastBook(), hand = wd.charAt(0).toUpperCase() + wd.slice(1) + ", " + d.getDate() + " de " + d.toLocaleDateString("pt-BR", { month: "long" }) + " de " + d.getFullYear();
  o.innerHTML = `<div class="nboa-book"><div class="nboa-back"></div><div class="nboa-pages"><b>${bk ? esc(bk.icon + " " + bk.name) : "Notebook"}</b><div class="nboa-write"><span class="nboa-hand">${esc(hand)}</span><span class="nboa-pen"><span class="nboa-penw">${NB_PEN}</span></span></div></div><div class="nboa-flip"></div><div class="nboa-flip f2"></div><div class="nboa-flip f3"></div><div class="nboa-cover"><div class="nboa-front"><span class="nboa-emb">📓</span><b>${esc((state.settings.nbCoverT ?? "Notebook").trim())}</b>${(state.settings.nbCoverS || "").trim() ? `<small>${esc(state.settings.nbCoverS.trim())}</small>` : ""}<span class="nboa-strap"></span><span class="nboa-rib"></span></div><div class="nboa-in"></div></div></div>`;
  document.body.appendChild(o); o.addEventListener("click", () => o.remove()); setTimeout(() => o.remove(), 1760);
}
/* letra de mão para a caneta (se estiver online; sem internet usa a cursiva do sistema) */
(window.requestIdleCallback || (f => setTimeout(f, 2500)))(() => { try { if (!document.querySelector('link[data-nbhand]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.nbhand = "1"; l.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap"; document.head.appendChild(l); } } catch {} });
{ const _rn = renderNotes; renderNotes = function () { const enter = nbPrevV !== "notas"; if (enter && !renderNotes.once) { renderNotes.once = true; const lb = state.settings.nbLastBook; if (lb && nbBook(lb) && NB.nb === "all" && !NB.sel) { NB.nb = lb; NB.sec = ""; } } _rn(); const tp = $(".nb-top"), nb = $(".nb"); if (tp && nb) nb.style.setProperty("--nbtop", tp.offsetHeight + "px"); if (enter) nbBookAnim(); }; }
{ const _rv = renderView; renderView = function () { _rv(); nbPrevV = ui.view; }; }

/* vínculo nota ↔ card */
const nbNotesOf = tid => nbLive().filter(n => n.task === tid);
function nbCardBanner(n, ro) {
  if (!n.task) return "";
  const t = task(n.task);
  if (!t) return `<div class="nb-card gone"><span>🔗 O card vinculado a esta página não existe mais.</span>${ro ? "" : `<button type="button" class="btn sm" data-act="nbTkUnlink">Desvincular</button>`}</div>`;
  const c = col(t.col), s = stOf(t), di = dueInfo(t), L = state.statuses || [], dn = isDone(t);
  return `<section class="nb-card p${t.priority}${dn ? " dn" : ""}" style="--h:${s ? s.hue : 220}" aria-label="Card do quadro ligado a esta página">
    <div class="nbc-top"><span class="nbc-lbl">🔗 Card do quadro</span><span class="spacer"></span>${ro ? "" : `<button type="button" class="btn sm ghost" data-act="lkOpen" data-k="task" data-id="${n.id}" title="Trocar o card">⇄ Trocar</button><button type="button" class="btn sm ghost" data-act="nbTkUnlink" title="Desvincular o card desta página">✕ Desvincular</button>`}</div>
    <button type="button" class="nbc-tt" data-act="open" data-id="${t.id}" title="Abrir o card">${t.ticket ? `<span class="tk">#${esc(t.ticket)}</span>` : ""}<b>${dn ? "✓ " : ""}${esc(t.title)}</b><span class="nbc-go">Abrir card ›</span></button>
    <div class="nbc-meta"><span class="nbc-k">Status</span>${s ? stChip(s, "big") + `<span class="meta">há ${fmtAge(stAge(t))}${stOver(t) ? " · ⚠ passou do limite" : ""}${t.pauseAt ? " · ⏸ prazo pausado" : ""}</span>` : `<span class="meta">sem status</span>`}</div>
    <div class="nbc-meta"><span class="nbc-pill">▦ ${esc(c ? c.name : "")}</span><span class="nbc-pill p${t.priority}">● ${PRI[t.priority]}</span>${di && !dn ? `<span class="nbc-pill${di.cls === "over" ? " over" : ""}">⏰ ${esc(di.label)}</span>` : ""}${t.check.length ? `<span class="nbc-pill">☑ ${t.check.filter(x => x.d).length}/${t.check.length}</span>` : ""}${dn ? `<span class="nbc-pill ok">✓ Concluída</span>` : ""}</div>
    ${ro || !L.length ? "" : `<div class="st-chips nbc-st" role="radiogroup" aria-label="Mudar o status do card"><span class="nbc-k">Mudar status</span>${L.map(x => `<button type="button" role="radio" aria-checked="${t.status === x.id}" class="st-c${t.status === x.id ? " on" : ""}" style="--h:${x.hue}" data-act="stSet" data-id="${t.id}" data-v="${x.id}"><i></i>${esc(x.name)}</button>`).join("")}</div>`}
  </section>`;
}
function dNotesLink(t) {
  const ns = nbNotesOf(t.id);
  return `<div class="d-nblink"><span class="lbl">📓 Notebook</span>${ns.map(n => `<span class="nbl-chip"><button type="button" data-act="nbGoFromCard" data-id="${n.id}" title="Abrir a página no Notebook">${n.icon || "📝"} ${esc(nbTitle(n))}</button><button type="button" class="x" data-act="nbTkUnlinkN" data-id="${n.id}" aria-label="Desvincular ${esc(nbTitle(n))}" title="Desvincular">✕</button></span>`).join("")}<button type="button" class="btn sm ghost" data-act="lkOpen" data-k="note" data-id="${t.id}">🔗 Vincular página</button><button type="button" class="btn sm ghost" data-act="nbNewFromCard" data-id="${t.id}">＋ Nova página</button></div>`;
}
function lkClose() { const p = $("#lkpick"); if (p) p.remove(); const s = $("#lkscrim"); if (s) s.remove(); }
function lkOpen(kind, ctx) {
  lkClose();
  const s = document.createElement("div"); s.id = "lkscrim"; s.className = "lkscrim"; s.dataset.act = "lkClose"; document.body.appendChild(s);
  const p = document.createElement("div"); p.id = "lkpick"; p.className = "lkpick"; p.setAttribute("role", "dialog"); p.dataset.kind = kind; p.dataset.ctx = ctx;
  p.innerHTML = `<div class="lkp-h"><b>${kind === "task" ? "🔗 Vincular esta página a um card" : "🔗 Vincular uma página a este card"}</b><button type="button" class="icon-btn" data-act="lkClose" aria-label="Fechar">${ic("x")}</button></div><div class="lkp-s">${ic("search")}<input class="inp" id="lkp-q" placeholder="${kind === "task" ? "Buscar card pelo título ou nº do chamado…" : "Buscar página pelo título…"}" autocomplete="off" spellcheck="false"></div>${kind === "task" ? `<div class="lkp-new" id="lkp-new"><button type="button" class="lkp-newbtn" data-act="lkNewTog" aria-expanded="false"><span class="lkp-plus">＋</span><span><b>Criar um card novo</b><small>e já vincular a esta página</small></span><span class="lkp-chev">▾</span></button><div class="lkp-form" hidden><label>Título<input class="inp" id="lkn-t" maxlength="200" placeholder="Título do card"></label><div class="lkp-row"><label>Quadro<select class="inp" id="lkn-b">${state.boards.map(b => `<option value="${b.id}"${b.id === board().id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select></label><label>Coluna<select class="inp" id="lkn-c"></select></label></div><div class="lkp-row"><label>Prioridade<select class="inp" id="lkn-p">${PRI.map((x, i) => `<option value="${i}"${i === 2 ? " selected" : ""}>${x}</option>`).join("")}</select></label><label>Nº do chamado<input class="inp mono" id="lkn-k" placeholder="opcional"></label></div><button type="button" class="btn main lkp-go" data-act="lkCreate">＋ Criar card e vincular</button></div></div>` : ""}<div class="lkp-l" id="lkp-l" role="listbox"></div>`;
  document.body.appendChild(p);
  if (kind === "task") { const bs = $("#lkn-b"), fillC = () => { const c = $("#lkn-c"); c.innerHTML = cols(bs.value).map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join(""); }; bs.addEventListener("change", fillC); fillC(); const n = nbGet(ctx); $("#lkn-t").value = n ? nbTitle(n).replace(/^Sem título$/, "") : ""; $("#lkn-t").addEventListener("input", e => { e.target.dataset.touched = "1"; }); $("#lkn-t").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); acts.lkCreate(); } }); }
  lkFill();
  const q = $("#lkp-q"); q.addEventListener("input", lkFill);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); lkClose(); } else if (e.key === "Enter") { e.preventDefault(); const b = $("#lkp-l button"); if (b) b.click(); } });
  setTimeout(() => q.focus(), 30);
}
function lkFill() {
  const p = $("#lkpick"), l = $("#lkp-l"); if (!p || !l) return; const k = norm(($("#lkp-q") || {}).value || "");
  if (p.dataset.kind === "task") {
    const cur = (nbGet(p.dataset.ctx) || {}).task;
    const ts = state.tasks.filter(t => !t.archived && (!k || norm(t.title + " " + (t.ticket || "")).includes(k))).sort((a, b) => (isDone(a) - isDone(b)) || (b.updated || 0) - (a.updated || 0)).slice(0, 40);
    const nw = $("#lkp-new"); if (nw) { if (!ts.length && k) { lkNewTog(true); const ti = $("#lkn-t"); if (ti && !ti.dataset.touched) ti.value = (($("#lkp-q") || {}).value || "").trim(); } }
    l.innerHTML = (ts.length ? `<div class="lkp-sec">Ou escolha um card existente</div>` : "") + ts.map(t => { const s = stOf(t), c = col(t.col); return `<button type="button" class="lkp-i p${t.priority}${t.id === cur ? " on" : ""}" data-act="lkSet" data-id="${t.id}"><span class="lkp-t">${t.ticket ? `<span class="tk">#${esc(t.ticket)}</span> ` : ""}${isDone(t) ? "✓ " : ""}${esc(t.title)}</span><small>${esc(c ? c.name : "")}${s ? " · " + esc(s.name) : ""}</small></button>`; }).join("") || `<p class="meta lkp-e">Nenhum card encontrado. Crie um novo acima ☝</p>`;
  } else {
    const ns = nbLive().filter(n => !k || norm(nbTitle(n)).includes(k)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 40);
    l.innerHTML = ns.map(n => { const t = n.task && task(n.task); return `<button type="button" class="lkp-i${n.task === p.dataset.ctx ? " on" : ""}" data-act="lkSet" data-id="${n.id}"><span class="lkp-t">${n.icon || "📝"} ${esc(nbTitle(n))}</span><small>${esc(nbWhere(n.nb, n.sec || ""))}${t && n.task !== p.dataset.ctx ? " · já ligada a: " + esc(t.title) : ""}</small></button>`; }).join("") || `<p class="meta lkp-e">Nenhuma página encontrada.</p>`;
  }
}
function lkSet(id) {
  const p = $("#lkpick"); if (!p) return; const kind = p.dataset.kind, ctx = p.dataset.ctx; lkClose();
  if (kind === "task") { const n = nbGet(ctx), t = task(id); if (!n || !t) return; n.task = t.id; n.updated = Date.now(); save(); render(); toast("Página ligada ao card “" + t.title + "”"); }
  else { const n = nbGet(id), t = task(ctx); if (!n || !t) return; n.task = t.id; n.updated = Date.now(); save(); if (ui.overlay === "drawer") renderDrawer(); if (ui.view === "notas") renderView(); toast("Página “" + nbTitle(n) + "” ligada ao card"); }
  haptic(8);
}
Object.assign(acts, {
  nbLay: el => { const v = el.dataset.v === "tabs" ? "tabs" : "side"; if ((state.settings.nbLay || "side") === v) return; const sg = el.closest(".nb-lay-seg"); if (sg) { sg.classList.toggle("r", v === "tabs"); sg.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === el)); } state.settings.nbLay = v; NB.side = false; save(); setTimeout(() => render(), sg ? 260 : 0); toast(nbLayTabs() ? "Notebook em guias horizontais, como no OneNote" : "Notebook com painel lateral"); },
  lkOpen: el => lkOpen(el.dataset.k, el.dataset.id),
  lkClose: () => lkClose(),
  lkSet: el => lkSet(el.dataset.id),
  nbTkUnlink: () => { const n = nbGet(NB.sel); if (!n) return; const old = n.task; n.task = null; save(); render(); toast("Card desvinculado desta página", "Desfazer", () => { n.task = old; save(); render(); }); },
  nbTkUnlinkN: el => { const n = nbGet(el.dataset.id); if (!n) return; const old = n.task; n.task = null; save(); renderDrawer(); toast("Página desvinculada", "Desfazer", () => { n.task = old; save(); if (ui.overlay === "drawer") renderDrawer(); }); },
  nbGoFromCard: el => { closeLayer(); nbShow(el.dataset.id); },
  nbNewFromCard: el => { const t = task(el.dataset.id); if (!t) return; closeLayer(); nbNew("", { title: t.title, body: "", task: t.id }); toast("Página criada e ligada ao card"); },
  setGo: el => { closeLayer(); location.hash = el.dataset.v; }
});

/* ===================== Ctrl+K: busca turbinada ===================== */
const PAL_REC = "orbita_recentes";
function palRecent() { try { return JSON.parse(localStorage.getItem(PAL_REC) || "[]"); } catch { return []; } }
function palPush(kind, id) { try { const a = palRecent().filter(x => !(x[0] === kind && x[1] === id)); a.unshift([kind, id]); localStorage.setItem(PAL_REC, JSON.stringify(a.slice(0, 12))); } catch {} }
{ const _ot = openTask; openTask = function (id) { palPush("t", id); return _ot.apply(this, arguments); }; }
{ const _ns = nbShow; nbShow = function (id) { palPush("n", id); const _n = nbGet(id); if (_n && _n.nb && state.settings.nbLastBook !== _n.nb) state.settings.nbLastBook = _n.nb; return _ns.apply(this, arguments); }; }
const PAL_MODES = [[">", "Comandos", "só ações e configurações"], ["/", "Páginas", "só páginas do Notebook"], ["#", "Tarefas", "só cards e chamados"], ["?", "Ajuda", "o que dá para fazer aqui"]];
function palNoteItem(n, k) {
  let d = nbWhere(n.nb, n.sec || "");
  if (k && k.length > 2) { const b = nbPlain(n.body), i = norm(b).indexOf(k); if (i >= 0) d = (i > 30 ? "…" : "") + b.slice(Math.max(0, i - 30), i + 60).replace(/\s+/g, " ").trim() + "…"; }
  const t = n.task && task(n.task);
  return { sec: "Páginas", c: { n: nbTitle(n), e: n.icon || "📝", d: d + (t ? " · 🔗 " + t.title : ""), run: () => nbShow(n.id) } };
}
palItems = function (q) {
  const m = q.match(/^\s*([>\/#?])\s*/), mode = m ? m[1] : "", qq = m ? q.slice(m[0].length) : q, k = norm(qq.replace(/^#/, "")), out = [];
  if (mode === "?") return PAL_MODES.filter(x => x[0] !== "?").map(([p, n, d]) => ({ sec: "Atalhos da busca", c: { n: `${p}  ${n}`, e: p, d: "Digite " + p + " no começo para buscar " + d, keep: p + " " } })).concat([
    { sec: "Dicas", c: { n: "Contas", e: "=", d: "Digite 12*8+4 ou 15% de 200 e Enter copia o resultado", keep: "12*8+4" } },
    { sec: "Dicas", c: { n: "Criar rápido", e: "＋", d: "Digite o título e escolha Criar tarefa ou Criar página", keep: "" } },
    { sec: "Dicas", c: { n: "Temas e ícones", e: "🎨", d: "Digite tema noir ou ícone prazo para aplicar na hora", keep: "tema " } },
    { sec: "Dicas", c: { n: "Seções do Notebook", e: "🗂️", d: "Digite o nome de um caderno ou seção para abrir direto", keep: "/" } }]);
  if (!mode && /^[\d\s+\-*/().,%^]+$/.test(q) && /[+\-*/^%]/.test(q.replace(/^\s*-/, "")) && /\d/.test(q)) { try { const v = Function('"use strict";return (' + q.replace(/,/g, ".").replace(/\^/g, "**").replace(/(\d+(?:\.\d+)?)%/g, "($1/100)") + ')')(); if (typeof v === "number" && isFinite(v)) out.push({ sec: "Conta", calc: String(Math.round(v * 1e6) / 1e6).replace(".", ",") }); } catch {} }
  const pc = q.match(/^\s*(\d+(?:[.,]\d+)?)\s*%\s*de\s*(\d+(?:[.,]\d+)?)\s*$/i); if (!mode && pc) out.push({ sec: "Conta", calc: String(Math.round(parseFloat(pc[1].replace(",", ".")) * parseFloat(pc[2].replace(",", ".")) / 100 * 1e6) / 1e6).replace(".", ",") });
  if (!k && !mode) {
    palRecent().forEach(([kd, id]) => { if (out.length >= 6) return; if (kd === "t") { const t = task(id); if (t && !t.archived) out.push({ sec: "Recentes", t }); } else { const n = nbGet(id); if (n && !n.trashed) out.push(Object.assign(palNoteItem(n, ""), { sec: "Recentes" })); } });
  }
  if (!mode || mode === "#") {
    const ts = state.tasks.map(t => { const tg = t.tags.map(tag).filter(Boolean).map(g => g.name).join(" "), st = stOf(t); const s = Math.max(norm(t.ticket) === k && k ? 200 : 0, fuzzy(k, norm(t.ticket)) * 1.2, fuzzy(k, norm(t.title)), fuzzy(k, norm(tg)) * .7, st && k.length > 2 && norm(st.name).includes(k) ? 25 : 0, k.length > 2 && norm(t.desc + " " + plain(t.notes) + " " + t.extra.map(x => x.k + " " + x.v).join(" ")).includes(k) ? 20 : 0, k.length > 1 && norm(Object.values(t.info || {}).map(x => typeof x === "string" && x.includes("<") ? plain(x) : x).join(" ") + " " + (t.diary || []).map(e => (e.theme || "") + " " + plain(e.html)).join(" ")).includes(k) ? 60 : 0, k.length > 1 && norm(t.check.map(c => c.t).join(" ") + " " + (t.files || []).map(f => f.name).join(" ") + " " + kids(t).map(x => x.title).join(" ")).includes(k) ? 30 : 0); return { t, s: s - (t.archived ? 5 : 0) }; }).filter(x => x.s > 0).sort((a, b) => b.s - a.s || score(b.t) - score(a.t));
    const shown = new Set(out.filter(x => x.t).map(x => x.t.id));
    ts.filter(x => !shown.has(x.t.id)).slice(0, mode ? 25 : k ? 8 : 4).forEach(({ t }) => out.push({ sec: "Tarefas", t }));
  }
  if ((!mode && k.length > 1) || mode === "/") {
    nbLive().map(n => ({ n, s: !k ? 1 + (n.updated || 0) / 1e15 : Math.max(fuzzy(k, norm(nbTitle(n))) * 1.1, k.length > 2 && norm(n.body).includes(k) ? 35 : 0, fuzzy(k, norm(nbTagsOf(n).join(" "))) * .6) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, mode ? 20 : 5).forEach(({ n }) => out.push(palNoteItem(n, k)));
    if (k) {
      state.notebooks.filter(b => fuzzy(k, norm(b.name)) > 0).slice(0, 3).forEach(b => out.push({ sec: "Cadernos e seções", c: { n: b.name, e: b.icon, d: "Caderno · abrir no Notebook", run: () => { NB.nb = b.id; NB.sec = ""; NB.graph = false; NB.q = ""; NB.tag = ""; if (ui.view !== "notas") location.hash = "notas"; else render(); } } }));
      state.nsec.filter(x => fuzzy(k, norm(x.name)) > 0).slice(0, 5).forEach(x => out.push({ sec: "Cadernos e seções", c: { n: x.name, e: "🗂️", d: nbLvName(nbDepth(x)) + " · " + nbWhere(x.nb, x.parent || ""), run: () => { NB.nb = x.nb; NB.sec = x.id; NB.graph = false; NB.q = ""; NB.tag = ""; if (ui.view !== "notas") location.hash = "notas"; else render(); } } }));
    }
  }
  if (!mode || mode === ">") {
    const cmds = COMMANDS();
    if (k.length > 1) {
      cols(board().id).filter(c => fuzzy(k, norm(c.name)) > 0 || fuzzy(k, norm("coluna " + c.name)) > 30).slice(0, 3).forEach(c => cmds.push({ n: "Ir para a coluna " + c.name, e: "▦", d: "Mostra a coluna no quadro", run: () => { location.hash = "quadro"; setTimeout(() => { const el = $(`.col[data-col="${c.id}"]`); if (el) { el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); el.classList.add("col-flash"); setTimeout(() => el.classList.remove("col-flash"), 1400); } }, 120); } }));
      const tq = k.replace(/^(tema|temas|theme)\s*/, ""), wantT = /^tema/.test(k);
      Object.entries(SKIN_DEF).filter(([id, d]) => (wantT || tq.length > 2) && (fuzzy(tq, norm(d.n)) > (wantT ? 0 : 30))).slice(0, wantT ? 8 : 3).forEach(([id, d]) => cmds.push({ n: "Tema: " + d.n, e: "🎨", d: (d.base === "light" ? "Claro" : "Escuro") + (state.settings.skin === id ? " · em uso" : " · aplicar agora"), run: () => { state.settings.skin = id; save(); applySettings(); render(); toast("Tema: " + d.n); } }));
      const iq = k.replace(/^(icone|icones|icon)\s*/, ""), wantI = /^icon/.test(k);
      APP_ICONS.filter(([id, n]) => (wantI || iq.length > 2) && fuzzy(iq, norm(n)) > (wantI ? 0 : 30)).slice(0, wantI ? 10 : 2).forEach(([id, n]) => cmds.push({ n: "Ícone do app: " + n, e: "🖼", d: (state.settings.appIcon || "orbita") === id ? "Em uso" : "Trocar agora", run: () => { state.settings.appIcon = id; save(); applyIcon(); toast("Ícone: " + n); } }));
    }
    cmds.push({ n: nbLayTabs() ? "Notebook: usar painel lateral" : "Notebook: usar guias horizontais (OneNote)", e: "📓", run: () => { state.settings.nbLay = nbLayTabs() ? "side" : "tabs"; save(); if (ui.view !== "notas") location.hash = "notas"; else render(); } });
    if (ui.view === "notas" && nbGet(NB.sel)) cmds.push({ n: "Exportar esta página em PDF", e: "📄", run: () => acts.nbPdf() });
    if (ui.view === "notas") cmds.push({ n: "Exportar a lista de páginas em PDF", e: "📚", run: () => acts.nbPdfList() });
    cmds.push({ n: "Sincronizar tudo agora", e: "☁️", d: "Salva e sincroniza com o GitHub e o arquivo", run: () => acts.syncAllNow() }, { n: "Sincronizar e atualizar o app", e: "⟳", d: "Sincroniza tudo e baixa a versão mais nova", run: () => acts.appUpdate($("#btn-upd")) });
    cmds.push({ n: "Abrir Relatórios", e: "📊", run: () => { location.hash = "relatorios"; } }, { n: "Abrir Manual do Usuário", e: "📘", run: () => { location.hash = "manual"; } });
    if (ui.view === "notas" && nbGet(NB.sel)) cmds.push({ n: "Vincular a página aberta a um card", e: "🔗", run: () => lkOpen("task", NB.sel) });
    if (ui.drawer && task(ui.drawer)) cmds.push({ n: "Vincular uma página a este card", e: "🔗", run: () => lkOpen("note", ui.drawer) });
    cmds.map(c => ({ c, s: k ? fuzzy(k, norm(c.n)) : 1 })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, mode ? 40 : k ? 8 : 12).forEach(({ c }) => out.push({ sec: "Ações", c }));
  }
  if (k && mode !== ">") {
    const mkT = { sec: "Criar", c: { n: `Criar tarefa “${qq.trim()}”`, e: "➕", d: "Nova tarefa no quadro", run: () => { const p = parseQuick(qq); if (p.title) { const t = addTask(null, p); render(); openTask(t.id); } } } };
    const mkN = { sec: "Criar", c: { n: `Criar página “${qq.trim()}”`, e: "📝", d: "Nova página no Notebook", run: () => nbNew("", { title: qq.trim() }) } };
    if (mode === "/") out.push(mkN); else if (mode === "#") out.push(mkT); else out.push(mkT, mkN);
  }
  return out;
};
{ const _op = openPalette; openPalette = function () { _op.apply(this, arguments); const f = $(".pal-foot"); if (f) f.innerHTML = `<span><kbd>↑</kbd> <kbd>↓</kbd> navegar</span><span><kbd>↩</kbd> abrir</span><span class="pal-modes">${PAL_MODES.map(([p, n]) => `<button type="button" class="chip" data-act="palMode" data-v="${p}" title="${n}"><b>${p}</b> ${n}</button>`).join("")}</span>`; const i = $("#pal-in"); if (i) i.placeholder = "Buscar tarefas, páginas, seções, temas ou comandos… (? para ajuda)"; }; }
acts.palMode = el => { const i = $("#pal-in"); if (!i) return; i.value = el.dataset.v + " "; ui.pal.q = i.value; ui.pal.i = 0; renderPal(); i.focus(); };
{ const _pr = palRun; palRun = function (i) { const it = ui.pal && ui.pal.items[i]; if (it && it.c && it.c.keep != null) { const inp = $("#pal-in"); if (inp) { inp.value = it.c.keep; ui.pal.q = inp.value; ui.pal.i = 0; renderPal(); inp.focus(); } return; } return _pr.apply(this, arguments); }; }
{ const _nb = acts.nbBook; acts.nbBook = function (el) { const id = el && el.dataset && el.dataset.id; if (id && nbBook(id)) state.settings.nbLastBook = id; return _nb.apply(this, arguments); }; }
ins.nbCoverT = el => { state.settings.nbCoverT = el.value.slice(0, 40); save(); };
ins.nbCoverS = el => { state.settings.nbCoverS = el.value.slice(0, 60); save(); };
acts.nbAnimTest = () => { closeLayer(); nbBookAnim(); };

/* ===================== Notebook: ordenar, renomear ao passar o mouse e arrastar para reorganizar ===================== */
const NB_SORTS = {
  page: [["manual", "Manual (arrastar)"], ["edit", "Editadas por último"], ["az", "A → Z"], ["za", "Z → A"], ["new", "Criadas: mais novas"], ["old", "Criadas: mais antigas"]],
  book: [["manual", "Manual (arrastar)"], ["az", "A → Z"], ["recent", "Usados por último"], ["old", "Ordem de criação"]],
  sec: [["manual", "Manual (arrastar)"], ["az", "A → Z"], ["za", "Z → A"]]
};
const NB_SK = { page: "nbSort", book: "nbBookSort", sec: "nbSecSort" };
const nbPgSort = () => state.settings.nbSort || "manual";
function nbSortSel(k) {
  const v = state.settings[NB_SK[k]] || "manual", L = NB_SORTS[k], lab = { page: "Ordenar páginas", book: "Ordenar cadernos", sec: "Ordenar seções" }[k];
  return `<label class="nb-sort${v !== "manual" ? " on" : ""}" title="${lab}" data-nosort><span aria-hidden="true">⇅</span><select data-in="nbSortSet" data-k="${k}" aria-label="${lab}">${L.map(([a, b]) => `<option value="${a}"${a === v ? " selected" : ""}>${b}</option>`).join("")}</select></label>`;
}
const nbCmp = (a, b) => String(a).localeCompare(String(b), "pt-BR", { sensitivity: "base", numeric: true });
function nbPgSortList(a) {
  const s = nbPgSort(), pin = (x, y) => +!!y.pin - +!!x.pin;
  const f = { az: (x, y) => nbCmp(nbTitle(x), nbTitle(y)), za: (x, y) => nbCmp(nbTitle(y), nbTitle(x)), new: (x, y) => (y.created || 0) - (x.created || 0), old: (x, y) => (x.created || 0) - (y.created || 0) }[s] || ((x, y) => (y.updated || 0) - (x.updated || 0));
  return a.sort((x, y) => pin(x, y) || f(x, y));
}
function nbBooksOrdered() {
  const s = state.settings.nbBookSort || "manual", a = state.notebooks.slice();
  if (s === "az") a.sort((x, y) => nbCmp(x.name, y.name));
  else if (s === "recent") { const last = {}; state.notes.forEach(n => { if (!n.trashed) last[n.nb] = Math.max(last[n.nb] || 0, n.updated || 0); }); a.sort((x, y) => (last[y.id] || 0) - (last[x.id] || 0)); }
  else if (s === "old") a.sort((x, y) => (x.created || 0) - (y.created || 0));
  return a;
}
function nbSecSorted(a) { const s = state.settings.nbSecSort || "manual"; return s === "az" ? a.sort((x, y) => nbCmp(x.name, y.name)) : s === "za" ? a.sort((x, y) => nbCmp(y.name, x.name)) : a; }
ins.nbSortSet = el => { const k = el.dataset.k; state.settings[NB_SK[k]] = el.value; save(); render(); toast({ page: "Páginas", book: "Cadernos", sec: "Seções" }[k] + ": " + el.options[el.selectedIndex].text); };
{ const _ba = acts.nbBookAdd; acts.nbBookAdd = function () { const r = _ba.apply(this, arguments); const b = state.notebooks[state.notebooks.length - 1]; if (b && !b.created) { b.created = Date.now(); save(); } return r; }; }
/* guarda a ordem que está na tela como "manual" antes de mexer */
function nbMaterialize(kind, nbId, par) {
  if (kind === "book" && (state.settings.nbBookSort || "manual") !== "manual") { state.notebooks = nbBooksOrdered(); state.settings.nbBookSort = "manual"; }
  if (kind === "sec" && (state.settings.nbSecSort || "manual") !== "manual") { const byGroup = {}; state.nsec.forEach(x => { const g = x.nb + "|" + (x.parent || ""); (byGroup[g] = byGroup[g] || []).push(x); }); const out = []; const seen = new Set(); state.nsec.forEach(x => { const g = x.nb + "|" + (x.parent || ""); if (seen.has(g)) return; seen.add(g); out.push(...nbSecSorted(byGroup[g].slice())); }); state.nsec = out; state.settings.nbSecSort = "manual"; }
}
{ const _sm = acts.nbSecMove; acts.nbSecMove = function () { nbMaterialize("sec"); return _sm.apply(this, arguments); }; }
function nbReorder(kind, id, tid, after) {
  nbMaterialize(kind);
  if (kind === "book") { const a = state.notebooks, i = a.findIndex(x => x.id === id); if (i < 0) return; const [b] = a.splice(i, 1); let j = a.findIndex(x => x.id === tid); if (j < 0) j = a.length; a.splice(after ? j + 1 : j, 0, b); }
  else { const x = nbSecById(id), t = nbSecById(tid); if (!x || !t || x.nb !== t.nb || (x.parent || "") !== (t.parent || "")) return; const sib = state.nsec.filter(y => y.nb === x.nb && (y.parent || "") === (x.parent || "")), pos = sib.map(y => state.nsec.indexOf(y)); const order = sib.filter(y => y !== x); let j = order.indexOf(t); order.splice(after ? j + 1 : j, 0, x); pos.forEach((p, k) => { state.nsec[p] = order[k]; }); }
  save(); render(); toast(kind === "book" ? "Ordem dos cadernos salva" : "Ordem das seções salva"); haptic(8);
}
(function () {
  let st = null, block = false;
  const clear = () => $$(".srt-b, .srt-a").forEach(e => e.classList.remove("srt-b", "srt-a"));
  const reset = () => { if (!st) return; clearTimeout(st.t); st.it.classList.remove("srt-drag"); document.body.classList.remove("srt-on"); clear(); st = null; };
  const begin = () => { st.on = true; st.it.classList.add("srt-drag"); document.body.classList.add("srt-on"); haptic(10); };
  document.addEventListener("pointerdown", e => { const it = e.target.closest && e.target.closest("[data-sort]"); if (!it || e.button !== 0 || e.target.closest("input, select, [data-nosort], .srt-ed")) return; st = { it, kind: it.dataset.sort, id: it.dataset.sid, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== "mouse", pid: e.pointerId }; if (st.touch) st.t = setTimeout(() => { if (st && !st.on) begin(); }, 380); }, true);
  document.addEventListener("pointermove", e => { if (!st || e.pointerId !== st.pid) return; const d = Math.hypot(e.clientX - st.x, e.clientY - st.y);
    if (!st.on) { if (st.touch) { if (d > 10) { clearTimeout(st.t); st = null; } return; } if (d < 7) return; begin(); }
    e.preventDefault(); clear(); st.tg = null;
    const el = document.elementFromPoint(e.clientX, e.clientY), tg = el && el.closest && el.closest(`[data-sort="${st.kind}"]`);
    if (!tg || tg === st.it || (st.kind === "sec" && tg.dataset.par !== st.it.dataset.par)) return;
    const r = tg.getBoundingClientRect(), after = tg.dataset.ax === "y" ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    tg.classList.add(after ? "srt-a" : "srt-b"); st.tg = tg; st.after = after; }, { passive: false });
  document.addEventListener("pointerup", () => { if (!st) return; if (st.on) { block = true; setTimeout(() => { block = false; }, 80); const s = st; reset(); if (s.tg) nbReorder(s.kind, s.id, s.tg.dataset.sid, s.after); return; } reset(); }, true);
  document.addEventListener("pointercancel", reset, true);
  document.addEventListener("click", e => { if (block) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("touchmove", e => { if (st && st.on) e.preventDefault(); }, { passive: false });
  document.addEventListener("contextmenu", e => { if (st && st.on) e.preventDefault(); }, true);
})();
/* renomear rápido (caixinha flutuante) */
function renClose(saveIt) { const p = $("#renpop"); if (!p) return; const inp = $("input", p), f = p._save; p.remove(); if (saveIt && f) f(inp.value); }
function renOpen(kind, id, anchor) {
  renClose(false);
  const obj = kind === "page" ? nbGet(id) : kind === "book" ? nbBook(id) : nbSecById(id); if (!obj) return;
  const cur = kind === "page" ? (obj.title || "") : obj.name, lab = { page: "Renomear página", book: "Renomear caderno", sec: "Renomear " + nbLvName(nbDepth(obj)).toLowerCase() }[kind];
  const p = document.createElement("div"); p.id = "renpop"; p.className = "renpop"; p.innerHTML = `<label>${lab}</label><input class="inp" value="${esc(cur)}" maxlength="120" aria-label="${lab}"><div class="renpop-b"><button type="button" class="btn sm" data-act="renCancel">Cancelar</button><button type="button" class="btn sm main" data-act="renSave">Salvar</button></div>`;
  p._save = v => { v = v.trim(); if (v === cur.trim()) return; if (kind === "page") { if (!v) return; const old = obj.title || ""; obj.title = v; obj.updated = Date.now(); try { chg.nbTitle({ dataset: { id: obj.id, old }, value: v }); } catch {} } else { if (!v) return; obj.name = v; } save(); render(); toast("Renomeado para “" + v + "”"); };
  document.body.appendChild(p); const r = (anchor || document.body).getBoundingClientRect();
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, innerHeight - p.offsetHeight - 8) + "px";
  const inp = $("input", p); inp.focus(); inp.select();
  inp.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); renClose(true); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); renClose(false); } });
}
document.addEventListener("pointerdown", e => { const p = $("#renpop"); if (p && !p.contains(e.target)) renClose(true); }, true);
Object.assign(acts, {
  renOpen: el => renOpen(el.dataset.k, el.dataset.id, el.closest("[data-sort], .nb-item, .nb-tab, .nb-chip, .nb-bk") || el),
  renSave: () => renClose(true), renCancel: () => renClose(false)
});
Object.assign(acts, {
  nbFavQ: el => { const n = nbGet(el.dataset.id); if (!n) return; n.fav = !n.fav; save(); const l = $("#nb-items"); if (l) l.innerHTML = nbItems(); else render(); if (ui.view === "notas" && NB.sel === n.id) { const b = $('.nb-bar [data-act="nbFav"]'); if (b) { b.classList.toggle("on", n.fav); b.textContent = n.fav ? "★" : "☆"; } } toast(n.fav ? "Página favoritada ★" : "Tirada dos favoritos"); haptic(6); },
  nbDelQ: el => { const n = nbGet(el.dataset.id); if (!n) return; if (!el.classList.contains("arm")) { $$(".srt-del.arm").forEach(x => { x.classList.remove("arm"); x.textContent = "✕"; }); el.classList.add("arm"); el.textContent = "Apagar?"; el.title = "Clique para confirmar"; clearTimeout(el._t); el._t = setTimeout(() => { if (el.isConnected) { el.classList.remove("arm"); el.textContent = "✕"; } }, 3000); return; } nbTrashNote(n); }
});

/* ===== Animação: folha pautada amassada e jogada na lixeira ===== */
const NB_BALL = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="tbg" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef0f3"/><stop offset="1" stop-color="#c9ced6"/></radialGradient></defs><path d="M50 6 L63 10 L72 8 L80 18 L92 24 L90 38 L96 50 L90 62 L93 74 L82 82 L74 93 L60 90 L50 96 L38 91 L26 94 L18 82 L7 74 L10 60 L4 48 L11 36 L8 24 L20 17 L30 7 L41 11 Z" fill="url(#tbg)" stroke="#b8bfca" stroke-width="1.5" stroke-linejoin="round"/><g fill="none" stroke="#a9b2bf" stroke-width="1.4" stroke-linecap="round" opacity=".9"><path d="M22 30 L40 38 L36 55 L52 62 L70 54"/><path d="M60 18 L56 36 L74 42 L80 60"/><path d="M28 70 L44 66 L50 80 L66 74"/><path d="M14 50 L30 46"/><path d="M84 30 L72 32"/></g><g fill="none" stroke="#8fb0e0" stroke-width="1.6" opacity=".7"><path d="M18 42 Q34 36 46 44 T76 40"/><path d="M20 58 Q38 52 50 58 T84 56"/><path d="M26 74 Q42 70 54 74 T78 72"/></g></svg>`;
const NB_CAN = `<svg viewBox="0 0 100 120" aria-hidden="true"><defs><linearGradient id="tcb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b6474"/><stop offset=".45" stop-color="#8a94a6"/><stop offset="1" stop-color="#4a5262"/></linearGradient><linearGradient id="tcl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6b7486"/><stop offset=".5" stop-color="#a3adbf"/><stop offset="1" stop-color="#596173"/></linearGradient></defs><path d="M16 34 L84 34 L77 114 Q76 118 72 118 L28 118 Q24 118 23 114 Z" fill="url(#tcb)"/><g stroke="#3c4350" stroke-width="2.4" stroke-linecap="round" opacity=".55"><path d="M36 46 L38 106"/><path d="M50 46 L50 106"/><path d="M64 46 L62 106"/></g><ellipse cx="50" cy="34" rx="34" ry="5" fill="#2c323d"/><g class="tc-lid"><rect x="10" y="22" width="80" height="10" rx="4" fill="url(#tcl)"/><rect x="40" y="14" width="20" height="9" rx="3" fill="none" stroke="#7e889a" stroke-width="3.5"/></g></svg>`;
function nbTrashAnim(fromEl, title) {
  if (document.documentElement.dataset.calm === "on" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = fromEl ? fromEl.getBoundingClientRect() : { left: innerWidth / 2 - 120, top: innerHeight / 3, width: 240, height: 120 };
  const w = Math.min(Math.max(r.width, 180), 280), h = Math.max(110, Math.min(160, w * .58)), x = r.left + (r.width - w) / 2, y = r.top + Math.min(r.height, 120) / 2 - h / 2;
  const cw = 86, cx = innerWidth - cw - 28, cy = innerHeight - 120 * cw / 100 - 28 - (matchMedia("(max-width: 720px)").matches ? 80 : 0);
  const bx = x + w / 2, by = y + h / 2, tx = cx + cw / 2, ty = cy + 20;
  const o = document.createElement("div"); o.className = "tr-anim"; o.setAttribute("aria-hidden", "true");
  o.style.cssText = `--px:${x}px;--py:${y}px;--pw:${w}px;--ph:${h}px;--bx:${bx}px;--by:${by}px;--dx:${tx - bx}px;--dy:${ty - by}px;--cx:${cx}px;--cy:${cy}px;--cw:${cw}px;--up:${-Math.max(90, Math.min(220, Math.abs(tx - bx) * .35 + 60))}px`;
  o.innerHTML = `<div class="tr-paper"><b>${esc(title || "Página")}</b><i></i><i></i><i></i><i></i></div><div class="tr-fx"><div class="tr-fy"><div class="tr-ball">${NB_BALL}</div></div></div><div class="tr-can">${NB_CAN}</div>`;
  document.body.appendChild(o); setTimeout(() => o.remove(), 1320);
}
{ const _tn = nbTrashNote; nbTrashNote = function (n) { try { const el = n && ($(`.nb-item[data-id="${n.id}"]`) || (NB.sel === n.id ? $(".nb-page") : null)); nbTrashAnim(el, n && nbTitle(n)); } catch {} return _tn.apply(this, arguments); }; }

/* ===== Fonte do app: JetBrains Mono em todos os temas (ou a fonte de cada tema) ===== */
function applyAppFont() {
  const f = state.settings.appFont || "mono"; document.documentElement.dataset.font = f;
  if (f === "mono" && !document.querySelector("link[data-appfont]")) { try { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.appfont = "1"; l.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&display=swap"; document.head.appendChild(l); } catch {} }
}
{ const _as = applySettings; applySettings = function () { const r = _as.apply(this, arguments); applyAppFont(); return r; }; }
try { applyAppFont(); } catch {}
function lkNewTog(force) { const w = $("#lkp-new"); if (!w) return; const f = $(".lkp-form", w), b = $(".lkp-newbtn", w), open = force === undefined ? f.hidden : force; f.hidden = !open; b.setAttribute("aria-expanded", open); w.classList.toggle("op", open); if (open && force === undefined) setTimeout(() => { const t = $("#lkn-t"); if (t) { t.focus(); t.select(); } }, 20); }
Object.assign(acts, {
  lkNewTog: () => lkNewTog(),
  lkCreate: () => { const p = $("#lkpick"); if (!p) return; const n = nbGet(p.dataset.ctx), title = ($("#lkn-t").value || "").trim(), colId = $("#lkn-c").value, pr = +$("#lkn-p").value, tk = ($("#lkn-k").value || "").trim();
    if (!title) { $("#lkn-t").focus(); return toast("Dê um título ao card"); } if (!colId) return toast("Esse quadro não tem colunas");
    const t = addTask(colId, Object.assign({ title, priority: pr }, tk ? { ticket: tk } : {})); if (n) { n.task = t.id; n.updated = Date.now(); }
    const bd = state.boards.find(b => b.id === (col(colId) || {}).board); lkClose(); save(); render(); toast("Card criado em " + (bd ? bd.name : "quadro") + " › " + ((col(colId) || {}).name || "") + " e vinculado", "Abrir", () => openTask(t.id)); haptic(10); }
});

/* ===== Deslizar na lista de páginas: → favoritar · ← apagar (toque) ===== */
(function () {
  let s = null, block = false;
  const TH = el => Math.min(130, el.offsetWidth * .34);
  const end = (commit) => {
    if (!s) return; const { it, bg, dx } = s, id = it.dataset.id, n = nbGet(id), go = commit && Math.abs(dx) >= TH(it);
    it.style.transition = "transform .22s ease"; s = null;
    if (go && dx < 0 && n) { it.style.transform = "translateX(-110%)"; setTimeout(() => { it.style.transition = "none"; it.style.transform = ""; bg.remove(); nbTrashNote(n); }, 200); }
    else { it.style.transform = ""; setTimeout(() => { bg.remove(); it.style.transition = ""; }, 230); if (go && dx > 0 && n) { n.fav = !n.fav; save(); setTimeout(() => { const l = $("#nb-items"); if (l) l.innerHTML = nbItems(); const x = $(`.nb-item[data-id="${id}"]`); if (x) { x.classList.add("sw-flash"); setTimeout(() => x.classList.remove("sw-flash"), 700); } }, 240); toast(n.fav ? "Página favoritada ★" : "Tirada dos favoritos"); haptic(12); } }
  };
  document.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") return; const it = e.target.closest && e.target.closest(".nb-item"); if (!it || !it.closest("#nb-items") || e.target.closest(".nb-hov, .nb-pf") || NB.nb === "trash") return; s = { it, x: e.clientX, y: e.clientY, dx: 0, on: false, pid: e.pointerId }; }, true);
  document.addEventListener("pointermove", e => { if (!s || e.pointerId !== s.pid) return; if (window.__pgDrag) { if (s.on) end(false); else s = null; return; } const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) { if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { s = null; return; } if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) return; s.on = true; const it = s.it, n = nbGet(it.dataset.id), bg = document.createElement("div"); bg.className = "sw-bg"; bg.style.top = it.offsetTop + "px"; bg.style.height = it.offsetHeight + "px"; bg.style.left = it.offsetLeft + "px"; bg.style.width = it.offsetWidth + "px"; bg.innerHTML = `<span class="sw-l">${n && n.fav ? "☆ Tirar dos favoritos" : "★ Favoritar"}</span><span class="sw-r">Apagar 🗑</span>`; it.parentNode.insertBefore(bg, it); s.bg = bg; it.style.transition = "none"; }
    e.preventDefault(); s.dx = dx; const th = TH(s.it), d = Math.max(-s.it.offsetWidth, Math.min(s.it.offsetWidth * .8, dx)); s.it.style.transform = `translateX(${d}px)`;
    s.bg.classList.toggle("l", dx > 0); s.bg.classList.toggle("r", dx < 0); const was = s.bg.classList.contains("go"), now = Math.abs(dx) >= th; s.bg.classList.toggle("go", now); if (now && !was) haptic(8); }, { passive: false });
  document.addEventListener("pointerup", e => { if (!s || e.pointerId !== s.pid) return; if (s.on) { block = true; setTimeout(() => { block = false; }, 80); end(true); } else s = null; }, true);
  document.addEventListener("pointercancel", () => { if (s && s.on) end(false); else s = null; }, true);
  document.addEventListener("click", e => { if (block) { e.preventDefault(); e.stopPropagation(); } }, true);
})();

/* ===================== Lembretes (notificação no celular/computador) e calendário ===================== */
const remObj = (k, id) => k === "n" ? nbGet(id) : task(id);
const remTitle = (k, o) => k === "n" ? nbTitle(o) : (o.ticket ? "#" + o.ticket + " " : "") + o.title;
const remFmt = s => { const d = new Date(s); if (isNaN(d)) return ""; const today = dkey(new Date()), tm = dkey(new Date(Date.now() + 864e5)), k = dkey(d), hm = pad2(d.getHours()) + ":" + pad2(d.getMinutes()); return (k === today ? "Hoje" : k === tm ? "Amanhã" : d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })) + " " + hm; };
const remLocal = d => d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
function remAll() { const r = []; state.tasks.forEach(t => { if (t.rem && !t.archived) r.push({ k: "t", o: t }); }); state.notes.forEach(n => { if (n.rem && !n.trashed) r.push({ k: "n", o: n }); }); return r; }
const remUpcoming = () => remAll().filter(x => !x.o.remDone).sort((a, b) => new Date(a.o.rem) - new Date(b.o.rem));
async function remPerm() { try { if ("Notification" in window && Notification.permission === "default") { const r = await Notification.requestPermission(); if (r === "granted") toast("Avisos ligados: os lembretes vão aparecer como notificação"); else toast("Sem permissão de avisos: o lembrete aparece só dentro do app. Para garantir no celular, use “Calendário do celular”."); } } catch {} }
async function remNotify(title, body, data) {
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch {}
  try { if ("Notification" in window && Notification.permission === "granted") { const reg = navigator.serviceWorker && location.protocol !== "file:" ? await navigator.serviceWorker.getRegistration() : null; const opt = { body, tag: "orbita-" + data.k + data.id, renotify: true, requireInteraction: true, data, icon: "icons/icon-192.png", badge: "icons/icon-192.png", vibrate: [200, 100, 200] }; if (reg && reg.showNotification) await reg.showNotification(title, opt); else new Notification(title, opt); } } catch {}
}
function remOpen(k, id) { if (k === "n") nbShow(id); else openTask(id); }
function remCheck() {
  const now = Date.now(); let fired = 0;
  remAll().forEach(({ k, o }) => { if (o.remDone) return; const at = new Date(o.rem); if (isNaN(at) || at > now) return; o.remDone = true; fired++; const late = now - at > 5 * 6e4, ttl = remTitle(k, o);
    remNotify("🔔 " + ttl, (late ? "Lembrete atrasado (" + remFmt(o.rem) + ")" : "Lembrete") + " · " + (k === "n" ? "Página do Notebook" : "Card do quadro"), { k, id: o.id });
    toast("🔔 " + ttl, "Abrir", () => remOpen(k, o.id)); });
  if (fired) { save(); haptic(20); }
}
setInterval(remCheck, 20000); document.addEventListener("visibilitychange", () => { if (!document.hidden) remCheck(); }); setTimeout(remCheck, 4000);
try { if (navigator.serviceWorker) navigator.serviceWorker.addEventListener("message", e => { const d = e.data && e.data.orbitaOpen; if (d && d.id) remOpen(d.k, d.id); }); } catch {}
function remSetVal(k, id, v) { const o = remObj(k, id); if (!o) return; if (v) { o.rem = v; o.remDone = new Date(v) <= Date.now() ? true : false; remPerm(); } else { delete o.rem; delete o.remDone; } save(); remRefresh(k, id); if (v) toast("🔔 Lembrete: " + remFmt(v)); }
function remRefresh(k, id) { if (k === "t" && ui.overlay === "drawer") renderDrawer(); const pp = $("#rempop"); if (pp) { pp.innerHTML = remPanel(k, id, true); } if (k === "n" && ui.view === "notas") { const m = $(".nb-rembtn"); if (m) m.outerHTML = nbRemBtn(remObj(k, id)); } }
function remPanel(k, id, inPop) {
  const o = remObj(k, id); if (!o) return ""; const on = o.rem && !o.remDone, due = k === "t" && o.due;
  const q = [["15", "+15 min"], ["60", "+1 h"], ["h18", "Hoje 18:00"], ["m9", "Amanhã 9:00"], ["seg", "Segunda 9:00"]].concat(due ? [["due", "No prazo"]] : []);
  return `${inPop ? `<div class="rem-ph"><b>🔔 Lembrete</b><button type="button" class="icon-btn" data-act="remPopClose" aria-label="Fechar">${ic("x")}</button></div>` : ""}<div class="rem-panel${on ? " on" : ""}">${inPop ? "" : `<span class="lbl">🔔 Lembrete</span>`}
    ${o.rem ? `<div class="rem-cur${o.remDone ? " done" : ""}"><span>${o.remDone ? "✓ Avisado" : "⏰"} ${esc(remFmt(o.rem))}</span><button type="button" class="btn sm ghost" data-act="remClear" data-k="${k}" data-id="${id}" title="Tirar o lembrete">✕ Tirar</button></div>` : ""}
    <div class="rem-q">${q.map(([v, l]) => `<button type="button" class="chip" data-act="remQuick" data-k="${k}" data-id="${id}" data-v="${v}">${l}</button>`).join("")}</div>
    <label class="rem-dt"><span>Ou escolha dia e hora</span><input type="datetime-local" class="inp" data-in="remSet" data-k="${k}" data-id="${id}" value="${o.rem && !o.remDone ? esc(o.rem) : ""}"></label>
    ${o.rem ? `<div class="rem-cal"><span class="meta">Para avisar mesmo com o app fechado:</span><button type="button" class="btn sm" data-act="remIcs" data-k="${k}" data-id="${id}">📅 Calendário do celular</button><button type="button" class="btn sm" data-act="remGcal" data-k="${k}" data-id="${id}">Google Agenda</button></div>` : ""}</div>`;
}
const nbRemBtn = n => n ? `<button type="button" class="btn sm ghost nb-rembtn${n.rem && !n.remDone ? " on" : ""}" data-act="remPop" data-k="n" data-id="${n.id}" title="Lembrete desta página">🔔 ${n.rem && !n.remDone ? esc(remFmt(n.rem)) : "Lembrete"}</button>` : "";
function remIcs(k, o) {
  const a = new Date(o.rem), z = new Date(+a + 15 * 6e4), f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), e = x => String(x).replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
  const desc = k === "n" ? "Página do Notebook (Órbita Kanban): " + nbTitle(o) : blockText(o);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Orbita Kanban//PT-BR", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:rem-" + o.id + "-" + +a + "@orbita-kanban", "DTSTAMP:" + f(new Date()), "DTSTART:" + f(a), "DTEND:" + f(z), "SUMMARY:" + e("🔔 " + remTitle(k, o)), "DESCRIPTION:" + e(desc), "TRANSP:TRANSPARENT", "BEGIN:VALARM", "TRIGGER:PT0M", "ACTION:DISPLAY", "DESCRIPTION:" + e(remTitle(k, o)), "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
function remPopOpen(k, id, anchor) {
  remPopClose(); const p = document.createElement("div"); p.id = "rempop"; p.className = "rempop"; p.setAttribute("role", "dialog"); p.innerHTML = remPanel(k, id, true); document.body.appendChild(p);
  const r = anchor.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.max(8, Math.min(r.bottom + 6, innerHeight - p.offsetHeight - 8)) + "px";
}
function remPopClose() { const p = $("#rempop"); if (p) p.remove(); }
document.addEventListener("pointerdown", e => { const p = $("#rempop"); if (p && !p.contains(e.target) && !e.target.closest('[data-act="remPop"]')) remPopClose(); }, true);
ins.remSet = el => { if (el.value) remSetVal(el.dataset.k, el.dataset.id, el.value); };
Object.assign(acts, {
  remPop: el => { if ($("#rempop")) return remPopClose(); remPopOpen(el.dataset.k, el.dataset.id, el); },
  remPopClose: () => remPopClose(),
  remClear: el => remSetVal(el.dataset.k, el.dataset.id, ""),
  remQuick: el => { const v = el.dataset.v, d = new Date(); let t;
    if (/^\d+$/.test(v)) t = new Date(Date.now() + +v * 6e4);
    else if (v === "h18") { t = new Date(d); t.setHours(18, 0, 0, 0); if (t <= d) t.setDate(t.getDate() + 1); }
    else if (v === "m9") { t = new Date(d); t.setDate(t.getDate() + 1); t.setHours(9, 0, 0, 0); }
    else if (v === "seg") { t = new Date(d); t.setDate(t.getDate() + ((8 - t.getDay()) % 7 || 7)); t.setHours(9, 0, 0, 0); }
    else if (v === "due") { const o = remObj(el.dataset.k, el.dataset.id); t = new Date(o.due.length > 10 ? o.due : o.due + "T09:00"); }
    if (t && !isNaN(t)) remSetVal(el.dataset.k, el.dataset.id, remLocal(t)); },
  remIcs: async el => { const k = el.dataset.k, o = remObj(k, el.dataset.id); if (!o || !o.rem) return; const txt = remIcs(k, o), name = "lembrete-" + (o.ticket || o.id) + ".ics";
    try { const f = new File([txt], name, { type: "text/calendar" }); if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia("(pointer: coarse)").matches) { await navigator.share({ files: [f], title: remTitle(k, o) }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
    try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "text/calendar;charset=utf-8" })); a.download = name; document.body.append(a); a.click(); a.remove(); toast("Arquivo do calendário baixado: abra para adicionar o lembrete"); } catch { toast("Não foi possível gerar o arquivo"); } },
  remGcal: el => { const k = el.dataset.k, o = remObj(k, el.dataset.id); if (!o || !o.rem) return; const a = new Date(o.rem), z = new Date(+a + 15 * 6e4), f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    window.open("https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent("🔔 " + remTitle(k, o)) + "&dates=" + f(a) + "/" + f(z) + "&details=" + encodeURIComponent(k === "n" ? "Página do Notebook: " + nbTitle(o) : blockText(o)), "_blank", "noopener"); }
});

/* ===== Ctrl+K: filtros por palavra, lembretes, criar lembrete e ações rápidas no card ===== */
const PAL_DAY = { hoje: 0, amanha: 1 };
function palFilter(k) {
  const now = new Date(), sod0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), live = state.tasks.filter(t => !t.archived), dd = t => t.due ? new Date(t.due.length > 10 ? t.due : t.due + "T23:59") : null;
  const F = [
    [/^(atrasad[ao]s?|vencid[ao]s?)$/, "Atrasadas", t => !isDone(t) && dd(t) && dd(t) < now],
    [/^(hoje|pra hoje|para hoje)$/, "Para hoje", t => !isDone(t) && dd(t) && dkey(dd(t)) === dkey(now)],
    [/^amanha$/, "Para amanhã", t => !isDone(t) && dd(t) && dkey(dd(t)) === dkey(new Date(+sod0 + 864e5))],
    [/^(semana|esta semana|7 dias)$/, "Próximos 7 dias", t => !isDone(t) && dd(t) && dd(t) >= sod0 && dd(t) < new Date(+sod0 + 8 * 864e5)],
    [/^sem prazo$/, "Sem prazo", t => !isDone(t) && !t.due],
    [/^(concluid[ao]s?|feit[ao]s?)$/, "Concluídas", t => isDone(t)],
    [/^(criticas?|urgentes?)$/, "Prioridade crítica", t => !isDone(t) && t.priority === 0],
    [/^(com lembrete|lembretes?)$/, null, null]
  ];
  for (const [re, lab, fn] of F) if (re.test(k)) return lab ? { lab, list: live.filter(fn) } : { rem: true };
  const st = (state.statuses || []).find(x => norm(x.name) === k || (k.length > 3 && norm(x.name).startsWith(k)));
  if (st) return { lab: "Status: " + st.name, list: live.filter(t => t.status === st.id) };
  const c = cols(board().id).find(x => norm(x.name) === k);
  if (c) return { lab: "Coluna: " + c.name, list: live.filter(t => t.col === c.id) };
  return null;
}
function palRemParse(q) {
  const m = q.match(/^\s*(lembrar|lembrete|me lembre|lembre)\s+(?:de\s+)?(.+)$/i); if (!m) return null; let rest = m[2].trim(), at = null; const now = new Date();
  let r;
  if ((r = rest.match(/^(?:em\s+)?(\d+)\s*(min|minutos?|m|h|horas?)\b\s*(.*)$/i))) { at = new Date(Date.now() + +r[1] * (/^h/i.test(r[2]) ? 36e5 : 6e4)); rest = r[3]; }
  else if ((r = rest.match(/^(hoje|amanh[ãa])\s*(?:às|as|a)?\s*(\d{1,2})(?:[:h](\d{2}))?\s*h?\b\s*(.*)$/i))) { at = new Date(now); if (/^amanh/i.test(r[1])) at.setDate(at.getDate() + 1); at.setHours(+r[2], +(r[3] || 0), 0, 0); rest = r[4]; }
  else if ((r = rest.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\s*(?:às|as)?\s*(\d{1,2})?(?:[:h](\d{2}))?\s*h?\b\s*(.*)$/i))) { at = new Date(r[3] ? (r[3].length === 2 ? 2000 + +r[3] : +r[3]) : now.getFullYear(), +r[2] - 1, +r[1], r[4] ? +r[4] : 9, +(r[5] || 0)); rest = r[6]; }
  rest = rest.replace(/^(de|para|que)\s+/i, "").trim();
  return at && !isNaN(at) && rest ? { at, title: rest } : (rest || at ? { at, title: rest, incomplete: true } : null);
}
function palAlt(e) {
  const it = ui.pal && ui.pal.items[ui.pal.i]; if (!it || !it.t) return false; const t = it.t;
  if (e.altKey) { closeLayer(); const was = isDone(t); const dc = cols(boardOf(t)).find(c => c.done) || cols(boardOf(t)).slice(-1)[0], first = cols(boardOf(t))[0]; if (!was && dc) setCol(t, dc.id); else if (was && first) setCol(t, first.id); t.updated = Date.now(); save(); render(); toast(was ? "Tarefa reaberta" : "Tarefa concluída ✓", "Abrir", () => openTask(t.id)); return true; }
  if (e.shiftKey) { closeLayer(); const ns = nbNotesOf(t.id); if (ns.length) nbShow(ns[0].id); else { nbNew("", { title: t.title, body: "", task: t.id }); toast("Página criada e ligada ao card"); } return true; }
  return false;
}
{ const _pi = palItems; palItems = function (q) {
  const out = _pi(q), k = norm(q.trim()), extra = [];
  const rp = palRemParse(q);
  if (rp) { if (rp.incomplete) extra.push({ sec: "Lembrete", c: { n: "Lembrar: “" + (rp.title || "…") + "”", e: "🔔", d: "Diga quando: lembrar 15min …, lembrar amanhã 9h …, lembrar 31/12 14h …", keep: q } });
    else extra.push({ sec: "Lembrete", c: { n: "Criar lembrete: " + rp.title, e: "🔔", d: remFmt(remLocal(rp.at)) + " · vira um card com lembrete", run: () => { const t = addTask(null, { title: rp.title }); t.rem = remLocal(rp.at); t.remDone = false; save(); remPerm(); render(); toast("🔔 Lembrete " + remFmt(t.rem) + ": " + rp.title, "Abrir", () => openTask(t.id)); } } }); }
  const f = k && !/^[>\/#?]/.test(q.trim()) ? palFilter(k) : null;
  if (f && f.rem) { const up = remUpcoming(); (up.length ? up.slice(0, 12) : []).forEach(({ k: kk, o }) => extra.push({ sec: "Próximos lembretes", c: { n: remTitle(kk, o), e: "🔔", d: remFmt(o.rem) + " · " + (kk === "n" ? "Página" : "Card"), run: () => remOpen(kk, o.id) } })); if (!up.length) extra.push({ sec: "Próximos lembretes", c: { n: "Nenhum lembrete marcado", e: "🔕", d: "Abra um card ou página e toque em 🔔 Lembrete, ou digite: lembrar amanhã 9h …", keep: "lembrar " } }); }
  else if (f) { const shown = new Set(out.filter(x => x.t).map(x => x.t.id)); f.list.sort((a, b) => score(b) - score(a)).slice(0, 15).forEach(t => { if (!shown.has(t.id)) extra.push({ sec: f.lab + " (" + f.list.length + ")", t }); }); if (!f.list.length) extra.push({ sec: f.lab, c: { n: "Nada aqui 🎉", e: "✓", d: "Nenhuma tarefa nesse filtro", keep: q } }); }
  if (!k) { const up = remUpcoming().slice(0, 3); up.forEach(({ k: kk, o }) => extra.push({ sec: "Próximos lembretes", c: { n: remTitle(kk, o), e: "🔔", d: remFmt(o.rem), run: () => remOpen(kk, o.id) } })); }
  return extra.length ? (k ? extra.concat(out) : out.slice(0, out.findIndex(x => x.sec !== "Recentes") < 0 ? out.length : out.findIndex(x => x.sec !== "Recentes")).concat(extra, out.filter(x => x.sec !== "Recentes"))) : out;
}; }
{ const _rp = renderPal; renderPal = function () { _rp.apply(this, arguments); const f = $(".pal-foot"), it = ui.pal && ui.pal.items[ui.pal.i]; if (!f) return; let h = $(".pal-acts", f); if (it && it.t) { const lk = nbNotesOf(it.t.id).length; const html = `<span class="pal-acts"><kbd>Alt</kbd>+<kbd>↩</kbd> ${isDone(it.t) ? "reabrir" : "concluir"} · <kbd>Shift</kbd>+<kbd>↩</kbd> ${lk ? "abrir página ligada" : "criar página ligada"}</span>`; if (h) h.outerHTML = html; else f.insertAdjacentHTML("afterbegin", html); } else if (h) h.remove(); }; }

/* ===== Desempenho: automático (leve em aparelhos simples), máximo leve ou máxima qualidade ===== */
function perfMode() { const p = state.settings.perf || "auto"; if (p !== "auto") return p; const n = navigator.hardwareConcurrency || 4, m = navigator.deviceMemory || 4, coarse = matchMedia("(pointer: coarse)").matches; return (n <= 4 || m <= 4 || (coarse && innerWidth < 900)) ? "lite" : "full"; }
function applyPerf() { document.documentElement.dataset.perf = perfMode(); }
{ const _as2 = applySettings; applySettings = function () { const r = _as2.apply(this, arguments); applyPerf(); return r; }; }
try { applyPerf(); } catch {}

/* ===== Sincronizar tudo (antes de atualizar o app, no puxar para baixo e nas Configurações) ===== */
const withTimeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("tempo")), ms))]);
async function syncAll(opts = {}) {
  const res = { file: null, gist: null }, say = m => { if (!opts.quiet) toast(m); };
  const st = opts.onStep || (() => {}); st("local", "run");
  try { persistFlush(); await persistir(); } catch {} st("local", "ok");
  st("file", typeof handle !== "undefined" && handle ? "run" : "skip");
  if (typeof handle !== "undefined" && handle) { say("Sincronizando o arquivo de dados…"); try { await withTimeout(gravarArquivo(), 10000); res.file = true; st("file", "ok"); } catch { res.file = false; st("file", "err"); } }
  st("gist", GIST.cfg && navigator.onLine !== false ? "run" : "skip");
  if (GIST.cfg && navigator.onLine !== false) { say("Sincronizando com o GitHub…"); setSync("busy"); try { await withTimeout(gistSync(), 15000); setSync("cloud"); res.gist = true; st("gist", "ok"); } catch (e) { setSync("err"); res.gist = false; st("gist", "err"); try { gistErr(e); } catch {} } }
  try { remCheck(); } catch {} try { refresh(); } catch {}
  return res;
}
function syncMsg(r) { const p = []; if (r.gist === true) p.push("GitHub ✓"); if (r.gist === false) p.push("GitHub ✗ (sem conexão ou token)"); if (r.file === true) p.push("arquivo ✓"); if (r.file === false) p.push("arquivo ✗"); return "Tudo salvo neste aparelho" + (p.length ? " · " + p.join(" · ") : ""); }
{ const _au = acts.appUpdate; acts.appUpdateRaw = _au; acts.appUpdate = async function (el) { return acts.updNow(); }; }
Object.assign(acts, {
  syncAllNow: async el => { if (el && el.classList) el.classList.add("busy"); const r = await syncAll(); if (el && el.classList) el.classList.remove("busy"); try { await updCheck(true); } catch {} toast(syncMsg(r)); },
  syncAndUpdate: el => { closeLayer(); acts.appUpdate($("#btn-upd")); }
});
/* ao voltar para o app (trocar de aba/abrir o celular), sincroniza em silêncio */
document.addEventListener("visibilitychange", () => { if (!document.hidden && GIST.cfg && Date.now() - (syncAll.last || 0) > 60000) { syncAll.last = Date.now(); syncAll({ quiet: true }).catch(() => {}); } });

/* ===== Arrastar páginas no celular (segurar ~0,4 s e arrastar) e aviso quando a ordem não é Manual ===== */
(function () {
  let s = null, ghost = null, block = false;
  const clr = () => $$(".dropt, .dropb, .dropa, .dropc").forEach(x => x.classList.remove("dropt", "dropb", "dropa", "dropc"));
  const begin = () => {
    s.on = true; window.__pgDrag = true; haptic(15); s.it.classList.add("dragging"); const r = s.it.getBoundingClientRect();
    ghost = s.it.cloneNode(true); ghost.classList.add("pg-ghost"); ghost.removeAttribute("id"); Object.assign(ghost.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", zIndex: 9700, pointerEvents: "none", margin: 0 }); document.body.appendChild(ghost);
    s.ox = s.x - r.left; s.oy = s.y - r.top; const nv = $(".nb-nav"); if (nv) nv.classList.add("dragging");
    if (!nbHier() && nbBook(NB.nb) && NB.sec) toast("Para mudar a ordem arrastando, deixe as páginas em ⇅ Manual. Dá para soltar numa seção para mover.", "Usar Manual", () => { state.settings.nbSort = "manual"; save(); render(); });
  };
  const end = ok => {
    if (!s) return; clearTimeout(s.t); const w = s; s = null; if (!w.on) return;
    if (ghost) ghost.remove(); ghost = null; clr(); w.it.classList.remove("dragging"); const nv = $(".nb-nav"); if (nv) nv.classList.remove("dragging"); clearInterval(w.sc);
    block = true; setTimeout(() => { block = false; window.__pgDrag = false; }, 80);
    if (!ok || !w.tg) return; if (w.tg.pg) return nbPgDrop(w.id, w.tg.pg, w.tg.pos);
    const d = w.tg.d, n = nbGet(w.id); if (!n) return; if (d.trash) nbTrashNote(n); else if (d.fav) { n.fav = true; save(); render(); toast("Página nos favoritos ★"); } else nbMoveTo(w.id, d.nb, d.sec, false);
  };
  document.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" || s) return; const it = e.target.closest && e.target.closest("#nb-items .nb-item"); if (!it || it.getAttribute("draggable") !== "true" || e.target.closest(".nb-hov")) return; s = { it, id: it.dataset.id, x: e.clientX, y: e.clientY, pid: e.pointerId, on: false }; s.t = setTimeout(() => { if (s && !s.on) begin(); }, 420); }, true);
  document.addEventListener("pointermove", e => { if (!s || e.pointerId !== s.pid) return;
    if (!s.on) { if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) { clearTimeout(s.t); s = null; } return; }
    e.preventDefault(); s.lx = e.clientX; s.ly = e.clientY; ghost.style.left = (e.clientX - s.ox) + "px"; ghost.style.top = (e.clientY - s.oy) + "px"; clr(); s.tg = null;
    const L = $("#nb-items"); if (L) { const r = L.getBoundingClientRect(); clearInterval(s.sc); const v = e.clientY < r.top + 50 ? -12 : e.clientY > r.bottom - 50 ? 12 : 0; if (v) s.sc = setInterval(() => { L.scrollTop += v; }, 16); }
    const el = document.elementFromPoint(e.clientX, e.clientY); if (!el) return;
    const it = nbHier() && el.closest(".nb-item.pg");
    if (it && it.dataset.id !== s.id) { const c = nbPgCtx(s.id); if (!(c && c.a.slice(c.i, c.e).some(x => x.id === it.dataset.id))) { const r = it.getBoundingClientRect(), lv = +(getComputedStyle(it).getPropertyValue("--lv") || 0), pos = e.clientX > r.right - Math.min(70, r.width * .22) ? "c" : e.clientY < r.top + r.height / 2 ? "b" : "a"; it.classList.add("drop" + pos); s.tg = { pg: it.dataset.id, pos }; } return; }
    const t = el.closest(".nb-tab[data-act='nbSec'], .nb-row[data-act='nbBook'], .nb-row.sub[data-act='nbSec'], .nb-chip[data-act='nbSec'], .nb-bk[data-act='nbBook']");
    if (t) { const d = t.classList.contains("nb-bk") ? (nbBook(t.dataset.id) ? { nb: t.dataset.id, sec: "" } : t.dataset.id === "trash" ? { trash: 1 } : t.dataset.id === "fav" ? { fav: 1 } : null) : nbDropTarget(t); if (d) { t.classList.add("dropt"); s.tg = { d }; } }
  }, { passive: false });
  document.addEventListener("pointerup", e => { if (s && e.pointerId === s.pid) end(true); }, true);
  document.addEventListener("pointercancel", e => { if (s && e.pointerId === s.pid) end(false); }, true);
  document.addEventListener("touchmove", e => { if (s && s.on) e.preventDefault(); }, { passive: false });
  document.addEventListener("contextmenu", e => { if (s) e.preventDefault(); }, true);
  document.addEventListener("click", e => { if (block) { e.preventDefault(); e.stopPropagation(); } }, true);
  /* no computador: arrastar uma página com a ordem diferente de Manual explica o porquê */
  document.addEventListener("dragstart", e => { const it = e.target.closest && e.target.closest("#nb-items .nb-item"); if (!it) return;
    if (nbHier()) { if (!sessionStorage.getItem("orbita_dica_arrastar")) { sessionStorage.setItem("orbita_dica_arrastar", "1"); toast("Solte acima ou abaixo de outra página para mudar a ordem. Segure Shift ao soltar para virar subpágina."); } return; }
    if (nbBook(NB.nb) && !NB.sec && !NB.q.trim() && !NB.tag) return toast("Para mudar a ordem, abra uma seção (uma aba). Em “Todas” as páginas de várias seções aparecem juntas. Soltar numa seção ou caderno move a página.");
    if (!nbHier() && nbBook(NB.nb) && NB.sec && !NB.q.trim() && !NB.tag) toast("Para mudar a ordem arrastando, deixe as páginas em ⇅ Manual. Soltar numa seção ou caderno continua movendo a página.", "Usar Manual", () => { state.settings.nbSort = "manual"; save(); render(); }); });
})();

/* ===== Card aberto no centro, estilo Spotlight (vidro, luz e fundo desfocado) ===== */
const dCenter = () => (state.settings.dMode || "center") === "center";
function applyDMode() { document.documentElement.dataset.dmode = dCenter() ? "center" : "side"; }
{ const _as3 = applySettings; applySettings = function () { const r = _as3.apply(this, arguments); applyDMode(); return r; }; }
try { applyDMode(); } catch {}
let SP = null;
{ const _rd = renderDrawer; renderDrawer = function () { const r = _rd.apply(this, arguments); const d = $("#layer .drawer"); if (d) { d.classList.add("d-task"); if (dCenter()) d.classList.remove("enter");
  if (SP && Date.now() < SP.until && d !== SP.el) { const el = Date.now() - SP.t0; Object.entries(SP.vars).forEach(([k, v]) => d.style.setProperty(k, v)); d.style.animationDelay = -el + "ms"; d.classList.add("sp-in"); SP.el = d; } } return r; }; }
{ const _ot2 = openTask; openTask = function (id) {
  const fresh = ui.overlay !== "drawer", src = fresh && $(`.card[data-id="${id}"] .face, .lst-row[data-id="${id}"], [data-id="${id}"].ag-t, .card[data-id="${id}"]`);
  const sr = src ? src.getBoundingClientRect() : null; const r = _ot2.apply(this, arguments);
  if (fresh && dCenter() && !matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.calm !== "on") {
    const d = $("#layer .drawer"), sc = $("#layer .scrim");
    if (d) { const dr = d.getBoundingClientRect(); if (sr && sr.width) { d.style.setProperty("--fx", (sr.left + sr.width / 2 - (dr.left + dr.width / 2)) + "px"); d.style.setProperty("--fy", (sr.top + sr.height / 2 - (dr.top + dr.height / 2)) + "px"); d.style.setProperty("--fs", Math.max(.18, Math.min(.9, sr.width / dr.width)).toFixed(3)); }
      d.classList.remove("enter"); void d.offsetWidth; d.classList.add("sp-in"); if (sc) sc.classList.add("sp-in"); SP = { t0: Date.now(), until: Date.now() + 620, el: d, vars: { "--fx": d.style.getPropertyValue("--fx"), "--fy": d.style.getPropertyValue("--fy"), "--fs": d.style.getPropertyValue("--fs") } };
      setTimeout(() => { $$("#layer .sp-in").forEach(x => { x.classList.remove("sp-in"); x.style.animationDelay = ""; }); SP = null; }, 760); }
  }
  return r; }; }
{ const _cl = closeLayer; closeLayer = function () {
  const d = $("#layer .drawer.d-task"), sc = $("#layer .scrim");
  if (d && dCenter() && !matchMedia("(prefers-reduced-motion: reduce)").matches && document.documentElement.dataset.calm !== "on") {
    try { const id = ui.drawer, dr = d.getBoundingClientRect(), g = document.createElement("div"); g.className = "sp-out"; g.setAttribute("aria-hidden", "true"); const cd = d.cloneNode(true), cs = sc ? sc.cloneNode(false) : null; cd.removeAttribute("role"); cd.classList.remove("sp-in"); cd.querySelectorAll("[id]").forEach(x => x.removeAttribute("id")); if (cs) { cs.classList.remove("sp-in"); g.appendChild(cs); } g.appendChild(cd);
      const src = id && $(`.card[data-id="${id}"] .face, .lst-row[data-id="${id}"], .card[data-id="${id}"]`), sr = src && src.getBoundingClientRect(), vis = sr && sr.width && sr.bottom > 0 && sr.top < innerHeight && sr.right > 0 && sr.left < innerWidth;
      if (vis) { cd.style.setProperty("--fx", (sr.left + sr.width / 2 - (dr.left + dr.width / 2)) + "px"); cd.style.setProperty("--fy", (sr.top + sr.height / 2 - (dr.top + dr.height / 2)) + "px"); cd.style.setProperty("--fs", Math.max(.18, Math.min(.9, sr.width / dr.width)).toFixed(3)); g.classList.add("to-card"); src.closest(".card, .lst-row") && src.closest(".card, .lst-row").classList.add("sp-land"); setTimeout(() => { const c = $(`.sp-land`); if (c) c.classList.remove("sp-land"); }, 900); }
      document.body.appendChild(g); setTimeout(() => g.remove(), vis ? 460 : 300); } catch {}
  }
  return _cl.apply(this, arguments); }; }
/* atalhos que guardavam a função antiga: passam a usar as versões novas */
acts.close = function () { return closeLayer.apply(this, arguments); };
acts.palette = function () { return openPalette.apply(this, arguments); };
/* transição ao trocar de tela (usada pelo tema Fichário Vivo) */
{ let lv = null; const _rv2 = renderView; renderView = function () { const ch = lv !== null && lv !== ui.view; lv = ui.view; const r = _rv2.apply(this, arguments); if (ch && /^fichariovivo/.test(state.settings.skin)) { const v = $("#view"); if (v) { v.classList.remove("fv-in"); void v.offsetWidth; v.classList.add("fv-in"); clearTimeout(v._fv); v._fv = setTimeout(() => v.classList.remove("fv-in"), 700); } } return r; }; }

/* ===================== Tabelas no Notebook (estilo OneNote/Obsidian) ===================== */
function nbTblIns(r, c) {
  const ve = $("#nb-ve"); if (!ve || !ve.isContentEditable) return; nbVeRestore();
  const h = `<table data-nbnew="1" class="nb-vt"><tbody><tr>${Array.from({ length: c }, (_, j) => `<th>Coluna ${j + 1}</th>`).join("")}</tr>${Array.from({ length: Math.max(1, r - 1) }, () => `<tr>${"<td><br></td>".repeat(c)}</tr>`).join("")}</tbody></table><p><br></p>`;
  try { document.execCommand("insertHTML", false, h); } catch {} try { nbVeNew(ve); } catch {} nbVeInput(); nbTblBar();
}
function nbTblPick(anchor) {
  const old = $("#tblpick"); if (old) { old.remove(); return; }
  const p = document.createElement("div"); p.id = "tblpick"; p.className = "tblpick"; p.setAttribute("role", "dialog");
  p.innerHTML = `<div class="tp-h"><b>Inserir tabela</b><span id="tp-n">3 × 3</span></div><div class="tp-g">${Array.from({ length: 64 }, (_, i) => `<i data-r="${(i / 8 | 0) + 1}" data-c="${i % 8 + 1}"></i>`).join("")}</div><small>Passe o mouse e clique no tamanho. A 1ª linha vira o cabeçalho; <b>Tab</b> na última célula cria outra linha.</small>`;
  document.body.appendChild(p); const r = anchor.getBoundingClientRect(); p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, innerHeight - p.offsetHeight - 8) + "px";
  const mark = (R, C) => { $$("i", p).forEach(x => x.classList.toggle("on", +x.dataset.r <= R && +x.dataset.c <= C)); $("#tp-n").textContent = R + " × " + C; }; mark(3, 3);
  p.addEventListener("pointerover", e => { const x = e.target.closest("i"); if (x) mark(+x.dataset.r, +x.dataset.c); });
  p.addEventListener("pointerdown", e => e.preventDefault());
  p.addEventListener("click", e => { const x = e.target.closest("i"); if (!x) return; p.remove(); nbTblIns(+x.dataset.r, +x.dataset.c); });
  setTimeout(() => document.addEventListener("pointerdown", function f(e) { if (!p.contains(e.target)) { p.remove(); document.removeEventListener("pointerdown", f, true); } }, true), 0);
}
{ const _v = acts.nbV; acts.nbV = function (el) { if (el && el.dataset && el.dataset.v === "table" && el.closest && el.closest(".nb-rib, .nb-tb, .nb-rg")) return nbTblPick(el); return _v.apply(this, arguments); }; }
/* barra flutuante da tabela */
const tblCell = () => { const s = getSelection(); if (!s || !s.rangeCount) return null; let n = s.focusNode; if (n && n.nodeType === 3) n = n.parentNode; const c = n && n.closest && n.closest("#nb-ve td, #nb-ve th"); return c && c.closest("#nb-ve").isContentEditable ? c : null; };
function nbTblBar() {
  let b = $("#tblbar"); const c = tblCell();
  if (!c) { if (b) b.remove(); return; }
  const t = c.closest("table");
  if (!b) { b = document.createElement("div"); b.id = "tblbar"; b.className = "tblbar"; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", "Tabela");
    const B = (v, l, ti) => `<button type="button" data-tb="${v}" title="${ti}" aria-label="${ti}">${l}</button>`;
    b.innerHTML = `<span class="tb-l">▦</span>${B("rowA", "⤒ Linha", "Inserir linha acima")}${B("rowB", "⤓ Linha", "Inserir linha abaixo")}${B("colL", "⇤ Coluna", "Inserir coluna à esquerda")}${B("colR", "⇥ Coluna", "Inserir coluna à direita")}<i></i>${B("delRow", "✕ Linha", "Excluir linha")}${B("delCol", "✕ Coluna", "Excluir coluna")}<i></i>${B("al-left", "⯇", "Alinhar coluna à esquerda")}${B("al-center", "≡", "Centralizar coluna")}${B("al-right", "⯈", "Alinhar coluna à direita")}<i></i>${B("sort", "A→Z", "Ordenar pela coluna (de novo inverte)")}${B("head", "▔ Cabeçalho", "Ligar/desligar linha de cabeçalho")}<i></i>${B("delTbl", "🗑", "Excluir tabela")}`;
    b.addEventListener("pointerdown", e => e.preventDefault());
    b.addEventListener("click", e => { const x = e.target.closest("[data-tb]"); if (x) nbTblDo(x.dataset.tb); });
    document.body.appendChild(b); }
  const r = t.getBoundingClientRect(), top = r.top - b.offsetHeight - 8;
  b.style.left = Math.max(8, Math.min(r.left, innerWidth - b.offsetWidth - 8)) + "px"; b.style.top = (top < 60 ? Math.min(r.bottom + 8, innerHeight - b.offsetHeight - 8) : top) + "px";
}
function nbTblDo(k) {
  const c = tblCell(); if (!c) return; const t = c.closest("table"), tr = c.closest("tr"), rows = [...t.querySelectorAll("tr")], ci = [...tr.children].indexOf(c), n = tr.children.length;
  const caret = el => { if (!el) return; const r = document.createRange(), s = getSelection(); r.selectNodeContents(el); r.collapse(true); s.removeAllRanges(); s.addRange(r); };
  const newRow = () => { const nr = document.createElement("tr"); nr.innerHTML = [...tr.children].map(x => `<td${x.style.textAlign ? ` style="text-align:${x.style.textAlign}"` : ""}><br></td>`).join(""); return nr; };
  if (k === "rowA") { if (tr === rows[0] && c.tagName === "TH") { const nr = newRow(); tr.after(nr); caret(nr.children[ci]); } else { const nr = newRow(); tr.before(nr); caret(nr.children[ci]); } }
  else if (k === "rowB") { const nr = newRow(); tr.after(nr); caret(nr.children[ci]); }
  else if (k === "colL" || k === "colR") { rows.forEach((r, i) => { const ref = r.children[ci], cel = document.createElement(ref && ref.tagName === "TH" ? "th" : "td"); cel.innerHTML = ref && ref.tagName === "TH" ? "Coluna" : "<br>"; if (ref) (k === "colL" ? ref.before(cel) : ref.after(cel)); else r.appendChild(cel); }); caret(tr.children[k === "colL" ? ci : ci + 1]); }
  else if (k === "delRow") { if (rows.length <= 1) return nbTblDo("delTbl"); const nx = tr.nextElementSibling || tr.previousElementSibling; tr.remove(); caret(nx && nx.children[Math.min(ci, nx.children.length - 1)]); }
  else if (k === "delCol") { if (n <= 1) return nbTblDo("delTbl"); rows.forEach(r => { if (r.children[ci]) r.children[ci].remove(); }); caret(tr.children[Math.min(ci, tr.children.length - 1)]); }
  else if (k.startsWith("al-")) { const a = k.slice(3); rows.forEach(r => { const x = r.children[ci]; if (x) x.style.textAlign = a === "left" ? "" : a; }); }
  else if (k === "sort") { const head = rows[0].querySelector("th") ? rows[0] : null, body = rows.filter(r => r !== head), dir = t.dataset.sortc === String(ci) && t.dataset.sortd === "1" ? -1 : 1; body.sort((a, b2) => dir * String((a.children[ci] || {}).textContent || "").localeCompare(String((b2.children[ci] || {}).textContent || ""), "pt-BR", { numeric: true, sensitivity: "base" })); const tb = body[0] && body[0].parentNode; body.forEach(r => tb.appendChild(r)); t.dataset.sortc = ci; t.dataset.sortd = dir === 1 ? "1" : "0"; toast(dir === 1 ? "Ordenado de A → Z" : "Ordenado de Z → A"); }
  else if (k === "head") { const f = rows[0], isH = !!f.querySelector("th"); [...f.children].forEach(x => { const y = document.createElement(isH ? "td" : "th"); y.innerHTML = x.innerHTML; if (x.style.textAlign) y.style.textAlign = x.style.textAlign; x.replaceWith(y); }); toast(isH ? "Sem cabeçalho (no Markdown a 1ª linha continua sendo o cabeçalho)" : "1ª linha virou cabeçalho"); }
  else if (k === "delTbl") { const p = document.createElement("p"); p.innerHTML = "<br>"; t.replaceWith(p); caret(p); }
  nbVeInput(); setTimeout(nbTblBar, 0);
}
document.addEventListener("selectionchange", () => { clearTimeout(nbTblBar._t); nbTblBar._t = setTimeout(nbTblBar, 60); });
addEventListener("scroll", () => { if ($("#tblbar")) nbTblBar(); }, true);
addEventListener("resize", () => { if ($("#tblbar")) nbTblBar(); });

/* ===================== Exportar PDF (página, seção ou o que está na lista) ===================== */
function nbPdf(list, title) {
  list = list.filter(Boolean); if (!list.length) return toast("Nada para exportar");
  const pages = list.map(n => { let body = ""; try { body = nbMdVE(n.body || ""); } catch { body = "<pre>" + esc(n.body || "") + "</pre>"; }
    const t = n.task && task(n.task), tg = nbTagsOf(n);
    return `<article class="pg"><header><div class="crumb">${esc(nbWhere(n.nb, n.sec || ""))}</div><h1>${esc((n.icon ? n.icon + " " : "") + nbTitle(n))}</h1><div class="meta">Criada em ${new Date(n.created || Date.now()).toLocaleDateString("pt-BR")} · editada em ${new Date(n.updated || Date.now()).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}${tg.length ? " · " + tg.map(x => "#" + esc(x)).join(" ") : ""}${t ? " · 🔗 Card: " + esc((t.ticket ? "#" + t.ticket + " " : "") + t.title) : ""}</div></header><section class="bd">${body}</section></article>`; }).join("");
  const css = `@page{size:A4;margin:16mm 15mm 18mm}*{box-sizing:border-box}body{font:11pt/1.55 "Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;color:#1f2328;margin:0}
  .pg{break-after:page}.pg:last-child{break-after:auto}header{border-bottom:2px solid #7719aa;padding-bottom:8px;margin-bottom:14px}.crumb{font-size:8.5pt;color:#7719aa;font-weight:600;letter-spacing:.03em;text-transform:uppercase}h1{font-size:20pt;margin:4px 0 4px;line-height:1.2}.meta{font-size:8.5pt;color:#6e7781}
  .bd h1{font-size:16pt}.bd h2{font-size:14pt;margin:16px 0 6px}.bd h3{font-size:12pt;margin:14px 0 4px}.bd p{margin:0 0 8px}.bd ul,.bd ol{margin:0 0 8px;padding-left:22px}.bd li[data-ck]{list-style:none;position:relative}.bd li[data-ck]::before{content:"☐";position:absolute;left:-18px}.bd li[data-ck="1"]::before{content:"☑"}.bd li[data-ck="1"]{color:#6e7781;text-decoration:line-through}
  table{border-collapse:collapse;width:100%;margin:8px 0 12px;font-size:10pt;break-inside:auto}tr{break-inside:avoid}th,td{border:1px solid #c9ced6;padding:6px 8px;vertical-align:top;text-align:left}th{background:#f3eef9;font-weight:700}tr:nth-child(even) td{background:#fafafa}
  blockquote{margin:8px 0;padding:6px 12px;border-left:4px solid #c9b3e6;background:#faf7fd;color:#444}pre{background:#f6f8fa;border:1px solid #e1e4e8;border-radius:6px;padding:10px;font:9pt/1.45 Consolas,"JetBrains Mono",monospace;white-space:pre-wrap;break-inside:avoid}code{font:9.5pt Consolas,monospace;background:#f3f4f6;padding:1px 4px;border-radius:4px}
  img{max-width:100%;height:auto;break-inside:avoid}hr{border:0;border-top:1px solid #d0d7de;margin:14px 0}.nb-call{border:1px solid #e3d5f2;border-left:4px solid #7719aa;border-radius:6px;padding:8px 12px;margin:8px 0;background:#fbf8fe;break-inside:avoid}mark{background:#fff3a3}a{color:#0969da}
  .nb-tk{display:inline-block;border:1px solid #d0d7de;border-radius:999px;padding:0 6px;font-size:9pt}.nb-livebox{border:1px dashed #c9ced6;border-radius:6px;padding:6px 10px}[contenteditable]{outline:none}`;
  const doc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${pages}</body></html>`;
  const mob = matchMedia("(pointer: coarse)").matches;
  if (mob) { const w = window.open("", "_blank"); if (!w) return toast("Permita pop-ups para gerar o PDF"); w.document.open(); w.document.write(doc.replace("</body>", `<script>addEventListener("load",()=>setTimeout(()=>print(),350))<\/script></body>`)); w.document.close(); toast("Na tela de impressão, escolha “Salvar como PDF”"); return; }
  const f = document.createElement("iframe"); f.setAttribute("aria-hidden", "true"); Object.assign(f.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" }); document.body.appendChild(f);
  const d = f.contentDocument; d.open(); d.write(doc); d.close();
  const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch { toast("Não foi possível abrir a impressão"); } setTimeout(() => f.remove(), 60000); };
  const imgs = [...d.images]; Promise.all(imgs.map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; }))).then(() => setTimeout(go, 150));
  toast("Escolha “Salvar como PDF” na janela de impressão");
}
Object.assign(acts, {
  nbPdf: () => { const n = nbGet(NB.sel); if (!n) return toast("Abra uma página primeiro"); nbPdf([n], nbTitle(n)); },
  nbPdfList: () => { const L = nbList().filter(n => !n.trashed); const b = nbBook(NB.nb), sc = NB.sec && NB.sec !== "none" ? nbSecById(NB.sec) : null; nbPdf(L, sc ? sc.name : b ? b.name : "Notebook"); }
});

/* ===================== Aviso de nova versão: cartão animado com progresso ===================== */
const updFmt = v => { const m = String(v || "").match(/^(\d{4})(\d{2})(\d{2})\.(\d{2})(\d{2})$/); return m ? `${m[3]}/${m[2]} às ${m[4]}:${m[5]}` : String(v || "—"); };
updShow = function (v) {
  UPD.v = v; const b = $("#btn-upd"); if (b) b.classList.add("has-upd"); if ($("#upd-bar")) return;
  const el = document.createElement("div"); el.id = "upd-bar"; el.className = "upd-card"; el.setAttribute("role", "alertdialog"); el.setAttribute("aria-label", "Nova versão disponível");
  el.innerHTML = `<div class="uc-glow" aria-hidden="true"></div>
    <div class="uc-top"><div class="uc-ic" aria-hidden="true"><svg viewBox="0 0 64 64"><defs><linearGradient id="ucg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cf"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#f472b6"/></linearGradient></defs><circle class="uc-track" cx="32" cy="32" r="28" fill="none" stroke-width="3"/><circle class="uc-ring" cx="32" cy="32" r="28" fill="none" stroke="url(#ucg)" stroke-width="3" stroke-linecap="round" stroke-dasharray="120 56"/><g class="uc-rk"><path d="M32 12c7 5 10 13 9 22l-4 6h-10l-4-6c-1-9 2-17 9-22z" fill="#fff"/><circle cx="32" cy="27" r="4" fill="#7c5cff"/><path d="M23 34l-5 7 7-1M41 34l5 7-7-1" fill="#c7d2fe"/><path class="uc-fl" d="M28 41q4 10 8 0" fill="#fb923c"/></g></svg></div>
      <div class="uc-t"><b>Nova versão pronta ✨</b><small>Você está na versão de <b>${updFmt(APP_BUILD)}</b>; a nova é de <b>${updFmt(v)}</b>.</small></div>
      <button type="button" class="uc-x" data-act="updLater" data-h="4" aria-label="Fechar e lembrar depois">✕</button></div>
    <ul class="uc-list"><li>🛟 Seus cards, notas e configurações <b>não são apagados</b></li><li>☁️ Antes de atualizar, tudo é salvo e sincronizado</li><li>⚡ Leva só alguns segundos</li></ul>
    <div class="uc-steps" hidden><div class="uc-st" data-s="local"><i></i>Salvando neste aparelho</div><div class="uc-st" data-s="file"><i></i>Arquivo de dados</div><div class="uc-st" data-s="gist"><i></i>Sincronizando com o GitHub</div><div class="uc-st" data-s="dl"><i></i>Baixando a versão nova</div><div class="uc-pr"><div class="uc-bar"><span></span></div><div class="uc-pct" aria-live="polite"><b>0</b>%</div></div><div class="uc-now"></div></div>
    <div class="uc-act"><button type="button" class="uc-go" data-act="updNow"><span>Atualizar agora</span></button><div class="uc-later"><span>Lembrar em</span><button type="button" data-act="updLater" data-h="1">1 h</button><button type="button" data-act="updLater" data-h="4">4 h</button><button type="button" data-act="updLater" data-h="tm">amanhã</button></div></div>`;
  document.body.append(el); requestAnimationFrame(() => el.classList.add("in")); haptic(12);
  try { if (document.hidden && "Notification" in window && Notification.permission === "granted" && localStorage.getItem("orbita_upd_notified") !== v) { localStorage.setItem("orbita_upd_notified", v); new Notification("Órbita Kanban", { body: "Nova versão disponível. Abra o app para atualizar." }); } } catch {}
};
updHide = function () { const e = $("#upd-bar"); if (e) { e.classList.remove("in"); e.classList.add("out"); setTimeout(() => e.remove(), 320); } const b = $("#btn-upd"); if (b) b.classList.remove("has-upd"); };
Object.assign(acts, {
  updLater: el => { const h = el && el.dataset && el.dataset.h || "4"; let until; if (h === "tm") { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); until = +d; } else until = Date.now() + +h * 36e5;
    try { localStorage.setItem("orbita_upd_snooze", JSON.stringify({ v: UPD.v, until })); } catch {} const e = $("#upd-bar"); if (e) { e.classList.remove("in"); e.classList.add("out"); setTimeout(() => e.remove(), 320); }
    toast(h === "tm" ? "Vou lembrar amanhã cedo. O botão ↻ no topo continua marcado." : `Vou lembrar em ${h} h. O botão ↻ no topo continua marcado.`); },
  updNow: async () => { let e = $("#upd-bar"); if (!e) { updShow(UPD.v || ""); e = $("#upd-bar"); if (!e) return acts.appUpdateRaw($("#btn-upd")); if (!UPD.v) $(".uc-t small", e).innerHTML = "Salvando, sincronizando e recarregando o app na versão mais recente."; }
    if (e.classList.contains("busy")) return;
    e.classList.add("busy"); $(".uc-list", e).hidden = true; $(".uc-act", e).hidden = true; $(".uc-steps", e).hidden = false; $(".uc-t b", e).textContent = "Atualizando…"; $(".uc-x", e).hidden = true;
    /* porcentagem: cada etapa vale um pedaço; enquanto roda, o número avança suave até perto do fim da etapa */
    const W = { local: 10, file: 15, gist: 35, dl: 40 }, NM = { local: "Salvando neste aparelho", file: "Gravando no arquivo de dados", gist: "Sincronizando com o GitHub", dl: "Baixando a versão nova" };
    const bar = $(".uc-bar span", e), pct = $(".uc-pct b", e), now = $(".uc-now", e), ring = $(".uc-ring", e), C = 2 * Math.PI * 28;
    let base = 0, run = null, t0 = 0, frac = null, shown = 0, goal = 0, live = true; e.classList.add("prog");
    const tick = () => { if (!live) return; if (run) { const w = W[run], f = frac != null ? frac : 1 - Math.exp(-(performance.now() - t0) / 1400); goal = Math.max(goal, base + w * Math.min(.95, f)); }
      shown += (goal - shown) * .14; if (goal - shown < .05) shown = goal; const v = Math.min(100, shown);
      bar.style.width = v + "%"; pct.textContent = Math.min(100, Math.floor(v + (goal >= 100 ? .99 : 0))); ring.style.strokeDasharray = `${(C * v / 100).toFixed(1)} ${C.toFixed(1)}`; e.style.setProperty("--uc-p", v / 100); if (e.scrollTop) e.scrollTop = 0; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    const set = (k, s2) => { const x = $(`.uc-st[data-s="${k}"]`, e); if (x) x.className = "uc-st " + s2;
      if (s2 === "run") { run = k; t0 = performance.now(); frac = null; now.textContent = NM[k] + "…"; } else if (W[k] != null && run === k) { base += W[k]; goal = Math.max(goal, base); run = null; } else if (W[k] != null) { base += W[k]; goal = Math.max(goal, base); } };
    await syncAll({ quiet: true, onStep: set });
    set("dl", "run");
    try { /* baixa a página nova de verdade e mostra o quanto já chegou */
      const r = await fetch(location.pathname + "?upd=" + Date.now(), { cache: "no-store" }), len = +r.headers.get("content-length") || 0, enc = r.headers.get("content-encoding"), exp = Math.max(!enc && len ? len : 0, document.documentElement.outerHTML.length * .9, 1);
      if (r.body && r.body.getReader) { const rd = r.body.getReader(); let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; frac = Math.min(.97, got / exp); } } else await r.text();
    } catch {} 
    frac = 1; await new Promise(r => setTimeout(r, 250)); set("dl", "ok"); goal = 100;
    $(".uc-t b", e).textContent = "Pronto! Reiniciando…"; now.textContent = "100% concluído ✓"; e.classList.add("done"); haptic(15);
    setTimeout(() => { live = false; acts.appUpdateRaw($("#btn-upd")); }, 750); }
});
