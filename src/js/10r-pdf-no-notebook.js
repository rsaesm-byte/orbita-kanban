/* ===== PDFs no Notebook: importar um PDF como página (ou inserir dentro de uma página) ===== */
/* O arquivo fica guardado neste navegador (IndexedDB, chave nbpdf_ID); a nota guarda só ![nome.pdf](nbpdf:ID) */
const PDFJS_V = "4.4.168", PDFJS_URL = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_V}/pdf.min.mjs`, PDFJS_WK = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_V}/pdf.worker.min.mjs`;
let PDFJS = null; const nbPdfUrls = new Map(), nbPdfDocs = new Map();
const pdfTimeout = (p, ms) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(new Error("tempo")), ms))]);
const PDF_MINI = "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 10 10]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF";
let pdfLibP = null;
function pdfLib() { return pdfLibP || (pdfLibP = (async () => {
  let m; try { m = await pdfTimeout(import(PDFJS_URL), 15000); } catch { pdfLibP = null; return false; }
  const ok = async () => { try { const d = await pdfTimeout(m.getDocument({ data: new TextEncoder().encode(PDF_MINI) }).promise, 3500); d.destroy(); return true; } catch { return false; } };
  /* 1º: worker “blob” que importa o worker do CDN (fora da mesma origem); 2º: worker do CDN direto; 3º: sem worker (mais lento, mas funciona) */
  try { m.GlobalWorkerOptions.workerPort = new Worker(URL.createObjectURL(new Blob([`import "${PDFJS_WK}";`], { type: "text/javascript" })), { type: "module" }); if (await ok()) return (PDFJS = m); } catch {}
  try { m.GlobalWorkerOptions.workerPort = null; m.GlobalWorkerOptions.workerSrc = PDFJS_WK; if (await ok()) return (PDFJS = m); } catch {}
  return (PDFJS = false);
})()); }
async function nbPdfBlob(id) { try { return await kvGet("nbpdf_" + id); } catch { return null; } }
async function nbPdfURL(id) { if (nbPdfUrls.has(id)) return nbPdfUrls.get(id); const b = await nbPdfBlob(id); if (!b) return null; const u = URL.createObjectURL(b); nbPdfUrls.set(id, u); return u; }
async function nbPdfDoc(id) { if (nbPdfDocs.has(id)) return nbPdfDocs.get(id); const L = await pdfLib(), b = L && await nbPdfBlob(id); if (!b) return null; try { const d = await pdfTimeout(L.getDocument({ data: new Uint8Array(await b.arrayBuffer()) }).promise, 20000); nbPdfDocs.set(id, d); return d; } catch { return null; } }
async function nbPdfRender(doc, n, canvas, width) { const pg = await doc.getPage(n), v0 = pg.getViewport({ scale: 1 }), dpr = Math.min(2, devicePixelRatio || 1), sc = width / v0.width, vp = pg.getViewport({ scale: sc * dpr }); canvas.width = vp.width; canvas.height = vp.height; canvas.style.width = width + "px"; canvas.style.height = (vp.height / dpr) + "px"; await pg.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise; }
const nbPdfName = s => String(s || "documento.pdf").replace(/[[\]\n]/g, "").slice(0, 120);
/* bloco do PDF dentro da página */
function nbPdfHtml(name, id, ve) { return `<span class="nb-pdf" data-pdf="${id}" data-name="${esc(name)}"${ve ? ' contenteditable="false"' : ""}><span class="nb-pdf-h"><span class="nb-pdf-i">📕</span><b>${esc(name)}</b><small class="nb-pdf-n">carregando…</small><span class="nb-pdf-b"><button type="button" data-act="nbPdfView" data-id="${id}" title="Ler o PDF na tela toda">⛶ Ler</button><button type="button" data-act="nbPdfOpen" data-id="${id}" title="Abrir no leitor do navegador">↗</button><button type="button" data-act="nbPdfDl" data-id="${id}" data-name="${esc(name)}" title="Baixar o arquivo">⬇</button></span></span><span class="nb-pdf-pv"></span></span>`; }
{ const _inl = nbInline; nbInline = function (raw, ve) {
  const P = []; raw = String(raw ?? "").replace(/!\[([^\]\n]*)\]\(nbpdf:([\w-]+)\)/g, (_, n, id) => "\u0007" + (P.push({ n, id }) - 1) + "\u0008");
  return _inl(raw, ve).replace(/\u0007(\d+)\u0008/g, (_, i) => P[+i] ? nbPdfHtml(P[+i].n, P[+i].id, ve) : "");
}; }
/* preenche os blocos que aparecem na tela: 1ª página como prévia + nº de páginas */
async function nbPdfFill(el) {
  if (el.dataset.hyd) return; el.dataset.hyd = "1"; const id = el.dataset.pdf, n = $(".nb-pdf-n", el), pv = $(".nb-pdf-pv", el);
  const b = await nbPdfBlob(id); if (!b) { el.classList.add("miss"); n.textContent = "não está neste aparelho (PDFs ficam só no navegador onde foram adicionados)"; return; }
  const kb = b.size > 1048576 ? (b.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b.size / 1024)) + " KB"; n.textContent = kb;
  const doc = await nbPdfDoc(id);
  if (!doc) { n.textContent = kb + " · toque em ↗ para abrir"; if (!BV_MQ.matches) { const u = await nbPdfURL(id); pv.innerHTML = `<object data="${u}" type="application/pdf" class="nb-pdf-obj"></object>`; } return; }
  n.textContent = `${doc.numPages} página${doc.numPages > 1 ? "s" : ""} · ${kb}`;
  const w = Math.min(640, Math.max(220, (el.clientWidth || 600) - 24)), c = document.createElement("canvas"); c.className = "nb-pdf-c"; c.dataset.act = "nbPdfView"; c.dataset.id = id; pv.appendChild(c);
  try { await nbPdfRender(doc, 1, c, w); } catch {}
  if (doc.numPages > 1) pv.insertAdjacentHTML("beforeend", `<button type="button" class="nb-pdf-more" data-act="nbPdfView" data-id="${id}">+ ${doc.numPages - 1} página${doc.numPages > 2 ? "s" : ""} · ler tudo ⛶</button>`);
}
new MutationObserver(() => { $$(".nb-pdf:not([data-hyd])").forEach(nbPdfFill); }).observe(document.body, { childList: true, subtree: true });
/* leitor na tela toda */
async function nbPdfViewer(id) {
  const el = $(`.nb-pdf[data-pdf="${id}"]`), name = el ? el.dataset.name : "PDF"; const doc = await nbPdfDoc(id);
  if (!doc) return acts.nbPdfOpen({ dataset: { id } });
  $("#nbpdfv") && $("#nbpdfv").remove(); let zoom = 1;
  const ov = document.createElement("div"); ov.id = "nbpdfv"; ov.className = "nbpdfv"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Leitor de PDF");
  ov.innerHTML = `<header><b>📕 ${esc(name)}</b><small>${doc.numPages} página${doc.numPages > 1 ? "s" : ""}</small><span class="spacer"></span><button type="button" data-z="-">−</button><span class="nbpdfv-z">100%</span><button type="button" data-z="+">＋</button><button type="button" data-act="nbPdfDl" data-id="${id}" data-name="${esc(name)}" title="Baixar">⬇</button><button type="button" data-z="x" aria-label="Fechar">✕</button></header><div class="nbpdfv-b"></div><div class="nbpdfv-pg">1 / ${doc.numPages}</div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  const body = $(".nbpdfv-b", ov), W = () => Math.min(980, body.clientWidth - 24) * zoom;
  const draw = () => { body.innerHTML = ""; for (let i = 1; i <= doc.numPages; i++) body.insertAdjacentHTML("beforeend", `<div class="nbpdfv-p" data-n="${i}"><canvas></canvas><i>${i}</i></div>`); const io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const p = en.target; io.unobserve(p); nbPdfRender(doc, +p.dataset.n, $("canvas", p), W()).catch(() => {}); }), { root: body, rootMargin: "600px" }); $$(".nbpdfv-p", body).forEach(p => { p.style.minHeight = (W() * 1.3) + "px"; io.observe(p); }); };
  draw();
  body.addEventListener("scroll", () => { const ps = $$(".nbpdfv-p", body), top = body.getBoundingClientRect().top + 80; let cur = 1; ps.forEach(p => { if (p.getBoundingClientRect().top <= top) cur = +p.dataset.n; }); $(".nbpdfv-pg", ov).textContent = `${cur} / ${doc.numPages}`; }, { passive: true });
  const close = () => { ov.classList.remove("in"); ov.classList.add("out"); setTimeout(() => ov.remove(), 200); document.removeEventListener("keydown", key, true); };
  ov.addEventListener("click", e => { const z = e.target.closest("[data-z]"); if (!z) return; if (z.dataset.z === "x") return close(); zoom = Math.max(.5, Math.min(2.5, zoom + (z.dataset.z === "+" ? .25 : -.25))); $(".nbpdfv-z", ov).textContent = Math.round(zoom * 100) + "%"; draw(); });
  const key = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } }; document.addEventListener("keydown", key, true);
}
acts.nbPdfView = el => nbPdfViewer(el.dataset.id);
acts.nbPdfOpen = async el => { const u = await nbPdfURL(el.dataset.id); if (u) window.open(u, "_blank"); else toast("Este PDF não está neste aparelho"); };
acts.nbPdfDl = async el => { const b = await nbPdfBlob(el.dataset.id); if (!b) return toast("Este PDF não está neste aparelho"); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = el.dataset.name || "documento.pdf"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
/* guardar + texto para a busca */
async function nbPdfStore(file) {
  const id = uid(); try { await kvSet("nbpdf_" + id, file); } catch { toast("Não foi possível guardar o PDF neste navegador"); return null; }
  let text = ""; const L = await pdfLib();
  if (L) try { const d = await pdfTimeout(L.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, 20000); nbPdfDocs.set(id, d); for (let i = 1; i <= Math.min(d.numPages, 60) && text.length < 150000; i++) { const tc = await (await d.getPage(i)).getTextContent(); const s = tc.items.map(x => x.str + (x.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim(); if (s) text += (text ? "\n\n" : "") + `Página ${i}: ` + s; } } catch {}
  return { id, name: nbPdfName(file.name), text };
}
/* senhas escritas no PDF não vão para o texto de busca (ele sincroniza com o GitHub) */
function nbRedact(t) { return String(t || "").replace(/(senha|password|passwd|pwd|pin|puk)([ \t]*(?:atual|nova|do \w+|de \w+)?[ \t]*[:=][ \t]*)\S+/gi, "$1$2••••").replace(/<(\w*password)>[^<]*<\/\1>/gi, "<$1>••••</$1>"); }
function nbPdfBody(r) { r = { ...r, text: nbRedact(r.text) }; const t = r.text ? "\n\n> [!info]- Texto do PDF (para a busca)\n" + r.text.slice(0, 150000).split("\n").map(l => "> " + l.replace(/[<>]/g, "")).join("\n") : ""; return `![${r.name}](nbpdf:${r.id})${t}`; }
async function nbPdfImport(files, here) {
  files = [...files].filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name)); if (!files.length) return toast("Escolha um arquivo PDF");
  toast(`📕 Importando ${files.length} PDF${files.length > 1 ? "s" : ""}…`); let last = null;
  for (const f of files) {
    if (f.size > 60 * 1048576) { toast(`“${f.name}” é grande demais (máx. 60 MB)`); continue; }
    const r = await nbPdfStore(f); if (!r) continue;
    if (here && NB.sel && nbGet(NB.sel)) { const n = nbGet(NB.sel); n.body = (n.body.trimEnd() + "\n\n" + nbPdfBody(r)).trim(); n.updated = Date.now(); last = n.id; continue; }
    const nb = NB.nb && NB.nb !== "all" && NB.nb !== "trash" && nbBook(NB.nb) ? NB.nb : (state.notebooks[0] || {}).id, sec = NB.sec && nbSecById(NB.sec) ? NB.sec : "";
    const ord = Math.max(0, ...state.notes.filter(x => x.nb === nb && (x.sec || "") === sec).map(x => x.ord || 0)) + 1;
    const n = { id: "nt_" + uid(), title: r.name.replace(/\.pdf$/i, ""), body: nbPdfBody(r), nb, sec, tags: [], icon: "📕", cover: null, fav: false, pin: false, created: Date.now(), updated: Date.now(), lvl: 0, ord };
    state.notes.push(n); last = n.id;
  }
  if (!last) return; save(); NB.sel = last; NB.pane = "edit"; if (ui.view !== "notas") location.hash = "notas"; else render();
  toast(here ? "📕 PDF adicionado na página" : `📕 ${files.length > 1 ? files.length + " PDFs viraram páginas" : "PDF virou uma página"} · o texto dele entra na busca`);
}
function nbPdfPick(here) { const i = document.createElement("input"); i.type = "file"; i.accept = "application/pdf,.pdf"; i.multiple = !here; i.onchange = () => nbPdfImport(i.files, here); i.click(); }
acts.nbPdfImport = () => nbPdfPick(false);
/* faixa Inserir: botão PDF (põe dentro da página aberta) */
{ const _rib = nbRibHtml; nbRibHtml = function (...a) { return _rib(...a).replace(/(<button type="button" data-act="nbV" data-v="img"[^>]*>.*?<\/button>)/g, `$1<button type="button" data-act="nbPdfHere" title="Inserir um PDF nesta página">📕 PDF</button>`); }; }
acts.nbPdfHere = () => nbPdfPick(true);
/* botão ao lado de “＋ Criar” */
{ const _l = nbListHtml; if (typeof _l === "function") nbListHtml = function (...a) { return _l(...a).replace(/(data-act="nbRad"[^>]*>[\s\S]*?<\/svg><\/button>)/, `$1<button class="btn sm nb-pdfbtn" data-act="nbPdfImport" aria-label="Importar PDF como página" title="Importar PDF como página (ou arraste o PDF para cá)">📕</button>`); }; }
/* arrastar PDFs do computador para o Notebook */
document.addEventListener("dragover", e => { if (ui.view !== "notas" || !e.dataTransfer || ![...(e.dataTransfer.items || [])].some(i => i.kind === "file" && (i.type === "application/pdf" || !i.type))) return; if (!e.target.closest(".nb")) return; e.preventDefault(); document.body.classList.add("nb-pdfdrop"); }, true);
document.addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("nb-pdfdrop"); }, true);
document.addEventListener("drop", e => { document.body.classList.remove("nb-pdfdrop"); if (ui.view !== "notas" || !e.dataTransfer || !e.target.closest(".nb")) return; const fs = [...e.dataTransfer.files].filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name)); if (!fs.length) return; e.preventDefault(); e.stopPropagation(); nbPdfImport(fs, !!e.target.closest("#nb-ve, #nb-ta")); }, true);
/* limpeza: apaga PDFs que nenhuma página usa mais */
{ const _gc = gcAnexos; gcAnexos = async function () { await _gc(); try { const used = new Set(); (state.notes || []).forEach(n => String(n.body || "").replace(/nbpdf:([\w-]+)/g, (_, i) => used.add("nbpdf_" + i))); (await kvKeys()).filter(k => String(k).startsWith("nbpdf_") && !used.has(k)).forEach(k => kvSet(k, undefined)); } catch {} }; }
/* comando no Ctrl+K e na roda de criar */
