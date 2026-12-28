/* ---------- listas e telas ---------- */
function nbList() {
  if (nbHier()) return nbPages(NB.nb, nbCont());
  const q = norm(NB.q.trim()); let a = NB.nb === "trash" ? state.notes.filter(n => n.trashed) : nbLive();
  if (NB.nb === "fav") a = a.filter(n => n.fav); else if (NB.nb !== "all" && NB.nb !== "trash") { a = a.filter(n => n.nb === NB.nb); if (NB.sec === "none") a = a.filter(n => !n.sec); else if (NB.sec) { const ids = new Set([NB.sec, ...nbDesc(NB.sec)]); a = a.filter(n => ids.has(n.sec)); } }
  if (NB.tag) a = a.filter(n => nbTagsOf(n).includes(NB.tag));
  if (q) a = a.filter(n => norm(n.title + " " + n.body + " " + nbTagsOf(n).join(" ")).includes(q));
  return nbPgSortList(a);
}
function nbItemHtml(n, h) {
  const b = nbBook(n.nb), tg = nbTagsOf(n).slice(0, 2), tk = (n.body.match(/^\s*[-*+]\s+\[[ xX]\]/gm) || []).length, dn = (n.body.match(/^\s*[-*+]\s+\[[xX]\]/gm) || []).length, x = nbSecOf(n);
  const fold = h ? (h.kids ? `<button type="button" class="nb-pf${h.fold ? "" : " op"}" data-act="nbPgFold" data-id="${n.id}" aria-label="${h.fold ? "Mostrar" : "Ocultar"} subpáginas" aria-expanded="${!h.fold}" title="${h.fold ? "Mostrar" : "Ocultar"} subpáginas">▸</button>` : `<span class="nb-pf"></span>`) : "";
  return `<div role="button" tabindex="0" draggable="${n.trashed ? "false" : "true"}" class="nb-item${h ? " pg" : ""}${n.id === NB.sel ? " on" : ""}" data-act="nbSel" data-id="${n.id}" style="--ch:${x ? x.hue : b ? b.hue : 190}${h ? ";--lv:" + h.lv : ""}"${h ? ` aria-level="${h.lv + 1}"` : ""}>${fold}<span class="nb-ico">${n.icon || (b ? b.icon : "📝")}</span><span class="nb-it"><b>${n.pin && !h ? "📌 " : ""}${esc(nbTitle(n))}${n.fav ? ' <span class="nb-star">★</span>' : ""}${h && h.fold ? ` <span class="nb-subc">+${h.kids}</span>` : ""}</b>${h && h.lv ? "" : `<small>${esc(nbSnip(n))}</small>`}<span class="nb-im"><span>${nbWhen(n.updated)}</span>${b && !h ? `<span class="nb-bk">${esc(b.name)}${x ? " › " + esc(x.name) : ""}</span>` : ""}${tk ? `<span>☑ ${dn}/${tk}</span>` : ""}${tg.map(t => `<span class="nb-tg2">#${esc(t)}</span>`).join("")}</span></span>${n.trashed ? "" : `<span class="nb-hov"><span class="srt-fav${n.fav ? " on" : ""}" role="button" tabindex="-1" data-act="nbFavQ" data-id="${n.id}" title="${n.fav ? "Tirar dos favoritos" : "Favoritar"}" aria-label="${n.fav ? "Tirar dos favoritos" : "Favoritar"}">${n.fav ? "★" : "☆"}</span><span class="srt-ed" role="button" tabindex="-1" data-act="renOpen" data-k="page" data-id="${n.id}" title="Renomear" aria-label="Renomear ${esc(nbTitle(n))}">✎</span><span class="srt-del" role="button" tabindex="-1" data-act="nbDelQ" data-id="${n.id}" title="Apagar (clique de novo para confirmar)" aria-label="Apagar ${esc(nbTitle(n))}">✕</span>${h ? `<span class="srt-grip" title="Arraste para reorganizar (solte em cima de outra página)" aria-hidden="true">⋮⋮</span>` : ""}</span>`}</div>`;
}
function nbItems() {
  const a = nbList(), hier = nbHier();
  const none = `<div class="nb-none">${NB.q || NB.tag ? "Nenhuma página encontrada." : NB.nb === "trash" ? "Lixeira vazia." : hier ? "Nenhuma página aqui ainda." : "Nenhuma nota aqui ainda."}${NB.nb !== "trash" ? `<br><button class="btn sm" data-act="nbNew">${ic("plus")}${hier ? "Criar página" : "Criar nota"}</button>` : ""}</div>`;
  if (!hier) return a.map(n => nbItemHtml(n)).join("") || none;
  let hide = 99; const out = [];
  a.forEach((n, i) => { if (n.lvl > hide) return; hide = 99; let kids = 0; for (let j = i + 1; j < a.length && a[j].lvl > n.lvl; j++) kids++; const fold = kids > 0 && nbIsFold(n.id); if (fold) hide = n.lvl; out.push(nbItemHtml(n, { lv: n.lvl, kids, fold })); });
  return out.join("") || none;
}
function nbCal() {
  const base = new Date(NB.cal || Date.now()); base.setDate(1); const y = base.getFullYear(), mo = base.getMonth(), first = (base.getDay() + 6) % 7, days = new Date(y, mo + 1, 0).getDate(), has = {}, dn = {}, tk = dkey(Date.now());
  nbLive().forEach(n => { const k = dkey(n.created); has[k] = (has[k] || 0) + 1; if (n.date) dn[n.date] = 1; });
  let cells = ""; for (let i = 0; i < first; i++) cells += "<span></span>";
  for (let d = 1; d <= days; d++) { const k = y + "-" + pad2(mo + 1) + "-" + pad2(d), c = has[k] || 0; cells += `<button type="button" class="nb-cd${dn[k] ? " dn" : ""}${k === tk ? " today" : ""}" data-n="${Math.min(c, 3)}" data-act="nbDaily" data-v="${k}" title="${c ? c + " nota(s)" : "Abrir diário deste dia"}">${d}</button>`; }
  const lb = base.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return `<div class="nb-calh"><button data-act="nbCalNav" data-v="-1" aria-label="Mês anterior">‹</button><b>${lb}</b><button data-act="nbCalNav" data-v="1" aria-label="Próximo mês">›</button></div><div class="nb-calg">${"STQQSSD".split("").map(c => `<i>${c}</i>`).join("")}${cells}</div>`;
}
function nbSide() {
  const live = nbLive(), cnt = id => live.filter(n => n.nb === id).length, tags = {}; live.forEach(n => nbTagsOf(n).forEach(t => tags[t] = (tags[t] || 0) + 1));
  const sc = {}; live.forEach(n => { if (n.sec) nbSecPath(n.sec).forEach(x => { sc[x.id] = (sc[x.id] || 0) + 1; }); });
  const on = k => (NB.nb === k && !NB.graph && !NB.sec ? " on" : ""), trash = state.notes.filter(n => n.trashed).length;
  const tg = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 16);
  const fb = (id, open, lbl) => `<button type="button" class="nb-tf${open ? " op" : ""}" data-act="nbTreeFold" data-id="${id}" aria-label="${open ? "Recolher" : "Expandir"} ${esc(lbl)}" aria-expanded="${open}">▸</button>`;
  const tree = b => {
    const open = !nbIsFold(b.id); let rows = "";
    if (open) {
      let hide = 99;
      nbTreeFlat(b.id).forEach(([x, d]) => { if (d > hide) return; hide = 99; const kids = nbKids(b.id, x.id).length, fo = kids > 0 && nbIsFold(x.id); if (fo) hide = d;
        rows += `<div class="nb-trow" style="--d:${d + 1}" data-sort="sec" data-sid="${x.id}" data-par="${x.parent || ""}" data-ax="y">${kids ? fb(x.id, !fo, x.name) : `<span class="nb-tf"></span>`}<button class="nb-row sub${NB.sec === x.id && !NB.graph ? " on" : ""}" style="--ch:${x.hue}" data-act="nbSec" data-id="${x.id}" title="${nbLvName(d)}: ${esc(x.name)}"><span data-secl="${x.id}">${esc(x.name)}</span><small>${sc[x.id] || 0}</small></button>${d < 2 ? `<button class="nb-bed" data-act="nbSecAdd" data-p="${x.id}" data-nb="${b.id}" aria-label="Nova ${nbLvName(d + 1).toLowerCase()} em ${esc(x.name)}" title="Nova ${nbLvName(d + 1).toLowerCase()}">＋</button>` : ""}<button class="nb-bed" data-act="nbSecEdit" data-id="${x.id}" aria-label="Editar ${esc(x.name)}" title="Renomear, cor, mover">✎</button></div>`; });
      const loose = live.filter(n => n.nb === b.id && !n.sec).length;
      if (loose && nbKids(b.id, "").length) rows += `<div class="nb-trow" style="--d:1"><span class="nb-tf"></span><button class="nb-row sub loose${NB.nb === b.id && NB.sec === "none" ? " on" : ""}" style="--ch:0" data-act="nbSec" data-id="none" data-nb="${b.id}"><span>Páginas soltas</span><small>${loose}</small></button></div>`;
      if (NB.nb === b.id) rows += `<div class="nb-trow" style="--d:1"><span class="nb-tf"></span><button class="nb-row sub add" data-act="nbSecAdd" data-p="" data-nb="${b.id}"><span>＋ Nova seção</span></button></div>`;
    }
    return `<div class="nb-brow" data-sort="book" data-sid="${b.id}" data-ax="y"><span class="srt-grip side" title="Arraste para mudar a ordem dos cadernos" aria-hidden="true">⋮⋮</span>${fb(b.id, open, b.name)}<button class="nb-row${on(b.id)}" style="--ch:${b.hue}" data-act="nbBook" data-id="${b.id}"><span>${b.icon}</span>${esc(b.name)}<small>${cnt(b.id)}</small></button><button class="nb-bed" data-act="nbSecAdd" data-p="" data-nb="${b.id}" aria-label="Nova seção em ${esc(b.name)}" title="Nova seção">＋</button><button class="nb-bed" data-act="nbBookEdit" data-id="${b.id}" aria-label="Editar caderno ${esc(b.name)}">✎</button></div>
      ${NB.editBook === b.id ? `<div class="nb-bedit"><input class="inp" value="${esc(b.name)}" data-in="nbBookName" data-id="${b.id}" aria-label="Nome do caderno">${nbEmoGrid("nbBookIcon", ` data-id="${b.id}"`)}<div class="nb-hues">${NB_COV.map(h => `<button type="button" style="--ch:${h}" class="${h === b.hue ? "on" : ""}" data-act="nbBookHue" data-id="${b.id}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div><button class="btn sm ghost" data-act="nbBookDel" data-id="${b.id}">Excluir caderno</button></div>` : ""}${rows ? `<div class="nb-tree">${rows}</div>` : ""}`;
  };
  return `<div class="nb-new"><button class="btn main" data-act="nbNew">${ic("plus")}Nova página</button><button class="btn" data-act="nbTplToggle" aria-label="Modelos de página" title="Modelos">▾</button></div>
  ${NB.tpl ? `<div class="nb-tpls">${NB_TPL.map(t => `<button type="button" data-act="nbNew" data-v="${t.k}"><span>${t.i}</span>${t.n}</button>`).join("")}</div>` : ""}
  <button class="nb-hoje" data-act="nbDaily"><span>📔</span><span><b>Diário de hoje</b><small>${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" })}</small></span></button>
  <nav class="nb-nav" aria-label="Cadernos">
    <button class="nb-row${on("all")}" data-act="nbBook" data-id="all"><span>🗂️</span>Todas as páginas<small>${live.length}</small></button>
    <button class="nb-row${on("fav")}" data-act="nbBook" data-id="fav"><span>⭐</span>Favoritas<small>${live.filter(n => n.fav).length}</small></button>
    <div class="nb-lbl nb-lbls">Cadernos ${nbSortSel("book")}<span>Caderno › Seção › Divisória › Subdivisória</span></div>
    ${nbBooksOrdered().map(tree).join("")}
    <button class="nb-row add" data-act="nbBookAdd"><span>＋</span>Novo caderno</button>
    <button class="nb-row${on("trash")}" data-act="nbBook" data-id="trash"><span>🗑️</span>Lixeira<small>${trash}</small></button>
  </nav>
  ${tg.length ? `<div class="nb-lbl">Tags</div><div class="nb-tags">${tg.map(([t, c]) => `<button type="button" class="chip${NB.tag === t ? " on" : ""}" data-act="nbTag" data-v="${esc(t)}">#${esc(t)} <small>${c}</small></button>`).join("")}</div>` : ""}
  <div class="nb-lbl">Calendário</div><div class="nb-cal">${nbCal()}</div>
  <div class="nb-tools"><button class="${NB.graph === true ? "on" : ""}" data-act="nbGraph">🕸️ Mapa de notas</button><button class="${NB.graph === "hl" ? "on" : ""}" data-act="nbHl">🖍 Grifos de todas as páginas</button><button data-act="nbImport">⬆ Importar .md / .txt</button><button data-act="nbExportAll">⬇ Exportar tudo (.md)</button><button data-act="nbPdfList">📄 Exportar em PDF (o que está na lista)</button></div>`;
}
/* seções no topo da lista (abas coloridas, como no OneNote) + divisórias e subdivisórias */
function nbSecEdHtml(ed) {
  const d = nbDepth(ed);
  return `<div class="nb-bedit nb-secedit"><div class="nb-seh">${nbLvName(d)}</div><input class="inp" id="nbsec_${ed.id}" value="${esc(ed.name)}" data-in="nbSecName" data-id="${ed.id}" aria-label="Nome da ${nbLvName(d).toLowerCase()}"><div class="nb-hues">${NB_COV.map(h => `<button type="button" style="--ch:${h}" class="${h === ed.hue ? "on" : ""}" data-act="nbSecHue" data-id="${ed.id}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div>
    <div class="set-row nb-seb"><button class="btn sm" data-act="nbSecMove" data-id="${ed.id}" data-d="-1" title="Subir na lista" aria-label="Subir">↑</button><button class="btn sm" data-act="nbSecMove" data-id="${ed.id}" data-d="1" title="Descer na lista" aria-label="Descer">↓</button><button class="btn sm" data-act="nbSecLv" data-id="${ed.id}" data-d="-1" title="Subir um nível" aria-label="Subir um nível" ${d ? "" : "disabled"}>⇤</button><button class="btn sm" data-act="nbSecLv" data-id="${ed.id}" data-d="1" title="Colocar dentro da de cima" aria-label="Colocar dentro da de cima" ${d < 2 ? "" : "disabled"}>⇥</button>${d < 2 ? `<button class="btn sm" data-act="nbSecAdd" data-p="${ed.id}" data-nb="${ed.nb}">＋ ${nbLvName(d + 1)}</button>` : ""}<button class="btn sm main" data-act="nbSecEdit" data-id="${ed.id}">Pronto</button><button class="btn sm ghost" data-act="nbSecDel" data-id="${ed.id}">Excluir</button></div></div>`;
}
function nbSecBar() {
  const b = nbBook(NB.nb);
  if (!b) return NB.nb === "all" || NB.nb === "fav" ? `<div class="nb-sechint"><b>🗂️ Seções e divisórias</b><span>Como no OneNote: cada caderno tem seções, que podem ter divisórias e subdivisórias. Escolha um caderno:</span><div class="chips">${state.notebooks.map(k => `<button type="button" class="chip" data-act="nbBook" data-id="${k.id}">${k.icon} ${esc(k.name)}</button>`).join("")}</div></div>` : "";
  const top = nbKids(b.id, ""), live = nbLive().filter(n => n.nb === b.id), loose = live.filter(n => !n.sec).length, path = NB.sec && NB.sec !== "none" ? nbSecPath(NB.sec) : [], t0 = path[0];
  const cnt = x => { const ids = new Set([x.id, ...nbDesc(x.id)]); return live.filter(n => ids.has(n.sec)).length; };
  const real = id => id && id !== "none", tab = (id, label, n, ch, on) => `<button type="button" class="nb-tab${on ? " on" : ""}" style="--ch:${ch}" data-act="nbSec" data-id="${id}" data-nb="${b.id}" role="tab" aria-selected="${on}"${real(id) ? ` data-sort="sec" data-sid="${id}" data-par="" data-ax="x"` : ""}><span${real(id) ? ` data-secl="${id}"` : ""}>${esc(label)}</span><small>${n}</small>${real(id) ? `<span class="srt-ed" role="button" tabindex="-1" data-act="renOpen" data-k="sec" data-id="${id}" title="Renomear" aria-label="Renomear ${esc(label)}">✎</span>` : ""}</button>`;
  const SUG = nbSug(b.id);
  const hint = !top.length ? `<div class="nb-sechint"><b>🗂️ Seções do caderno ${esc(b.name)}</b><span>Organize como no OneNote: <b>Seção › Divisória › Subdivisória</b>, e páginas com subpáginas. Crie as primeiras seções:</span><div class="chips">${SUG.map(x => `<button type="button" class="chip" data-act="nbSecQuick" data-v="${esc(x)}">＋ ${esc(x)}</button>`).join("")}<button type="button" class="chip on" data-act="nbSecQuick" data-v="${SUG.map(esc).join("|")}">Criar todas</button><button type="button" class="chip" data-act="nbSecAdd" data-p="" data-nb="${b.id}">＋ Outra…</button></div></div>` : "";
  let subs = "";
  if (t0) {
    for (let lv = 1; lv <= 2; lv++) {
      const par = path[lv - 1]; if (!par) break; const ks = nbKids(b.id, par.id), canAdd = lv === path.length; if (!ks.length && !canAdd) continue;
      subs += `<div class="nb-subrow lv${lv}" role="tablist" aria-label="${lv === 1 ? "Divisórias" : "Subdivisórias"} de ${esc(par.name)}"><span class="nb-subl"><i aria-hidden="true"></i>${lv === 1 ? "Divisórias" : "Subdivisórias"}</span><div class="nb-subtabs">${ks.map(k => `<button type="button" role="tab" aria-selected="${path[lv] === k}" class="nb-chip${path[lv] === k ? " on" : ""}" style="--ch:${k.hue}" data-act="nbSec" data-id="${k.id}" data-sort="sec" data-sid="${k.id}" data-par="${par.id}" data-ax="x"><i class="nb-dot" aria-hidden="true"></i><span data-secl="${k.id}">${esc(k.name)}</span><small>${cnt(k)}</small><span class="srt-ed" role="button" tabindex="-1" data-act="renOpen" data-k="sec" data-id="${k.id}" title="Renomear" aria-label="Renomear ${esc(k.name)}">✎</span></button>`).join("")}${canAdd ? `<button type="button" class="nb-chip add" data-act="nbSecAdd" data-p="${par.id}" data-nb="${b.id}" title="Nova ${nbLvName(lv).toLowerCase()} dentro de ${esc(par.name)}">＋ ${nbLvName(lv)}</button>` : ""}</div></div>`;
    }
  }
  const ed = nbSecById(NB.editSec), cur = path[path.length - 1];
  return `<div class="nb-tabs" style="--tc:${t0 ? t0.hue : NB.sec === "none" ? 0 : b.hue}" role="tablist" aria-label="Seções de ${esc(b.name)}">${tab("", "Todas", live.length, b.hue, !NB.sec)}${top.map(x => tab(x.id, x.name, cnt(x), x.hue, t0 === x)).join("")}${top.length && loose ? tab("none", "Soltas", loose, 0, NB.sec === "none") : ""}<button type="button" class="nb-tab add" data-act="nbSecAdd" data-p="" data-nb="${b.id}" title="Nova seção" aria-label="Nova seção">＋ Seção</button>${top.length > 1 ? nbSortSel("sec") : ""}</div>
  ${hint}${t0 && subs ? `<div class="nb-subband" style="--ch:${t0.hue}"><div class="nb-subpath">${path.map((x, i) => `<button type="button" class="nb-sp${i === path.length - 1 ? " on" : ""}" style="--ch:${x.hue}" data-act="nbSec" data-id="${x.id}" title="${nbLvName(i)}"><i class="nb-dot" aria-hidden="true"></i>${esc(x.name)}</button>`).join('<span class="nb-spsep" aria-hidden="true">›</span>')}<span class="spacer"></span>${cur && (!ed || ed.nb !== b.id) ? `<button type="button" class="nb-subed" data-act="nbSecEdit" data-id="${cur.id}" title="Renomear, cor, mover ou excluir">✎ Editar ${nbLvName(path.length - 1).toLowerCase()}</button>` : ""}</div>${subs}</div>` : subs}
  ${cur && !subs && (!ed || ed.nb !== b.id) ? `<div class="nb-secact"><button type="button" class="btn sm ghost" data-act="nbSecEdit" data-id="${cur.id}">✎ Editar ${nbLvName(path.length - 1).toLowerCase()}</button></div>` : ""}
  ${ed && ed.nb === b.id ? nbSecEdHtml(ed) : ""}`;
}
function nbListHtml() {
  const b = nbBook(NB.nb), cur = NB.sec && NB.sec !== "none" ? nbSecById(NB.sec) : null, hier = nbHier();
  const title = NB.nb === "all" ? "Todas as páginas" : NB.nb === "fav" ? "Favoritas" : NB.nb === "trash" ? "Lixeira" : cur ? cur.name : NB.sec === "none" ? "Páginas soltas" : b ? b.name : "Notas";
  const sub = cur ? nbLvName(nbDepth(cur)) + " · " + (b ? b.name : "") : b && NB.sec === "none" ? b.name : b ? "Caderno" : "";
  const pgtb = hier ? `<div class="nb-pgtb" role="toolbar" aria-label="Organizar páginas"><button type="button" class="btn sm" data-act="nbNew">${ic("plus")}Página</button><button type="button" class="btn sm" data-act="nbPgSub" title="Nova subpágina da página aberta">↳ Subpágina</button><span class="spacer"></span><button type="button" class="btn sm nb-ib" data-act="nbPgLv" data-d="-1" title="Promover (Shift+Tab)" aria-label="Promover página">⇤</button><button type="button" class="btn sm nb-ib" data-act="nbPgLv" data-d="1" title="Tornar subpágina (Tab)" aria-label="Tornar subpágina">⇥</button><button type="button" class="btn sm nb-ib" data-act="nbPgMv" data-d="-1" title="Subir (Alt+↑)" aria-label="Subir página">↑</button><button type="button" class="btn sm nb-ib" data-act="nbPgMv" data-d="1" title="Descer (Alt+↓)" aria-label="Descer página">↓</button></div>` : "";
  return `<div class="nb-lh"><button class="btn sm nb-sidebtn" data-act="nbSide" aria-label="Cadernos e filtros">☰</button><h2>${sub ? `<small>${esc(sub)}</small>` : ""}<span>${esc(title)}</span></h2>${NB.nb === "trash" ? `<button class="btn sm" data-act="nbEmpty">Esvaziar</button>` : `<button class="btn sm" data-act="nbNew" aria-label="Nova página" title="Nova página">${ic("plus")}</button>`}</div>${nbLayTabs() ? "" : nbLaySwitch()}
  ${nbLayTabs() ? "" : nbSecBar()}
  <div class="nb-sr"><span>${ic("search")}</span><input class="inp" id="nb-q" type="search" placeholder="Buscar nas páginas…" value="${esc(NB.q)}" data-in="nbQ" aria-label="Buscar nas páginas">${NB.nb === "trash" ? "" : nbSortSel("page")}${NB.tag ? `<button class="chip on" data-act="nbTag" data-v="${esc(NB.tag)}">#${esc(NB.tag)} ✕</button>` : ""}</div>
  ${pgtb}
  <div class="nb-items${hier ? " pgs" : ""}" id="nb-items">${nbItems()}</div>`;
}
/* grifos (marca-texto) */
const nbPlain = s => String(s).replace(/\[\/?(cor|fundo)(=[a-zà-ú]+)?\]/gi, "").replace(/\[\[#?([^\]|\n]*)(?:\|([^\]\n]*))?\]\]/g, (_, a, b) => b || a).replace(/\*\*|~~|\+\+|==|`/g, "").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1$2").replace(/\s+/g, " ").trim();
function nbHlOf(n) { const r = []; String(n.body).replace(/```[\s\S]*?```/g, "").replace(/\[fundo=([a-zà-ú]+)\]([\s\S]*?)\[\/fundo\]/gi, (_, c, t) => { r.push({ c: c.toLowerCase(), t: nbPlain(t) }); return ""; }).replace(/==([^=\n]+)==/g, (_, t) => { r.push({ c: "amarelo", t: nbPlain(t) }); return ""; }); return r.filter(x => x.t && NB_CORES.some(c => c[0] === x.c)); }
function nbHlHtml() {
  const all = []; nbLive().forEach(n => nbHlOf(n).forEach(h => all.push(Object.assign({ n }, h)))); const by = {}; all.forEach(h => (by[h.c] = by[h.c] || []).push(h)); const f = NB.hlf || "";
  return `<div class="nb-bar"><button class="btn sm nb-back" data-act="nbHl" aria-label="Fechar">‹</button><b>🖍 Grifos de todas as páginas</b><span class="meta">${all.length}</span><span class="spacer"></span><button class="btn sm" data-act="nbHl">Fechar</button></div>
  <div class="nb-scroll"><div class="nb-page nb-hlv"><p class="meta">Tudo o que você marcou com o marca-texto, reunido por cor e ligado à página de onde veio. Clique num grifo para abrir a página.</p>
  <div class="chips"><button type="button" class="chip${f ? "" : " on"}" data-act="nbHlF" data-v="">Todas as cores</button>${NB_CORES.filter(c => by[c[0]]).map(([k, nm]) => `<button type="button" class="chip${f === k ? " on" : ""}" data-act="nbHlF" data-v="${k}"><span class="nbh nbk-${k}">${nm}</span> ${by[k].length}</button>`).join("")}</div>
  ${NB_CORES.filter(c => by[c[0]] && (!f || f === c[0])).map(([k, nm]) => `<h3 class="nb-h"><span class="nbh nbk-${k}">${nm}</span> <small class="meta">${by[k].length}</small></h3><div class="nb-hlg">${by[k].map(h => `<button type="button" class="nb-hli" data-act="nbGo" data-id="${h.n.id}"><span><span class="nbh nbk-${k}">${esc(h.t)}</span></span><small>${h.n.icon || "📝"} ${esc(nbTitle(h.n))}</small></button>`).join("")}</div>`).join("") || `<div class="nb-none">Nenhum grifo ainda. Selecione um trecho numa página e use o 🖍 da barra.</div>`}</div></div>`;
}
/* conexões da página (estilo Obsidian, só os vizinhos) */
function nbLocalGraph(n, out, inn, tk) {
  const N = [], seen = new Map(), E = [], hue = x => (nbBook(x.nb) || {}).hue ?? 190;
  const add = o => { if (seen.has(o.key)) return seen.get(o.key); const i = N.push(o) - 1; seen.set(o.key, i); return i; };
  const c = add({ key: n.id, lbl: nbTitle(n), hue: hue(n), kind: "cur", ring: 0 });
  out.slice(0, 14).forEach(x => { const i = add({ key: x.id, id: x.id, lbl: nbTitle(x), hue: hue(x), kind: inn.includes(x) ? "both" : "out", act: "nbGo", ring: 1 }); E.push([c, i, N[i].kind]); });
  inn.slice(0, 14).forEach(x => { if (seen.has(x.id)) return; const i = add({ key: x.id, id: x.id, lbl: nbTitle(x), hue: hue(x), kind: "in", act: "nbGo", ring: 1 }); E.push([c, i, "in"]); });
  tk.slice(0, 8).forEach(t => { const i = add({ key: "t" + t.id, id: t.id, lbl: (isDone(t) ? "✓ " : "▢ ") + t.title, hue: 300, kind: "task", act: "open", ring: 1 }); E.push([c, i, "task"]); });
  let extra = 0; N.filter(z => z.ring === 1 && z.kind !== "task").forEach(z => { const x = nbGet(z.id), zi = seen.get(z.key); if (!x) return;
    [...nbLinkNames(x).map(nbResolve), ...nbBack(x)].forEach(y => { if (!y || y.id === n.id) return; if (seen.has(y.id)) { const j = seen.get(y.id); if (j !== zi && !E.some(e => (e[0] === zi && e[1] === j) || (e[0] === j && e[1] === zi))) E.push([zi, j, "far"]); return; } if (extra >= 12) return; const j = add({ key: y.id, id: y.id, lbl: nbTitle(y), hue: hue(y), kind: "far", act: "nbGo", ring: 2, par: zi }); extra++; E.push([zi, j, "far"]); }); });
  const W = 640, H = 300, cx = W / 2, cy = H / 2, r1 = N.filter(z => z.ring === 1);
  N[c].x = cx; N[c].y = cy; r1.forEach((z, k) => { const a = -Math.PI / 2 + k * 2 * Math.PI / Math.max(1, r1.length); z.a = a; z.x = cx + Math.cos(a) * 175; z.y = cy + Math.sin(a) * 92; });
  const r2 = {}; N.filter(z => z.ring === 2).forEach(z => (r2[z.par] = r2[z.par] || []).push(z));
  Object.entries(r2).forEach(([p, arr]) => { const pa = N[+p].a ?? 0; arr.forEach((z, k) => { const a = pa + (k - (arr.length - 1) / 2) * .3; z.x = Math.max(40, Math.min(W - 40, cx + Math.cos(a) * 290)); z.y = Math.max(16, Math.min(H - 22, cy + Math.sin(a) * 132)); }); });
  const short = s => s.length > 20 ? s.slice(0, 19) + "…" : s;
  return `<svg class="nb-lg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Conexões desta página"><defs><marker id="nbar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" class="nb-lga"/></marker></defs>
  <g>${E.map(([a, b, k]) => `<line class="nb-le ${k}" x1="${N[a].x.toFixed(1)}" y1="${N[a].y.toFixed(1)}" x2="${N[b].x.toFixed(1)}" y2="${N[b].y.toFixed(1)}"${k === "out" || k === "both" ? ' marker-end="url(#nbar)"' : k === "in" ? ' marker-start="url(#nbar)"' : ""}/>`).join("")}</g>
  <g>${N.map(z => `<g class="nb-gn ${z.kind}"${z.act ? ` data-act="${z.act}" data-id="${z.id}" tabindex="0" role="button" aria-label="${esc(z.lbl)}"` : ""} style="--ch:${z.hue}" transform="translate(${z.x.toFixed(1)} ${z.y.toFixed(1)})"><circle r="${z.kind === "cur" ? 11 : z.ring === 2 ? 5 : 8}"/><text y="${z.kind === "cur" ? 27 : (z.y < cy - 8 ? -1 : 1) * (z.ring === 2 ? 11 : 14) + (z.y < cy - 8 ? 0 : 6)}" text-anchor="middle">${esc(short(z.lbl))}</text></g>`).join("")}</g></svg>
  <div class="nb-lgl meta"><span><i class="o"></i>esta página liga</span><span><i class="i"></i>liga para esta</span><span><i class="t"></i>tarefa</span><span><i class="f"></i>2º grau</span></div>`;
}
function nbFoot(n) {
  if (n.trashed) return "";
  const bl = nbBack(n), un = nbUnlinked(n), tk = [...new Set(nbTaskRefs(n))].map(nbTaskFind).filter(Boolean), out = [...new Map(nbLinkNames(n).map(nbResolve).filter(x => x && x.id !== n.id).map(x => [x.id, x])).values()], hl = nbHlOf(n);
  const conn = out.length || bl.length || tk.length;
  return `<div class="nb-fh nb-fhc">🕸️ Conexões ${conn ? `<span class="meta">${out.length} saem · ${bl.length} chegam${tk.length ? " · " + tk.length + " tarefa" + (tk.length > 1 ? "s" : "") : ""}</span>` : ""}<span class="spacer"></span><button class="btn sm ghost" data-act="nbGraph">Mapa completo</button></div>
  ${conn ? nbLocalGraph(n, out, bl, tk) : `<p class="meta">Nenhuma ligação ainda. Digite <code>[[</code> e escolha uma página, ou escreva o título de outra página: ${state.settings.nbAuto === false ? "ligue “Ligar menções automaticamente” no menu ⋯ para conectar sozinho" : "a ligação é criada sozinha ao sair do texto"}. Use <code>[[#</code> para ligar tarefas.</p>`}
  ${hl.length ? `<div class="nb-fh">🖍 Grifos desta página (${hl.length}) <span class="spacer"></span><button class="btn sm ghost" data-act="nbHl">Ver todos</button></div><div class="nb-hls">${hl.map(h => `<span class="nbh nbk-${h.c}">${esc(h.t)}</span>`).join("")}</div>` : ""}
  ${bl.length ? `<div class="nb-fh">🔗 Mencionada em (${bl.length})</div><div class="nb-bl">${bl.map(m => `<button type="button" data-act="nbGo" data-id="${m.id}"><b>${m.icon || "📝"} ${esc(nbTitle(m))}</b><small>${esc(nbSnip(m))}</small></button>`).join("")}</div>` : ""}
  ${tk.length ? `<div class="nb-fh">▢ Tarefas ligadas (${tk.length})</div><div class="nb-bl">${tk.map(t => `<button type="button" data-act="open" data-id="${t.id}"><b>${isDone(t) ? "✓ " : ""}${esc(t.title)}</b><small>${esc(col(t.col) ? col(t.col).name : "")}${t.due ? " · " + esc(dueInfo(t) ? dueInfo(t).label : "") : ""}</small></button>`).join("")}</div>` : ""}
  ${un.length ? `<div class="nb-fh">💬 Citam o título sem link (${un.length}) <span class="spacer"></span>${un.length > 1 ? `<button class="btn sm ghost" data-act="nbLinkAll" data-v="${n.id}">Vincular todas</button>` : ""}</div><div class="nb-bl">${un.map(m => `<div class="nb-ul"><span>${m.icon || "📝"} ${esc(nbTitle(m))}</span><button class="btn sm" data-act="nbLink" data-id="${m.id}" data-v="${n.id}">Vincular</button></div>`).join("")}</div>` : ""}`;
}
function nbLocStrip(n, ro) {
  const b = nbBook(n.nb); if (!b) return ""; const path = nbSecPath(n.sec), par = nbParents(n), last = path[path.length - 1], has = nbKids(n.nb, "").length;
  const nx = path.length < 3 ? nbLvName(path.length) : "";
  return `<nav class="nb-loc" style="--lc:${last ? last.hue : b.hue}" aria-label="Onde esta página está"><button type="button" class="nb-lt bk" style="--ch:${b.hue}" data-act="nbBook" data-id="${b.id}" title="Caderno"><small>Caderno</small><span>${b.icon} ${esc(b.name)}</span></button>${path.map((x, i) => `<button type="button" class="nb-lt" style="--ch:${x.hue}" data-act="nbSec" data-id="${x.id}" title="${nbLvName(i)}"><small>${nbLvName(i)}</small><span>${esc(x.name)}</span></button>`).join("")}${par.map(p => `<button type="button" class="nb-lt pg" style="--ch:${last ? last.hue : b.hue}" data-act="nbGo" data-id="${p.id}" title="Página de cima"><small>Página</small><span>${p.icon || "📄"} ${esc(nbTitle(p))}</span></button>`).join("")}${ro ? "" : `<button type="button" class="nb-lt add" data-act="nbLocMenu" title="${path.length ? "Mover para outra seção ou divisória" : "Colocar esta página numa seção"}"><small>${path.length ? "Mover" : has ? "Sem seção" : "Organizar"}</small><span>${path.length ? "⇄ Trocar" : "＋ Seção"}</span></button>`}</nav>`;
}
function nbEditor() {
  const n = nbGet(NB.sel);
  if (!n) return `<div class="nb-empty"><div class="nb-big">📓</div><h2>Seu caderno</h2><p class="meta">Escolha uma página ao lado ou comece algo novo.</p><div class="nb-ebtn"><button class="btn main" data-act="nbNew">${ic("plus")}Nova página</button><button class="btn" data-act="nbDaily">📔 Diário de hoje</button></div></div>`;
  const b = nbBook(n.nb), ro = !!n.trashed, vis = nbVisual();
  const R = (v, l, t) => `<button type="button" data-act="nbV" data-v="${v}" title="${t}" aria-label="${t.replace(/ \(.*\)$/, "")}">${l}</button>`;
  const rib = ro ? "" : `<div class="nb-rib" role="toolbar" aria-label="Formatação">
    <div class="nb-rg"><select class="inp nb-sty" id="nb-sty" data-in="nbSty" aria-label="Estilo do parágrafo" title="Estilo (Ctrl+Alt+1, 2, 3; Ctrl+Alt+0 volta ao normal)"><option value="p">Normal</option><option value="h1">Título 1</option><option value="h2">Título 2</option><option value="h3">Título 3</option><option value="blockquote">Citação</option><option value="pre">Código</option></select></div>
    <div class="nb-rg">${R("bold", "<b>N</b>", "Negrito (Ctrl+B)")}${R("italic", "<i>I</i>", "Itálico (Ctrl+I)")}${R("underline", "<u>S</u>", "Sublinhado (Ctrl+U)")}${R("strikeThrough", "<s>ab</s>", "Riscado (Ctrl+Shift+X)")}</div>
    <div class="nb-rg"><span class="nb-sb">${R("hl", `<span class="nb-hlsw nbh nbk-${nbHlc()}">ab</span>`, "Marca-texto (Ctrl+Alt+H)")}<button type="button" class="nb-dd" data-act="nbPal" data-v="h" title="Cor do marca-texto" aria-label="Escolher cor do marca-texto" aria-haspopup="true">▾</button></span><span class="nb-sb">${R("fc", `<span class="nb-fcsw nbc nbk-${nbFcc()}">A</span>`, "Cor do texto")}<button type="button" class="nb-dd" data-act="nbPal" data-v="c" title="Escolher cor do texto" aria-label="Escolher cor do texto" aria-haspopup="true">▾</button></span>${R("clear", "🧹", "Limpar formatação")}</div>
    <div class="nb-rg">${R("ul", "•≡", "Marcadores (Ctrl+.)")}${R("ol", "1≡", "Numeração (Ctrl+/)")}${R("todo", "☑", "Lista de tarefas (Ctrl+1)")}${R("outdent", "⇤", "Diminuir recuo (Shift+Tab)")}${R("indent", "⇥", "Aumentar recuo (Tab)")}</div>
    <div class="nb-rg">${R("callout", "💡", "Caixa de destaque")}${R("table", "▦", "Tabela (Tab cria linha)")}${R("hr", "―", "Linha divisória")}${R("code", "&lt;/&gt;", "Código")}</div>
    <div class="nb-rg">${R("link", "[[ ]]", "Ligar a outra página (Ctrl+K)")}${R("task", "▢→", "Transformar a linha em tarefa do quadro")}${R("date", "📅", "Data de hoje")}</div></div>`;
  const tb = ro ? "" : `<div class="nb-tb" role="toolbar" aria-label="Formatação">${[["h1", "H1", "Título 1"], ["h2", "H2", "Título 2"], ["b", "<b>B</b>", "Negrito (Ctrl+B)"], ["i", "<i>I</i>", "Itálico (Ctrl+I)"], ["s", "<s>S</s>", "Riscado"], ["hl", "▐", "Destacar"], ["pal:c", '<span class="nb-tbc">A</span>', "Cor do texto"], ["pal:h", '<span class="nb-tbh">🖍</span>', "Marca-texto colorido"], ["ul", "•", "Lista"], ["ol", "1.", "Lista numerada"], ["todo", "☑", "Checklist"], ["quote", "❝", "Citação"], ["code", "&lt;/&gt;", "Código"], ["callout", "💡", "Destaque"], ["table", "▦", "Tabela"], ["link", "[[ ]]", "Ligar a uma nota (Ctrl+K)"], ["task", "▢→", "Transformar a linha em tarefa do quadro"]].map(([k, l, t]) => k.startsWith("pal:") ? `<button type="button" data-act="nbPal" data-v="${k.slice(4)}" title="${t}" aria-label="${t}" aria-haspopup="true">${l}</button>` : `<button type="button" data-act="nbFmt" data-v="${k}" title="${t}" aria-label="${t}">${l}</button>`).join("")}</div>`;
  const tf = nbTreeFlat(n.nb);
  return `<div class="nb-bar"><button class="btn sm nb-back" data-act="nbBack" aria-label="Voltar para a lista">‹ Páginas</button>${nbCrumb(n)}<span class="spacer"></span>
    <div class="seg nb-seg nb-edm" role="group" aria-label="Tipo de editor"><button class="${vis ? "on" : ""}" data-act="nbEdMode" data-v="ve" title="Editor visual, como no OneNote">Visual</button><button class="${vis ? "" : "on"}" data-act="nbEdMode" data-v="md" title="Editar o texto em Markdown">Markdown</button></div>
    ${vis ? "" : `<div class="seg nb-seg" role="group" aria-label="Modo de edição"><button class="${NB.mode === "edit" ? "on" : ""}" data-act="nbMode" data-v="edit">Escrever</button><button class="nb-splitbtn ${NB.mode === "split" ? "on" : ""}" data-act="nbMode" data-v="split">Dividir</button><button class="${NB.mode === "read" ? "on" : ""}" data-act="nbMode" data-v="read">Ler</button></div>`}
    ${ro ? "" : `<button class="btn sm nb-ib${n.fav ? " on" : ""}" data-act="nbFav" title="Favorita" aria-label="Favorita" aria-pressed="${!!n.fav}">${n.fav ? "★" : "☆"}</button><button class="btn sm nb-ib${n.pin ? " on" : ""}" data-act="nbPin" title="Fixar no topo de “Todas as páginas”" aria-label="Fixar" aria-pressed="${!!n.pin}">📌</button>`}
    <button class="btn sm nb-ib" data-act="nbFocus" title="Modo escrita (tela cheia)" aria-label="Modo escrita">⛶</button>
    <details class="menu nb-more"><summary class="btn sm nb-ib" aria-label="Mais ações">⋯</summary><div class="menu-body">${ro ? "" : `<button data-act="nbPgSub">↳ Nova subpágina</button>`}<button data-act="nbEdMode" data-v="${vis ? "md" : "ve"}">${vis ? "⌨ Editar em Markdown" : "✎ Voltar ao editor visual"}</button><button data-act="nbCover">🎨 Trocar capa</button><button data-act="nbDup">⧉ Duplicar</button><button data-act="nbPdf">📄 Exportar PDF</button><button data-act="nbPdfList">📚 Exportar lista atual em PDF</button><button data-act="nbExport">⬇ Exportar .md</button><button data-act="nbCopyNote">⎘ Copiar texto (Markdown)</button><button data-act="nbAutoTog">${state.settings.nbAuto === false ? "☐" : "☑"} Ligar menções automaticamente</button>${ro ? `<button data-act="nbRestore">↩ Restaurar</button><button data-act="nbPurgeOne">✕ Excluir para sempre</button>` : `<button data-act="nbDel">🗑 Mover para a lixeira</button>`}</div></details></div>
  <div class="nb-scroll"><div class="nb-ed" data-mode="${vis ? "ve" : NB.mode}">
    ${n.cover != null ? `<div class="nb-cover" style="--ch:${n.cover}"><button class="btn sm" data-act="nbCover" data-v="x">Remover capa</button></div>` : ""}
    <div class="nb-page">
    ${ro ? `<div class="nb-trashbar">🗑 Esta página está na lixeira (apagada sozinha após 30 dias). <button class="btn sm" data-act="nbRestore">Restaurar</button></div>` : ""}
    ${nbLocStrip(n, ro)}
    ${nbCardBanner(n, ro)}
    <div class="nb-head"><button class="nb-icon" data-act="nbEmo" aria-label="Escolher ícone da página">${n.icon || (b ? b.icon : "📝")}</button><input class="nb-title" id="nb-title" value="${esc(n.title)}" placeholder="Sem título" data-in="nbTitle" data-id="${n.id}" data-old="${esc(n.title)}" aria-label="Título da página" ${ro ? "readonly" : ""}></div>
    ${NB.emo ? nbEmoGrid("nbIcon", "", true) : ""}
    <div class="nb-meta"><select class="inp" data-in="nbMove" aria-label="Caderno da página" ${ro ? "disabled" : ""}>${state.notebooks.map(x => `<option value="${x.id}" ${x.id === n.nb ? "selected" : ""}>${x.icon} ${esc(x.name)}</option>`).join("")}</select>${tf.length ? `<select class="inp" data-in="nbMoveSec" aria-label="Seção da página" ${ro ? "disabled" : ""}><option value="">Sem seção</option>${tf.map(([x, d]) => `<option value="${x.id}" ${x.id === n.sec ? "selected" : ""}>${" ".repeat(d)}${d ? "↳ " : ""}${esc(x.name)}</option>`).join("")}</select>` : ""}${ro ? "" : nbRemBtn(n)}${!n.task && !ro ? `<button type="button" class="btn sm ghost nb-lnk" data-act="lkOpen" data-k="task" data-id="${n.id}" title="Ligar esta página a um card do quadro">🔗 Vincular a um card</button>` : ""}<span>Criada ${new Date(n.created).toLocaleDateString("pt-BR")}</span><span id="nb-stats"></span></div>
    ${vis ? `${rib}<div class="nb-vwrap"><div id="nb-ve" class="nb-ve" contenteditable="${ro ? "false" : "true"}" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Texto da página" data-ph="Comece a escrever…  Digite / para blocos e [[ para ligar páginas"></div><div id="nb-menu" class="nb-menu" role="listbox" hidden></div></div>`
      : `${tb}<div class="nb-split"><div class="nb-edwrap"><textarea id="nb-ta" class="nb-ta" spellcheck="true" placeholder="Comece a escrever…  Digite / para blocos e [[ para ligar notas" aria-label="Texto da nota" ${ro ? "readonly" : ""}>${esc(n.body)}</textarea><div id="nb-menu" class="nb-menu" role="listbox" hidden></div></div><article id="nb-pv" class="nb-pv" aria-label="Pré-visualização"></article></div>`}
    <div class="nb-foot" id="nb-foot"></div></div></div></div>`;
}
function renderNotes() {
  nbPurge();
  if (!state.settings.nbSeed) { state.settings.nbSeed = true; if (!state.notes.length) { const t = Date.now(); state.notes.push({ id: "nt_welcome", title: "Bem-vindo ao Notebook", body: "# Bem-vindo ao Notebook 👋\n\nAqui você escreve **diário**, anotações de trabalho, faculdade e ideias, tudo ligado ao seu quadro de tarefas.\n\n> [!tip] Comece por aqui\n> Digite **/** para inserir blocos e **[[** para ligar outra nota.\n\n## O que dá para fazer\n- [x] Escrever em Markdown: **negrito**, *itálico*, listas, tabelas e `código`\n- [ ] Ligar notas, como em [[Ideias e atalhos]], e ver o mapa de notas\n- [ ] Ligar uma tarefa do quadro digitando `[[#` e escolhendo o cartão\n- [ ] Abrir o **Diário de hoje** e marcar o que importa\n\n## Hoje no quadro\n{{tarefas-hoje}}\n\n#boas-vindas", nb: "nb_pessoal", tags: [], icon: "👋", cover: 190, pin: true, created: t, updated: t }, { id: "nt_dicas", title: "Ideias e atalhos", body: "Volte para [[Bem-vindo ao Notebook]].\n\n## Atalhos no editor\n| Atalho | O que faz |\n| --- | --- |\n| `/` | Menu de blocos (título, lista, tabela…) |\n| `[[` | Ligar a outra nota |\n| Ctrl+B / Ctrl+I | Negrito / itálico |\n| Ctrl+K | Ligar a uma nota |\n| Tab | Recuar item de lista |\n\n## Ideias\n- [ ] Anotar o que aprendi na faculdade #faculdade\n- [ ] Registrar procedimentos de TI que se repetem #trabalho\n\n```\nTudo o que você escreve é salvo sozinho.\n```", nb: "nb_pessoal", tags: [], icon: "💡", cover: null, pin: false, created: t - 1000, updated: t - 1000 }); } save(); }
  if (!NB.mode) NB.mode = matchMedia("(min-width: 1000px)").matches ? "split" : "edit";
  const desk = matchMedia("(min-width: 761px)").matches, L = nbList();
  if (!NB.sel || !nbGet(NB.sel) || (nbGet(NB.sel).trashed && NB.nb !== "trash")) NB.sel = desk && L[0] ? L[0].id : null;
  if (!NB.sel) NB.pane = "list";
  const S = state.settings, w1 = S.nbW1 ?? (innerWidth < 1100 ? 210 : 236), w2 = S.nbW2 ?? (innerWidth < 1100 ? 270 : 316);
  $("#view").innerHTML = `<div class="nb${ui.en}${nbLayTabs() ? " lay-tabs" : ""}${NB.focus ? " focus" : ""}${NB.side ? " side-open" : ""}${w1 ? "" : " nside"}${w2 ? "" : " nlist"}" data-pane="${NB.pane}" style="--nbw1:${w1}px;--nbw2:${w2}px">${nbLayTabs() ? `<header class="nb-top">${nbTopBar()}</header>` : ""}<aside class="nb-side">${nbSide()}</aside><section class="nb-list">${nbListHtml()}</section><section class="nb-main">${NB.graph === "hl" ? nbHlHtml() : NB.graph ? nbGraphHtml() : nbEditor()}</section><div class="nb-scrim" data-act="nbSide"></div><div class="nb-rz" data-rz="1" role="separator" aria-orientation="vertical" aria-label="Largura dos cadernos (arraste; duplo clique volta ao padrão)" tabindex="0" title="Arraste para ajustar · duplo clique volta ao padrão"></div><div class="nb-rz" data-rz="2" role="separator" aria-orientation="vertical" aria-label="Largura da lista de páginas (arraste; duplo clique volta ao padrão)" tabindex="0" title="Arraste para ajustar · duplo clique volta ao padrão"></div></div>`;
  if (NB.graph === true) nbGraphStart(); else if (!NB.graph) nbBind();
}
function nbBind() {
  const tt = $("#nb-title"); if (tt) tt.addEventListener("keydown", e => { if (e.key === "Enter" || (e.key === "ArrowDown" && !e.shiftKey)) { e.preventDefault(); const v = $("#nb-ve"), a = $("#nb-ta"); if (v) { v.focus(); nbVeCaret(v.firstElementChild || v); } else if (a) { a.focus(); a.setSelectionRange(0, 0); } } });
  if (nbVisual()) return nbVeBind();
  const n = nbGet(NB.sel), ta = $("#nb-ta"); if (!n || !ta) return; nbPaint(true);
  ta.addEventListener("input", nbOnInput); ta.addEventListener("keydown", nbKey);
  ta.addEventListener("click", () => nbMenuClose()); ta.addEventListener("blur", () => setTimeout(nbMenuClose, 150));
  ta.addEventListener("paste", e => { const im = [...((e.clipboardData || {}).files || [])].filter(f => /^image\//.test(f.type)); if (im.length && !ta.readOnly) { e.preventDefault(); e.stopPropagation(); nbPasteImgs(ta, im); return; } const t = (e.clipboardData || {}).getData ? e.clipboardData.getData("text") : ""; if (/^https?:\/\/\S+$/.test(t) && ta.selectionStart !== ta.selectionEnd && !ta.readOnly) { e.preventDefault(); nbIns(ta, `[${ta.value.slice(ta.selectionStart, ta.selectionEnd)}](${t})`); } });
  ta.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files") && !ta.readOnly) e.preventDefault(); });
  ta.addEventListener("drop", e => { const im = e.dataTransfer ? [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)) : []; if (im.length && !ta.readOnly) { e.preventDefault(); e.stopPropagation(); nbPasteImgs(ta, im); } });
  if (NB.fresh && !n.trashed) { NB.fresh = false; if (!n.title) { const t = $("#nb-title"); if (t) t.focus(); } else { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } }
}
function nbFit() { const ta = $("#nb-ta"); if (ta) { ta.style.height = "auto"; ta.style.height = Math.max(ta.scrollHeight + 4, 220) + "px"; } }
function nbStats(n) { const w = nbWords(n.body), tk = (n.body.match(/^\s*[-*+]\s+\[[ xX]\]/gm) || []).length, dn = (n.body.match(/^\s*[-*+]\s+\[[xX]\]/gm) || []).length, el = $("#nb-stats"); if (el) el.textContent = `${w} palavra${w === 1 ? "" : "s"} · ${Math.max(1, Math.ceil(w / 200))} min de leitura${tk ? ` · ☑ ${dn}/${tk}` : ""}`; }
function nbPaint(full) {
  const n = nbGet(NB.sel); if (!n) return; const pv = $("#nb-pv"); if (pv && NB.mode !== "edit") pv.innerHTML = nbMd(n.body);
  nbImgFill(pv); nbStats(n); nbFit(); const f = $("#nb-foot"); if (f) f.innerHTML = nbFoot(n); if (!full) { const l = $("#nb-items"), fo = document.activeElement; if (l && !(fo && l.contains(fo))) l.innerHTML = nbItems(); }
}
const nbSoon = (() => { let t; return () => { clearTimeout(t); t = setTimeout(() => { nbPaint(); save(); }, 220); }; })();
function nbOnInput() { const n = nbGet(NB.sel), ta = $("#nb-ta"); if (!n || !ta || n.trashed) return; n.body = ta.value; n.updated = Date.now(); nbFit(); nbMenuCheck(ta); nbSoon(); }
function nbIns(ta, text) { ta.focus(); let ok = false; try { ok = document.execCommand("insertText", false, text); } catch {} if (!ok) { ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, "end"); nbOnInput(); } }
function nbDel(ta, a, b) { ta.focus(); ta.setSelectionRange(a, b); if (a === b) return; let ok = false; try { ok = document.execCommand("delete"); } catch {} if (!ok) { ta.setRangeText("", a, b, "end"); nbOnInput(); } }
function nbBlock(ta, text) { const v = ta.value, s = ta.selectionStart; nbIns(ta, (s > 0 && v[s - 1] !== "\n" ? "\n" : "") + text); }
/* cores de texto e marca-texto: [cor=vermelho]texto[/cor] e [fundo=amarelo]texto[/fundo] */
function nbPalClose() { const p = $("#nbpal"); if (p) p.hidden = true; }
function nbPalOpen(btn, kind) {
  let p = $("#nbpal"); if (!p) { p = document.createElement("div"); p.id = "nbpal"; p.className = "nbpal"; document.body.appendChild(p); }
  p.innerHTML = `<div class="nbp-t">${kind === "c" ? "Cor do texto" : "Marca-texto"}</div><div class="nbp-g">${NB_CORES.map(([k, n, h]) => `<button type="button" class="nbp-s nb${kind === "c" ? "c" : "h"} nbk-${k}" data-act="nbColor" data-k="${kind}" data-v="${k}" title="${n}" aria-label="${n}">${kind === "c" ? "A" : "ab"}</button>`).join("")}</div><button type="button" class="nbp-x" data-act="nbColor" data-k="${kind}" data-v="">⊘ Tirar ${kind === "c" ? "cor" : "marca-texto"}</button>`;
  p.hidden = false; const r = btn.getBoundingClientRect(); p.style.left = "0px"; p.style.top = "0px";
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, Math.max(8, innerHeight - p.offsetHeight - 8)) + "px";
}
function nbColor(kind, name) {
  if ($("#nb-ve")) return nbVeColor(kind, name);
  const ta = $("#nb-ta"); if (!ta || ta.readOnly) return; ta.focus(); const tg = kind === "c" ? "cor" : "fundo", v = ta.value; let s = ta.selectionStart, e = ta.selectionEnd, sel = v.slice(s, e);
  const open = new RegExp("^\\[" + tg + "=[a-zà-ú]+\\]"), close = "[/" + tg + "]", op = "[" + tg + "=" + name + "]";
  const before = v.slice(0, s).match(new RegExp("\\[" + tg + "=[a-zà-ú]+\\]$")), afterOk = v.slice(e, e + close.length) === close;
  if (sel && before && afterOk) { const a = s - before[0].length; ta.setSelectionRange(a, e + close.length); nbIns(ta, name ? op + sel + close : sel); ta.setSelectionRange(a, a + (name ? op.length : 0) + sel.length + (name ? close.length : 0)); return; }
  if (sel && open.test(sel) && sel.endsWith(close)) { const inner = sel.replace(open, "").slice(0, -close.length); nbIns(ta, name ? op + inner + close : inner); return; }
  if (!name) return toast("Selecione o trecho que está colorido");
  if (!sel) { nbIns(ta, op + "texto" + close); const a = s + op.length; ta.setSelectionRange(a, a + 5); return; }
  const out = sel.split("\n").map(l => l.trim() ? l.match(/^\s*/)[0] + op + l.trim() + close : l).join("\n"); nbIns(ta, out); ta.setSelectionRange(s, s + out.length);
}
function nbFmt(k) {
  const ta = $("#nb-ta"); if (!ta || ta.readOnly) return; ta.focus(); const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd, sel = v.slice(s, e);
  const wrap = (p, q, ph) => { if (sel && v.slice(s - p.length, s) === p && v.slice(e, e + q.length) === q) { ta.setSelectionRange(s - p.length, e + q.length); nbIns(ta, sel); ta.setSelectionRange(s - p.length, s - p.length + sel.length); return; } nbIns(ta, p + (sel || ph) + q); ta.setSelectionRange(s + p.length, s + p.length + (sel || ph).length); };
  const lines = (pre, ord) => { const a = v.lastIndexOf("\n", s - 1) + 1; let b = v.indexOf("\n", e); if (b < 0) b = v.length; const blk = v.slice(a, b).split("\n"), has = l => ord ? /^\d+\.\s/.test(l) : l.startsWith(pre), all = blk.every(has), strip = l => l.replace(/^(#{1,6}\s|[-*+]\s(\[[ xX]\]\s)?|>\s?|\d+\.\s)/, ""); ta.setSelectionRange(a, b); nbIns(ta, blk.map((l, i) => all ? (ord ? l.replace(/^\d+\.\s/, "") : l.slice(pre.length)) : (ord ? (i + 1) + ". " : pre) + strip(l)).join("\n")); };
  ({ b: () => wrap("**", "**", "negrito"), i: () => wrap("*", "*", "itálico"), s: () => wrap("~~", "~~", "riscado"), hl: () => wrap("==", "==", "destaque"), code: () => sel.includes("\n") ? wrap("```\n", "\n```", "") : wrap("`", "`", "código"), link: () => { wrap("[[", "]]", "nota"); nbMenuCheck(ta); },
    h1: () => lines("# "), h2: () => lines("## "), h3: () => lines("### "), ul: () => lines("- "), ol: () => lines("", true), todo: () => lines("- [ ] "), quote: () => lines("> "),
    callout: () => nbBlock(ta, "> [!tip] Dica\n> "), warn: () => nbBlock(ta, "> [!warn] Atenção\n> "), codeblock: () => nbBlock(ta, "```\n" + sel + "\n```\n"), hr: () => nbBlock(ta, "\n---\n"),
    table: () => nbBlock(ta, "| Coluna 1 | Coluna 2 |\n| --- | --- |\n|  |  |\n"), date: () => nbIns(ta, new Date().toLocaleDateString("pt-BR")), time: () => nbIns(ta, new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })),
    wiki: () => nbIns(ta, "[["), task: () => nbMakeTask(), live: () => nbBlock(ta, "{{tarefas-hoje}}\n") }[k] || (() => 0))();
}
function nbMakeTask() {
  const ta = $("#nb-ta"); if (!ta) return; const v = ta.value, s = ta.selectionStart, a = v.lastIndexOf("\n", s - 1) + 1; let b = v.indexOf("\n", s); if (b < 0) b = v.length;
  const raw = ta.selectionStart !== ta.selectionEnd ? v.slice(ta.selectionStart, ta.selectionEnd).split("\n")[0] : v.slice(a, b), title = raw.replace(/^\s*([-*+]|\d+[.)])\s+(\[[ xX]\]\s+)?/, "").replace(/\[\[#?|\]\]/g, "").trim();
  if (!title) return toast("Escreva o título da tarefa nesta linha e tente de novo");
  const t = addTask(null, { title }); save(); ta.setSelectionRange(a, b); nbIns(ta, `- [ ] [[#${t.ticket || t.title}]]`); toast("Tarefa criada no quadro", "Abrir", () => openTask(t.id)); haptic(8);
}
function nbEnter(ta) {
  const v = ta.value, s = ta.selectionStart; if (s !== ta.selectionEnd) return false; const a = v.lastIndexOf("\n", s - 1) + 1, line = v.slice(a, s), m = line.match(/^(\s*)(?:([-*+])|(\d+)([.)]))\s(\[[ xX]\]\s)?(.*)$/); if (!m) return false;
  if (!m[6].trim()) { nbDel(ta, a, s); return true; }
  nbIns(ta, "\n" + m[1] + (m[2] || (+m[3] + 1) + m[4]) + " " + (m[5] ? "[ ] " : "")); return true;
}
function nbKey(e) {
  const ta = e.target, m = NB.menu;
  if (m && m.items.length) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); m.i = (m.i + (e.key === "ArrowDown" ? 1 : m.items.length - 1)) % m.items.length; nbMenuPaint(ta); return; }
    if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); nbPick(m.i); return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); nbMenuClose(); return; }
  }
  if (e.key === "Escape" && NB.focus) { e.stopPropagation(); NB.focus = false; const el = $(".nb"); if (el) el.classList.remove("focus"); return; }
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.shiftKey && !e.altKey) { const k = e.key.toLowerCase(); if (k === "b" || k === "i" || k === "k") { e.preventDefault(); e.stopPropagation(); return nbFmt(k === "k" ? "link" : k); } }
  if (e.key === "Tab" && !mod) { e.preventDefault(); const v = ta.value, s = ta.selectionStart, en = ta.selectionEnd, a = v.lastIndexOf("\n", s - 1) + 1; if (/^\s*([-*+]|\d+[.)])\s/.test(v.slice(a, v.indexOf("\n", s) < 0 ? v.length : v.indexOf("\n", s))) || s !== en) { let b = v.indexOf("\n", en); if (b < 0) b = v.length; const blk = v.slice(a, b).split("\n").map(l => e.shiftKey ? l.replace(/^( {1,2}|\t)/, "") : "  " + l).join("\n"); ta.setSelectionRange(a, b); nbIns(ta, blk); } else if (!e.shiftKey) nbIns(ta, "  "); return; }
  if (e.key === "Enter" && !e.shiftKey && !mod && nbEnter(ta)) e.preventDefault();
}
function nbCaret(ta) {
  const d = document.createElement("div"), cs = getComputedStyle(ta); ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingLeft", "paddingRight", "paddingBottom", "borderLeftWidth", "borderTopWidth", "boxSizing", "width", "tabSize"].forEach(p => d.style[p] = cs[p]);
  d.style.position = "absolute"; d.style.visibility = "hidden"; d.style.whiteSpace = "pre-wrap"; d.style.wordWrap = "break-word"; d.style.top = "0"; d.style.left = "0"; d.textContent = ta.value.slice(0, ta.selectionStart);
  const sp = document.createElement("span"); sp.textContent = "​"; d.append(sp); ta.parentNode.append(d); const r = { x: sp.offsetLeft, y: sp.offsetTop + (parseFloat(cs.lineHeight) || 24) }; d.remove(); return r;
}
function nbMenuCheck(ta) {
  const s = ta.selectionStart; if (s !== ta.selectionEnd) return nbMenuClose(); const a = ta.value.lastIndexOf("\n", s - 1) + 1, line = ta.value.slice(a, s); let m;
  if ((m = line.match(/\[\[([^\]\n]*)$/))) {
    const q = m[1], from = s - q.length - 2; let items;
    if (q.startsWith("#")) { const k = norm(q.slice(1)); items = state.tasks.filter(t => !t.archived && (!k || norm(t.title + " " + t.ticket).includes(k))).slice(0, 7).map(t => ({ n: (t.ticket ? "#" + t.ticket + " · " : "") + t.title, i: "▢", ins: "[[#" + (t.ticket || t.title) + "]]" })); }
    else { const k = norm(q); items = nbLive().filter(x => x.id !== NB.sel && (!k || norm(nbTitle(x)).includes(k))).slice(0, 6).map(x => ({ n: nbTitle(x), i: x.icon || "📝", ins: "[[" + nbTitle(x) + "]]" })); if (q.trim() && !nbResolve(q.trim())) items.push({ n: "Nova nota “" + q.trim() + "”", i: "＋", ins: "[[" + q.trim() + "]]" }); }
    NB.menu = { kind: "link", from, items, i: 0 };
  } else if ((m = line.match(/(^|\s)\/([\p{L}0-9]*)$/u))) {
    const q = norm(m[2]); NB.menu = { kind: "slash", from: s - m[2].length - 1, items: NB_CMDS.filter(c => !q || norm(c.n + " " + c.k).includes(q)).slice(0, 8).map(c => ({ n: c.n, i: c.i, f: c.f })), i: 0 };
  } else return nbMenuClose();
  if (!NB.menu.items.length) return nbMenuClose(); nbMenuPaint(ta);
}
function nbMenuPaint(ta) {
  const el = $("#nb-menu"), m = NB.menu; if (!el || !m) return; el.hidden = false;
  el.innerHTML = `<div class="nb-mh">${m.kind === "slash" ? "Blocos" : "Ligar a…"}</div>` + m.items.map((it, i) => `<button type="button" role="option" class="${i === m.i ? "on" : ""}" data-act="nbPick" data-i="${i}"><span>${it.i}</span>${esc(it.n)}</button>`).join("");
  let xy; if (m.ve) { const s = getSelection(); let rc = s.rangeCount ? s.getRangeAt(0).getBoundingClientRect() : null; if (!rc || (!rc.top && !rc.left)) rc = (s.anchorNode && s.anchorNode.parentElement || el.parentNode).getBoundingClientRect(); const wr = el.parentNode.getBoundingClientRect(); xy = { x: rc.left - wr.left, y: rc.bottom - wr.top }; } else xy = nbCaret(ta || $("#nb-ta"));
  const w = el.parentNode.clientWidth; el.style.left = Math.max(0, Math.min(xy.x, w - 250)) + "px"; el.style.top = xy.y + 4 + "px";
  const r = el.getBoundingClientRect(), vh = innerHeight; if (r.bottom > vh - 8) el.style.top = Math.max(0, xy.y - r.height - 30) + "px";
  const on = $(".on", el); if (on) on.scrollIntoView({ block: "nearest" });
}
function nbMenuClose() { NB.menu = null; const el = $("#nb-menu"); if (el) el.hidden = true; }
function nbPick(i) {
  if (NB.menu && NB.menu.ve) return nbVePick(i);
  const m = NB.menu; if (!m || !m.items[i]) return; const it = m.items[i], ta = $("#nb-ta"); nbMenuClose(); if (!ta) return; ta.focus(); nbDel(ta, m.from, ta.selectionStart);
  if (m.kind === "link") nbIns(ta, it.ins); else nbFmt(it.f);
}

/* ---------- ações de dados ---------- */
/* ---------- menu de botão direito, copiar/colar e arrastar notas ---------- */
const nbSug = id => ({ nb_diario: ["Trabalho", "Pessoal", "Ideias"], nb_trabalho: ["Reuniões", "Projetos", "Chamados"], nb_pessoal: ["Casa", "Finanças", "Saúde", "Viagens"], nb_faculdade: ["Matérias", "Provas", "Trabalhos"] }[id]) || ["Geral", "Ideias"];
function nbCtxClose() { const m = $("#nbctx"); if (m) m.hidden = true; }
function nbClipSet(n, cut) { NB.clip = { id: n.id, cut: !!cut }; try { navigator.clipboard.writeText(nbMdFile(n)).catch(() => {}); } catch {} toast(cut ? "Nota recortada. Use Colar na seção de destino" : "Nota copiada. Use Colar na seção de destino"); }
function nbWhere(nbId, secId) { const b = nbBook(nbId); return [b ? b.name : "", ...nbSecPath(secId).map(x => x.name)].filter(Boolean).join(" › "); }
function nbCopyTo(n, nbId, secId, dup) {
  const now = Date.now(), c = Object.assign(JSON.parse(JSON.stringify(n)), { id: "nt_" + uid(), nb: nbId, sec: secId, created: now, updated: now, pin: false, trashed: null, date: undefined, lvl: 0, ord: nbNextOrd(nbId, secId) });
  if (dup || (n.nb === nbId && (n.sec || "") === secId)) c.title = nbTitle(n) + " (cópia)";
  state.notes.unshift(c); save(); render(); toast("Cópia criada em " + nbWhere(nbId, secId), "Abrir", () => nbShow(c.id));
}
function nbMoveTo(id, nbId, secId, copy) {
  const n = nbGet(id); if (!n || !nbBook(nbId)) return; if (secId && !state.nsec.some(x => x.id === secId && x.nb === nbId)) secId = "";
  if (copy) return nbCopyTo(n, nbId, secId, false);
  if (n.nb === nbId && (n.sec || "") === secId && !n.trashed) return;
  const a = n.trashed ? [] : nbPages(n.nb, n.sec || ""), i = a.indexOf(n), blk = i < 0 ? [n] : a.slice(i, nbBlockEnd(a, i)), base = n.lvl || 0, o = nbNextOrd(nbId, secId), now = Date.now();
  const old = blk.map(x => ({ x, v: { nb: x.nb, sec: x.sec || "", trashed: x.trashed, updated: x.updated, lvl: x.lvl, ord: x.ord } }));
  blk.forEach((x, k) => { x.nb = nbId; x.sec = secId; x.trashed = null; x.updated = now; x.lvl = Math.max(0, (x.lvl || 0) - base); x.ord = o + k; }); save(); render();
  toast((blk.length > 1 ? `Movida com ${blk.length - 1} subpágina${blk.length > 2 ? "s" : ""} para ` : "Movida para ") + nbWhere(nbId, secId), "Desfazer", () => { old.forEach(({ x, v }) => Object.assign(x, v)); save(); render(); });
}
function nbTrashNote(n) { n.trashed = Date.now(); if (NB.sel === n.id) NB.sel = null; save(); render(); toast("Nota movida para a lixeira", "Desfazer", () => { n.trashed = null; save(); render(); }); }
function nbPaste(nbId, secId) {
  if (!nbBook(nbId)) nbId = state.notebooks.some(b => b.id === NB.nb) ? NB.nb : state.notebooks[0].id; secId = secId && state.nsec.some(x => x.id === secId && x.nb === nbId) ? secId : "";
  const c = NB.clip && nbGet(NB.clip.id);
  if (c) { if (NB.clip.cut) { NB.clip = null; return nbMoveTo(c.id, nbId, secId, false); } return nbCopyTo(c, nbId, secId, false); }
  const mk = t => { t = (t || "").trim(); if (!t) return toast("Nada para colar"); const l = t.split("\n")[0].replace(/^#+\s*/, "").slice(0, 80); nbNew("", { title: l, body: t, nb: nbId, sec: secId }); };
  try { navigator.clipboard.readText().then(mk, () => toast("Nada para colar")); } catch { toast("Nada para colar"); }
}
function nbCtxOpen(html, x, y) {
  let m = $("#nbctx"); if (!m) { m = document.createElement("div"); m.id = "nbctx"; m.className = "ctx nbctx"; m.setAttribute("role", "menu"); document.body.appendChild(m); }
  m.innerHTML = html; m.hidden = false; m.style.left = "0px"; m.style.top = "0px";
  m.style.left = clamp(x, 6, Math.max(6, innerWidth - m.offsetWidth - 6)) + "px"; m.style.top = clamp(y, 6, Math.max(6, innerHeight - m.offsetHeight - 6)) + "px";
}
function nbCtxNote(id, x, y) {
  const n = nbGet(id); if (!n) return; const tg = nbTarget(); NB.ctx = { id, nb: tg.nb, sec: tg.sec }; const b = (k, i, l, v, w, cls) => `<button type="button" role="menuitem"${cls ? ` class="${cls}"` : ""} data-act="nbC" data-k="${k}"${v !== undefined ? ` data-v="${v}"` : ""}${w !== undefined ? ` data-w="${w}"` : ""}><span class="nbc-i">${i}</span>${l}</button>`;
  let h = `<div class="ctx-t" style="--pc:oklch(.6 .14 ${(nbBook(n.nb) || {}).hue || 190})">${esc(nbTitle(n))}</div>`;
  if (n.trashed) h += b("rest", "↩", "Restaurar") + b("kill", "🗑", "Apagar de vez", undefined, undefined, "danger");
  else {
    h += b("open", "📖", "Abrir") + b("fav", n.fav ? "★" : "☆", n.fav ? "Tirar dos favoritos" : "Favoritar") + b("pin", "📌", n.pin ? "Desafixar" : "Fixar no topo") + "<hr>"
      + b("cut", "✂", "Recortar") + b("copy", "⧉", "Copiar") + b("dup", "➕", "Duplicar") + b("paste", "📋", "Colar em " + esc(nbWhere(tg.nb, tg.sec)), tg.nb, tg.sec) + "<hr>"
      + (n.sec !== undefined && nbPgCtx(n.id) ? b("pgsub", "↳", "Nova subpágina") + b("pglv", "⇥", "Tornar subpágina", 1) + (n.lvl ? b("pglv", "⇤", "Promover (subir um nível)", -1) : "") + "<hr>" : "")
      + `<span class="lbl">Mover para</span><div class="nbc-mv">${state.notebooks.map(k => `<button type="button" role="menuitem" class="${n.nb === k.id && !n.sec ? "on" : ""}" data-act="nbC" data-k="mv" data-v="${k.id}"><span class="nbc-i">${k.icon}</span>${esc(k.name)}</button>${nbTreeFlat(k.id).map(([x, d]) => `<button type="button" role="menuitem" class="sub${n.sec === x.id ? " on" : ""}" style="--ch:${x.hue};--d:${d}" data-act="nbC" data-k="mv" data-v="${k.id}" data-w="${x.id}">${esc(x.name)}</button>`).join("")}`).join("")}</div><hr>`
      + b("exp", "⬇", "Exportar .md") + b("del", "🗑", "Excluir", undefined, undefined, "danger");
  }
  nbCtxOpen(h, x, y);
}
function nbTarget() { const nbId = state.notebooks.some(b => b.id === NB.nb) ? NB.nb : (nbBook("nb_pessoal") ? "nb_pessoal" : state.notebooks[0].id); return { nb: nbId, sec: NB.sec && NB.sec !== "none" && nbSecs(nbId).some(x => x.id === NB.sec) ? NB.sec : "" }; }
function nbCtxSec(id, x, y) {
  const s = state.nsec.find(k => k.id === id); if (!s) return; NB.ctx = { id: null, nb: s.nb, sec: s.id };
  const b = (k, i, l, v, w, cls) => `<button type="button" role="menuitem"${cls ? ` class="${cls}"` : ""} data-act="nbC" data-k="${k}"${v !== undefined ? ` data-v="${v}"` : ""}${w !== undefined ? ` data-w="${w}"` : ""}><span class="nbc-i">${i}</span>${l}</button>`;
  const d = nbDepth(s), lv = nbLvName(d);
  nbCtxOpen(`<div class="ctx-t" style="--pc:oklch(.6 .14 ${s.hue})">${lv}: ${esc(s.name)}</div>` + b("new", "➕", "Nova página aqui", s.nb, s.id) + b("paste", "📋", "Colar página aqui", s.nb, s.id) + (d < 2 ? b("secadd", "🗂️", "Nova " + nbLvName(d + 1).toLowerCase() + " dentro", s.id, s.nb) : "") + "<hr>" + b("secedit", "✎", "Renomear / cor", s.id) + b("secmv", "↑", "Subir na lista", s.id, -1) + b("secmv", "↓", "Descer na lista", s.id, 1) + (d ? b("seclv", "⇤", "Subir um nível", s.id, -1) : "") + (d < 2 ? b("seclv", "⇥", "Colocar dentro da de cima", s.id, 1) : "") + b("secdel", "🗑", "Excluir " + lv.toLowerCase(), s.id, undefined, "danger"), x, y);
}
function nbCtxBook(id, x, y) {
  const bk = nbBook(id); if (!bk) return; NB.ctx = { id: null, nb: id, sec: "" };
  const b = (k, i, l, v, w, cls) => `<button type="button" role="menuitem"${cls ? ` class="${cls}"` : ""} data-act="nbC" data-k="${k}"${v !== undefined ? ` data-v="${v}"` : ""}${w !== undefined ? ` data-w="${w}"` : ""}><span class="nbc-i">${i}</span>${l}</button>`;
  const falt = nbKids(id, "").length ? [] : nbSug(id);
  nbCtxOpen(`<div class="ctx-t" style="--pc:oklch(.6 .14 ${bk.hue})">${bk.icon} ${esc(bk.name)}</div>` + b("bopen", "📖", "Abrir caderno", id) + b("bsec", "🗂️", "Adicionar seção", id)
    + (falt.length ? b("bsug", "✨", "Criar seções sugeridas (" + falt.map(esc).join(", ") + ")", id) : "") + "<hr>"
    + b("new", "➕", "Nova página neste caderno", id, "") + b("paste", "📋", "Colar página aqui", id, "") + "<hr>"
    + b("bedit", "✎", "Renomear / ícone / cor", id) + b("bdel", "🗑", "Excluir caderno", id, undefined, "danger"), x, y);
}
function nbCtxList(x, y) { const tg = nbTarget(); NB.ctx = { id: null, nb: tg.nb, sec: tg.sec }; const w = esc(nbWhere(tg.nb, tg.sec));
  nbCtxOpen(`<div class="ctx-t" style="--pc:var(--accent)">${w}</div><button type="button" role="menuitem" data-act="nbC" data-k="new" data-v="${tg.nb}" data-w="${tg.sec}"><span class="nbc-i">➕</span>Nova nota aqui</button><button type="button" role="menuitem" data-act="nbC" data-k="paste" data-v="${tg.nb}" data-w="${tg.sec}"><span class="nbc-i">📋</span>Colar aqui</button>`, x, y);
}
/* destino de um arraste: devolve {nb, sec} | {fav} | {trash} | null */
function nbDropTarget(el) {
  if (!el) return null; const a = el.dataset.act, id = el.dataset.id;
  if (a === "nbSec") { if (id === "") return el.dataset.nb && nbBook(el.dataset.nb) ? { nb: el.dataset.nb, sec: "" } : null; if (id === "none") { const k = el.dataset.nb || NB.nb; return nbBook(k) ? { nb: k, sec: "" } : null; } const s = nbSecById(id); return s ? { nb: s.nb, sec: s.id } : null; }
  if (a === "nbBook") { if (id === "trash") return { trash: 1 }; if (id === "fav") return { fav: 1 }; if (id === "all") return null; return nbBook(id) ? { nb: id, sec: "" } : null; }
  return null;
}
(function nbDnd() {
  let dragId = null, lp = 0, lpT = 0;
  const tgt = e => e.target.closest && e.target.closest(".nb-tab[data-act='nbSec'], .nb-row[data-act='nbBook'], .nb-row.sub[data-act='nbSec'], .nb-chip[data-act='nbSec']");
  const clr = () => $$(".dropt, .dropb, .dropa, .dropc").forEach(x => x.classList.remove("dropt", "dropb", "dropa", "dropc"));
  const pgT = e => { if (!nbHier()) return null; const it = e.target.closest && e.target.closest(".nb-item.pg"); if (!it || it.dataset.id === dragId) return null; const c = nbPgCtx(dragId); if (c && c.a.slice(c.i, c.e).some(x => x.id === it.dataset.id)) return null; const r = it.getBoundingClientRect(), lv = +(getComputedStyle(it).getPropertyValue("--lv") || 0); return { it, pos: e.clientY < r.top + r.height / 2 ? "b" : e.clientX > r.left + 70 + lv * 18 ? "c" : "a" }; };
  document.addEventListener("dragstart", e => { const it = e.target.closest && e.target.closest(".nb-item"); if (!it || it.getAttribute("draggable") !== "true") return; dragId = it.dataset.id; nbCtxClose(); try { e.dataTransfer.setData("text/plain", "orbita-nb:" + dragId); e.dataTransfer.effectAllowed = "copyMove"; } catch {} it.classList.add("dragging"); const nv = $(".nb-nav"); if (nv) nv.classList.add("dragging"); });
  document.addEventListener("dragend", () => { dragId = null; clr(); $$(".nb-item.dragging").forEach(x => x.classList.remove("dragging")); const nv = $(".nb-nav"); if (nv) nv.classList.remove("dragging"); });
  document.addEventListener("dragover", e => { if (!dragId) return; const p = pgT(e); clr(); if (p) { e.preventDefault(); e.dataTransfer.dropEffect = "move"; p.it.classList.add("drop" + p.pos); return; } const t = tgt(e); if (t && nbDropTarget(t)) { e.preventDefault(); e.dataTransfer.dropEffect = e.ctrlKey ? "copy" : "move"; t.classList.add("dropt"); } });
  document.addEventListener("drop", e => { if (!dragId) return; const p = pgT(e); if (p) { const id = dragId; clr(); e.preventDefault(); dragId = null; return nbPgDrop(id, p.it.dataset.id, p.pos); } const t = tgt(e), d = nbDropTarget(t), id = dragId; clr(); if (!d) return; e.preventDefault(); dragId = null;
    if (d.trash) { const n = nbGet(id); if (n) nbTrashNote(n); } else if (d.fav) { const n = nbGet(id); if (n) { n.fav = true; save(); render(); toast("Nota nos favoritos"); } } else nbMoveTo(id, d.nb, d.sec, e.ctrlKey);
    const nv = $(".nb-nav"); if (nv) nv.classList.remove("dragging"); });
  document.addEventListener("contextmenu", e => {
    if (ui.view !== "notas" || e.target.closest("input,textarea,#nb-ta,#nb-ve")) return;
    const it = e.target.closest(".nb-item"), tb = e.target.closest(".nb-tab[data-act='nbSec'], .nb-chip[data-act='nbSec']"), sr = e.target.closest(".nb-row.sub[data-act='nbSec']"), ls = e.target.closest("#nb-items, .nb-lh");
    const bk = e.target.closest(".nb-brow, .nb-row[data-act='nbBook']"), bkId = bk && (bk.dataset.id || (bk.querySelector("[data-act='nbBook']") || {}).dataset && bk.querySelector("[data-act='nbBook']").dataset.id);
    if (bk && bkId && nbBook(bkId)) { e.preventDefault(); nbCtxBook(bkId, e.clientX, e.clientY); return; }
    if (it) { e.preventDefault(); nbCtxNote(it.dataset.id, e.clientX, e.clientY); }
    else if ((tb || sr) && (tb || sr).dataset.id && (tb || sr).dataset.id !== "none") { e.preventDefault(); nbCtxSec((tb || sr).dataset.id, e.clientX, e.clientY); }
    else if (ls && NB.nb !== "trash") { e.preventDefault(); nbCtxList(e.clientX, e.clientY); }
  });
  /* toque longo (celular) */
  document.addEventListener("touchstart", e => { const it = e.target.closest && e.target.closest(".nb-item"); clearTimeout(lp); if (!it || ui.view !== "notas" || e.touches.length !== 1) return; const t = e.touches[0]; lp = setTimeout(() => { lpT = Date.now(); nbCtxNote(it.dataset.id, t.clientX, t.clientY); }, 550); }, { passive: true });
  ["touchmove", "touchend", "touchcancel", "scroll"].forEach(ev => document.addEventListener(ev, () => clearTimeout(lp), { passive: true, capture: true }));
  document.addEventListener("click", e => { if (Date.now() - lpT < 700) { lpT = 0; e.stopPropagation(); e.preventDefault(); return; } const m = $("#nbctx"); if (m && !m.hidden && !e.target.closest("#nbctx")) nbCtxClose(); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") nbCtxClose(); const it = e.target.closest && e.target.closest(".nb-item"); if (it && (e.key === "Enter" || e.key === " ") && e.target === it) { e.preventDefault(); it.click(); } else if (it && e.key === "ContextMenu") { e.preventDefault(); const r = it.getBoundingClientRect(); nbCtxNote(it.dataset.id, r.left + 30, r.top + 20); } });
  window.addEventListener("resize", nbCtxClose); window.addEventListener("hashchange", nbCtxClose);
})();
function nbNew(k, props) {
  const t = NB_TPL.find(x => x.k === k) || NB_TPL[0], now = Date.now(), nbId = props && props.nb || t.nb || (state.notebooks.some(b => b.id === NB.nb) ? NB.nb : "nb_pessoal"), n = Object.assign({ id: "nt_" + uid(), title: nbFill(t.title || ""), body: nbFill(t.body), nb: nbBook(nbId) ? nbId : state.notebooks[0].id, sec: (nbId === NB.nb && NB.sec && NB.sec !== "none" && nbSecs(nbId).some(x => x.id === NB.sec)) ? NB.sec : "", tags: [], icon: "", cover: null, fav: false, pin: false, created: now, updated: now }, props || {});
  if (n.after) { const af = n.after; delete n.after; state.notes.unshift(n); nbPlace(n, af, n.lvl); } else { if (n.ord == null) n.ord = nbNextOrd(n.nb, n.sec); state.notes.unshift(n); }
  save(); nbShow(n.id, true); return n;
}
function nbShow(id, fresh) { const n = nbGet(id); if (!n) return; NB.sel = id; NB.graph = false; NB.pane = "edit"; NB.side = false; NB.tpl = false; NB.emo = false; NB.fresh = !!fresh; if (n.trashed) NB.nb = "trash"; else if (NB.nb !== "all" && NB.nb !== "fav" && (NB.nb !== n.nb || (NB.sec && nbHier() && nbCont() !== (n.sec || "")))) { NB.nb = n.nb; NB.sec = n.sec || (nbKids(n.nb, "").length ? "none" : ""); } NB.q = ""; NB.tag = ""; if (ui.view !== "notas") location.hash = "notas"; else render(); }
function nbDaily(key) {
  key = key || dkey(Date.now()); let n = nbLive().find(x => x.date === key);
  if (!n) { n = nbNew("diario", { title: nbDateLong(key), date: key, nb: nbBook("nb_diario") ? "nb_diario" : state.notebooks[0].id, icon: "📔", cover: null }); return; }
  nbShow(n.id);
}
function nbMdFile(n) { const b = nbBook(n.nb); return `---\ntitle: ${nbTitle(n)}\ncaderno: ${b ? b.name : ""}\n${nbSecOf(n) ? "secao: " + nbSecOf(n).name + "\n" : ""}tags: [${nbTagsOf(n).join(", ")}]\ncriada: ${new Date(n.created).toISOString()}\natualizada: ${new Date(n.updated).toISOString()}\n---\n\n${n.body}\n`; }
function nbImportText(name, txt, dest) {
  let body = String(txt).replace(/^\uFEFF/, "").replace(/\r/g, ""), title = name.replace(/\.(md|markdown|txt)$/i, ""), tags = [], nb = null, sec = "", created = 0; const fm = body.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) { body = body.slice(fm[0].length).replace(/^\n+/, ""); const g1 = k => { const m = fm[1].match(new RegExp("^" + k + ":\\s*(.+)$", "mi")); return m ? m[1].trim().replace(/^["']|["']$/g, "") : ""; };
    if (g1("title")) title = g1("title"); const g = fm[1].match(/^tags:\s*\[?(.*?)\]?\s*$/m); if (g) tags = g[1].split(",").map(x => x.trim().replace(/^#/, "").replace(/^["']|["']$/g, "")).filter(Boolean);
    const cb = norm(g1("caderno")); if (cb) { const b = state.notebooks.find(b => norm(b.name) === cb); if (b) { nb = b.id; const sn = norm(g1("secao") || g1("seção")); const sc = sn && state.nsec.find(k => k.nb === b.id && norm(k.name) === sn); if (sc) sec = sc.id; } }
    const cr = Date.parse(g1("criada") || g1("created") || g1("date")); if (cr) created = cr; }
  if (dest && dest.nb) { nb = dest.nb; sec = dest.sec || ""; }
  if (!nb) nb = state.notebooks.some(b => b.id === NB.nb) ? NB.nb : (state.notebooks.find(b => b.id === "nb_pessoal") || state.notebooks[0] || {}).id;
  if (!sec && !dest && NB.sec && state.nsec.some(k => k.id === NB.sec && k.nb === nb)) sec = NB.sec;
  const now = Date.now(), n = { id: "nt_" + uid(), title, body, nb, sec, tags, icon: "", cover: null, fav: false, pin: false, created: created || now, updated: now, lvl: 0, ord: nbNextOrd(nb, sec) }; state.notes.unshift(n); return n;
}
/* arrastar arquivos .md / .txt para o Notebook cria notas (soltar sobre um caderno ou seção coloca a nota lá) */
(function () {
  let cnt = 0, box = null; const isF = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files"), on = () => ui.view === "notas" && !ui.drawer && !ui.overlay;
  const show = v => { if (v && !box) { box = document.createElement("div"); box.id = "nb-drop"; box.innerHTML = `<div><b>⬇ Solte para importar</b><span>Arquivos .md ou .txt viram notas. Solte sobre um caderno ou seção para colocar lá.</span></div>`; document.body.appendChild(box); } if (!v && box) { box.remove(); box = null; } };
  const where = e => { const el = e.target.closest && e.target.closest(".nb-tab[data-act='nbSec'], .nb-row[data-act='nbBook'], .nb-row.sub[data-act='nbSec']"); const d = el && nbDropTarget(el); return d && d.nb ? d : null; };
  document.addEventListener("dragenter", e => { if (!on() || !isF(e)) return; cnt++; show(true); });
  document.addEventListener("dragleave", e => { if (!on() || !isF(e)) return; if (--cnt <= 0) { cnt = 0; show(false); } });
  document.addEventListener("dragover", e => { if (!on() || !isF(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; $$(".dropt").forEach(x => x.classList.remove("dropt")); const el = e.target.closest && e.target.closest(".nb-tab[data-act='nbSec'], .nb-row[data-act='nbBook'], .nb-row.sub[data-act='nbSec']"); if (el && where(e)) el.classList.add("dropt"); });
  document.addEventListener("drop", async e => { if (!on() || !isF(e)) return; cnt = 0; show(false); $$(".dropt").forEach(x => x.classList.remove("dropt")); const all = [...e.dataTransfer.files], fs = all.filter(f => /\.(md|markdown|txt)$/i.test(f.name) || /^text\/(plain|markdown)/.test(f.type));
    if (!fs.length) { if (!all.some(f => /^image\//.test(f.type))) { e.preventDefault(); toast("Só arquivos .md ou .txt viram notas"); } return; }
    e.preventDefault(); e.stopPropagation(); const d = where(e); let last = null, c = 0; for (const f of fs) { try { last = nbImportText(f.name, await f.text(), d); c++; } catch {} }
    if (!c) return toast("Não consegui ler esses arquivos"); save(); if (d) { NB.nb = d.nb; NB.sec = d.sec || ""; } else if (!state.notebooks.some(b => b.id === NB.nb)) NB.nb = "all"; NB.sel = null; render(); if (last) nbShow(last.id); toast(c === 1 ? `Nota “${nbTitle(last)}” importada` : `${c} notas importadas`); }, true);
})();
