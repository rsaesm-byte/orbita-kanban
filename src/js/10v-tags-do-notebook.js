/* ===== Tags do Notebook: no topo de cada página, coloridas, editáveis, apagáveis, sem repetição e com sugestões
   tiradas do texto da página aberta. A tag é guardada por uma “chave” sem acento e sem maiúscula (vpn, impressora-hp),
   então “VPN”, “vpn” e “#Vpn” são a mesma tag. O nome bonito e a cor ficam em state.ntags[chave] = { name, hue }. ===== */
const ntgKey = s => norm(String(s || "")).trim().replace(/^#+/, "").replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const ntgReg = () => (state.ntags = state.ntags || {});
const ntgAutoHue = k => { let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return HUES[h % HUES.length]; };
const ntgInfo = k => ntgReg()[k] || { name: k, hue: ntgAutoHue(k) };
const ntgName = k => ntgInfo(k).name;
function ntgEnsure(name) { const k = ntgKey(name); if (!k) return ""; const r = ntgReg(); if (!r[k]) r[k] = { name: String(name).trim().replace(/^#+/, "").replace(/\s+/g, " ").slice(0, 40) || k, hue: ntgAutoHue(k) }; return k; }
/* as tags de uma página: as do topo + as escritas no texto com # (todas já como chave) */
nbTagsOf = function (n) {
  const m = new Set((n.tags || []).map(ntgKey).filter(Boolean));
  (String(n.body).replace(/```[\s\S]*?```/g, "").match(/(?:^|[\s(])#([\p{L}][\p{L}\p{N}_-]*)/gu) || []).forEach(x => { const k = ntgKey(x.replace(/^[\s(]*#/, "")); if (k) m.add(k); });
  return [...m];
};
/* arruma dados antigos: tags viram chaves e ganham registro (nome e cor) */
function ntgMigrate() {
  if (!state.notes) return; let ch = false;
  state.notes.forEach(n => { if (!Array.isArray(n.tags) || !n.tags.length) return; const ks = []; n.tags.forEach(t => { const k = ntgEnsure(t); if (k && !ks.includes(k)) ks.push(k); }); if (ks.join() !== n.tags.join()) { n.tags = ks; ch = true; } });
  (state.notes || []).forEach(n => !n.trashed && nbTagsOf(n).forEach(k => { if (!ntgReg()[k]) { ntgReg()[k] = { name: k, hue: ntgAutoHue(k) }; ch = true; } }));
  return ch;
}
const ntgStyle = k => `--h:${ntgInfo(k).hue}`;
const ntgCount = k => nbLive().filter(n => nbTagsOf(n).includes(k)).length;
/* ---------- sugestões a partir do texto da página ---------- */
const NTG_STOP = new Set(("a o e é de da do das dos em no na nos nas um uma uns umas para pra por com sem que se ao aos à às ou mas mais menos muito muita " +
  "como quando onde qual quais quem isso isto esse essa este esta esses essas estes estas aquele aquela ele ela eles elas eu voce você nos nós seu sua seus suas meu minha " +
  "ter tem têm tinha ser são foi era está estão estar fazer faz feito pode podem deve devem vai vão já não sim também então depois antes sobre entre até cada todo toda todos todas " +
  "outro outra outros outras mesmo mesma aqui ali lá assim bem só apenas ainda pelo pela pelos pelas numa num dela dele deles delas desta deste nesta neste nessa nesse " +
  "clique clicar abrir abra selecione selecionar opção opções tela botão janela passo passos seguir seguinte seguintes exemplo item itens texto página pdf manual imagem imagens " +
  "the and for with from this that are you your will have has not can all into").split(" "));
function ntgSuggest(n, max = 6) {
  const have = new Set(nbTagsOf(n)); if (!n) return [];
  const clean = s => String(s || "").replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, " $1 ").replace(/\[([^\]]*)\]\([^)]*\)/g, " $1 ").replace(/https?:\/\/\S+/g, " ").replace(/<[^>]+>/g, " ").replace(/[`*_>#~=|]/g, " ");
  const title = clean(n.title), body = clean(n.body).slice(0, 20000), sc = new Map(), nm = new Map();
  const feed = (txt, w) => (txt.match(/[\p{L}][\p{L}\p{N}-]{1,}/gu) || []).forEach(raw => {
    const acro = /^[A-Z0-9]{2,6}$/.test(raw) && /[A-Z]/.test(raw), k = ntgKey(raw);
    if (!k || k.length > 30 || NTG_STOP.has(norm(raw)) || /^\d+$/.test(k) || (!acro && k.length < 4)) return;
    sc.set(k, (sc.get(k) || 0) + w + (acro ? 1 : 0)); if (!nm.has(k) || acro) nm.set(k, acro ? raw : raw.toLowerCase());
  });
  feed(title, 4); feed(body, 1);
  const reg = ntgReg(); Object.keys(reg).forEach(k => { if (sc.has(k)) sc.set(k, sc.get(k) + 6); });   // tags que já existem e aparecem no texto vêm primeiro
  return [...sc].filter(([k, v]) => !have.has(k) && (v >= 2 || reg[k])).sort((a, b) => b[1] - a[1]).slice(0, max).map(([k]) => ({ k, name: reg[k] ? reg[k].name : nm.get(k), known: !!reg[k] }));
}
/* ---------- a barra de tags no topo da página ---------- */
function ntgBarHtml(n, ro) {
  const ks = nbTagsOf(n), own = new Set((n.tags || []).map(ntgKey));
  const chip = k => `<span class="ntg" style="${ntgStyle(k)}"><button type="button" class="ntg-l" data-act="nbTag" data-v="${esc(k)}" title="Ver todas as páginas com esta tag">#${esc(ntgName(k))}</button>${ro ? "" : own.has(k) ? `<button type="button" class="ntg-x" data-act="ntgRm" data-v="${esc(k)}" aria-label="Tirar a tag ${esc(ntgName(k))}">×</button>` : `<span class="ntg-in-txt" title="Escrita no texto com #">✎</span>`}</span>`;
  if (ro) return ks.length ? `<div class="nb-tagbar ro">${ks.map(chip).join("")}</div>` : "";
  const sug = ntgSuggest(n);
  return `<div class="nb-tagbar" data-id="${n.id}"><span class="ntg-ic" aria-hidden="true">🏷️</span>${ks.map(chip).join("")}<span class="ntg-add"><input class="ntg-inp" id="ntg-inp" placeholder="${ks.length ? "+ tag" : "Adicionar tag…"}" autocomplete="off" aria-label="Adicionar tag à página" data-ntg="1"><div class="ntg-dd" id="ntg-dd" role="listbox" hidden></div></span><button type="button" class="ntg-gear" data-act="ntgManage" title="Gerenciar tags: cor, nome e apagar" aria-label="Gerenciar tags">⚙</button>
    <div class="ntg-sug" id="ntg-sug">${ntgSugHtml(sug)}</div></div>`;
}
const ntgSugHtml = sug => sug.length ? `<span class="ntg-sl">Sugestões:</span>${sug.map(s => `<button type="button" class="ntg-s${s.known ? " known" : ""}" data-act="ntgAddS" data-v="${esc(s.name)}" style="${s.known ? ntgStyle(s.k) : ""}" title="${s.known ? "Tag que você já usa" : "Palavra que aparece nesta página"}">+ #${esc(s.name)}</button>`).join("")}` : "";
{ const _ed = nbEditor; nbEditor = function (...a) {
  const h = _ed.apply(this, a), n = nbGet(NB.sel); if (!n) return h;
  const bar = ntgBarHtml(n, !!n.trashed); if (!bar) return h;
  const i = h.search(/<div class="nb-rib|<div class="nb-tb"|<div class="nb-vwrap"|<div class="nb-split"/); return i < 0 ? h : h.slice(0, i) + bar + h.slice(i);
}; }
/* cores e nomes bonitos nas tags da lista de páginas e do menu lateral */
{ const _it = nbItemHtml; nbItemHtml = function (...a) { return _it.apply(this, a).replace(/<span class="nb-tg2">#([^<]+)<\/span>/g, (m, t) => { const k = ntgKey(unesc(t)); return `<span class="nb-tg2 ntg-mini" style="${ntgStyle(k)}">#${esc(ntgName(k))}</span>`; }); }; }
{ const _sd = nbSide; nbSide = function (...a) { return _sd.apply(this, a).replace(/class="chip( on)?" data-act="nbTag" data-v="([^"]*)">#([^<]*) <small>/g, (m, on, v) => { const k = ntgKey(unesc(v)); return `class="chip ntg-side${on || ""}" style="${ntgStyle(k)}" data-act="nbTag" data-v="${esc(k)}">#${esc(ntgName(k))} <small>`; }).replace(/<div class="nb-lbl">Tags<\/div>/, `<div class="nb-lbl">Tags <button type="button" class="nb-lbl-btn" data-act="ntgManage" title="Gerenciar tags" aria-label="Gerenciar tags">⚙</button></div>`); }; }
/* ---------- adicionar, tirar ---------- */
function ntgAdd(n, name) {
  const k0 = ntgKey(name); if (!k0) return toast("Use letras ou números na tag");
  const had = !!ntgReg()[k0], k = ntgEnsure(name); n.tags = (n.tags || []).map(ntgKey).filter(Boolean);
  if (nbTagsOf(n).includes(k)) { toast(`#${ntgName(k)} já está nesta página`); return false; }
  n.tags.push(k); n.updated = Date.now(); save();
  if (had && norm(name.replace(/^#/, "")) !== norm(ntgName(k))) toast(`Usei a tag que já existe: #${ntgName(k)}`);
  return true;
}
function ntgRefresh(focus) {
  const n = nbGet(NB.sel), bar = $(".nb-tagbar"); if (!n || !bar) return;
  bar.outerHTML = ntgBarHtml(n, !!n.trashed);
  const l = $("#nb-items"); if (l) l.innerHTML = nbItems(); const sd = $(".nb-side"); if (sd && typeof nbSide === "function") { const y = sd.scrollTop; sd.innerHTML = nbSide(); sd.scrollTop = y; }
  if (focus) { const i = $("#ntg-inp"); i && i.focus(); }
}
acts.ntgRm = el => { const n = nbGet(NB.sel); if (!n) return; const k = el.dataset.v; n.tags = (n.tags || []).map(ntgKey).filter(x => x && x !== k); n.updated = Date.now(); save(); ntgRefresh(); };
acts.ntgAddS = el => { const n = nbGet(NB.sel); if (!n) return; if (ntgAdd(n, el.dataset.v)) ntgRefresh(); };
/* caixa de digitar com lista de tags (as que já existem primeiro) */
const NTGD = { i: 0, items: [] };
function ntgDdFill(inp) {
  const dd = $("#ntg-dd"), n = nbGet(NB.sel); if (!dd || !n) return;
  const q = ntgKey(inp.value), have = new Set(nbTagsOf(n)), reg = ntgReg(), out = [];
  Object.keys(reg).filter(k => !have.has(k) && (!q || k.includes(q) || norm(reg[k].name).includes(norm(inp.value)))).sort((a, b) => (b.startsWith(q) - a.startsWith(q)) || ntgCount(b) - ntgCount(a) || a.localeCompare(b)).slice(0, 8).forEach(k => out.push({ k, name: reg[k].name, t: "tag" }));
  if (!q) ntgSuggest(n, 5).filter(s => !s.known).forEach(s => out.push({ k: s.k, name: s.name, t: "sug" }));
  if (q && !reg[q] && !have.has(q)) out.push({ k: q, name: inp.value.trim().replace(/^#+/, ""), t: "new" });
  if (q && have.has(q)) out.unshift({ k: q, name: ntgName(q), t: "have" });
  NTGD.items = out; NTGD.i = Math.min(NTGD.i, Math.max(0, out.length - 1));
  dd.hidden = !out.length;
  dd.innerHTML = out.map((o, j) => `<button type="button" role="option" class="ntg-o${j === NTGD.i ? " on" : ""}${o.t === "have" ? " dis" : ""}" data-j="${j}" style="${o.t === "tag" || o.t === "have" ? ntgStyle(o.k) : ""}"><span class="ntg-dot"></span>${o.t === "new" ? `Criar tag <b>#${esc(o.name)}</b>` : o.t === "have" ? `#${esc(o.name)} <small>já está nesta página</small>` : `#${esc(o.name)}${o.t === "sug" ? " <small>sugestão do texto</small>" : ` <small>${ntgCount(o.k)} pág.</small>`}`}</button>`).join("");
}
function ntgPick(j) { const o = NTGD.items[j], n = nbGet(NB.sel); if (!o || !n || o.t === "have") return; if (ntgAdd(n, o.t === "tag" ? ntgName(o.k) : o.name)) ntgRefresh(true); }
document.addEventListener("input", e => { if (e.target && e.target.id === "ntg-inp") { NTGD.i = 0; ntgDdFill(e.target); } }, true);
document.addEventListener("focusin", e => { if (e.target && e.target.id === "ntg-inp") ntgDdFill(e.target); });
document.addEventListener("focusout", e => { if (e.target && e.target.id === "ntg-inp") setTimeout(() => { const dd = $("#ntg-dd"), a = document.activeElement; if (dd && !(a && (a.id === "ntg-inp" || dd.contains(a)))) dd.hidden = true; }, 150); });
document.addEventListener("keydown", e => {
  const inp = e.target; if (!inp || inp.id !== "ntg-inp") return; const dd = $("#ntg-dd");
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!NTGD.items.length) return; NTGD.i = (NTGD.i + (e.key === "ArrowDown" ? 1 : -1) + NTGD.items.length) % NTGD.items.length; ntgDdFill(inp); return; }
  if (e.key === "Enter" || e.key === "," || e.key === "Tab" && inp.value.trim()) { if (!inp.value.trim() && e.key !== "Enter") return; e.preventDefault(); e.stopPropagation();
    if (dd && !dd.hidden && NTGD.items.length && (NTGD.items[NTGD.i].t !== "sug" || !inp.value.trim())) return ntgPick(NTGD.i);
    const n = nbGet(NB.sel); if (n && inp.value.trim() && ntgAdd(n, inp.value)) ntgRefresh(true); return; }
  if (e.key === "Escape") { if (dd) dd.hidden = true; inp.blur(); e.stopPropagation(); return; }
  if (e.key === "Backspace" && !inp.value) { const n = nbGet(NB.sel); if (n && (n.tags || []).length) { e.preventDefault(); const k = ntgKey(n.tags[n.tags.length - 1]); n.tags = n.tags.map(ntgKey).filter(x => x && x !== k); save(); ntgRefresh(true); toast(`Tirei #${ntgName(k)}`); } }
}, true);
document.addEventListener("mousedown", e => { const o = e.target.closest && e.target.closest(".ntg-o"); if (!o) return; e.preventDefault(); ntgPick(+o.dataset.j); });
/* as sugestões acompanham o texto: quando a pessoa para de escrever, recalcula */
{ let t; document.addEventListener("input", e => { if (!e.target || !(e.target.id === "nb-ve" || e.target.id === "nb-ta" || e.target.id === "nb-title")) return; clearTimeout(t); t = setTimeout(() => { const n = nbGet(NB.sel), s = $("#ntg-sug"); if (n && s) s.innerHTML = ntgSugHtml(ntgSuggest(n)); }, 1500); }); }
/* ---------- gerenciar: cor, nome, apagar (sem nomes repetidos) ---------- */
function ntgRename(k, name) {
  const reg = ntgReg(), nk = ntgKey(name), clean = String(name).trim().replace(/^#+/, "").replace(/\s+/g, " ").slice(0, 40);
  if (!nk) { toast("Use letras ou números no nome"); return false; }
  if (nk !== k && reg[nk]) { toast(`Já existe a tag #${reg[nk].name}. Não dá para ter duas iguais.`); return false; }
  const info = ntgInfo(k); delete reg[k]; reg[nk] = { ...info, name: clean };
  if (nk !== k) state.notes.forEach(n => {
    if (Array.isArray(n.tags) && n.tags.some(t => ntgKey(t) === k)) n.tags = [...new Set(n.tags.map(t => ntgKey(t) === k ? nk : ntgKey(t)))];
    const nb = String(n.body).replace(/(^|[\s(])#([\p{L}][\p{L}\p{N}_-]*)/gu, (m, a, t) => ntgKey(t) === k ? a + "#" + clean.replace(/\s+/g, "-") : m); if (nb !== n.body) { n.body = nb; n.updated = Date.now(); }
  });
  if (NB.tag === k) NB.tag = nk; save(); return true;
}
function ntgDelete(k) {
  delete ntgReg()[k];
  state.notes.forEach(n => {
    if (Array.isArray(n.tags)) n.tags = n.tags.map(ntgKey).filter(x => x && x !== k);
    const nb = String(n.body).replace(/(^|[\s(])#([\p{L}][\p{L}\p{N}_-]*)/gu, (m, a, t) => ntgKey(t) === k ? a + t : m); if (nb !== n.body) n.body = nb;   // no texto, a palavra fica, só sai o #
  });
  if (NB.tag === k) NB.tag = ""; save();
}
function ntgManHtml() {
  const reg = ntgReg(), ks = Object.keys(reg).sort((a, b) => reg[a].name.localeCompare(reg[b].name, "pt-BR"));
  return `<div class="ntgm-w"><header><b>🏷️ Tags do Notebook</b><small>${ks.length} tag(s) · nomes não se repetem</small><button type="button" class="ntgm-x" data-k="x" aria-label="Fechar">✕</button></header>
    <div class="ntgm-new"><input class="inp" id="ntgm-new" placeholder="Nova tag…" autocomplete="off" aria-label="Nome da nova tag"><button type="button" class="btn sm main" data-k="new">Criar</button></div>
    <div class="ntgm-list">${ks.length ? ks.map(k => { const c = ntgCount(k); return `<div class="ntgm-row" data-k0="${esc(k)}" style="${ntgStyle(k)}"><span class="ntgm-dot"></span><input class="inp ntgm-name" value="${esc(reg[k].name)}" data-old="${esc(reg[k].name)}" aria-label="Nome da tag"><span class="ntgm-c" title="Páginas com esta tag">${c} pág.</span><div class="hues">${HUES.map(h => `<button type="button" class="hue${reg[k].hue === h ? " on" : ""}" style="--h:${h}" data-act="ntgHue" data-id="${esc(k)}" data-v="${h}" aria-label="Cor"></button>`).join("")}</div><button type="button" class="ntgm-see" data-k="see" title="Ver as páginas" aria-label="Ver as páginas">👁</button><button type="button" class="ntgm-del" data-k="del" title="Apagar esta tag" aria-label="Apagar a tag">🗑</button></div>`; }).join("") : `<p class="meta">Ainda não há tags. Crie uma aqui ou no topo de uma página.</p>`}</div>
    <p class="meta ntgm-tip">Mudar o nome troca em todas as páginas (inclusive as escritas no texto com #). Apagar tira a tag de todas as páginas; no texto a palavra fica, só sai o #.</p></div>`;
}
function ntgManage() {
  $("#ntgm") && $("#ntgm").remove(); const ov = document.createElement("div"); ov.id = "ntgm"; ov.className = "ntgm"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Gerenciar tags");
  ov.innerHTML = ntgManHtml(); document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  const esc1 = e => { if (e.key === "Escape" && !$("#hxp")) { e.stopPropagation(); close(); } };
  const close = () => { document.removeEventListener("keydown", esc1, true); ov.classList.remove("in"); setTimeout(() => ov.remove(), 180); if (ui.view === "notas") render(); };
  document.addEventListener("keydown", esc1, true);
  const redraw = () => { const y = $(".ntgm-list", ov).scrollTop; ov.innerHTML = ntgManHtml(); $(".ntgm-list", ov).scrollTop = y; };
  ov._redraw = redraw;
  const commit = inp => { const row = inp.closest(".ntgm-row"), k = row.dataset.k0, v = inp.value.trim(); if (!v || v === inp.dataset.old) { inp.value = inp.dataset.old; return; } if (ntgRename(k, v)) { toast(`Tag renomeada para #${ntgName(ntgKey(v))}`); redraw(); } else inp.value = inp.dataset.old; };
  ov.addEventListener("click", e => {
    if (e.target === ov) return close(); const b = e.target.closest("[data-k]"); if (!b) return; const row = b.closest(".ntgm-row"), k = row && row.dataset.k0;
    if (b.dataset.k === "x") return close();
    if (b.dataset.k === "new") { const i = $("#ntgm-new", ov), nk = ntgKey(i.value); if (!nk) return toast("Escreva o nome da tag"); if (ntgReg()[nk]) { toast(`#${ntgReg()[nk].name} já existe`); return; } ntgEnsure(i.value); save(); redraw(); setTimeout(() => $("#ntgm-new") && $("#ntgm-new").focus(), 0); return; }
    if (b.dataset.k === "see") { NB.tag = k; NB.pane = "list"; NB.graph = false; close(); if (ui.view !== "notas") location.hash = "notas"; return; }
    if (b.dataset.k === "del") { if (!b.classList.contains("sure")) { b.classList.add("sure"); b.textContent = "Apagar?"; setTimeout(() => { if (b.isConnected) { b.classList.remove("sure"); b.textContent = "🗑"; } }, 3500); return; } const nm = ntgName(k); ntgDelete(k); toast(`Tag #${nm} apagada`); redraw(); }
  });
  ov.addEventListener("keydown", e => { if (e.key === "Enter") { if (e.target.id === "ntgm-new") { e.preventDefault(); $('[data-k="new"]', ov).click(); } else if (e.target.classList.contains("ntgm-name")) { e.preventDefault(); e.target.blur(); } } });
  ov.addEventListener("focusout", e => { if (e.target.classList && e.target.classList.contains("ntgm-name")) commit(e.target); });
  setTimeout(() => $("#ntgm-new", ov) && $("#ntgm-new", ov).focus(), 60);
}
acts.ntgManage = () => ntgManage();
acts.ntgHue = el => { const k = el.dataset.id, r = ntgReg(); if (!r[k]) r[k] = ntgInfo(k); r[k].hue = +el.dataset.v; save(); const ov = $("#ntgm"); if (ov && ov._redraw) ov._redraw(); ntgRefresh(); };
HX_ACTS.ntgHue = id => ntgInfo(id).hue;
/* arruma os dados antigos quando o app abre e depois de sincronizar */
{ const _r = render; let done = ""; render = function (...a) { const sig = (state.notes || []).length + ":" + Object.keys(state.ntags || {}).length; if (sig !== done) { done = sig; if (ntgMigrate()) save(); } return _r.apply(this, a); }; }
/* ao juntar dados de dois aparelhos, junta também os nomes e cores das tags */
{ const _m = mergeStates; mergeStates = function (p, s) { const o = _m(p, s); o.ntags = Object.assign({}, s && s.ntags, p && p.ntags); return o; }; }
