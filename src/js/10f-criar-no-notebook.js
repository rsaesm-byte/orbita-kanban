/* ===================== Criar no Notebook (um lugar só para criar tudo) =====================
   Página · Subpágina · Seção · Divisória/Subdivisória · Caderno — com "onde vai ficar" e prévia da árvore. */
const NBC = { open: false };
const NBC_T = {
  page: { ic: "📄", n: "Página", key: "1" }, sub: { ic: "↳", n: "Subpágina", key: "2" }, sec: { ic: "🗂️", n: "Seção", key: "3" },
  div: { ic: "📁", n: "Divisória", key: "4" }, book: { ic: "📓", n: "Caderno", key: "5" }
};
function nbcTarget(o) {
  let nb = o.nb || (nbBook(NB.nb) ? NB.nb : (nbGet(NB.sel) || {}).nb) || (state.notebooks[0] || {}).id, sec = o.sec !== undefined ? o.sec : (NB.nb === nb && NB.sec && NB.sec !== "none" ? NB.sec : "");
  if (sec && !(nbSecById(sec) && nbSecById(sec).nb === nb)) sec = ""; return { nb, sec };
}
function nbcPath(T) { const out = []; let s = T.sec ? nbSecById(T.sec) : null; while (s) { out.unshift(s); s = s.parent ? nbSecById(s.parent) : null; } return out; }
function nbcOpts() {
  const T = NBC.T, b = nbBook(T.nb), s = T.sec ? nbSecById(T.sec) : null, d = s ? nbDepth(s) : -1, pg = nbGet(NB.sel), here = s ? s.name : b ? b.name : "";
  const pgOk = pg && !pg.trashed && pg.nb === T.nb && (pg.sec || "") === (T.sec || "");
  return [
    { t: "page", ok: !!b, title: "Página", desc: `Nova página em <b>${esc(here)}</b>`, tip: "Para escrever. Fica na lista do lado esquerdo." },
    { t: "sub", ok: !!pgOk, title: "Subpágina", desc: pgOk ? `Dentro de <b>${esc(nbTitle(pg))}</b>` : "Abra uma página deste lugar primeiro", tip: "Uma página dentro de outra, recuada na lista." },
    { t: "sec", ok: !!b, title: "Seção", desc: `Nova aba no caderno <b>${esc(b ? b.name : "")}</b>`, tip: "As abas coloridas no topo do caderno." },
    { t: "div", ok: !!s && d < 2, title: d === 1 ? "Subdivisória" : "Divisória", desc: !s ? "Escolha uma seção no “Onde” acima" : d >= 2 ? "Aqui já é o último nível (3 níveis)" : `Dentro de <b>${esc(s.name)}</b>`, tip: "Separa uma seção em partes menores." },
    { t: "book", ok: true, title: "Caderno", desc: "Um caderno novo, com seções próprias", tip: "O nível mais alto, como Trabalho ou Faculdade." }
  ];
}
function nbCreateOpen(o = {}) {
  if (NBC.open) nbcClose(true); NBC.open = true; NBC.T = nbcTarget(o); NBC.step = o.type ? 2 : 1; NBC.type = o.type || null; NBC.tpl = "blank"; NBC.hue = null; NBC.icon = null;
  const ov = document.createElement("div"); ov.id = "nbcr"; ov.className = "nbcr"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Criar no Notebook");
  ov.innerHTML = `<div class="nbcr-box" id="nbcr-box" tabindex="-1"></div>`; try { document.activeElement && document.activeElement.blur(); } catch {} document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  ov.addEventListener("pointerdown", e => { if (e.target === ov) nbcClose(); });
  nbcRender();
}
function nbcClose(now) { const ov = $("#nbcr"); NBC.open = false; if (!ov) return; if (now) return ov.remove(); ov.classList.remove("in"); setTimeout(() => ov.remove(), 180); }
function nbcWhere() {
  const T = NBC.T, b = nbBook(T.nb), path = nbcPath(T), only = NBC.type === "book";
  if (only) return "";
  const chips = [`<button type="button" class="nbcr-chip${!T.sec ? " on" : ""}" data-act="nbcAt" data-nb="${T.nb}" data-sec="" style="--ch:${b ? b.hue : 260}">${b ? esc(b.icon || "📓") + " " + esc(b.name) : "Caderno"}</button>`]
    .concat(path.map((s, i) => `<span class="sep">›</span><button type="button" class="nbcr-chip${T.sec === s.id ? " on" : ""}" data-act="nbcAt" data-nb="${T.nb}" data-sec="${s.id}" style="--ch:${s.hue}"><small>${nbLvName(i)}</small>${esc(s.name)}</button>`));
  const kids = nbSecs(T.nb).filter(x => (x.parent || "") === (T.sec || ""));
  const opts = state.notebooks.map(x => `<option value="${x.id}|"${x.id === T.nb && !T.sec ? " selected" : ""}>${esc(x.icon || "")} ${esc(x.name)}</option>` + nbSecs(x.id).filter(s => !s.parent).map(function rec(s, _, __, d = 1) { return `<option value="${x.id}|${s.id}"${s.id === T.sec ? " selected" : ""}>${"  ".repeat(d)}↳ ${esc(s.name)}</option>` + nbSecs(x.id).filter(c => c.parent === s.id).map(c => rec(c, 0, 0, d + 1)).join(""); }).join("")).join("");
  return `<div class="nbcr-where"><span class="nbcr-lbl">Onde</span><div class="nbcr-path">${chips.join("")}${kids.length ? `<span class="sep">›</span><span class="nbcr-kids">${kids.slice(0, 6).map(k => `<button type="button" class="nbcr-chip ghost" data-act="nbcAt" data-nb="${T.nb}" data-sec="${k.id}" style="--ch:${k.hue}">${esc(k.name)}</button>`).join("")}</span>` : ""}</div><select class="inp nbcr-sel" id="nbcr-sel" aria-label="Escolher outro lugar">${opts}</select></div>`;
}
function nbcRender() {
  const box = $("#nbcr-box"); if (!box) return; const T = NBC.T;
  const head = `<div class="nbcr-hd"><b>${NBC.step === 2 ? `<button type="button" class="nbcr-back" data-act="nbcBack" aria-label="Voltar">‹</button>` : ""}✨ ${NBC.step === 2 ? "Criar " + nbcLabel().toLowerCase() : "Criar no Notebook"}</b><span class="spacer"></span><button type="button" class="nbcr-x" data-act="nbcClose" aria-label="Fechar">✕</button></div>`;
  const legend = `<div class="nbcr-leg" aria-label="Como o Notebook se organiza"><span>📓 Caderno</span><i>›</i><span>🗂️ Seção</span><i>›</i><span>📁 Divisória</span><i>›</i><span>📁 Subdivisória</span><em>📄 páginas podem ficar em qualquer nível</em></div>`;
  if (NBC.step === 1) {
    box.innerHTML = head + nbcWhere() + `<div class="nbcr-opts" role="listbox" aria-label="O que criar">${nbcOpts().map((o, i) => `<button type="button" class="nbcr-opt${o.ok ? "" : " off"}" data-act="nbcPick" data-t="${o.t}" ${o.ok ? "" : 'aria-disabled="true"'} style="--k:${i}"><span class="nbcr-oi">${NBC_T[o.t].ic}</span><span class="nbcr-ot"><b>${o.title}</b><span>${o.desc}</span><small>${o.tip}</small></span><kbd>${i + 1}</kbd></button>`).join("")}</div>` + legend;
  } else {
    const t = NBC.type, isPg = t === "page" || t === "sub", ph = { page: "Título da página (pode deixar em branco)", sub: "Título da subpágina", sec: "Nome da seção (ex.: Rede)", div: "Nome da " + nbcLabel().toLowerCase(), book: "Nome do caderno (ex.: Faculdade)" }[t];
    const hue = NBC.hue ?? NB_COV[(state.nsec.length + state.notebooks.length) % NB_COV.length];
    const extra = isPg ? `<div class="nbcr-f"><span class="nbcr-lbl">Modelo</span><div class="nbcr-tpls">${NB_TPL.map(x => `<button type="button" class="nbcr-tp${NBC.tpl === x.k ? " on" : ""}" data-act="nbcTpl" data-v="${x.k}">${x.i} ${esc(x.n)}</button>`).join("")}</div></div>`
      : `<div class="nbcr-f"><span class="nbcr-lbl">Cor</span><div class="nbcr-hues">${[190, 220, 260, 290, 320, 350, 20, 40, 80, 140].map(h => `<button type="button" class="nbcr-hu${h === hue ? " on" : ""}" data-act="nbcHue" data-v="${h}" style="--ch:${h}" aria-label="Cor ${h}"></button>`).join("")}</div></div>${t === "book" ? `<div class="nbcr-f"><span class="nbcr-lbl">Ícone</span><div class="nbcr-icons">${["📓", "💼", "🎓", "🏠", "💻", "🧪", "📚", "🗂️", "✈️", "💡", "🎮", "❤️"].map(e => `<button type="button" class="nbcr-ico${(NBC.icon || "📓") === e ? " on" : ""}" data-act="nbcIco" data-v="${e}">${e}</button>`).join("")}</div></div>` : ""}`;
    box.innerHTML = head + (t === "sub" || t === "book" ? "" : nbcWhere()) + `<div class="nbcr-s2"><div class="nbcr-form"><label class="nbcr-f"><span class="nbcr-lbl">Nome</span><input class="inp nbcr-name" id="nbcr-name" placeholder="${ph}" autocomplete="off" maxlength="80"></label>${extra}<div class="nbcr-acts"><button type="button" class="btn" data-act="nbcBack">Voltar</button><button type="button" class="btn main" data-act="nbcGo">Criar ${nbcLabel().toLowerCase()} <kbd>Enter</kbd></button></div></div><div class="nbcr-prev"><span class="nbcr-lbl">Vai ficar assim</span><div id="nbcr-tree" class="nbcr-tree"></div></div></div>`;
    const nm = $("#nbcr-name"); nm.value = NBC.name || ""; nm.addEventListener("input", () => { NBC.name = nm.value; nbcTree(); }); nm.focus(); nbcTree();
  }
  if (NBC.step === 1) setTimeout(() => { const f = $(".nbcr-opt:not(.off)"); (f || box).focus({ preventScroll: true }); }, 30);
  const sel = $("#nbcr-sel"); if (sel) sel.onchange = () => { const [nb, sec] = sel.value.split("|"); NBC.T = { nb, sec }; nbcFix(); nbcRender(); };
}
function nbcLabel() { if (NBC.type === "div") { const s = nbSecById(NBC.T.sec); return s && nbDepth(s) === 1 ? "Subdivisória" : "Divisória"; } return (NBC_T[NBC.type] || {}).n || ""; }
function nbcFix() { /* se o tipo escolhido não cabe no novo lugar, volta para a escolha */ if (NBC.step === 2) { const o = nbcOpts().find(x => x.t === NBC.type); if (o && !o.ok) { NBC.step = 1; toast(o.desc.replace(/<[^>]+>/g, "")); } } }
function nbcTree() {
  const el = $("#nbcr-tree"); if (!el) return; const T = NBC.T, t = NBC.type, nm = (NBC.name || "").trim(), hue = NBC.hue ?? NB_COV[(state.nsec.length + state.notebooks.length) % NB_COV.length];
  const ghost = (lbl, ic, d) => `<div class="nbcr-tn new" style="--d:${d};--ch:${hue}"><span>${ic}</span>${esc(lbl)}<em>novo</em></div>`;
  if (t === "book") { el.innerHTML = state.notebooks.slice(-3).map(b => `<div class="nbcr-tn" style="--d:0;--ch:${b.hue}"><span>${esc(b.icon || "📓")}</span>${esc(b.name)}</div>`).join("") + ghost(nm || "Novo caderno", NBC.icon || "📓", 0); return; }
  const b = nbBook(T.nb); if (!b) { el.innerHTML = ""; return; } const path = nbcPath(T), on = new Set(path.map(s => s.id)); let h = `<div class="nbcr-tn" style="--d:0;--ch:${b.hue}"><span>${esc(b.icon || "📓")}</span>${esc(b.name)}</div>`;
  const pg = nbGet(NB.sel), pages = sec => nbLive().filter(n => n.nb === T.nb && (n.sec || "") === sec).sort((a, c) => (a.ord ?? 0) - (c.ord ?? 0));
  const walk = (parent, d) => { const list = nbSecs(T.nb).filter(s => (s.parent || "") === parent); list.slice(0, 7).forEach(s => { h += `<div class="nbcr-tn${on.has(s.id) ? " path" : ""}${s.id === T.sec ? " tgt" : ""}" style="--d:${d};--ch:${s.hue}"><span>${d === 1 ? "🗂️" : "📁"}</span>${esc(s.name)}</div>`; if (on.has(s.id)) { walk(s.id, d + 1); if (s.id === T.sec) leaf(d + 1); } }); if (list.length > 7) h += `<div class="nbcr-tn more" style="--d:${d}">+${list.length - 7}</div>`; if (parent === "" && t === "sec") h += ghost(nm || "Nova seção", "🗂️", 1); };
  const leaf = d => { if (t === "div") h += ghost(nm || "Nova " + nbcLabel().toLowerCase(), "📁", d); const ps = pages(T.sec); ps.slice(0, 4).forEach(p => { h += `<div class="nbcr-tn pg" style="--d:${d + (p.lvl || 0)}"><span>📄</span>${esc(nbTitle(p))}</div>`; if (t === "sub" && pg && p.id === pg.id) h += ghost(nm || "Nova subpágina", "📄", d + (p.lvl || 0) + 1); }); if (ps.length > 4) h += `<div class="nbcr-tn more" style="--d:${d}">+${ps.length - 4} páginas</div>`; if (t === "page") h += ghost(nm || "Nova página", "📄", d); };
  walk("", 1); if (!T.sec) leaf(1);
  el.innerHTML = h; const g = $(".nbcr-tn.new", el); if (g) g.scrollIntoView({ block: "nearest" });
}
function nbcCreate() {
  const T = NBC.T, t = NBC.type, nm = (NBC.name || "").trim(), hue = NBC.hue ?? NB_COV[(state.nsec.length + state.notebooks.length) % NB_COV.length];
  const o = nbcOpts().find(x => x.t === t); if (o && !o.ok) return toast(o.desc.replace(/<[^>]+>/g, ""));
  nbcClose(); if (ui.view !== "notas") location.hash = "#notas";
  if (t === "page") { const n = nbNew(NBC.tpl || "blank", { nb: T.nb, sec: T.sec || "" }); if (nm) { n.title = nm; save(); render(); } return toast(`📄 Página criada em ${(T.sec ? nbSecById(T.sec).name : nbBook(T.nb).name)}`); }
  if (t === "sub") { const p = nbGet(NB.sel); const n = nbNew(NBC.tpl || "blank", { nb: p.nb, sec: p.sec || "", lvl: Math.min(2, (p.lvl || 0) + 1), after: p.id }); if (nm) { n.title = nm; save(); } nbFoldTog(p.id, false); render(); return toast(`↳ Subpágina criada dentro de “${nbTitle(p)}”`); }
  if (t === "sec" || t === "div") {
    const s = { name: nm || (t === "sec" ? "Nova seção" : "Nova " + nbcLabel().toLowerCase()), hue, id: "ns_" + uid(), nb: T.nb, parent: t === "sec" ? "" : T.sec };
    state.nsec.push(s); NB.nb = T.nb; NB.sec = s.id; NB.sel = null; NB.graph = false; NB.pane = "list"; NB.q = ""; NB.tag = ""; save(); render();
    return toast(`${t === "sec" ? "🗂️ Seção" : "📁 " + nbLvName(nbDepth(s))} “${s.name}” criada`, "Desfazer", () => { state.nsec = state.nsec.filter(x => x.id !== s.id); if (typeof tomb === "function") tomb(s.id); NB.sec = s.parent || ""; save(); render(); });
  }
  if (t === "book") { const b = { id: "nb_" + uid(), name: nm || "Novo caderno", icon: NBC.icon || "📓", hue }; state.notebooks.push(b); NB.nb = b.id; NB.sec = ""; NB.sel = null; NB.graph = false; NB.pane = "list"; save(); render(); toast(`📓 Caderno “${b.name}” criado. Que tal criar a primeira seção?`, "Criar seção", () => nbCreateOpen({ type: "sec", nb: b.id, sec: "" })); }
}
acts.nbCreate = el => { const d = (el && el.dataset) || {}; nbCreateOpen({ type: d.t || null, nb: d.nb, sec: d.sec }); };
acts.nbcClose = () => nbcClose();
acts.nbcBack = () => { if (NBC.step === 2 && !NBC.direct) { NBC.step = 1; nbcRender(); } else if (NBC.step === 2) { NBC.step = 1; NBC.direct = false; nbcRender(); } else nbcClose(); };
acts.nbcAt = el => { NBC.T = { nb: el.dataset.nb, sec: el.dataset.sec || "" }; nbcFix(); nbcRender(); };
acts.nbcPick = el => { const o = nbcOpts().find(x => x.t === el.dataset.t); if (!o || !o.ok) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); return toast(o ? o.desc.replace(/<[^>]+>/g, "") : ""); } NBC.type = o.t; NBC.step = 2; NBC.name = ""; nbcRender(); };
acts.nbcTpl = el => { NBC.tpl = el.dataset.v; $$(".nbcr-tp").forEach(b => b.classList.toggle("on", b.dataset.v === NBC.tpl)); const t = NB_TPL.find(x => x.k === NBC.tpl); const nm = $("#nbcr-name"); if (t && t.title && nm && !nm.value) nm.placeholder = nbFill(t.title); };
acts.nbcHue = el => { NBC.hue = +el.dataset.v; $$(".nbcr-hu").forEach(b => b.classList.toggle("on", +b.dataset.v === NBC.hue)); nbcTree(); };
acts.nbcIco = el => { NBC.icon = el.dataset.v; $$(".nbcr-ico").forEach(b => b.classList.toggle("on", b.dataset.v === NBC.icon)); nbcTree(); };
acts.nbcGo = () => nbcCreate();
/* os botões antigos de "+ Seção", "+ Divisória", "＋" da árvore e "+ Novo caderno" agora abrem este painel já no tipo certo */
acts.nbSecAdd = el => { const ds = (el && el.dataset) || {}, nb = ds.nb || NB.nb, p = ds.p !== undefined ? ds.p : (NB.sec && NB.sec !== "none" && NB.nb === nb ? NB.sec : ""); nbCreateOpen({ type: p ? "div" : "sec", nb, sec: p }); NBC.direct = true; };
acts.nbBookAdd = () => { nbCreateOpen({ type: "book" }); NBC.direct = true; };
document.addEventListener("keydown", e => {
  if (NBC.open && $("#nbcr")) {
    e.stopPropagation(); /* painel aberto: as teclas não vazam para os atalhos do app */
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return NBC.step === 2 && !NBC.direct ? acts.nbcBack() : nbcClose(); }
    if (NBC.step === 1 && /^[1-5]$/.test(e.key) && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) { e.preventDefault(); const t = ["page", "sub", "sec", "div", "book"][+e.key - 1], b = $(`.nbcr-opt[data-t="${t}"]`); if (b) acts.nbcPick(b); return; }
    if (NBC.step === 1 && e.key === "Enter" && !(e.target && /BUTTON|SELECT/.test(e.target.tagName))) { e.preventDefault(); const b = $('.nbcr-opt[data-t="page"]'); if (b) acts.nbcPick(b); return; }
    if (NBC.step === 2 && e.key === "Enter" && !(e.target && e.target.tagName === "BUTTON")) { e.preventDefault(); return nbcCreate(); }
    return;
  }
  if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyN" && ui.view === "notas") { e.preventDefault(); e.stopPropagation(); nbCreateOpen({}); }
}, true);

/* lugar vazio: mostra o que dá para criar aqui, com o mapa dos níveis */
function nbEmptyHere() {
  const b = nbBook(NB.nb), s = NB.sec && NB.sec !== "none" ? nbSecById(NB.sec) : null, d = s ? nbDepth(s) : -1, here = s ? s.name : b ? b.name : "";
  const kids = s ? nbSecs(NB.nb).filter(x => x.parent === s.id) : nbSecs(NB.nb).filter(x => !x.parent);
  return `<div class="nb-none nbe"><div class="nbe-ic">${s ? (d === 0 ? "🗂️" : "📁") : esc(b ? b.icon || "📓" : "📓")}</div><b>${esc(here)} ainda não tem páginas</b><p class="meta">${kids.length ? `Tem ${kids.length} ${s ? (d === 0 ? "divisória" : "subdivisória") : "seção"}${kids.length > 1 ? "s" : ""} dentro: escolha uma acima ou crie uma página aqui mesmo.` : "Comece por uma página. Se o assunto for grande, separe em partes menores."}</p>
    <div class="nbe-btns"><button type="button" class="btn main" data-act="nbNew">📄 Nova página aqui</button>${!s ? `<button type="button" class="btn" data-act="nbCreate" data-t="sec" data-nb="${NB.nb}" data-sec="">🗂️ Nova seção</button>` : d < 2 ? `<button type="button" class="btn" data-act="nbCreate" data-t="div" data-nb="${NB.nb}" data-sec="${s.id}">📁 Nova ${nbLvName(d + 1).toLowerCase()}</button>` : ""}<button type="button" class="btn" data-act="nbCreate">✨ Outras opções</button></div>
    <div class="nbe-map" aria-hidden="true"><span class="${!s ? "on" : ""}">📓 Caderno</span><i>›</i><span class="${d === 0 ? "on" : ""}">🗂️ Seção</span><i>›</i><span class="${d === 1 ? "on" : ""}">📁 Divisória</span><i>›</i><span class="${d === 2 ? "on" : ""}">📁 Subdivisória</span></div><small class="meta">Você está no nível destacado. Páginas podem ficar em qualquer um deles.</small></div>`;
}
