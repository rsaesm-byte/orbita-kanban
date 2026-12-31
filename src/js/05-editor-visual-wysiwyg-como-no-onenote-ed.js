/* ---------- editor visual (WYSIWYG, como no OneNote): edita formatado e guarda em Markdown ---------- */
const nbVisual = () => state.settings.nbEd !== "md";
const nbHlc = () => state.settings.nbHlc || "amarelo", nbFcc = () => state.settings.nbFcc || "vermelho";
const NB_SEN = {}; NB_CORES.forEach(([k], i) => { NB_SEN["c" + k] = `rgb(1, ${i + 3}, 7)`; NB_SEN["h" + k] = `rgb(1, ${i + 3}, 9)`; });
const nbSenFind = (kind, v) => { v = String(v || "").replace(/\s/g, ""); if (!v) return null; const c = NB_CORES.find(([k]) => NB_SEN[kind + k].replace(/\s/g, "") === v); return c ? c[0] : null; };
const NB_CALL = { tip: ["💡", "Dica", 150], info: ["ℹ️", "Info", 225], warn: ["⚠️", "Atenção", 75], aviso: ["⚠️", "Aviso", 75], important: ["❗", "Importante", 300], importante: ["❗", "Importante", 300], note: ["📝", "Nota", 190], nota: ["📝", "Nota", 190], danger: ["⛔", "Perigo", 25], ok: ["✅", "Ok", 150] };
/* Markdown → HTML editável */
function nbMdVE(src) {
  const L = String(src || "").replace(/\r/g, "").split("\n"), o = []; let i = 0, m, blank = 0;
  const I = s => nbInline(s, true), LI = /^(\s*)([-*+]|\d+[.)])\s+(?:\[( |x|X)\]\s+)?(.*)$/;
  const put = h => { if (o.length) for (let k = 1; k < blank; k++) o.push("<p><br></p>"); blank = 0; o.push(h); };
  while (i < L.length) {
    const ln = L[i];
    if (!ln.trim()) { blank++; i++; continue; }
    if (/^\s*```/.test(ln)) { const buf = []; i++; while (i < L.length && !/^\s*```/.test(L[i])) buf.push(L[i++]); i++; put(`<pre>${esc(buf.join("\n")) || "<br>"}</pre>`); continue; }
    if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) { const h = m[1].length, [st, tx] = nbAlx(m[2]); put(`<h${h}${st}>${I(tx) || "<br>"}</h${h}>`); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)) { put("<hr>"); i++; continue; }
    if ((m = ln.trim().match(/^\{\{(tarefas-hoje|concluidas-hoje)\}\}$/))) { put(`<div class="nb-livebox" contenteditable="false" data-live="${m[1]}">${nbMd(ln.trim())}</div>`); i++; continue; }
    if (ln.includes("|") && nbSep(L[i + 1])) {
      const row = s => s.trim().replace(/^\||\|$/g, "").split("|").map(c => c.trim()), hd = row(ln), al = row(L[i + 1]).map(c => /^:-+:$/.test(c) ? "center" : /^-+:$/.test(c) ? "right" : /^:-+$/.test(c) ? "left" : ""), A = j => al[j] ? ` style="text-align:${al[j]}"` : ""; i += 2; const rows = []; while (i < L.length && L[i].trim() && L[i].includes("|")) rows.push(row(L[i++]));
      put(`<table class="nb-vt"><tbody><tr>${hd.map((c, j) => `<th${A(j)}>${I(c) || "<br>"}</th>`).join("")}</tr>${rows.map(r => `<tr>${hd.map((_, j) => `<td${A(j)}>${I(r[j] || "") || "<br>"}</td>`).join("")}</tr>`).join("")}</tbody></table>`); continue;
    }
    if (/^\s*>/.test(ln)) {
      const buf = []; while (i < L.length && /^\s*>/.test(L[i])) buf.push(L[i++].replace(/^\s*>\s?/, ""));
      const c = buf[0].match(/^\[!(\w+)\]([-+]?)\s*(.*)$/), lines = (c ? buf.slice(1) : buf).map(x => `<div>${I(x) || "<br>"}</div>`).join("") || "<div><br></div>";
      if (c) { const ty = c[1].toLowerCase(), mt = NB_CALL[ty] || ["📝", c[1], 190]; put(`<div class="nb-call" data-k="${esc(ty)}" data-i="${mt[0]}"${c[2] ? ` data-fold="${c[2]}"` : ""} style="--ch:${mt[2]}"><div class="nb-ct">${I(c[3] || mt[1])}</div>${lines}</div>`); }
      else put(`<blockquote>${lines}</blockquote>`);
      continue;
    }
    if (LI.test(ln)) {
      const its = []; let p = -1;
      while (i < L.length && (m = L[i].match(LI))) { let lv = Math.floor(m[1].replace(/\t/g, "  ").length / 2); lv = Math.min(lv, p + 1); p = lv; const tk = m[3] === undefined && m[4].match(NBL_TK); its.push({ lv, ty: m[3] !== undefined ? "chk" : /\d/.test(m[2]) ? "ol" : "ul", ck: !!m[3] && m[3] !== " ", ls: tk ? tk[1] : "", h: I(tk ? m[4].slice(tk[0].length) : m[4]) }); i++; }
      let h = ""; const st = [], op = (t, ls) => { const c = ls && nblOk(ls, t === "ol") ? ` class="nbl-${ls}"` : ""; h += t === "ol" ? `<ol${c}>` : t === "chk" ? '<ul class="nb-chk">' : `<ul${c}>`; st.push(t); }, cl = () => { h += "</li>" + (st.pop() === "ol" ? "</ol>" : "</ul>"); };
      its.forEach((it, k) => { if (!k || it.lv > st.length - 1) op(it.ty, it.ls); else { while (st.length - 1 > it.lv) cl(); if (st[st.length - 1] !== it.ty || it.ls) { cl(); op(it.ty, it.ls); } else h += "</li>"; }
        h += `<li${it.ty === "chk" ? ` data-ck="${it.ck ? 1 : 0}"` : ""}>${it.h || "<br>"}`; });
      while (st.length) cl(); put(h); continue;
    }
    const buf = [ln]; i++;
    while (i < L.length && L[i].trim() && !/^\s*(```|#{1,6}\s|>|[-*+]\s|\d+[.)]\s|\{\{|\[(centro|direita|justificar)\])/.test(L[i]) && !(L[i].includes("|") && nbSep(L[i + 1]))) buf.push(L[i++]);
    { const [st, t0] = nbAlx(buf[0]); buf[0] = t0; put(`<p${st}>${buf.map(I).join("<br>")}</p>`); }
  }
  return o.join("") || "<p><br></p>";
}
/* HTML (do editor ou colado de fora) → Markdown */
const NB_SKIP = /^(SCRIPT|STYLE|META|LINK|TITLE|NOSCRIPT|TEMPLATE|SVG|HEAD|IFRAME|OBJECT|EMBED|BUTTON|INPUT|SELECT|TEXTAREA|CANVAS|VIDEO|AUDIO)$/;
function nbVeMerge(root) {
  $$("span.nbh, span.nbc, span.nbs, span.nbf, b, strong, i, em, u, s, mark, sup, sub", root).forEach(el => { if (!el.parentNode) return;
    for (;;) { let nx = el.nextSibling; while (nx && nx.nodeType === 3 && nx.nodeValue === "") { const z = nx.nextSibling; nx.remove(); nx = z; }
      if (!nx || nx.nodeType !== 1 || nx.tagName !== el.tagName || nx.className !== el.className || (nx.getAttribute("style") || "") !== (el.getAttribute("style") || "")) break;
      while (nx.firstChild) el.appendChild(nx.firstChild); nx.remove(); } });
}
function nbHtmlMd(root) {
  const c = root.cloneNode(true); nbVeMerge(c); const B = [];
  const BLK = /^(P|DIV|H[1-6]|UL|OL|BLOCKQUOTE|PRE|TABLE|HR|SECTION|ARTICLE|HEADER|FOOTER|MAIN|ASIDE|NAV|FIGURE|DL|ADDRESS|DETAILS|FORM|FIELDSET|CENTER)$/;
  const isB = n => n.nodeType === 1 && (BLK.test(n.tagName) || n.classList.contains("nb-livebox"));
  const txt = n => n.nodeType === 3 ? n.nodeValue : n.nodeType !== 1 || NB_SKIP.test(n.tagName) ? "" : n.tagName === "BR" ? "\n" : [...n.childNodes].map((x, k) => (k && x.nodeType === 1 && /^(P|DIV)$/.test(x.tagName) ? "\n" : "") + txt(x)).join("");
  const wrap = (s, a, b) => s.split("\n").map(l => { const m = l.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[2] ? m[1] + a + m[2] + b + m[3] : l; }).join("\n");
  const inl = n => {
    if (n.nodeType === 3) return n.nodeValue.replace(/[​﻿]/g, "").replace(/ /g, " ").replace(/[\r\n\t]+/g, " ");
    if (n.nodeType !== 1 || NB_SKIP.test(n.tagName)) return "";
    const t = n.tagName, cl = n.classList, K = () => [...n.childNodes].map(inl).join("");
    if (t === "BR") return "\n";
    if (cl.contains("nb-tk")) return n.dataset.ref ? "[[#" + n.dataset.ref + (n.dataset.al ? "|" + n.dataset.al : "") + "]]" : n.textContent;
    if (cl.contains("nb-wl")) { const tx = n.textContent.replace(/\s+/g, " ").trim(), tg = (n.dataset.wl || tx).trim(); return tx ? "[[" + (norm(tg) === norm(tx) ? tx : tg + "|" + tx) + "]]" : ""; }
    if (t === "IMG") { const al = (n.getAttribute("alt") || "").replace(/[[\]\n]/g, ""), id = n.dataset.nbimg, s = n.getAttribute("src") || ""; return id ? `![${al || "imagem"}](nbimg:${id})` : /^https?:\/\//.test(s) ? `![${al}](${s.replace(/[()\s]/g, encodeURIComponent)})` : ""; }
    if (t === "KBD") { const s = n.textContent.replace(/\[\/?tecla\]/g, "").replace(/\s*\n\s*/g, " "); return s.trim() ? "[tecla]" + s + "[/tecla]" : s; }
    if (cl.contains("nb-pdf") && n.dataset.pdf) return `![${String(n.dataset.name || "documento.pdf").replace(/[[\]\n]/g, "")}](nbpdf:${n.dataset.pdf})`;
    if (cl.contains("nb-fig") || (t === "IMG" && n.dataset.nbimg)) return nbImgMd(n);
    if (t === "CODE" || t === "SAMP") { const s = n.textContent.replace(/`/g, "'").replace(/\s*\n\s*/g, " "); return s.trim() ? "`" + s + "`" : s; }
    if (t === "A") { const h = n.getAttribute("href") || "", s = K(); return /^(https?:|mailto:)/i.test(h) && s.trim() ? "[" + s.replace(/[[\]]/g, "").trim() + "](" + h.replace(/[()\s]/g, encodeURIComponent) + ")" : s; }
    let s = K();
    if (t === "B" || t === "STRONG" || (t === "SPAN" && /^(bold|[6-9]00)$/.test(n.style.fontWeight))) s = wrap(s, "**", "**");
    if (t === "I" || t === "EM" || (t === "SPAN" && n.style.fontStyle === "italic")) s = wrap(s, "*", "*");
    if (t === "U" || t === "INS") s = wrap(s, "++", "++");
    if (t === "S" || t === "STRIKE" || t === "DEL") s = wrap(s, "~~", "~~");
    if (t === "MARK") s = wrap(s, "==", "==");
    if (t === "SUP") s = wrap(s, "[sup]", "[/sup]");
    if (t === "SUB") s = wrap(s, "[sub]", "[/sub]");
    if (t === "SPAN") { const z = [...cl].find(x => /^nbs-(p|g|gg)$/.test(x)), f = [...cl].find(x => /^nbf-(serif|mono|mao)$/.test(x)); if (z) s = wrap(s, `[tam=${z.slice(4)}]`, "[/tam]"); if (f) s = wrap(s, `[fonte=${f.slice(4)}]`, "[/fonte]"); }
    if (cl.contains("nbc") || cl.contains("nbh")) { const k = [...cl].find(x => x.startsWith("nbk-")), nm = k && k.slice(4); if (nm && NB_CORES.some(x => x[0] === nm)) s = cl.contains("nbh") ? wrap(s, `[fundo=${nm}]`, "[/fundo]") : wrap(s, `[cor=${nm}]`, "[/cor]"); }
    if (/^(P|DIV|LI|H[1-6]|TR|BLOCKQUOTE|PRE|DT|DD)$/.test(t)) s += "\n";
    return s;
  };
  const paraN = nodes => nodes.map(inl).join("").replace(/^\n+|\n+$/g, "").split("\n").map(x => x.replace(/\s+$/, "")).join("\n");
  const lines = nodes => { const out = []; let cur = []; const fl = () => { if (cur.length) { out.push(...paraN(cur).split("\n")); cur = []; } };
    nodes.forEach(x => { if (x.nodeType === 1 && /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|PRE)$/.test(x.tagName)) { fl(); out.push(...paraN([...x.childNodes]).split("\n")); } else cur.push(x); }); fl(); return out; };
  const add = (s, p) => B.push({ s, p });
  const list = (el, lv, chk, out) => {
    const isC = el.classList.contains("nb-chk") || (chk && el.tagName === "UL" && !el.classList.length), ord = el.tagName === "OL"; let k = +(el.getAttribute("start") || 1) || 1;
    let tk = !isC && nblOf(el); tk = tk ? `[lista=${tk}] ` : "";
    [...el.children].forEach(ch => {
      if (/^(UL|OL)$/.test(ch.tagName)) return list(ch, lv + 1, isC, out); if (ch.tagName !== "LI") return;
      const sub = [], parts = []; ch.childNodes.forEach(x => (x.nodeType === 1 && /^(UL|OL)$/.test(x.tagName) ? sub : parts).push(x));
      out.push("  ".repeat(Math.min(lv, 6)) + (isC ? `- [${ch.dataset.ck === "1" ? "x" : " "}] ` : ord ? (k++) + ". " : "- ") + (tk ? (() => { const x = tk; tk = ""; return x; })() : "") + parts.map(inl).join("").replace(/\s*\n\s*/g, " ").trim());
      sub.forEach(x => list(x, lv + 1, isC, out));
    });
  };
  const block = n => {
    const t = n.tagName, cl = n.classList;
    if (cl.contains("nb-livebox")) return add("{{" + (n.dataset.live || "tarefas-hoje") + "}}", false);
    if (cl.contains("nb-call")) { const ct = [...n.children].find(x => x.classList.contains("nb-ct")), ls = lines([...n.childNodes].filter(x => x !== ct)); while (ls.length && !ls[ls.length - 1].trim()) ls.pop();
      return add((`> [!${(n.dataset.k || "tip").replace(/\W/g, "") || "tip"}]${/^[-+]$/.test(n.dataset.fold || "") ? n.dataset.fold : ""} ` + (ct ? paraN([...ct.childNodes]).replace(/\n/g, " ") : "")).trimEnd() + ls.map(x => "\n> " + x).join(""), false); }
    if (t === "BLOCKQUOTE") { const ls = lines([...n.childNodes]); while (ls.length && !ls[ls.length - 1].trim()) ls.pop(); return add(ls.length ? ls.map(x => "> " + x).join("\n") : "> ", false); }
    if (/^H[1-6]$/.test(t)) { const s = paraN([...n.childNodes]).replace(/\n/g, " ").trim(); return add(s ? "#".repeat(+t[1]) + " " + nbAlTok(n) + s : "", !s); }
    if (t === "UL" || t === "OL") { const out = []; list(n, 0, false, out); return out.length ? add(out.join("\n"), false) : 0; }
    if (t === "PRE") return add("```\n" + txt(n).replace(/\n$/, "").replace(/```/g, "ˋˋˋ") + "\n```", false);
    if (t === "TABLE") { const rows = [...n.querySelectorAll("tr")].map(r => [...r.children].filter(x => /^T[DH]$/.test(x.tagName)).map(x => paraN([...x.childNodes]).replace(/\n/g, " ").replace(/\|/g, "/").trim())).filter(r => r.length); if (!rows.length) return;
      const w = Math.max(...rows.map(r => r.length)), f = r => "| " + Array.from({ length: w }, (_, j) => r[j] || " ").join(" | ") + " |", fr = n.querySelector("tr"), al = Array.from({ length: w }, (_, j) => { const c = fr && fr.children[j], a = c ? (c.style.textAlign || c.getAttribute("align") || "") : ""; return a === "center" ? " :---: |" : a === "right" ? " ---: |" : a === "left" ? " :--- |" : " --- |"; }); return add([f(rows[0]), "|" + al.join(""), ...rows.slice(1).map(f)].join("\n"), false); }
    if (t === "HR") return add("---", false);
    if ([...n.children].some(isB)) return walk(n);
    { const s = paraN([...n.childNodes]), a = s.trim() ? nbAlTok(n) : ""; return add(a + s, true); }
  };
  const walk = par => { let buf = []; const fl = () => { if (buf.length) { add(paraN(buf), true); buf = []; } };
    [...par.childNodes].forEach(x => { if (isB(x)) { fl(); block(x); } else if (!(x.nodeType === 3 && !x.nodeValue.trim() && !buf.length) && !(x.nodeType === 1 && NB_SKIP.test(x.tagName))) buf.push(x); }); fl(); };
  walk(c);
  let out = "", prev = null, emp = 0;
  B.forEach(b => { if (b.p && !b.s.trim()) { if (prev) emp++; return; } if (prev) out += "\n".repeat(2 + emp); out += b.s; prev = b; emp = 0; });
  return out;
}
/* liga sozinho as menções a títulos de outras páginas (primeira ocorrência) */
function nbAutoLink(md, self) {
  if (state.settings.nbAuto === false || !md) return md;
  const linked = new Set(nbLinkNames({ body: md }).map(x => norm(x)));
  const low = norm(md), cands = nbLive().filter(x => x.id !== self.id && (x.title || "").trim().length >= 4 && !linked.has(norm(x.title.trim())) && low.includes(norm(x.title.trim()))).sort((a, b) => b.title.trim().length - a.title.trim().length);
  if (!cands.length) return md;
  const prot = [], P = s => "\u0003" + (prot.push(s) - 1) + "\u0004";
  let s = md.replace(/```[\s\S]*?```|`[^`\n]*`|\[\[[^\]\n]*\]\]|!?\[[^\]\n]*\]\([^)\n]*\)|https?:\/\/\S+|\[\/?(?:cor|fundo|tam|fonte|sup|sub|tecla|centro|direita|justificar)(?:=[a-zà-ú]+)?\]|\{\{[^}\n]*\}\}/gi, P);
  cands.forEach(c => { const t = c.title.trim(), re = new RegExp("(^|[^\\p{L}\\p{N}_])(" + nbReEsc(t) + ")(?![\\p{L}\\p{N}_])", "iu"); s = s.replace(re, (m0, a, b) => a + P("[[" + (b === t ? t : t + "|" + b) + "]]")); });
  for (let k = 0; k < 3 && /\u0003\d+\u0004/.test(s); k++) s = s.replace(/\u0003(\d+)\u0004/g, (_, i) => prot[+i]);
  return s;
}
const nbVePh = ve => ve.classList.toggle("nb-ph", !ve.textContent.trim() && !ve.querySelector("img,hr,table,li,.nb-livebox,.nb-call,blockquote,pre,h1,h2,h3"));
const nbTxtOf = n => n.nodeType === 3 ? n.nodeValue : n.nodeName === "BR" ? "\n" : [...n.childNodes].map((x, k) => (k && x.nodeType === 1 && /^(P|DIV)$/.test(x.tagName) ? "\n" : "") + nbTxtOf(x)).join("");
function nbVeNew(ve) { const el = $("[data-nbnew]", ve); if (!el) return; el.removeAttribute("data-nbnew"); const t = el.matches("table") ? $("th, td", el) : $(".nb-call > div:not(.nb-ct)", el.parentNode) && el.querySelector("div:not(.nb-ct)") || el; if (el.matches("table")) { const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } else nbVeCaret(t, true); }
function nbVeTail(ve) { const l = ve.lastElementChild; if (ve.isContentEditable && (!l || l.tagName !== "P")) ve.insertAdjacentHTML("beforeend", "<p><br></p>"); }
function nbVeCaret(el, end) { if (!el) return; const r = document.createRange(), s = getSelection(); r.selectNodeContents(el); r.collapse(!end); s.removeAllRanges(); s.addRange(r); }
function nbVeBlock() { const ve = $("#nb-ve"), s = getSelection(); if (!ve || !s.rangeCount) return null; let n = s.anchorNode; if (!n || !ve.contains(n)) return null; if (n.nodeType === 3) n = n.parentNode; while (n && n !== ve && !/^(P|H[1-6]|LI|PRE|BLOCKQUOTE|DIV|TD|TH)$/.test(n.tagName)) n = n.parentNode; return n === ve ? null : n; }
function nbVeRestore() { const ve = $("#nb-ve"); if (!ve) return; if (document.activeElement !== ve) { ve.focus({ preventScroll: true }); if (NB.vr && ve.contains(NB.vr.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(NB.vr); } } }
function nbVeNorm(ve) {
  const bad = $$("p, h1, h2, h3, h4, h5, h6", ve).filter(p => [...p.children].some(c => /^(UL|OL|TABLE|PRE|BLOCKQUOTE|DIV|P|H[1-6]|HR)$/.test(c.tagName))); if (!bad.length) return;
  const s = getSelection(), an = s.rangeCount ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null;
  bad.forEach(p => { const kids = [...p.childNodes].filter(c => !(c.nodeType === 1 && c.tagName === "BR" && p.childNodes.length > 1) && !(c.nodeType === 3 && !c.nodeValue.trim())); let run = null; kids.forEach(c => { if (c.nodeType === 1 && /^(UL|OL|TABLE|PRE|BLOCKQUOTE|DIV|P|H[1-6]|HR)$/.test(c.tagName)) { p.before(c); run = null; } else { if (!run) { run = document.createElement(p.tagName); p.before(run); } run.appendChild(c); } }); p.remove(); });
  if (an && an[0] && ve.contains(an[0])) try { s.setBaseAndExtent(...an); } catch {}
}
function nbVeInput(ev) {
  const ve = $("#nb-ve"), n = nbGet(NB.sel); if (!ve || !n || n.trashed) return;
  nbVeNorm(ve);
  if (ev && ev.inputType === "insertParagraph") { const b = nbVeBlock(); if (b) { const em = $$("span.nbh, span.nbc, mark, b, i, u, s, strong, em", b).filter(x => !x.textContent && !x.querySelector("img")); if (em.length) { em.forEach(x => x.replaceWith(...x.childNodes)); if (!b.firstChild) b.innerHTML = "<br>"; nbVeCaret(b); } } }
  $$("ul.nb-chk ul:not(.nb-chk)", ve).forEach(u => u.classList.add("nb-chk"));
  $$("ul.nb-chk > li", ve).forEach(li => { const v = li.dataset.ck === "1" && (li.textContent.trim() || li.querySelector("img,.nb-tk")) ? "1" : "0"; if (li.dataset.ck !== v) li.dataset.ck = v; });
  nbVeTail(ve); nbVePh(ve);
  const md = nbHtmlMd(ve); if (md !== n.body) { n.body = md; n.updated = Date.now(); nbSoon(); }
  nbVeMenuCheck();
}
function nbVeFixColors(ve) {
  $$("font[color]", ve).forEach(el => { const m = (el.getAttribute("color") || "").match(/^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i), k = m && nbSenFind("c", `rgb(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)})`), sp = document.createElement("span"); if (k) sp.className = "nbc nbk-" + k; while (el.firstChild) sp.appendChild(el.firstChild); el.replaceWith(sp); if (!k) sp.replaceWith(...sp.childNodes); });
  $$("[style]", ve).forEach(el => {
    const kc = nbSenFind("c", el.style.color), kh = nbSenFind("h", el.style.backgroundColor); if (!kc && !kh) return;
    if (el.tagName !== "SPAN") { const sp = document.createElement("span"); sp.setAttribute("style", el.getAttribute("style")); el.removeAttribute("style"); while (el.firstChild) sp.appendChild(el.firstChild); el.appendChild(sp); el = sp; }
    [["c", kc, "nbc", "nbh"], ["h", kh, "nbh", "nbc"]].forEach(([, k, cl, other]) => { if (!k) return;
      if (el.classList.contains(other)) { const sp = document.createElement("span"); sp.className = cl + " nbk-" + k; while (el.firstChild) sp.appendChild(el.firstChild); el.appendChild(sp); }
      else el.className = cl + " nbk-" + k; });
    if (kc) el.style.color = ""; if (kh) el.style.backgroundColor = ""; if (!(el.getAttribute("style") || "").trim()) el.removeAttribute("style");
  });
  $$("span.nbh span.nbh, span.nbc span.nbc", ve).forEach(sp => { if (sp.parentElement && sp.parentElement.className === sp.className) sp.replaceWith(...sp.childNodes); });
  $$("span.nbh, span.nbc", ve).forEach(sp => { if (!sp.textContent && !sp.querySelector("img")) sp.remove(); });
  nbVeMerge(ve);
}
function nbVeUncolor(kind) {
  const ve = $("#nb-ve"), s = getSelection(); if (!ve || !s.rangeCount) return; const r = s.getRangeAt(0); let hit = 0;
  $$(kind === "c" ? "span.nbc" : "span.nbh, mark", ve).forEach(sp => { if (r.intersectsNode(sp)) { sp.replaceWith(...sp.childNodes); hit++; } });
  if (!hit) toast("Nada " + (kind === "c" ? "colorido" : "grifado") + " na seleção"); nbVeInput();
}
function nbVeColor(kind, name) {
  const ve = $("#nb-ve"); if (!ve || !ve.isContentEditable) return; nbVeRestore();
  const s = getSelection(); if (!s.rangeCount || !ve.contains(s.anchorNode)) return;
  if (!name) return nbVeUncolor(kind);
  if (kind === "h") state.settings.nbHlc = name; else state.settings.nbFcc = name; nbRibSw();
  if (s.isCollapsed) return toast(kind === "h" ? "Marca-texto " + name + " escolhido: selecione o trecho e clique em 🖍" : "Cor " + name + " escolhida: selecione o trecho e clique em A");
  try { document.execCommand("styleWithCSS", false, true); document.execCommand(kind === "c" ? "foreColor" : "hiliteColor", false, NB_SEN[kind + name]); } catch {} finally { try { document.execCommand("styleWithCSS", false, false); } catch {} }
  nbVeFixColors(ve); nbVeInput(); save();
}
function nbRibSw() { const h = $(".nb-hlsw"), c = $(".nb-fcsw"); if (h) h.className = "nb-hlsw nbh nbk-" + nbHlc(); if (c) c.className = "nb-fcsw nbc nbk-" + nbFcc(); }
let nbRibT = 0;
function nbRibState() {
  if (nbRibT) return; nbRibT = requestAnimationFrame(() => { nbRibT = 0; const rib = $(".nb-rib"); if (!rib) return;
    ["bold", "italic", "underline", "strikeThrough"].forEach(c => { const b = $(`[data-v="${c}"]`, rib); if (!b) return; let on = false; try { on = document.queryCommandState(c); } catch {} b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const blk = nbVeBlock(), sty = $("#nb-sty"); if (!sty || !blk) return; const t = blk.tagName.toLowerCase(); sty.value = /^(h[1-3]|pre)$/.test(t) ? t : blk.closest("blockquote") ? "blockquote" : "p";
    const L = blk.closest("ul,ol"); ["ul", "ol", "todo"].forEach(k => { const b = $(`[data-v="${k}"]`, rib); if (b) b.classList.toggle("on", !!L && (k === "ol" ? L.tagName === "OL" : k === "todo" ? L.classList.contains("nb-chk") : L.tagName === "UL" && !L.classList.contains("nb-chk"))); });
  });
}
document.addEventListener("selectionchange", () => { const ve = $("#nb-ve"); if (!ve) return; const s = getSelection(); if (s.rangeCount && ve.contains(s.anchorNode)) { NB.vr = s.getRangeAt(0).cloneRange(); nbRibState(); } });
const nbTkChip = t => `<span class="nb-tk${isDone(t) ? " dn" : ""}" contenteditable="false" data-ref="${esc(t.ticket || t.title)}" data-act="open" data-id="${t.id}">${isDone(t) ? "✓" : "▢"} ${t.ticket ? "#" + esc(t.ticket) + " " : ""}${esc(t.title)}</span>`;
function nbVeTask() {
  const blk = nbVeBlock(), s = getSelection(), sel = s.toString().split("\n")[0].trim(), title = (sel || (blk ? blk.textContent : "")).replace(/^[\s▢✓]+/, "").trim();
  if (!title) return toast("Escreva o título da tarefa nesta linha e tente de novo");
  const t = addTask(null, { title }); save();
  if (blk && !sel) { blk.innerHTML = nbTkChip(t) + "&nbsp;"; nbVeCaret(blk, true); if (!blk.closest("li")) nbVeCmd("todo"); } else document.execCommand("insertHTML", false, nbTkChip(t) + "&nbsp;");
  nbVeInput(); toast("Tarefa criada no quadro", "Abrir", () => openTask(t.id)); haptic(8);
}
function nbVeMkList(blk, k) {
  const s = getSelection(), an = s.rangeCount ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null, L = document.createElement(k === "ol" ? "ol" : "ul"), li = document.createElement("li");
  if (k === "todo") { L.className = "nb-chk"; li.dataset.ck = "0"; } while (blk.firstChild) li.appendChild(blk.firstChild); if (!li.textContent && !li.querySelector("img")) li.innerHTML = "<br>"; L.appendChild(li); blk.replaceWith(L);
  try { if (an && li.contains(an[0])) s.setBaseAndExtent(...an); else nbVeCaret(li, true); } catch { nbVeCaret(li, true); }
}
function nbVeCmd(k) {
  const ve = $("#nb-ve"); if (!ve || !ve.isContentEditable) return; nbVeRestore();
  const X = (c, v) => { try { return document.execCommand(c, false, v); } catch { return false; } }, html = h => X("insertHTML", h), blk = nbVeBlock(), tag = blk ? blk.tagName : "";
  if (/^(ul|ol|todo)$/.test(k) && blk && /^(P|DIV)$/.test(tag) && blk.parentElement === ve && (getSelection().isCollapsed || blk.contains(getSelection().focusNode))) { nbVeMkList(blk, k); nbVeInput(); return nbRibState(); }
  switch (k) {
    case "bold": case "italic": case "underline": case "strikeThrough": X(k); break;
    case "h1": case "h2": case "h3": X("formatBlock", tag === k.toUpperCase() ? "<p>" : "<" + k + ">"); break;
    case "p": if (blk && blk.closest("blockquote")) X("outdent"); X("formatBlock", "<p>"); break;
    case "quote": case "blockquote": if (blk && blk.closest("blockquote")) X("outdent"); else X("formatBlock", "<blockquote>"); break;
    case "pre": case "codeblock": X("formatBlock", tag === "PRE" ? "<p>" : "<pre>"); break;
    case "code": { const t = getSelection().toString(); if (t && !t.includes("\n")) html("<code>" + esc(t) + "</code>&#8203;"); else X("formatBlock", tag === "PRE" ? "<p>" : "<pre>"); break; }
    case "ul": { const L = blk && blk.closest("ul,ol"); if (L && L.classList.contains("nb-chk")) { L.classList.remove("nb-chk"); $$("li", L).forEach(li => li.removeAttribute("data-ck")); } else X("insertUnorderedList"); break; }
    case "ol": X("insertOrderedList"); break;
    case "todo": { const L = blk && blk.closest("ul,ol"); if (L && L.classList.contains("nb-chk")) { X("insertUnorderedList"); break; } if (!L || L.tagName !== "UL") X("insertUnorderedList"); const b2 = nbVeBlock(), L2 = b2 && b2.closest("ul"); if (L2) { L2.classList.add("nb-chk"); $$(":scope > li", L2).forEach(li => { if (li.dataset.ck !== "1") li.dataset.ck = "0"; }); } break; }
    case "indent": X("indent"); break;
    case "outdent": X("outdent"); break;
    case "callout": case "warn": { const w = k === "warn"; html(`<div data-nbnew="1" class="nb-call" data-k="${w ? "warn" : "tip"}" data-i="${w ? "⚠️" : "💡"}" style="--ch:${w ? 75 : 150}"><div class="nb-ct">${w ? "Atenção" : "Dica"}</div><div><br></div></div><p><br></p>`); break; }
    case "table": html(`<table data-nbnew="1" class="nb-vt"><tbody><tr><th>Coluna 1</th><th>Coluna 2</th></tr><tr><td><br></td><td><br></td></tr></tbody></table><p><br></p>`); break;
    case "hr": X("insertHorizontalRule"); break;
    case "date": X("insertText", new Date().toLocaleDateString("pt-BR")); break;
    case "time": X("insertText", new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })); break;
    case "link": case "wiki": X("insertText", "[["); break;
    case "task": return nbVeTask();
    case "live": html(`<div class="nb-livebox" contenteditable="false" data-live="tarefas-hoje">${nbMd("{{tarefas-hoje}}")}</div><p><br></p>`); break;
    case "hl": return nbVeColor("h", nbHlc());
    case "fc": return nbVeColor("c", nbFcc());
    case "clear": { X("removeFormat"); const s = getSelection(), r = s.rangeCount && s.getRangeAt(0); if (r) $$("span.nbh, span.nbc, span.nbs, span.nbf, mark, u, code, kbd, sup, sub", ve).forEach(sp => { if (r.intersectsNode(sp)) sp.replaceWith(...sp.childNodes); }); if (/^(H[1-6]|PRE)$/.test(tag)) X("formatBlock", "<p>"); break; }
  }
  nbVeNew(ve); nbVeInput(); nbRibState();
}
function nbMenuItems(q, ve) {
  if (q.startsWith("#")) { const k = norm(q.slice(1)); return state.tasks.filter(t => !t.archived && (!k || norm(t.title + " " + t.ticket).includes(k))).slice(0, 7).map(t => ({ n: (t.ticket ? "#" + t.ticket + " · " : "") + t.title, i: "▢", ins: "[[#" + (t.ticket || t.title) + "]]", tk: t })); }
  const k = norm(q), items = nbLive().filter(x => x.id !== NB.sel && (!k || norm(nbTitle(x)).includes(k))).slice(0, 6).map(x => ({ n: nbTitle(x), i: x.icon || "📝", ins: "[[" + nbTitle(x) + "]]", wl: nbTitle(x) }));
  if (q.trim() && !nbResolve(q.trim())) items.push({ n: "Nova página “" + q.trim() + "”", i: "＋", ins: "[[" + q.trim() + "]]", wl: q.trim(), miss: 1 });
  return items;
}
function nbVeMenuCheck() {
  const ve = $("#nb-ve"), s = getSelection(); if (!ve || !s.rangeCount || !s.isCollapsed) return nbMenuClose();
  const nd = s.anchorNode; if (!nd || nd.nodeType !== 3 || !ve.contains(nd) || nd.parentNode.closest("pre,code,.nb-wl,a")) return nbMenuClose();
  const pre = nd.nodeValue.slice(0, s.anchorOffset); let m;
  if ((m = pre.match(/\[\[([^\]\n]*)$/))) NB.menu = { kind: "link", ve: 1, node: nd, from: pre.length - m[1].length - 2, items: nbMenuItems(m[1]), i: 0 };
  else if ((m = pre.match(/(^|\s)\/([\p{L}0-9]*)$/u))) { const q = norm(m[2]); NB.menu = { kind: "slash", ve: 1, node: nd, from: pre.length - m[2].length - 1, items: NB_CMDS.filter(c => !q || norm(c.n + " " + c.k).includes(q)).slice(0, 8).map(c => ({ n: c.n, i: c.i, f: c.f })), i: 0 }; }
  else return nbMenuClose();
  if (!NB.menu.items.length) return nbMenuClose(); nbMenuPaint();
}
function nbVePick(i) {
  const m = NB.menu; if (!m || !m.items[i]) return; const it = m.items[i], s = getSelection(); nbMenuClose(); nbVeRestore();
  try { const r = document.createRange(); r.setStart(m.node, Math.max(0, Math.min(m.from, m.node.length))); r.setEnd(s.anchorNode, s.anchorOffset); s.removeAllRanges(); s.addRange(r); document.execCommand("delete"); } catch {}
  if (m.kind === "link") { document.execCommand("insertHTML", false, (it.tk ? nbTkChip(it.tk) : `<a class="nb-wl${it.miss ? " miss" : ""}" contenteditable="false" data-wl="${esc(it.wl)}">${esc(it.wl)}</a>`) + "&nbsp;"); nbVeInput(); }
  else { const f = { codeblock: "pre", quote: "quote" }[it.f] || it.f; nbVeCmd(f); }
}
function nbVeKey(e) {
  const m = NB.menu;
  if (m && m.ve && m.items.length) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); m.i = (m.i + (e.key === "ArrowDown" ? 1 : m.items.length - 1)) % m.items.length; nbMenuPaint(); return; }
    if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); e.stopPropagation(); nbVePick(m.i); return; }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); nbMenuClose(); return; }
  }
  if (e.key === "Escape" && NB.focus) { e.stopPropagation(); NB.focus = false; const el = $(".nb"); if (el) el.classList.remove("focus"); return; }
  const mod = e.ctrlKey || e.metaKey, C = k => { e.preventDefault(); e.stopPropagation(); nbVeCmd(k); };
  if (mod && e.altKey && !e.shiftKey && /^Digit[0-3]$/.test(e.code)) return C(e.code === "Digit0" ? "p" : "h" + e.code.slice(5));
  if (mod && e.code === "KeyH" && (e.altKey || e.shiftKey)) return C("hl");
  if (mod && !e.altKey && !e.shiftKey) { const k = { KeyK: "link", Digit1: "todo", Period: "ul", Slash: "ol", KeyU: "underline", KeyB: "bold", KeyI: "italic" }[e.code]; if (k) return C(k); }
  if (mod && e.shiftKey && !e.altKey && e.code === "KeyX") return C("strikeThrough");
  const blk = nbVeBlock(); if (!blk) return;
  if (e.key === "Tab" && !mod) {
    e.preventDefault(); const td = blk.closest("td,th");
    if (td) { const cells = $$("td,th", td.closest("table")), nx = cells[cells.indexOf(td) + (e.shiftKey ? -1 : 1)]; if (nx) { const r = document.createRange(), s = getSelection(); r.selectNodeContents(nx); s.removeAllRanges(); s.addRange(r); return; } if (e.shiftKey) return; const tr = td.closest("tr"), nr = document.createElement("tr"); nr.innerHTML = [...tr.children].map(() => "<td><br></td>").join(""); tr.after(nr); nbVeCaret(nr.firstChild); return nbVeInput(); }
    if (blk.closest("li")) return nbVeCmd(e.shiftKey ? "outdent" : "indent");
    if (!e.shiftKey) document.execCommand("insertText", false, " "); return;
  }
  if (e.key === "Enter" && !e.shiftKey && !mod) {
    if (blk.tagName === "PRE") { e.preventDefault(); const s = getSelection(), r = document.createRange(), r2 = document.createRange(); r.selectNodeContents(blk); r.setStart(s.anchorNode, s.anchorOffset); r2.selectNodeContents(blk); r2.setEnd(s.anchorNode, s.anchorOffset); const after = nbTxtOf(r.cloneContents()), before = nbTxtOf(r2.cloneContents());
      if (!after.replace(/\n/g, "") && (!before || before.endsWith("\n"))) { blk.textContent = before.replace(/\n+$/, ""); if (!blk.textContent) blk.innerHTML = "<br>"; const p = document.createElement("p"); p.innerHTML = "<br>"; blk.after(p); nbVeCaret(p); return nbVeInput(); }
      document.execCommand("insertLineBreak"); return; }
    if (blk.classList.contains("nb-ct")) { e.preventDefault(); let nx = blk.nextElementSibling; if (!nx) { nx = document.createElement("div"); nx.innerHTML = "<br>"; blk.after(nx); } nbVeCaret(nx); return; }
    const q = blk.parentElement && blk.parentElement.closest("blockquote, .nb-call");
    if (q && blk.parentElement === q && blk === q.lastElementChild && !blk.textContent.trim() && !blk.querySelector("img")) { e.preventDefault(); blk.remove(); const p = document.createElement("p"); p.innerHTML = "<br>"; q.after(p); nbVeCaret(p); return nbVeInput(); }
    if (blk.tagName === "P" && blk.parentElement === $("#nb-ve") && /^(-{3,}|\*{3,}|_{3,})$/.test(blk.textContent.trim())) { e.preventDefault(); blk.innerHTML = "<br>"; nbVeCaret(blk); return nbVeCmd("hr"); }
  }
  if (e.key === " " && !mod && /^(P|DIV)$/.test(blk.tagName) && blk.parentElement === $("#nb-ve")) {
    const s = getSelection(); if (!s.isCollapsed) return; const r = document.createRange(); r.setStart(blk, 0); r.setEnd(s.anchorNode, s.anchorOffset); const pre = r.toString();
    const k = { "#": "h1", "##": "h2", "###": "h3", "-": "ul", "*": "ul", "+": "ul", "1.": "ol", "[]": "todo", "[ ]": "todo", ">": "quote", "```": "pre" }[pre];
    const ls = { "a.": "a", "A.": "A", "a)": "a", "i.": "i", "I.": "I", "1)": "par", "1.1": "h", "1.a": "ha", ">>": "seta", "--": "traco" }[pre];
    if (ls) { e.preventDefault(); s.removeAllRanges(); s.addRange(r); document.execCommand("delete"); nbVeCmd("lst:" + ls); }
    else if (k) { e.preventDefault(); s.removeAllRanges(); s.addRange(r); document.execCommand("delete"); nbVeCmd(k); }
  }
}
function nbVeClick(e) {
  const ve = e.currentTarget, a = e.target.closest(".nb-wl");
  if (a) { e.preventDefault(); const nm = (a.dataset.wl || a.textContent).trim(), n = nbResolve(nm); nbVeInput(); if (n) nbShow(n.id); else acts.nbMake({ dataset: { v: nm } }); return; }
  const h = e.target.closest("a[href]"); if (h) { e.preventDefault(); if (/^(https?:|mailto:)/i.test(h.getAttribute("href"))) window.open(h.href, "_blank", "noopener"); return; }
  const li = e.target.closest("ul.nb-chk > li");
  if (li && e.target === li && ve.isContentEditable) { const r = li.getBoundingClientRect(); if (e.clientX - r.left < 26) { e.preventDefault(); li.dataset.ck = li.dataset.ck === "1" ? "0" : "1"; haptic(6); nbVeInput(); } }
}
function nbVePaste(e) {
  const ve = e.currentTarget; if (!ve.isContentEditable) return; const cd = e.clipboardData; if (!cd) return;
  const im = [...(cd.files || [])].filter(f => /^image\//.test(f.type)); if (im.length) { e.preventDefault(); e.stopPropagation(); return nbPasteImgs(null, im); }
  const html = cd.getData("text/html"), txt = cd.getData("text/plain") || "", s = getSelection(); e.preventDefault();
  if (/^https?:\/\/\S+$/.test(txt.trim()) && !s.isCollapsed) { document.execCommand("createLink", false, txt.trim()); return nbVeInput(); }
  const md = (html ? nbHtmlMd(new DOMParser().parseFromString(html, "text/html").body) : txt.replace(/\r/g, "")).replace(/^\n+|\n+$/g, "");
  if (!md.trim()) return;
  const inPre = nbVeBlock() && nbVeBlock().tagName === "PRE";
  if (inPre) (txt || md).replace(/\r/g, "").split("\n").forEach((l, k) => { if (k) document.execCommand("insertLineBreak"); if (l) document.execCommand("insertText", false, l); });
  else if (!md.includes("\n") && !/^(#{1,6}\s|>|[-*+]\s|\d+[.)]\s|```|\|)/.test(md)) document.execCommand("insertHTML", false, nbInline(md, true));
  else document.execCommand("insertHTML", false, nbMdVE(md));
  nbImgFill(ve); nbVeInput();
}
function nbVeBind() {
  const n = nbGet(NB.sel), ve = $("#nb-ve"); if (!n || !ve) return;
  if (!n.trashed && state.settings.nbAuto !== false) { const md = nbAutoLink(n.body, n); if (md !== n.body) { n.body = md; save(); } }
  try { document.execCommand("defaultParagraphSeparator", false, "p"); } catch {}
  ve.innerHTML = nbMdVE(n.body); nbImgFill(ve); nbVeTail(ve); nbVePh(ve); nbPaint(true);
  ve.addEventListener("input", nbVeInput); ve.addEventListener("keydown", nbVeKey); ve.addEventListener("paste", nbVePaste); ve.addEventListener("click", nbVeClick);
  ve.addEventListener("keyup", e => { if (/^(Arrow|Home|End)/.test(e.key)) nbVeMenuCheck(); });
  ve.addEventListener("dblclick", e => { const im = e.target.closest("img.nb-loc"); if (im && im.src) acts.nbImgOpen(im); });
  ve.addEventListener("blur", e => { const rt = e.relatedTarget; if (rt && rt.closest && rt.closest(".nb-rib, #nbpal, #nb-menu")) return; setTimeout(() => { if (document.activeElement !== ve) nbMenuClose(); }, 150); nbAutoRun(); });
  ve.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files") && ve.isContentEditable) e.preventDefault(); });
  ve.addEventListener("drop", e => { const im = e.dataTransfer ? [...e.dataTransfer.files].filter(f => /^image\//.test(f.type)) : []; if (!im.length || !ve.isContentEditable) return; e.preventDefault(); e.stopPropagation(); const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); ve.focus(); if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); } nbPasteImgs(null, im); });
  if (NB.fresh && !n.trashed) { NB.fresh = false; if (!n.title) { const t = $("#nb-title"); if (t) t.focus(); } else { ve.focus(); nbVeCaret(ve, true); } }
}
function nbAutoRun() {
  const n = nbGet(NB.sel), ve = $("#nb-ve"); if (!n || n.trashed || !ve || state.settings.nbAuto === false) return;
  const md = nbAutoLink(n.body, n); if (md === n.body) return; n.body = md; save();
  setTimeout(() => { if (document.activeElement !== ve && $("#nb-ve") === ve) { ve.innerHTML = nbMdVE(n.body); nbImgFill(ve); nbVeTail(ve); nbPaint(true); } }, 0);
}
