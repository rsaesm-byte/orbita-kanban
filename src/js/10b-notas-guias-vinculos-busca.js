/* ===================== Notebook: guias horizontais, animação do diário, vínculo nota ↔ card ===================== */
const nbLayTabs = () => state.settings.nbLay === "tabs";
function nbLaySwitch() {
  const t = nbLayTabs();
  const icSide = `<svg class="nlv-ic nlv-side" viewBox="0 0 28 22" aria-hidden="true"><rect x="1" y="1" width="26" height="20" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><rect class="nlv-bar" x="3.5" y="3.5" width="6" height="15" rx="1.6" fill="currentColor"/><rect class="nlv-l1" x="12" y="5" width="12" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l2" x="12" y="10" width="9" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l3" x="12" y="15" width="11" height="2" rx="1" fill="currentColor" opacity=".55"/></svg>`;
  const icTabs = `<svg class="nlv-ic nlv-tabs" viewBox="0 0 28 22" aria-hidden="true"><rect x="1" y="5" width="26" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><rect class="nlv-t1" x="3" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor"/><rect class="nlv-t2" x="10.8" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor" opacity=".6"/><rect class="nlv-t3" x="18.6" y="1" width="6.5" height="5.5" rx="1.6" fill="currentColor" opacity=".35"/><rect class="nlv-l1" x="5" y="10" width="18" height="2" rx="1" fill="currentColor" opacity=".55"/><rect class="nlv-l2" x="5" y="15" width="13" height="2" rx="1" fill="currentColor" opacity=".55"/></svg>`;
  return `<div class="nb-lay" role="radiogroup" aria-label="Forma de visualizar o Notebook"><span class="nb-lay-l">Visualização</span><div class="nb-lay-seg${t ? " r" : ""}"><i class="nb-lay-thumb" aria-hidden="true"></i><button type="button" role="radio" aria-checked="${!t}" class="${t ? "" : "on"}" data-act="nbLay" data-v="side" title="Cadernos e seções no painel à esquerda">${icSide}<span>Painel lateral</span></button><button type="button" role="radio" aria-checked="${t}" class="${t ? "on" : ""}" data-act="nbLay" data-v="tabs" title="Cadernos e seções em guias no topo, como no OneNote">${icTabs}<span>Guias no topo</span></button></div></div>`;
}
function nbTopBar() {
  const b = nbBook(NB.nb), books = [["all", "🗂️", "Todas"], ["fav", "⭐", "Favoritas"], ...state.notebooks.map(x => [x.id, x.icon, x.name, x.hue]), ["trash", "🗑️", "Lixeira"]];
  return `<div class="nb-tb2"><button type="button" class="btn sm nb-ib" data-act="nbSide" title="Cadernos, tags, calendário e ferramentas" aria-label="Abrir o painel">☰</button>
    <div class="nb-books" role="tablist" aria-label="Cadernos">${books.map(([id, i, n, h]) => `<button type="button" role="tab" aria-selected="${NB.nb === id}" class="nb-bk${NB.nb === id && !NB.graph ? " on" : ""}"${h != null ? ` style="--ch:${h}"` : ""} data-act="nbBook" data-id="${id}"><span>${i}</span>${esc(n)}</button>`).join("")}<button type="button" class="nb-bk add" data-act="nbBookAdd" title="Novo caderno" aria-label="Novo caderno">＋</button></div>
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
  const bk = nbLastBook(), hand = wd.charAt(0).toUpperCase() + wd.slice(1) + ", " + d.getDate() + " de " + d.toLocaleDateString("pt-BR", { month: "long" });
  o.innerHTML = `<div class="nboa-book"><div class="nboa-back"></div><div class="nboa-pages"><b>${bk ? esc(bk.icon + " " + bk.name) : "Notebook"}</b><div class="nboa-write"><span class="nboa-hand">${esc(hand)}</span><span class="nboa-pen"><span class="nboa-penw">${NB_PEN}</span></span></div></div><div class="nboa-flip"></div><div class="nboa-flip f2"></div><div class="nboa-flip f3"></div><div class="nboa-cover"><div class="nboa-front"><span class="nboa-emb">📓</span><b>${esc((state.settings.nbCoverT ?? "Notebook").trim())}</b>${(state.settings.nbCoverS || "").trim() ? `<small>${esc(state.settings.nbCoverS.trim())}</small>` : ""}<span class="nboa-strap"></span><span class="nboa-rib"></span></div><div class="nboa-in"></div></div></div>`;
  document.body.appendChild(o); o.addEventListener("click", () => o.remove()); setTimeout(() => o.remove(), 3150);
}
/* letra de mão para a caneta (se estiver online; sem internet usa a cursiva do sistema) */
try { if (!document.querySelector('link[data-nbhand]')) { const l = document.createElement("link"); l.rel = "stylesheet"; l.dataset.nbhand = "1"; l.href = "https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&display=swap"; document.head.appendChild(l); } } catch {}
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
  p.innerHTML = `<div class="lkp-h"><b>${kind === "task" ? "🔗 Vincular esta página a um card" : "🔗 Vincular uma página a este card"}</b><button type="button" class="icon-btn" data-act="lkClose" aria-label="Fechar">${ic("x")}</button></div><div class="lkp-s">${ic("search")}<input class="inp" id="lkp-q" placeholder="${kind === "task" ? "Buscar card pelo título ou nº do chamado…" : "Buscar página pelo título…"}" autocomplete="off" spellcheck="false"></div><div class="lkp-l" id="lkp-l" role="listbox"></div>`;
  document.body.appendChild(p); lkFill();
  const q = $("#lkp-q"); q.addEventListener("input", lkFill);
  q.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); lkClose(); } else if (e.key === "Enter") { e.preventDefault(); const b = $("#lkp-l button"); if (b) b.click(); } });
  setTimeout(() => q.focus(), 30);
}
function lkFill() {
  const p = $("#lkpick"), l = $("#lkp-l"); if (!p || !l) return; const k = norm(($("#lkp-q") || {}).value || "");
  if (p.dataset.kind === "task") {
    const cur = (nbGet(p.dataset.ctx) || {}).task;
    const ts = state.tasks.filter(t => !t.archived && (!k || norm(t.title + " " + (t.ticket || "")).includes(k))).sort((a, b) => (isDone(a) - isDone(b)) || (b.updated || 0) - (a.updated || 0)).slice(0, 40);
    l.innerHTML = ts.map(t => { const s = stOf(t), c = col(t.col); return `<button type="button" class="lkp-i p${t.priority}${t.id === cur ? " on" : ""}" data-act="lkSet" data-id="${t.id}"><span class="lkp-t">${t.ticket ? `<span class="tk">#${esc(t.ticket)}</span> ` : ""}${isDone(t) ? "✓ " : ""}${esc(t.title)}</span><small>${esc(c ? c.name : "")}${s ? " · " + esc(s.name) : ""}</small></button>`; }).join("") || `<p class="meta lkp-e">Nenhum card encontrado.</p>`;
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
    cmds.push({ n: "Abrir Relatórios", e: "📊", run: () => { location.hash = "relatorios"; } }, { n: "Abrir Manual do Usuário", e: "📘", run: () => { location.hash = "manual"; } });
    if (ui.view === "notas" && nbGet(NB.sel)) cmds.push({ n: "Vincular a página aberta a um card", e: "🔗", run: () => lkOpen("task", NB.sel) });
    if (ui.drawer && task(ui.drawer)) cmds.push({ n: "Vincular uma página a este card", e: "🔗", run: () => lkOpen("note", ui.drawer) });
    cmds.map(c => ({ c, s: k ? fuzzy(k, norm(c.n)) : 1 })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, mode ? 40 : k ? 8 : 12).forEach(({ c }) => out.push({ sec: "Ações", c }));
  }
  if (k && mode !== ">") {
    const mkT = { sec: "Criar", c: { n: `Criar tarefa “${qq.trim()}”`, e: "＋", d: "Nova tarefa no quadro", run: () => { const p = parseQuick(qq); if (p.title) { const t = addTask(null, p); render(); openTask(t.id); } } } };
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
