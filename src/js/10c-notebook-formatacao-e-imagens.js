/* ===================== Notebook: mais formatação, faixa com abas, ferramentas de imagem e marcação de fotos ===================== */
Object.assign(NB_CALL, { ok: ["✅", "Sucesso", 150], sucesso: ["✅", "Sucesso", 150], success: ["✅", "Sucesso", 150], question: ["❓", "Pergunta", 270], pergunta: ["❓", "Pergunta", 270], example: ["📌", "Exemplo", 200], exemplo: ["📌", "Exemplo", 200], bug: ["🐞", "Problema", 15], problema: ["🐞", "Problema", 15], todo: ["🗒️", "Pendência", 95], pendencia: ["🗒️", "Pendência", 95], abstract: ["📋", "Resumo", 210], resumo: ["📋", "Resumo", 210], quote: ["❝", "Citação", 260], passo: ["👣", "Passo a passo", 180] });
const NB_CALL_MENU = [["tip", "Dica"], ["info", "Info"], ["note", "Nota"], ["warn", "Atenção"], ["danger", "Perigo"], ["ok", "Sucesso"], ["question", "Pergunta"], ["example", "Exemplo"], ["passo", "Passo a passo"], ["bug", "Problema"], ["todo", "Pendência"], ["abstract", "Resumo"], ["important", "Importante"], ["quote", "Citação"]];

/* ---------- novas marcações no texto ---------- */
function nbTok(h) {
  const R = [[/\[sup\]([\s\S]*?)\[\/sup\]/g, "<sup>$1</sup>"], [/\[sub\]([\s\S]*?)\[\/sub\]/g, "<sub>$1</sub>"], [/\[tecla\]([\s\S]*?)\[\/tecla\]/g, "<kbd>$1</kbd>"],
    [/\[tam=(p|g|gg)\]([\s\S]*?)\[\/tam\]/g, '<span class="nbs nbs-$1">$2</span>'], [/\[fonte=(serif|mono|mao)\]([\s\S]*?)\[\/fonte\]/g, '<span class="nbf nbf-$1">$2</span>']];
  for (let k = 0; k < 3 && /\[(sup|sub|tecla|tam=|fonte=)/.test(h); k++) R.forEach(([re, to]) => { h = h.replace(re, to); });
  return h;
}
function nbFigHtml(f, ve) {
  const p = String(f.alt || "").split("|"), wm = p.length > 1 && /^\d{1,3}%$/.test(p[p.length - 1].trim()) ? p.pop().trim() : "", a = p.join(" ").trim() || "imagem";
  return `<span class="nb-fig${f.cap ? " cap" : ""}"${ve ? ' contenteditable="false"' : ""}${wm ? ` style="width:${wm}"` : ""}><img class="nb-img nb-loc" data-nbimg="${f.id}" alt="${esc(a)}"${ve ? "" : ' data-act="nbImgOpen" loading="lazy"'}>${f.cap ? `<span class="nb-cap">${esc(f.cap)}</span>` : ""}</span>`;
}
{ const _inl = nbInline; nbInline = function (raw, ve) {
  const figs = []; raw = String(raw ?? "").replace(/!\[([^\]\n]*)\]\(nbimg:([\w-]+)(?:\s+"([^"\n]*)")?\)/g, (_, alt, id, cap) => "\u0005" + (figs.push({ alt, id, cap: (cap || "").trim() }) - 1) + "\u0006");
  let h = _inl(raw, ve);
  h = h.split(/(<code>[\s\S]*?<\/code>)/).map((s, k) => k % 2 ? s : nbTok(s)).join("");
  return h.replace(/\u0005(\d+)\u0006/g, (_, i) => figs[+i] ? nbFigHtml(figs[+i], ve) : "");
}; }
function nbImgMd(el) {
  const im = el.tagName === "IMG" ? el : el.querySelector("img[data-nbimg]"); if (!im) return ""; const fig = el.tagName === "IMG" ? null : el;
  const al = (im.getAttribute("alt") || "imagem").replace(/[[\]\n|]/g, " ").trim() || "imagem", w = (fig && fig.style.width) || "", wm = /^\d{1,3}%$/.test(w) ? "|" + w : "";
  const cap = fig ? ((fig.querySelector(".nb-cap") || {}).textContent || "").replace(/["\n]/g, "'").trim() : "";
  return `![${al}${wm}](nbimg:${im.dataset.nbimg}${cap ? ` "${cap}"` : ""})`;
}

/* ---------- faixa de formatação com abas (Início · Inserir · Imagens) ---------- */
const nbRB = (v, l, t, x = "") => `<button type="button" data-act="nbV" data-v="${v}" title="${t}" aria-label="${t.replace(/ \(.*\)$/, "")}"${x}>${l}</button>`;
const nbDD = (v, l, t) => `<button type="button" class="nb-dd2" data-act="nbDrop" data-v="${v}" title="${t}" aria-label="${t}" aria-haspopup="true">${l}<span class="nb-car">▾</span></button>`;
function nbRibHtml() {
  const t = NB.rt || "ini", R = nbRB;
  const tabs = `<div class="nb-rtabs" role="tablist" aria-label="Grupos de ferramentas">${[["ini", "Início"], ["ins", "Inserir"], ["img", "Imagens"]].map(([k, n]) => `<button type="button" role="tab" aria-selected="${t === k}" class="${t === k ? "on" : ""}" data-act="nbRibTab" data-v="${k}">${n}</button>`).join("")}<span class="spacer"></span><span class="nb-rg nb-rq">${R("undo", "↶", "Desfazer (Ctrl+Z)")}${R("redo", "↷", "Refazer (Ctrl+Y)")}${R("find", "🔎", "Localizar e substituir (Ctrl+H)")}</span></div>`;
  let row = "";
  if (t === "ini") row = `
    <div class="nb-rg"><select class="inp nb-sty" id="nb-sty" data-in="nbSty" aria-label="Estilo do parágrafo" title="Estilo (Ctrl+Alt+1, 2, 3; Ctrl+Alt+0 volta ao normal)"><option value="p">Normal</option><option value="h1">Título 1</option><option value="h2">Título 2</option><option value="h3">Título 3</option><option value="blockquote">Citação</option><option value="pre">Código</option></select>${nbDD("size", "Aa", "Tamanho do texto")}${nbDD("font", "<span class=\"nb-ffi\">Ff</span>", "Fonte do texto")}</div>
    <div class="nb-rg">${R("bold", "<b>N</b>", "Negrito (Ctrl+B)")}${R("italic", "<i>I</i>", "Itálico (Ctrl+I)")}${R("underline", "<u>S</u>", "Sublinhado (Ctrl+U)")}${R("strikeThrough", "<s>ab</s>", "Riscado (Ctrl+Shift+X)")}${R("sup", "x²", "Sobrescrito (Ctrl+Shift+=)")}${R("sub", "x₂", "Subscrito (Ctrl+=)")}${R("kbd", '<span class="nb-kbi">Ctrl</span>', "Tecla do teclado")}</div>
    <div class="nb-rg"><span class="nb-sb">${R("hl", `<span class="nb-hlsw nbh nbk-${nbHlc()}">ab</span>`, "Marca-texto (Ctrl+Alt+H)")}<button type="button" class="nb-dd" data-act="nbPal" data-v="h" title="Cor do marca-texto" aria-label="Escolher cor do marca-texto" aria-haspopup="true">▾</button></span><span class="nb-sb">${R("fc", `<span class="nb-fcsw nbc nbk-${nbFcc()}">A</span>`, "Cor do texto")}<button type="button" class="nb-dd" data-act="nbPal" data-v="c" title="Escolher cor do texto" aria-label="Escolher cor do texto" aria-haspopup="true">▾</button></span>${R("clear", "🧹", "Limpar formatação")}</div>
    <div class="nb-rg">${R("ul", "•≡", "Marcadores (Ctrl+.)")}${R("ol", "1≡", "Numeração (Ctrl+/)")}${R("todo", "☑", "Lista de tarefas (Ctrl+1)")}${R("outdent", "⇤", "Diminuir recuo (Shift+Tab)")}${R("indent", "⇥", "Aumentar recuo (Tab)")}</div>
    <div class="nb-rg">${nbDD("align", nbAlIc("l"), "Alinhamento do parágrafo")}</div>`;
  else if (t === "ins") row = `
    <div class="nb-rg">${nbDD("call", "💡 Destaque", "Caixa de destaque (escolha o tipo)")}${R("fold", "▸ Recolhível", "Destaque que abre e fecha ao clicar")}</div>
    <div class="nb-rg">${R("table", "▦", "Tabela (Tab cria linha)")}${R("hr", "―", "Linha divisória")}${R("code", "&lt;/&gt;", "Código no texto")}${R("pre", "{ }", "Bloco de código")}${R("quote", "❝", "Citação")}</div>
    <div class="nb-rg">${R("img", "🖼️", "Imagem do computador")}${nbDD("emoji", "😀", "Emoji")}${R("weblink", "🌐", "Link da internet (Ctrl+Alt+K)")}${R("link", "[[ ]]", "Ligar a outra página (Ctrl+K)")}</div>
    <div class="nb-rg">${R("date", "📅", "Data de hoje")}${R("time", "🕒", "Hora agora")}${R("task", "▢→", "Transformar a linha em tarefa do quadro")}${R("live", "⚡", "Tarefas de hoje (ao vivo)")}</div>`;
  else row = `
    <div class="nb-rg">${R("img", "🖼️ Inserir imagem", "Imagem do computador (também dá para colar com Ctrl+V ou arrastar)")}${R("imgmark", "✏️ Marcar imagem", "Desenhar setas, caixas, números, texto e borrar dados na imagem escolhida")}</div>
    <div class="nb-rg">${["25", "50", "75", "100"].map(w => R("imgw:" + w, w + "%", "Largura da imagem escolhida: " + w + "%")).join("")}${R("imgw:", "Auto", "Tamanho original")}</div>
    <div class="nb-rg">${R("imgcap", "💬 Legenda", "Escrever uma legenda embaixo da imagem")}${R("imgrot", "⟳", "Girar 90°")}</div>
    <span class="nb-rhint meta">Dica: clique numa imagem da página para escolher. Aparece uma barra com todas as opções.</span>`;
  return `<div class="nb-rib v2" role="toolbar" aria-label="Formatação">${tabs}<div class="nb-rrow">${row}</div></div>`;
}
function nbAlIc(k) { const L = { l: [14, 10, 14, 8], c: [14, 10, 14, 10], r: [14, 10, 14, 8], j: [14, 14, 14, 14] }[k]; return `<svg width="15" height="13" viewBox="0 0 15 13" aria-hidden="true">${L.map((w, i) => { const x = k === "c" ? (15 - w) / 2 : k === "r" ? 15 - w : 0.5; return `<rect x="${x}" y="${i * 3.3}" width="${w}" height="1.7" rx=".8" fill="currentColor"/>`; }).join("")}</svg>`; }
function nbAlSync() { const b = $('.nb-rib [data-act="nbDrop"][data-v="align"]'); if (!b) return; const blk = typeof nbVeBlock === "function" ? nbVeBlock() : null, a = blk ? (blk.style.textAlign || "") : ""; const k = { center: "c", right: "r", justify: "j" }[a] || "l"; if (b.dataset.al !== k) { b.dataset.al = k; b.innerHTML = nbAlIc(k) + '<span class="nb-car">▾</span>'; } }
document.addEventListener("selectionchange", () => { if ($("#nb-ve") && document.activeElement === $("#nb-ve")) nbAlSync(); });
acts.nbRibTab = el => { NB.rt = el.dataset.v; const r = $(".nb-rib"); if (r) { r.outerHTML = nbRibHtml(); nbRibSw(); nbRibState(); } nbPopClose(); };

/* ---------- janelinha (pop-up) genérica da faixa ---------- */
function nbPopClose() { const p = $("#nbpop2"); if (p) p.remove(); if (window.CSS && CSS.highlights) CSS.highlights.delete("nbfind"); }
function nbPop(anchor, key, html, cls = "") {
  nbPopClose(); const p = document.createElement("div"); p.id = "nbpop2"; p.className = "nbpal nbpop2 " + cls; p.dataset.k = key; p.innerHTML = html; document.body.appendChild(p);
  let r = anchor && anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor;
  if (!r || !r.width && !r.height) { const s = getSelection(); r = s.rangeCount ? s.getRangeAt(0).getBoundingClientRect() : { left: innerWidth / 2 - 120, bottom: 120 }; }
  p.style.left = Math.max(8, Math.min(r.left, innerWidth - p.offsetWidth - 8)) + "px"; p.style.top = Math.min(r.bottom + 6, Math.max(8, innerHeight - p.offsetHeight - 8)) + "px";
  return p;
}
document.addEventListener("pointerdown", e => { const p = $("#nbpop2"); if (p && !e.target.closest("#nbpop2, [data-act='nbDrop'], [data-v='find'], [data-v='weblink'], [data-v='imgcap']")) nbPopClose(); }, true);
document.addEventListener("mousedown", e => { if (e.target.closest("#nbpop2 button, #nbimgbar button")) e.preventDefault(); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#nbpop2")) { e.stopPropagation(); nbPopClose(); const ve = $("#nb-ve"); if (ve) nbVeRestore(); } }, true);
acts.nbDrop = el => {
  const k = el.dataset.v, p = $("#nbpop2"); if (p && p.dataset.k === k) return nbPopClose();
  if (k === "size") nbPop(el, k, `<div class="nbp-t">Tamanho do texto</div><div class="nbp-l">${[["p", "Pequeno", "nbs-p"], ["n", "Normal", ""], ["g", "Grande", "nbs-g"], ["gg", "Enorme", "nbs-gg"]].map(([v, n, c]) => `<button type="button" data-act="nbV" data-v="size:${v}"><span class="nbs ${c}">${n}</span></button>`).join("")}</div>`);
  else if (k === "font") nbPop(el, k, `<div class="nbp-t">Fonte</div><div class="nbp-l">${[["n", "Padrão do tema", ""], ["serif", "Clássica (serifa)", "nbf-serif"], ["mono", "Máquina de escrever", "nbf-mono"], ["mao", "Escrita à mão", "nbf-mao"]].map(([v, n, c]) => `<button type="button" data-act="nbV" data-v="font:${v}"><span class="nbf ${c}">${n}</span></button>`).join("")}</div>`);
  else if (k === "call") nbPop(el, k, `<div class="nbp-t">Caixa de destaque</div><div class="nbp-cg">${NB_CALL_MENU.map(([v, n]) => `<button type="button" class="nbp-call" style="--ch:${NB_CALL[v][2]}" data-act="nbV" data-v="call:${v}"><span>${NB_CALL[v][0]}</span>${n}</button>`).join("")}</div><div class="meta nbp-m">Com o cursor dentro de um destaque, troca o tipo dele.</div>`, "wide");
  else if (k === "emoji") nbEmoPop(el);
  else if (k === "align") nbPop(el, k, `<div class="nbp-t">Alinhamento</div><div class="nbp-l">${[["left", "l", "À esquerda", "Ctrl+Alt+L"], ["center", "c", "No centro", "Ctrl+Alt+E"], ["right", "r", "À direita", "Ctrl+Alt+R"], ["justify", "j", "Justificado", "Ctrl+Alt+J"]].map(([v, ic, n, kb]) => `<button type="button" class="nbp-al" data-act="nbV" data-v="al:${v}">${nbAlIc(ic)}<span>${n}</span><small>${kb}</small></button>`).join("")}</div>`);
};

/* ---------- comandos novos do editor ---------- */
{ const _cmd = nbVeCmd; nbVeCmd = function (k) {
  if (k === "callout" || k === "warn") k = k === "warn" ? "call:warn" : "call:tip";
  const NEW = /^(sup|sub|kbd|undo|redo|find|weblink|emoji|img|fold|imgmark|imgcap|imgrot|al:\w+|size:\w+|font:\w+|call:\w+|imgw:\d*)$/;
  if (!NEW.test(k)) return _cmd(k);
  const ve = $("#nb-ve"); if (!ve || !ve.isContentEditable) return;
  const X = (c, v) => { try { return document.execCommand(c, false, v); } catch { return false; } }, sel = () => getSelection(), anc = $(`.nb-rib [data-v="${k}"]`);
  if (/^img(mark|cap|rot|w:)/.test(k)) { const f = NB.imgSel && ve.contains(NB.imgSel) ? NB.imgSel : null; if (!f) return toast("Clique primeiro numa imagem da página"); return nbImgAct(k, f, anc); }
  if (k === "find") return nbFindOpen(anc);
  if (k === "weblink") return nbLinkPop(anc);
  if (k === "emoji") return nbEmoPop(anc);
  if (k === "img") return nbImgPick();
  nbPopClose(); nbVeRestore();
  if (k === "undo" || k === "redo") { X(k); nbImgFill(ve); nbVeInput(); return; }
  if (k === "sup" || k === "sub") { if (sel().isCollapsed) return toast("Selecione o texto primeiro"); X(k === "sup" ? "superscript" : "subscript"); }
  else if (k === "kbd") { const t = sel().toString(); if (!t || t.includes("\n")) return toast("Selecione o nome da tecla (ex.: Ctrl)"); X("insertHTML", "<kbd>" + esc(t) + "</kbd>&#8203;"); }
  else if (k.startsWith("al:")) X({ left: "justifyLeft", center: "justifyCenter", right: "justifyRight", justify: "justifyFull" }[k.slice(3)]);
  else if (k.startsWith("size:") || k.startsWith("font:")) {
    const v = k.slice(5), isS = k[0] === "s", s = sel(); if (s.isCollapsed) return toast("Selecione o texto primeiro");
    const r = s.getRangeAt(0); $$(isS ? "span.nbs" : "span.nbf", ve).forEach(sp => { if (r.intersectsNode(sp) && r.toString().includes(sp.textContent)) sp.replaceWith(...sp.childNodes); });
    if (v !== "n") { const mk = "nbx" + Date.now().toString(36); try { X("styleWithCSS", false); } catch {} X(isS ? "fontSize" : "fontName", isS ? "7" : mk);
      $$(isS ? 'font[size="7"]' : `font[face="${mk}"]`, ve).forEach(fn => { const sp = document.createElement("span"); sp.className = (isS ? "nbs nbs-" : "nbf nbf-") + v; while (fn.firstChild) sp.appendChild(fn.firstChild); fn.replaceWith(sp); });
      $$('span[style*="font-size"], span[style*="font-family"]', ve).forEach(sp => { if (/xxx-large|nbx/.test(sp.getAttribute("style"))) { sp.style.fontSize = ""; sp.style.fontFamily = ""; sp.className = (isS ? "nbs nbs-" : "nbf nbf-") + v; if (!sp.getAttribute("style").trim()) sp.removeAttribute("style"); } }); }
  }
  else if (k.startsWith("call:") || k === "fold") {
    const blk = nbVeBlock(), c = blk && blk.closest(".nb-call");
    if (k === "fold") { if (c) { if (c.dataset.fold) c.removeAttribute("data-fold"); else c.dataset.fold = "-"; toast(c.dataset.fold ? "Destaque recolhível: na leitura e no PDF ele abre ao clicar" : "Destaque normal (sempre aberto)"); } else nbVeInsBlock(ve, `<div data-nbnew="1" class="nb-call" data-k="info" data-i="ℹ️" data-fold="-" style="--ch:225"><div class="nb-ct">Clique para abrir</div><div><br></div></div>`); }
    else { const ty = k.slice(5), mt = NB_CALL[ty]; if (c) { const old = NB_CALL[c.dataset.k] || [], ct = $(".nb-ct", c); c.dataset.k = ty; c.dataset.i = mt[0]; c.style.setProperty("--ch", mt[2]); if (ct && (!ct.textContent.trim() || ct.textContent.trim() === old[1])) ct.textContent = mt[1]; }
      else nbVeInsBlock(ve, `<div data-nbnew="1" class="nb-call" data-k="${ty}" data-i="${mt[0]}" style="--ch:${mt[2]}"><div class="nb-ct">${mt[1]}</div><div><br></div></div>`); }
  }
  nbVeNew(ve); nbVeInput(); nbRibState();
}; }
/* insere um bloco (destaque) depois do parágrafo atual, sem quebrar o texto que já existe */
function nbVeInsBlock(ve, html) {
  let b = nbVeBlock(); while (b && b.parentElement !== ve) b = b.parentElement;
  const t = document.createElement("template"); t.innerHTML = html; const el = t.content.firstElementChild;
  if (b && /^(P|DIV)$/.test(b.tagName) && !b.textContent.trim() && !b.querySelector("img,.nb-fig")) b.replaceWith(el); else if (b) b.after(el); else ve.appendChild(el);
  if (!el.nextElementSibling) el.insertAdjacentHTML("afterend", "<p><br></p>");
}
NB_CMDS.push(
  { f: "call:ok", n: "Destaque de sucesso", k: "destaque sucesso ok certo", i: "✅" }, { f: "call:danger", n: "Destaque de perigo", k: "destaque perigo erro", i: "⛔" }, { f: "call:question", n: "Destaque de pergunta", k: "destaque pergunta duvida", i: "❓" }, { f: "call:passo", n: "Destaque passo a passo", k: "destaque passo tutorial", i: "👣" },
  { f: "fold", n: "Destaque recolhível", k: "recolhivel abrir fechar toggle sanfona", i: "▸" }, { f: "pre", n: "Bloco de código", k: "bloco codigo", i: "{ }" },
  { f: "sup", n: "Sobrescrito", k: "sobrescrito expoente", i: "x²" }, { f: "sub", n: "Subscrito", k: "subscrito indice", i: "x₂" }, { f: "kbd", n: "Tecla do teclado", k: "tecla atalho teclado", i: "⌨" },
  { f: "al:center", n: "Centralizar", k: "centro centralizar alinhar", i: "≡" }, { f: "al:right", n: "Alinhar à direita", k: "direita alinhar", i: "⇥" },
  { f: "weblink", n: "Link da internet", k: "link url site internet web", i: "🌐" }, { f: "emoji", n: "Emoji", k: "emoji carinha icone", i: "😀" }, { f: "img", n: "Imagem do computador", k: "imagem foto print arquivo", i: "🖼️" }, { f: "find", n: "Localizar e substituir", k: "localizar buscar substituir trocar", i: "🔎" }
);

/* ---------- atalhos de teclado novos ---------- */
{ const _k = nbVeKey; nbVeKey = function (e) {
  const mod = e.ctrlKey || e.metaKey, C = k => { e.preventDefault(); e.stopPropagation(); nbVeCmd(k); };
  if (mod && !e.altKey && !e.shiftKey && e.code === "KeyH") return C("find");
  if (mod && !e.altKey && e.code === "Equal") return C(e.shiftKey ? "sup" : "sub");
  if (mod && e.altKey && !e.shiftKey) { const k = { KeyL: "al:left", KeyE: "al:center", KeyR: "al:right", KeyJ: "al:justify", KeyK: "weblink" }[e.code]; if (k) return C(k); }
  if ((e.key === "Delete" || e.key === "Backspace") && NB.imgSel && document.activeElement === $("#nb-ve") && getSelection().isCollapsed && NB.imgSel.classList.contains("sel")) { e.preventDefault(); return nbImgAct("imgdel", NB.imgSel); }
  return _k(e);
}; }

/* ---------- link da internet ---------- */
function nbLinkPop(anchor) {
  const t = getSelection().toString().trim();
  const p = nbPop(anchor, "weblink", `<div class="nbp-t">Link da internet</div><label class="nbp-f">Endereço<input class="inp" id="nbl-u" placeholder="https://..." autocomplete="off"></label><label class="nbp-f">Texto que aparece<input class="inp" id="nbl-t" value="${esc(t)}" placeholder="(opcional)"></label><div class="nbp-row"><button type="button" class="btn sm main" id="nbl-ok">Inserir link</button></div>`, "wide");
  const u = $("#nbl-u", p), go = () => { let url = u.value.trim(); if (!url) return u.focus(); if (!/^(https?:|mailto:)/i.test(url)) url = (/^[^\s@]+@[^\s@]+\.\w+$/.test(url) ? "mailto:" : "https://") + url; const tx = $("#nbl-t", p).value.trim(); nbPopClose(); nbVeRestore();
    const s = getSelection(); if (!s.isCollapsed && !tx) document.execCommand("createLink", false, url); else document.execCommand("insertHTML", false, `<a href="${esc(url)}">${esc(tx || url)}</a>&nbsp;`); nbVeInput(); };
  $("#nbl-ok", p).onclick = go; p.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(); } }); setTimeout(() => u.focus(), 0);
}

/* ---------- emojis no texto ---------- */
function nbEmoPop(anchor) {
  const t = NB.emoTab || 0, cats = NB_EMO_CATS, c = cats[t] || cats[0];
  const p = nbPop(anchor, "emoji", `<div class="nbp-et">${cats.map(([n], i) => `<button type="button" class="${i === t ? "on" : ""}" data-act="nbEmoTab" data-v="${i}">${n}</button>`).join("")}</div><div class="nbp-eg">${c[1].map(e => `<button type="button" data-act="nbEmoIns" data-v="${e}">${e}</button>`).join("")}</div>`, "emo");
  return p;
}
acts.nbEmoTab = el => { NB.emoTab = +el.dataset.v; const a = $(".nb-rib [data-v='emoji']"); nbEmoPop(a); };
acts.nbEmoIns = el => { nbVeRestore(); document.execCommand("insertText", false, el.dataset.v); nbVeInput(); };

/* ---------- imagem do computador ---------- */
function nbImgPick() { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.multiple = true; i.onchange = () => { const f = [...i.files].filter(x => /^image\//.test(x.type)); if (f.length) nbPasteImgs(null, f); }; i.click(); }

/* ---------- localizar e substituir ---------- */
function nbFindOpen(anchor) {
  const n = nbGet(NB.sel); if (!n) return; const pre = getSelection().toString().trim(); NB.fnd = { i: -1 };
  const p = nbPop(anchor || $(".nb-rib [data-v='find']"), "find", `<div class="nbp-t">Localizar e substituir</div><label class="nbp-f">Procurar<input class="inp" id="nbf-q" value="${esc(pre.includes("\n") ? "" : pre)}" autocomplete="off"></label><label class="nbp-f">Trocar por<input class="inp" id="nbf-r" autocomplete="off"></label><label class="nbp-ck"><input type="checkbox" id="nbf-c"> Diferenciar maiúsculas</label><div class="nbp-row"><span class="meta" id="nbf-n"></span><span class="spacer"></span><button type="button" class="btn sm" id="nbf-p" title="Anterior">↑</button><button type="button" class="btn sm" id="nbf-x" title="Próximo (Enter)">↓</button></div><div class="nbp-row"><button type="button" class="btn sm" id="nbf-1">Trocar este</button><button type="button" class="btn sm main" id="nbf-all">Trocar todos</button></div>`, "wide find");
  const q = $("#nbf-q", p), upd = () => nbFindRun(q.value, $("#nbf-c", p).checked, 0);
  q.addEventListener("input", upd); $("#nbf-c", p).onchange = upd;
  $("#nbf-x", p).onclick = () => nbFindRun(q.value, $("#nbf-c", p).checked, 1); $("#nbf-p", p).onclick = () => nbFindRun(q.value, $("#nbf-c", p).checked, -1);
  p.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nbFindRun(q.value, $("#nbf-c", p).checked, e.shiftKey ? -1 : 1); } });
  $("#nbf-1", p).onclick = () => { const m = NB.fnd.ms && NB.fnd.ms[NB.fnd.i]; if (!m) return nbFindRun(q.value, $("#nbf-c", p).checked, 1); const ve = $("#nb-ve"); ve.focus({ preventScroll: true }); const s = getSelection(); s.removeAllRanges(); s.addRange(m); document.execCommand("insertText", false, $("#nbf-r", p).value); nbVeInput(); q.focus(); nbFindRun(q.value, $("#nbf-c", p).checked, 0); };
  $("#nbf-all", p).onclick = () => { const v = q.value; if (!v) return; const cs = $("#nbf-c", p).checked, re = new RegExp(nbReEsc(v), cs ? "g" : "gi"), nn = nbGet(NB.sel); const cnt = (nn.body.match(re) || []).length; if (!cnt) return toast("Nada encontrado");
    nn.body = nn.body.replace(re, () => $("#nbf-r", p).value); nn.updated = Date.now(); save(); const ve = $("#nb-ve"); if (ve) { ve.innerHTML = nbMdVE(nn.body); nbImgFill(ve); nbVeTail(ve); } else render(); toast(cnt + (cnt > 1 ? " trocas feitas" : " troca feita")); nbFindRun(v, cs, 0); };
  setTimeout(() => { q.focus(); q.select(); if (q.value) upd(); }, 0);
}
function nbFindRun(q, cs, dir) {
  const ve = $("#nb-ve"), out = $("#nbf-n"); if (!ve || !out) return; const ms = [];
  if (q) { const w = document.createTreeWalker(ve, NodeFilter.SHOW_TEXT), qq = cs ? q : q.toLowerCase(); let nd; while ((nd = w.nextNode())) { const tx = cs ? nd.nodeValue : nd.nodeValue.toLowerCase(); let i = tx.indexOf(qq); while (i >= 0) { const r = document.createRange(); r.setStart(nd, i); r.setEnd(nd, i + q.length); ms.push(r); i = tx.indexOf(qq, i + q.length); } } }
  NB.fnd.ms = ms; if (!ms.length) { NB.fnd.i = -1; out.textContent = q ? "Nada encontrado" : ""; if (window.CSS && CSS.highlights) CSS.highlights.delete("nbfind"); return; }
  NB.fnd.i = dir === 0 ? Math.max(0, Math.min(NB.fnd.i, ms.length - 1)) : (NB.fnd.i + dir + ms.length) % ms.length;
  out.textContent = `${NB.fnd.i + 1} de ${ms.length}`;
  try { if (window.Highlight && CSS.highlights) { CSS.highlights.set("nbfind", new Highlight(...ms)); CSS.highlights.set("nbfind1", new Highlight(ms[NB.fnd.i])); } } catch {}
  const el = ms[NB.fnd.i].startContainer.parentElement; if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); NB.vr = ms[NB.fnd.i].cloneRange();
}
{ const _pc = nbPopClose; nbPopClose = function () { _pc(); try { CSS.highlights.delete("nbfind1"); } catch {} }; }

/* ---------- barra de opções da imagem (clique numa imagem no editor) ---------- */
function nbFigOf(el) {
  if (!el) return null; let f = el.closest(".nb-fig"); if (f) return f;
  if (el.tagName !== "IMG" || !el.dataset.nbimg) return null; f = document.createElement("span"); f.className = "nb-fig"; f.contentEditable = "false"; el.replaceWith(f); f.appendChild(el); return f;
}
function nbImgBarHide() { const b = $("#nbimgbar"); if (b) b.remove(); $$("#nb-ve .nb-fig.sel").forEach(x => x.classList.remove("sel")); }
function nbImgBarShow(f) {
  nbImgBarHide(); NB.imgSel = f; f.classList.add("sel");
  const w = f.style.width || "", B = (v, l, t, on) => `<button type="button" class="${on ? "on" : ""}" data-act="nbImgBtn" data-v="${v}" title="${t}" aria-label="${t}">${l}</button>`;
  const b = document.createElement("div"); b.id = "nbimgbar"; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", "Opções da imagem");
  b.innerHTML = `${B("imgmark", "✏️ Marcar", "Marcar a imagem: setas, caixas, números, texto, borrar")}<span class="sep"></span>${["25", "50", "75", "100"].map(x => B("imgw:" + x, x + "%", "Largura " + x + "%", w === x + "%")).join("")}${B("imgw:", "Auto", "Tamanho original", !w)}<span class="sep"></span>${B("imgal:left", nbAlIc("l"), "Imagem à esquerda")}${B("imgal:center", nbAlIc("c"), "Imagem no centro")}${B("imgal:right", nbAlIc("r"), "Imagem à direita")}<span class="sep"></span>${B("imgcap", "💬", "Legenda")}${B("imgrot", "⟳", "Girar 90°")}${B("imgzoom", "🔍", "Ampliar")}${B("imgcopy", "⧉", "Copiar a imagem")}${B("imgdl", "⬇", "Baixar a imagem")}${B("imgdel", "🗑", "Tirar a imagem da página")}`;
  document.body.appendChild(b); nbImgBarPos();
}
function nbImgBarPos() { const b = $("#nbimgbar"), f = NB.imgSel; if (!b || !f || !f.isConnected) return nbImgBarHide(); const r = f.getBoundingClientRect(); if (r.bottom < 60 || r.top > innerHeight) { b.style.visibility = "hidden"; return; } b.style.visibility = "";
  const top = r.top - b.offsetHeight - 8 > 64 ? r.top - b.offsetHeight - 8 : Math.min(r.bottom + 8, innerHeight - b.offsetHeight - 8); b.style.top = top + "px"; b.style.left = Math.max(8, Math.min(r.left + r.width / 2 - b.offsetWidth / 2, innerWidth - b.offsetWidth - 8)) + "px"; }
addEventListener("scroll", () => { if ($("#nbimgbar")) requestAnimationFrame(nbImgBarPos); }, true);
addEventListener("resize", () => { if ($("#nbimgbar")) nbImgBarPos(); });
document.addEventListener("click", e => {
  const ve = $("#nb-ve"), hit = ve && ve.isContentEditable && e.target.closest && e.target.closest("#nb-ve .nb-fig, #nb-ve img[data-nbimg]");
  if (hit) { const f = nbFigOf(hit); if (f) { nbImgBarShow(f); try { const r = document.createRange(); r.setStartAfter(f); r.collapse(true); NB.vr = r; } catch {} } return; }
  if (!e.target.closest || !e.target.closest("#nbimgbar, #nbpop2, .nb-rib")) nbImgBarHide();
}, true);
acts.nbImgBtn = el => { const f = NB.imgSel; if (!f || !f.isConnected) return nbImgBarHide(); nbImgAct(el.dataset.v, f, el); };
async function nbImgAct(k, f, anchor) {
  const im = $("img[data-nbimg]", f), id = im && im.dataset.nbimg; if (!id) return;
  const done = () => { nbVeInput(); if ($("#nbimgbar")) nbImgBarShow(f); };
  if (k.startsWith("imgw:")) { const w = k.slice(5); f.style.width = w ? w + "%" : ""; if (!f.getAttribute("style")) f.removeAttribute("style"); return done(); }
  if (k.startsWith("imgal:")) { const p = f.closest("p, h1, h2, h3, h4, h5, h6, div:not(#nb-ve)"); if (!p || p.id === "nb-ve") { const np = document.createElement("p"); f.replaceWith(np); np.appendChild(f); return nbImgAct(k, f); } const a = k.slice(6); p.style.textAlign = a === "left" ? "" : a; if (!p.getAttribute("style")) p.removeAttribute("style"); return done(); }
  if (k === "imgdel") { nbImgBarHide(); f.remove(); nbVeInput(); return toast("Imagem tirada da página", "Desfazer", () => { nbVeRestore(); document.execCommand("undo"); nbImgFill($("#nb-ve")); nbVeInput(); }); }
  if (k === "imgzoom") return acts.nbImgOpen(im);
  if (k === "imgmark") { nbImgBarHide(); return nbAnnOpen(id); }
  if (k === "imgrot") { const m = await nbaLoad(id); if (!m) return toast("Imagem não encontrada neste aparelho"); nbaRotate(m); await nbaSave(m); return toast("Imagem girada"); }
  if (k === "imgcap") {
    const c = $(".nb-cap", f), p = nbPop(anchor || f, "imgcap", `<div class="nbp-t">Legenda da imagem</div><input class="inp" id="nbc-t" value="${esc(c ? c.textContent : "")}" placeholder="Ex.: Tela de login do sistema"><div class="nbp-row"><button type="button" class="btn sm" id="nbc-x">Sem legenda</button><span class="spacer"></span><button type="button" class="btn sm main" id="nbc-ok">Salvar</button></div>`, "wide");
    const go = clear => { const v = clear ? "" : $("#nbc-t", p).value.trim(); let cc = $(".nb-cap", f); if (v) { if (!cc) { cc = document.createElement("span"); cc.className = "nb-cap"; f.appendChild(cc); } cc.textContent = v; f.classList.add("cap"); } else if (cc) { cc.remove(); f.classList.remove("cap"); } nbPopClose(); done(); };
    $("#nbc-ok", p).onclick = () => go(false); $("#nbc-x", p).onclick = () => go(true); p.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); go(false); } }); setTimeout(() => $("#nbc-t", p).focus(), 0); return;
  }
  if (k === "imgcopy" || k === "imgdl") {
    const b = await kvGet("nbimg_" + id); if (!b) return toast("Imagem não encontrada neste aparelho");
    if (k === "imgdl") { const a = document.createElement("a"), u = URL.createObjectURL(b); a.href = u; a.download = ((im.alt || "imagem").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "imagem") + "." + ((b.type.split("/")[1] || "png").replace("jpeg", "jpg")); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return toast("Imagem baixada"); }
    try { const bm = await createImageBitmap(b), c = document.createElement("canvas"); c.width = bm.width; c.height = bm.height; c.getContext("2d").drawImage(bm, 0, 0); const png = await new Promise(r => c.toBlob(r, "image/png")); await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]); toast("Imagem copiada: cole no chamado, e-mail ou Teams"); } catch { toast("Este navegador não deixou copiar a imagem. Use ⬇ Baixar"); }
  }
}

/* ---------- lupa (ampliar) com botão para marcar ---------- */
{ const lb = $("#lb"); if (lb && !$(".lb-mark", lb)) lb.insertAdjacentHTML("beforeend", `<div class="lb-bar"><button type="button" class="btn sm lb-mark" data-act="nbLbMark">✏️ Marcar esta imagem</button><button type="button" class="btn sm" data-act="lbClose">Fechar</button></div>`); }
{ const _o = acts.nbImgOpen; acts.nbImgOpen = el => { const lb = $("#lb"); if (lb) { lb.dataset.nbimg = (el && el.dataset && el.dataset.nbimg) || ""; lb.classList.toggle("can-mark", !!lb.dataset.nbimg); } return _o(el); }; }
acts.nbLbMark = () => { const lb = $("#lb"), id = lb && lb.dataset.nbimg; if (!id) return; lb.hidden = true; nbAnnOpen(id); };

/* ===================== Marcação de fotos (anotar prints) ===================== */
const NBA_TOOLS = [["sel", "🖱️", "Selecionar e mover (Delete apaga)"], ["arrow", "↗", "Seta"], ["rect", "▭", "Caixa"], ["ellipse", "◯", "Círculo"], ["line", "╱", "Linha"], ["pen", "✎", "Caneta livre"], ["hl", "🖍", "Marca-texto"], ["text", "T", "Texto"], ["num", "①", "Números em sequência (passo 1, 2, 3)"], ["emo", "😀", "Adesivo ou emoji"], ["blur", "▦", "Borrar (esconder senha, e-mail, nome)"], ["spot", "◐", "Foco: escurece todo o resto"], ["crop", "⛶", "Recortar"]];
const NBA_COL = ["#e5383b", "#ff8c1a", "#ffd60a", "#2bb24c", "#1e88e5", "#8e44ad", "#ff4fa3", "#111111", "#ffffff"];
let NBA = null;
async function nbaLoad(id) {
  let orig = null, ann = null; try { orig = (await kvGet("nborig_" + id)) || (await kvGet("nbimg_" + id)); ann = await kvGet("nbann_" + id); } catch {}
  if (!orig) return null; const bm = await createImageBitmap(orig);
  return { id, orig, bm, shapes: (ann && ann.shapes) || [], crop: (ann && ann.crop) || null, rot: (ann && ann.rot) || 0, undo: [], redo: [], sel: -1, dirty: false };
}
function nbaBase(m) {
  if (m.base && m.baseRot === m.rot) return m.base; const r = ((m.rot % 360) + 360) % 360, w = m.bm.width, h = m.bm.height, c = document.createElement("canvas");
  c.width = r % 180 ? h : w; c.height = r % 180 ? w : h; const g = c.getContext("2d"); g.translate(c.width / 2, c.height / 2); g.rotate(r * Math.PI / 180); g.drawImage(m.bm, -w / 2, -h / 2); m.base = c; m.baseRot = m.rot; return c;
}
const nbaK = m => { const b = nbaBase(m); return Math.max(1, Math.max(b.width, b.height) / 1100); };
const nbaEmoFs = (m, s) => Math.round((26 + s.w * 20) * nbaK(m));
const nbaFs = (m, s) => Math.round((13 + s.w * 6) * nbaK(m));
function nbaBox(m, s, g) {
  const p = s.p; if (s.t === "num") { const r = (11 + s.w * 4) * nbaK(m); return [p[0][0] - r, p[0][1] - r, p[0][0] + r, p[0][1] + r]; }
  if (s.t === "emo") { const r = nbaEmoFs(m, s) * .55; return [p[0][0] - r, p[0][1] - r, p[0][0] + r, p[0][1] + r]; }
  if (s.t === "text") { const fs = nbaFs(m, s), L = String(s.tx || "").split("\n"); let w = 0; if (g) { g.font = `700 ${fs}px system-ui, sans-serif`; L.forEach(l => { w = Math.max(w, g.measureText(l).width); }); } else w = Math.max(...L.map(l => l.length)) * fs * .6; const pad = s.bg ? fs * .4 : 0; return [p[0][0] - pad, p[0][1] - pad, p[0][0] + w + pad, p[0][1] + L.length * fs * 1.25 + pad]; }
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
function nbaLight(c) { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return r * .299 + g * .587 + b * .114 > 160; }
function nbaShape(g, m, s) {
  if (s.hidden) return; const k = nbaK(m), lw = (s.w * 2.4 + 1) * k, [a, b] = s.p; g.save(); g.strokeStyle = g.fillStyle = s.c; g.lineWidth = lw; g.lineCap = g.lineJoin = "round";
  const bx = () => { const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]); return [x, y, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]; };
  const path = pts => { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); if (pts.length < 3) pts.slice(1).forEach(q => g.lineTo(q[0], q[1])); else { for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; g.lineTo(l[0], l[1]); } g.stroke(); };
  if (s.t === "pen") { if (s.p.length === 1) { g.beginPath(); g.arc(a[0], a[1], lw / 2, 0, 7); g.fill(); } else path(s.p); }
  else if (s.t === "hl") { g.globalAlpha = .4; g.globalCompositeOperation = "multiply"; g.lineWidth = lw * 3.2 + 8 * k; g.lineCap = "square"; path(s.p.length > 1 ? s.p : [a, [a[0] + 1, a[1]]]); }
  else if (s.t === "line" || s.t === "arrow") {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hs = s.t === "arrow" ? lw * 2.6 + 9 * k : 0, ex = b[0] - Math.cos(ang) * hs * .8, ey = b[1] - Math.sin(ang) * hs * .8;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(s.t === "arrow" ? ex : b[0], s.t === "arrow" ? ey : b[1]); g.stroke();
    if (s.t === "arrow") { g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(b[0] - Math.cos(ang - .45) * hs, b[1] - Math.sin(ang - .45) * hs); g.lineTo(b[0] - Math.cos(ang + .45) * hs, b[1] - Math.sin(ang + .45) * hs); g.closePath(); g.lineWidth = Math.max(1, lw / 2); g.fill(); g.stroke(); }
  }
  else if (s.t === "rect" || s.t === "ellipse") { const [x, y, w, h] = bx(); g.beginPath(); if (s.t === "rect") { if (g.roundRect) g.roundRect(x, y, w, h, 4 * k); else g.rect(x, y, w, h); } else g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, 7); if (s.f) { g.globalAlpha = .2; g.fill(); g.globalAlpha = 1; } g.stroke(); }
  else if (s.t === "blur") { const [x, y, w, h] = bx().map(Math.round); if (w > 2 && h > 2) { const base = nbaBase(m), blk = Math.max(7 * k, Math.min(w, h) / 3.2, Math.max(w, h) / 14), sw = Math.max(1, Math.round(w / blk)), sh = Math.max(1, Math.round(h / blk)), t = document.createElement("canvas"); t.width = sw; t.height = sh; t.getContext("2d").drawImage(base, x, y, w, h, 0, 0, sw, sh); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, sw, sh, x, y, w, h); } }
  else if (s.t === "spot") { const [x, y, w, h] = bx(), base = nbaBase(m); g.fillStyle = "rgba(0,0,0,.58)"; g.beginPath(); g.rect(0, 0, base.width, base.height); if (g.roundRect) g.roundRect(x, y, w, h, 8 * k); else g.rect(x, y, w, h); g.fill("evenodd"); g.lineWidth = 2 * k; g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, 8 * k); else g.rect(x, y, w, h); g.stroke(); }
  else if (s.t === "text") { const fs = nbaFs(m, s), L = String(s.tx || "").split("\n"); g.font = `700 ${fs}px system-ui, sans-serif`; g.textBaseline = "top";
    if (s.bg) { const [x1, y1, x2, y2] = nbaBox(m, s, g); g.beginPath(); if (g.roundRect) g.roundRect(x1, y1, x2 - x1, y2 - y1, fs * .3); else g.rect(x1, y1, x2 - x1, y2 - y1); g.fill(); g.fillStyle = nbaLight(s.c) ? "#111" : "#fff"; L.forEach((l, i) => g.fillText(l, a[0], a[1] + i * fs * 1.25)); }
    else { g.lineWidth = Math.max(2, fs / 5); g.strokeStyle = nbaLight(s.c) ? "rgba(0,0,0,.85)" : "#fff"; L.forEach((l, i) => { g.strokeText(l, a[0], a[1] + i * fs * 1.25); g.fillText(l, a[0], a[1] + i * fs * 1.25); }); } }
  else if (s.t === "emo") { const fs = nbaEmoFs(m, s); g.font = `${fs}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = fs * .12; g.shadowOffsetY = fs * .05; if (s.rot) { g.translate(a[0], a[1]); g.rotate(s.rot); g.fillText(s.e, 0, fs * .04); } else g.fillText(s.e, a[0], a[1] + fs * .04); }
  else if (s.t === "num") { const r = (11 + s.w * 4) * k; g.beginPath(); g.arc(a[0], a[1], r, 0, 7); g.fill(); g.lineWidth = 2.2 * k; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = nbaLight(s.c) ? "#111" : "#fff"; g.font = `800 ${Math.round(r * 1.15)}px system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(s.n), a[0], a[1] + r * .06); }
  g.restore();
}
function nbaPaint(g, m, ui) {
  const b = nbaBase(m); g.clearRect(0, 0, b.width, b.height); g.drawImage(b, 0, 0); m.shapes.forEach(s => nbaShape(g, m, s));
  if (!ui) return; const k = nbaK(m);
  if (m.sel >= 0 && m.shapes[m.sel]) { const [x1, y1, x2, y2] = nbaBox(m, m.shapes[m.sel], g), pd = 6 * k; g.save(); g.setLineDash([6 * k, 4 * k]); g.lineWidth = 1.6 * k; g.strokeStyle = "#1e88e5"; g.strokeRect(x1 - pd, y1 - pd, x2 - x1 + pd * 2, y2 - y1 + pd * 2); g.restore(); }
  const c = m.cropDraft || m.crop; if (c) { const x = Math.min(c[0], c[2]), y = Math.min(c[1], c[3]), w = Math.abs(c[2] - c[0]), h = Math.abs(c[3] - c[1]); g.save(); g.fillStyle = "rgba(0,0,0,.5)"; g.beginPath(); g.rect(0, 0, b.width, b.height); g.rect(x, y, w, h); g.fill("evenodd"); g.setLineDash([8 * k, 5 * k]); g.lineWidth = 2 * k; g.strokeStyle = "#fff"; g.strokeRect(x, y, w, h); g.restore(); }
}
function nbaRotate(m) {
  const b = nbaBase(m), H = b.height, f = q => [H - q[1], q[0]];
  m.shapes.forEach(s => { s.p = s.p.map(f); }); if (m.crop) { const a = f([m.crop[0], m.crop[1]]), c = f([m.crop[2], m.crop[3]]); m.crop = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1])]; }
  m.rot = (m.rot + 90) % 360; m.base = null; m.dirty = true;
}
async function nbaExport(m) {
  const b = nbaBase(m), c = document.createElement("canvas"); c.width = b.width; c.height = b.height; const g = c.getContext("2d"); nbaPaint(g, m, false); let out = c;
  if (m.crop) { const [x1, y1, x2, y2] = m.crop.map(Math.round), w = Math.max(1, x2 - x1), h = Math.max(1, y2 - y1); out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").drawImage(c, x1, y1, w, h, 0, 0, w, h); }
  let blob = await new Promise(r => out.toBlob(r, "image/webp", .93)); if (!blob || blob.type !== "image/webp") blob = await new Promise(r => out.toBlob(r, "image/png")); return blob;
}
function nbImgRefresh(id) { const u = nbImgUrls.get(id); if (u) { try { URL.revokeObjectURL(u); } catch {} nbImgUrls.delete(id); } $$(`img[data-nbimg="${id}"]`).forEach(im => nbImgURL(id).then(x => { if (x) im.src = x; })); }
async function nbaSave(m) {
  const blob = await nbaExport(m); if (!blob) throw new Error("export");
  if (!(await kvGet("nborig_" + m.id))) await kvSet("nborig_" + m.id, m.orig);
  await kvSet("nbimg_" + m.id, blob); await kvSet("nbann_" + m.id, { shapes: m.shapes.map(s => Object.assign({}, s, { hidden: undefined })), crop: m.crop, rot: m.rot }); nbImgRefresh(m.id);
  const n = nbGet(NB.sel); if (n) { n.updated = Date.now(); save(); }
}
async function nbAnnOpen(id) {
  const m = await nbaLoad(id); if (!m) return toast("Esta imagem não está guardada neste aparelho (as imagens ficam só no aparelho onde foram coladas)");
  NBA = m; m.tool = state.settings.nbaTool || "arrow"; m.emo = state.settings.nbaEmo || "👉"; m.col = state.settings.nbaCol || NBA_COL[0]; m.w = state.settings.nbaW || 2; m.fill = false; m.tbg = false;
  const has = !!(await kvGet("nborig_" + id));
  const ov = document.createElement("div"); ov.id = "nbann"; ov.className = "nbann"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Marcar imagem");
  ov.innerHTML = `<div class="nba-top"><b class="nba-ttl">✏️ Marcar imagem</b><span class="spacer"></span><button type="button" class="btn sm" data-act="nbaDo" data-v="undo" title="Desfazer (Ctrl+Z)">↶</button><button type="button" class="btn sm" data-act="nbaDo" data-v="redo" title="Refazer (Ctrl+Y)">↷</button><button type="button" class="btn sm" data-act="nbaDo" data-v="rot" title="Girar 90°">⟳</button>${has ? `<button type="button" class="btn sm" data-act="nbaDo" data-v="orig" title="Voltar a imagem como era antes de qualquer marcação">↺ Original</button>` : ""}<button type="button" class="btn sm" data-act="nbaDo" data-v="cancel">Cancelar</button><button type="button" class="btn sm main" data-act="nbaDo" data-v="save">Salvar</button></div>
    <div class="nba-bar"><div class="nba-tools" role="radiogroup" aria-label="Ferramentas">${NBA_TOOLS.map(([k, i, t]) => `<button type="button" role="radio" data-act="nbaTool" data-v="${k}" title="${t}" aria-label="${t}">${i}</button>`).join("")}</div>
      <div class="nba-cols" aria-label="Cores">${NBA_COL.map(c => `<button type="button" data-act="nbaCol" data-v="${c}" style="--c:${c}" title="Cor" aria-label="Cor ${c}"></button>`).join("")}<label class="nba-cc" title="Outra cor"><input type="color" id="nba-cc" value="${m.col}"></label></div>
      <div class="nba-ws" aria-label="Espessura">${[1, 2, 3, 4].map(w => `<button type="button" data-act="nbaW" data-v="${w}" title="Espessura ${w}"><i style="--w:${w * 2 + 1}px"></i></button>`).join("")}</div>
      <div class="nba-opt"><button type="button" data-act="nbaOpt" data-v="fill" title="Preencher a caixa/círculo com a cor (transparente)">◧ Preencher</button><button type="button" data-act="nbaOpt" data-v="tbg" title="Texto dentro de uma etiqueta colorida">🏷 Etiqueta</button><button type="button" data-act="nbaDo" data-v="del" title="Apagar o item escolhido (Delete)">🗑</button></div></div>
    <div class="nba-stage"><div class="nba-emo" id="nba-emo" hidden></div><canvas id="nba-cv"></canvas><textarea class="nba-txt" id="nba-txt" hidden rows="1" placeholder="Escreva…"></textarea></div>
    <div class="nba-hint meta" id="nba-hint"></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  const cv = $("#nba-cv"); m.cv = cv; m.g = cv.getContext("2d"); nbaSize(); nbaUi(); nbaDraw();
  $("#nba-cc").addEventListener("input", e => nbaSetCol(e.target.value));
  cv.addEventListener("pointerdown", nbaDown); cv.addEventListener("pointermove", nbaMove); cv.addEventListener("pointerup", nbaUp); cv.addEventListener("pointercancel", nbaUp); cv.addEventListener("dblclick", nbaDbl);
  const ta = $("#nba-txt"); ta.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); nbaTxtEnd(true); } if (e.key === "Escape") { e.preventDefault(); nbaTxtEnd(false); } }); ta.addEventListener("input", () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; }); ta.addEventListener("blur", () => { const m = NBA; if (m && m.txt && Date.now() - m.txt.t0 < 400) return setTimeout(() => ta.focus(), 0); nbaTxtEnd(true); });
}
function nbaEmoFill() { const t = NBA.emoTab ?? -1, cats = [["Adesivos", NBA_STK]].concat(NB_EMO_CATS.map(c => [c[0], c[1]])), c = cats[t + 1] || cats[0];
  $("#nba-emo").innerHTML = `<div class="nba-et">${cats.map(([n], i) => `<button type="button" class="${i === t + 1 ? "on" : ""}" data-act="nbaEmoTab" data-v="${i - 1}">${n}</button>`).join("")}</div><div class="nba-eg">${c[1].map(e => `<button type="button" data-act="nbaEmo" data-v="${e}" class="${e === (NBA.emo || "👉") ? "on" : ""}">${e}</button>`).join("")}</div>`; }
acts.nbaEmoTab = el => { NBA.emoTab = +el.dataset.v; nbaEmoFill(); };
acts.nbaEmo = el => { const m = NBA; m.emo = el.dataset.v; state.settings.nbaEmo = m.emo; const s = m.sel >= 0 && m.shapes[m.sel]; if (s && s.t === "emo") { nbaSnap(); s.e = m.emo; nbaDraw(); } $$("#nba-emo .nba-eg button").forEach(b => b.classList.toggle("on", b.dataset.v === m.emo)); };
function nbaSize() { const m = NBA, b = nbaBase(m); m.cv.width = b.width; m.cv.height = b.height; }
function nbaDraw() { if (NBA && NBA.cv) nbaPaint(NBA.g, NBA, true); }
const NBA_HINT = { sel: "Clique num item para escolher; arraste para mover; Delete apaga. Duplo clique num texto edita.", arrow: "Arraste do começo até a ponta da seta. Segure Shift para ficar reta.", rect: "Arraste para desenhar a caixa. Shift faz um quadrado.", ellipse: "Arraste para desenhar o círculo. Shift faz um círculo perfeito.", line: "Arraste para traçar. Shift deixa reta.", pen: "Desenhe à mão livre.", hl: "Passe por cima do texto para grifar.", text: "Clique onde quer escrever. Enter termina, Shift+Enter pula linha.", num: "Cada clique coloca o próximo número (1, 2, 3…). Ótimo para passo a passo.", blur: "Arraste sobre o que precisa esconder: senha, e-mail, nome, CPF.", spot: "Arraste sobre a parte importante: o resto da imagem escurece.", crop: "Arraste a área que vai ficar. Para tirar o recorte, clique fora dele.", emo: "Escolha um adesivo na barra de cima e clique (ou arraste) na imagem. O tamanho muda nas espessuras; com 🖱️ Selecionar dá para mover, trocar o tamanho, trocar o adesivo e girar com [ e ]." };
const NBA_STK = ["👉", "👈", "👆", "👇", "✅", "❌", "⚠️", "❗", "❓", "⭐", "🔥", "💡", "🎯", "📌", "🔒", "🔑", "👍", "👎", "👀", "😀", "😂", "😍", "😎", "🤔", "😱", "😡", "🥳", "❤️", "💯", "🚫", "🆗", "🆕", "📍", "🖱️", "⌨️", "💻", "🖨️", "📶", "🛑", "✏️"];
function nbaUi() {
  const m = NBA, ov = $("#nbann"); if (!ov) return;
  $$(".nba-tools button", ov).forEach(b => { const on = b.dataset.v === m.tool; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
  $$(".nba-cols button", ov).forEach(b => b.classList.toggle("on", b.dataset.v.toLowerCase() === m.col.toLowerCase())); $$(".nba-ws button", ov).forEach(b => b.classList.toggle("on", +b.dataset.v === m.w));
  $('[data-v="fill"]', ov).classList.toggle("on", m.fill); $('[data-v="tbg"]', ov).classList.toggle("on", m.tbg); $('[data-act="nbaDo"][data-v="del"]', ov).disabled = !(m.sel >= 0);
  $("#nba-hint").textContent = NBA_HINT[m.tool] || ""; ov.dataset.tool = m.tool;
  const ep = $("#nba-emo"); if (ep) { ep.hidden = m.tool !== "emo"; if (!ep.hidden && !ep.dataset.ok) { ep.dataset.ok = "1"; nbaEmoFill(); } $$("#nba-emo .nba-eg button", ov).forEach(b => b.classList.toggle("on", b.dataset.v === (m.emo || "👉"))); }
}
function nbaPt(e) { const r = NBA.cv.getBoundingClientRect(); return [(e.clientX - r.left) * NBA.cv.width / r.width, (e.clientY - r.top) * NBA.cv.height / r.height]; }
function nbaSnap() { const m = NBA; m.undo.push(JSON.stringify({ s: m.shapes, c: m.crop, r: m.rot })); if (m.undo.length > 80) m.undo.shift(); m.redo = []; m.dirty = true; }
function nbaHit(p) { const m = NBA, k = nbaK(m), pd = 8 * k; for (let i = m.shapes.length - 1; i >= 0; i--) { const [x1, y1, x2, y2] = nbaBox(m, m.shapes[i], m.g); if (p[0] >= x1 - pd && p[0] <= x2 + pd && p[1] >= y1 - pd && p[1] <= y2 + pd) return i; } return -1; }
function nbaSnapAng(a, b, sq, t) { if (t === "rect" || t === "ellipse" || t === "blur" || t === "spot") { const d = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); return [a[0] + Math.sign(b[0] - a[0] || 1) * d, a[1] + Math.sign(b[1] - a[1] || 1) * d]; } const ang = Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) * Math.PI / 4, d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + Math.cos(ang) * d, a[1] + Math.sin(ang) * d]; }
function nbaDown(e) {
  const m = NBA; if (!m || e.button > 0) return; if (!$("#nba-txt").hidden) return nbaTxtEnd(true); const p = nbaPt(e); m.cv.setPointerCapture(e.pointerId);
  if (m.tool === "sel") { const i = nbaHit(p); m.sel = i; if (i >= 0) m.drag = { i, last: p, snap: false }; nbaUi(); return nbaDraw(); }
  if (m.tool === "text") { e.preventDefault(); const i = nbaHit(p); if (i >= 0 && m.shapes[i].t === "text") return nbaTxtEdit(i); return nbaTxtNew(p); }
  if (m.tool === "num") { nbaSnap(); const n = m.shapes.filter(s => s.t === "num").reduce((a, s) => Math.max(a, s.n || 0), 0) + 1; m.shapes.push({ t: "num", p: [p], c: m.col, w: m.w, n }); m.sel = -1; nbaUi(); return nbaDraw(); }
  if (m.tool === "emo") { nbaSnap(); m.cur = { t: "emo", p: [p], c: m.col, w: m.w, e: m.emo || "👉", one: true }; m.shapes.push(m.cur); m.sel = -1; return nbaDraw(); }
  if (m.tool === "crop") { m.cropDraft = [p[0], p[1], p[0], p[1]]; return nbaDraw(); }
  nbaSnap(); m.cur = { t: m.tool, p: m.tool === "pen" || m.tool === "hl" ? [p] : [p, p], c: m.col, w: m.w, f: m.fill }; m.shapes.push(m.cur); m.sel = -1; nbaDraw();
}
function nbaMove(e) {
  const m = NBA; if (!m) return; const p = nbaPt(e);
  if (m.drag) { const d = m.drag, dx = p[0] - d.last[0], dy = p[1] - d.last[1]; if (!d.snap && Math.hypot(dx, dy) < 1) return; if (!d.snap) { nbaSnap(); d.snap = true; } const s = m.shapes[d.i]; s.p = s.p.map(q => [q[0] + dx, q[1] + dy]); d.last = p; return nbaDraw(); }
  if (m.cropDraft && e.buttons) { m.cropDraft[2] = p[0]; m.cropDraft[3] = p[1]; return nbaDraw(); }
  if (!m.cur) { if (m.tool === "sel") m.cv.style.cursor = nbaHit(p) >= 0 ? "move" : "default"; return; }
  if (m.cur.one) { m.cur.p[0] = p; return nbaDraw(); }
  if (m.cur.t === "pen" || m.cur.t === "hl") { const l = m.cur.p[m.cur.p.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 2 * nbaK(m)) m.cur.p.push(p); }
  else m.cur.p[1] = e.shiftKey ? nbaSnapAng(m.cur.p[0], p, true, m.cur.t) : p;
  nbaDraw();
}
function nbaUp() {
  const m = NBA; if (!m) return; m.drag = null;
  if (m.cropDraft) { const c = m.cropDraft, w = Math.abs(c[2] - c[0]), h = Math.abs(c[3] - c[1]); nbaSnap(); m.crop = w > 12 && h > 12 ? [Math.min(c[0], c[2]), Math.min(c[1], c[3]), Math.max(c[0], c[2]), Math.max(c[1], c[3])] : null; m.cropDraft = null; if (m.crop) toast("Recorte marcado: só a parte clara fica ao salvar"); return nbaDraw(); }
  if (m.cur) { const s = m.cur, [x1, y1, x2, y2] = nbaBox(m, s); if (s.t !== "pen" && s.t !== "hl" && s.t !== "emo" && Math.hypot(x2 - x1, y2 - y1) < 4 * nbaK(m)) { m.shapes.pop(); m.undo.pop(); } m.cur = null; nbaDraw(); }
}
function nbaDbl(e) { const m = NBA, i = nbaHit(nbaPt(e)); if (i >= 0 && m.shapes[i].t === "text") nbaTxtEdit(i); }
function nbaTxtPlace(p, s) {
  const m = NBA, ta = $("#nba-txt"), r = m.cv.getBoundingClientRect(), sc = r.width / m.cv.width, st = $(".nba-stage").getBoundingClientRect(), fs = nbaFs(m, s || { w: m.w });
  ta.hidden = false; ta.style.left = (r.left - st.left + p[0] * sc) + "px"; ta.style.top = (r.top - st.top + p[1] * sc) + "px"; ta.style.fontSize = Math.max(12, fs * sc) + "px"; ta.style.color = (s || {}).c || m.col; ta.style.height = "auto"; setTimeout(() => { ta.focus(); ta.style.height = ta.scrollHeight + "px"; }, 40);
}
function nbaTxtNew(p) { const m = NBA; m.txt = { p, i: -1, t0: Date.now() }; const ta = $("#nba-txt"); ta.value = ""; nbaTxtPlace(p); }
function nbaTxtEdit(i) { const m = NBA, s = m.shapes[i]; m.txt = { p: s.p[0], i, t0: Date.now() }; s.hidden = true; nbaDraw(); const ta = $("#nba-txt"); ta.value = s.tx || ""; nbaTxtPlace(s.p[0], s); }
function nbaTxtEnd(ok) {
  const m = NBA, ta = $("#nba-txt"); if (!m || !m.txt || !ta || ta.hidden) return; const t = m.txt, v = ta.value.replace(/\s+$/, ""); m.txt = null; ta.hidden = true;
  if (t.i >= 0) { const s = m.shapes[t.i]; s.hidden = false; if (ok && v !== s.tx) { nbaSnap(); if (v) s.tx = v; else m.shapes.splice(t.i, 1); } }
  else if (ok && v) { nbaSnap(); m.shapes.push({ t: "text", p: [t.p], c: m.col, w: m.w, tx: v, bg: m.tbg }); }
  nbaDraw();
}
function nbaSetCol(c) { const m = NBA; m.col = c; state.settings.nbaCol = c; const s = m.sel >= 0 && m.shapes[m.sel]; if (s) { nbaSnap(); s.c = c; } nbaUi(); nbaDraw(); }
acts.nbaTool = el => { const m = NBA; if (!m) return; nbaTxtEnd(true); m.tool = el.dataset.v; state.settings.nbaTool = m.tool; if (m.tool !== "sel") m.sel = -1; nbaUi(); nbaDraw(); };
acts.nbaCol = el => nbaSetCol(el.dataset.v);
acts.nbaW = el => { const m = NBA; m.w = +el.dataset.v; state.settings.nbaW = m.w; const s = m.sel >= 0 && m.shapes[m.sel]; if (s) { nbaSnap(); s.w = m.w; } nbaUi(); nbaDraw(); };
acts.nbaOpt = el => { const m = NBA, k = el.dataset.v, s = m.sel >= 0 && m.shapes[m.sel]; if (k === "fill") { m.fill = !m.fill; if (s && /rect|ellipse/.test(s.t)) { nbaSnap(); s.f = m.fill; } } else { m.tbg = !m.tbg; if (s && s.t === "text") { nbaSnap(); s.bg = m.tbg; } } nbaUi(); nbaDraw(); };
function nbaClose() { const ov = $("#nbann"); if (ov) { ov.classList.remove("in"); setTimeout(() => ov.remove(), 180); } NBA = null; }
acts.nbaDo = async el => {
  const m = NBA; if (!m) return; const k = el.dataset.v; nbaTxtEnd(true);
  if (k === "undo" || k === "redo") { const from = k === "undo" ? m.undo : m.redo, to = k === "undo" ? m.redo : m.undo; if (!from.length) return; to.push(JSON.stringify({ s: m.shapes, c: m.crop, r: m.rot })); const st = JSON.parse(from.pop()); m.shapes = st.s; m.crop = st.c; if (st.r !== m.rot) { m.rot = st.r; m.base = null; nbaSize(); } m.sel = -1; m.dirty = true; nbaUi(); return nbaDraw(); }
  if (k === "del") { if (m.sel < 0) return; nbaSnap(); m.shapes.splice(m.sel, 1); m.sel = -1; nbaUi(); return nbaDraw(); }
  if (k === "rot") { nbaSnap(); nbaRotate(m); nbaSize(); return nbaDraw(); }
  if (k === "cancel") return nbaClose();
  if (k === "orig") { const o = await kvGet("nborig_" + m.id); if (!o) return; await kvSet("nbimg_" + m.id, o); await kvSet("nborig_" + m.id, undefined); await kvSet("nbann_" + m.id, undefined); nbImgRefresh(m.id); nbaClose(); return toast("Imagem voltou a ser a original"); }
  if (k === "save") { el.disabled = true; try { await nbaSave(m); nbaClose(); toast("Marcações salvas. Para mudar depois, clique na imagem › ✏️ Marcar"); } catch { el.disabled = false; toast("Não consegui salvar a imagem"); } }
};
document.addEventListener("keydown", e => {
  const m = NBA; if (!m || !$("#nbann")) return; if (e.target && e.target.id === "nba-txt") return; const mod = e.ctrlKey || e.metaKey;
  if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (m.sel >= 0) { m.sel = -1; nbaUi(); return nbaDraw(); } if (!m.dirty) return nbaClose(); return toast("Use Salvar ou Cancelar"); }
  if (mod && e.code === "KeyZ") { e.preventDefault(); e.stopPropagation(); return acts.nbaDo({ dataset: { v: e.shiftKey ? "redo" : "undo" } }); }
  if (mod && e.code === "KeyY") { e.preventDefault(); e.stopPropagation(); return acts.nbaDo({ dataset: { v: "redo" } }); }
  if (mod && e.code === "KeyS") { e.preventDefault(); e.stopPropagation(); return acts.nbaDo({ dataset: { v: "save" }, disabled: false }); }
  if ((e.key === "[" || e.key === "]") && m.sel >= 0 && m.shapes[m.sel].t === "emo") { e.preventDefault(); e.stopPropagation(); nbaSnap(); const s = m.shapes[m.sel]; s.rot = (s.rot || 0) + (e.key === "]" ? 1 : -1) * Math.PI / 12; return nbaDraw(); }
  if ((e.key === "Delete" || e.key === "Backspace") && m.sel >= 0) { e.preventDefault(); e.stopPropagation(); return acts.nbaDo({ dataset: { v: "del" } }); }
  if (!mod && !e.altKey && e.key.length === 1) { const t = { v: "sel", a: "arrow", r: "rect", c: "ellipse", l: "line", p: "pen", m: "hl", t: "text", n: "num", b: "blur", f: "spot", x: "crop", e: "emo" }[e.key.toLowerCase()]; if (t) { e.preventDefault(); acts.nbaTool({ dataset: { v: t } }); } }
}, true);
