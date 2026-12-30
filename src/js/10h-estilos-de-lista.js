/* ===== Estilos de marcadores e numeração (•, ◦, ▪, –, ➤, ✓ / 1. 1) A. a. I. i. 1.1 1.a) ===== */
const NBL_TK = /^\[lista=([A-Za-z]+)\]\s*/;
const NBL_UL = [["disco", "•", "Bolinha"], ["circulo", "◦", "Círculo"], ["quadrado", "▪", "Quadrado"], ["traco", "–", "Traço"], ["seta", "➤", "Seta"], ["flecha", "→", "Flecha"], ["check", "✓", "Visto"], ["estrela", "★", "Estrela"], ["losango", "◆", "Losango"]];
const NBL_OL = [["1", "1. 2. 3.", "Números"], ["par", "1) 2) 3)", "Números com )"], ["A", "A. B. C.", "Letras maiúsculas"], ["a", "a. b. c.", "Letras minúsculas"], ["I", "I. II. III.", "Romanos"], ["i", "i. ii. iii.", "Romanos minúsculos"], ["h", "1. 1.1 1.1.1", "Numeração em níveis"], ["ha", "1. 1.a 1.a.i", "Número e letra por nível"], ["multi", "1. a. i.", "Estilo Word (muda por nível)"]];
const nblOk = (s, ord) => (ord ? NBL_OL : NBL_UL).some(x => x[0] === s);
const nblOf = el => { const c = [...el.classList].find(x => x.startsWith("nbl-")); return c ? c.slice(4) : ""; };
const nblAlpha = (n, up) => { let s = ""; while (n > 0) { n--; s = String.fromCharCode(97 + n % 26) + s; n = Math.floor(n / 26); } return up ? s.toUpperCase() : s; };
const nblRoman = (n, up) => { let s = "", v = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]]; v.forEach(([a, r]) => { while (n >= a) { s += r; n -= a; } }); return up ? s.toUpperCase() : s; };
/* marcador do modo leitura: o estilo vale no nível dele; numeração em níveis passa para os filhos */
function nblMark(sty, num, lv, ord) {
  let s = "", from = lv; for (let k = lv; k >= 0; k--) { const x = sty[k]; if (x && x.o === ord) { if (k === lv || (ord && /^(h|ha|multi)$/.test(x.s)) || !ord) { s = x.s; from = k; } break; } }
  if (!ord) { const u = NBL_UL.find(x => x[0] === s); return u ? u[1] : ["•", "◦", "▪"][lv % 3]; }
  const n = num[lv] || 1, rel = lv - from;
  if (s === "par") return n + ")"; if (s === "A") return nblAlpha(n, 1) + "."; if (s === "a") return nblAlpha(n) + "."; if (s === "I") return nblRoman(n, 1) + "."; if (s === "i") return nblRoman(n) + ".";
  if (s === "h") { const a = []; for (let k = from; k <= lv; k++) a.push(num[k] || 1); return a.join(".") + (rel ? "" : "."); }
  if (s === "ha") { const f = [x => x, x => nblAlpha(x), x => nblRoman(x)], a = []; for (let k = from; k <= lv; k++) a.push(f[Math.min(k - from, 2)](num[k] || 1)); return a.join(".") + (rel ? "" : "."); }
  if (s === "multi") return [String(n), nblAlpha(n), nblRoman(n)][rel % 3] + ".";
  return n + ".";
}
/* faixa: setinha ▾ ao lado de Marcadores e de Numeração */
{ const _rib = nbRibHtml; nbRibHtml = function (...a) { return _rib(...a).replace(/(<button[^>]*data-v="ul"[^>]*>.*?<\/button>)/, `<span class="nb-sb">$1<button type="button" class="nb-dd" data-act="nbDrop" data-v="lsu" title="Tipo de marcador" aria-label="Escolher o tipo de marcador" aria-haspopup="true">▾</button></span>`).replace(/(<button[^>]*data-v="ol"[^>]*>.*?<\/button>)/, `<span class="nb-sb">$1<button type="button" class="nb-dd" data-act="nbDrop" data-v="lso" title="Tipo de numeração" aria-label="Escolher o tipo de numeração" aria-haspopup="true">▾</button></span>`); }; }
function nblCur() { const ve = $("#nb-ve"), blk = typeof nbVeBlock === "function" ? nbVeBlock() : null, L = blk && ve && ve.contains(blk) ? blk.closest("ul:not(.nb-chk),ol") : null; return L; }
function nblPrev(s, ord) {
  const row = (m, t, d = 0) => `<i style="--d:${d}"><em>${m}</em><span></span></i>`, M = l => { const num = {}, sty = { 0: { s, o: ord } }; return l.map(([lv, n]) => { num[lv] = n; Object.keys(num).forEach(k => +k > lv && delete num[k]); return row(nblMark(sty, num, lv, ord), "", lv); }).join(""); };
  return M(ord && /^(h|ha|multi)$/.test(s) ? [[0, 1], [1, 1], [1, 2], [0, 2]] : [[0, 1], [0, 2], [0, 3]]);
}
{ const _dr = acts.nbDrop; acts.nbDrop = el => {
  const k = el.dataset.v; if (k !== "lsu" && k !== "lso") return _dr(el);
  const p = $("#nbpop2"); if (p && p.dataset.k === k) return nbPopClose();
  const ord = k === "lso", L = nblCur(), cur = L && (L.tagName === "OL") === ord ? nblOf(L) || (ord ? "1" : "disco") : "";
  nbPop(el, k, `<div class="nbp-t">${ord ? "Numeração" : "Marcadores"}</div><div class="nbl-g">${(ord ? NBL_OL : NBL_UL).map(([v, , n]) => `<button type="button" class="nbl-o${v === cur ? " on" : ""}" data-act="nbV" data-v="lst:${v}" title="${n}"><span class="nbl-pv">${nblPrev(v, ord)}</span><small>${n}</small></button>`).join("")}</div><div class="meta nbp-m">${ord ? "Dica: digite <b>a.</b>, <b>A.</b>, <b>i.</b> ou <b>1)</b> e espaço no começo da linha. Tab cria o subnível." : "Dica: Tab cria o subnível, Shift+Tab volta."}</div>`, "wide");
}; }
function nblApply(s) {
  const ord = NBL_OL.some(x => x[0] === s), ve = $("#nb-ve"); if (!ve) return;
  const X = c => { try { document.execCommand(c, false, null); } catch {} };
  let L = nblCur(); if (!L || (L.tagName === "OL") !== ord) X(ord ? "insertOrderedList" : "insertUnorderedList");
  L = nblCur(); if (!L) return;
  if (ord && /^(h|ha|multi)$/.test(s)) { let p = L; while (p.parentElement && p.parentElement.closest("ol") && ve.contains(p.parentElement.closest("ol"))) p = p.parentElement.closest("ol"); L = p; }
  [...L.classList].filter(c => c.startsWith("nbl-")).forEach(c => L.classList.remove(c));
  if (s !== "1" && s !== "disco") L.classList.add("nbl-" + s);
  nbVeInput(); typeof nbRibState === "function" && nbRibState();
}
{ const _cmd = nbVeCmd; nbVeCmd = function (k) { if (typeof k === "string" && k.startsWith("lst:")) { nbPopClose(); nbVeRestore && nbVeRestore(); return nblApply(k.slice(4)); } return _cmd(k); }; }
/* modo Markdown: põe o marcador e o código do estilo nas linhas */
{ const _f = nbFmt; nbFmt = function (k) {
  if (!(typeof k === "string" && k.startsWith("lst:"))) return _f(k);
  const ta = $("#nb-ta"); if (!ta || ta.readOnly) return; const s = k.slice(4), ord = NBL_OL.some(x => x[0] === s), v = ta.value, a = v.lastIndexOf("\n", ta.selectionStart - 1) + 1; let b = v.indexOf("\n", ta.selectionEnd); if (b < 0) b = v.length;
  const blk = v.slice(a, b).split("\n").map(l => l.replace(/^(\s*)([-*+]\s(\[[ xX]\]\s)?|\d+[.)]\s)/, "$1").replace(NBL_TK, ""));
  ta.setSelectionRange(a, b); nbIns(ta, blk.map((l, i) => { const ind = l.match(/^\s*/)[0], t = l.slice(ind.length); return ind + (ord ? (i + 1) + ". " : "- ") + (i === 0 && s !== "1" && s !== "disco" ? `[lista=${s}] ` : "") + t; }).join("\n"));
}; }
NB_CMDS.push(
  { f: "lst:seta", n: "Lista com setas ➤", k: "lista seta marcador", i: "➤" }, { f: "lst:check", n: "Lista com vistos ✓", k: "lista visto check marcador", i: "✓" }, { f: "lst:traco", n: "Lista com traços –", k: "lista traco hifen marcador", i: "–" },
  { f: "lst:A", n: "Lista A. B. C.", k: "lista letras maiusculas numeracao", i: "A." }, { f: "lst:a", n: "Lista a. b. c.", k: "lista letras minusculas numeracao", i: "a." }, { f: "lst:I", n: "Lista I. II. III.", k: "lista romanos numeracao", i: "I." },
  { f: "lst:h", n: "Numeração 1.1, 1.2", k: "lista niveis numeracao hierarquica topicos", i: "1.1" }, { f: "lst:ha", n: "Numeração 1.a, 1.b", k: "lista numero letra niveis numeracao", i: "1.a" }, { f: "lst:multi", n: "Numeração estilo Word", k: "lista word niveis numeracao multinivel", i: "1.a.i" });
