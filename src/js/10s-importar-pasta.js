/* ===== Importar uma PASTA inteira para o Notebook: pastas viram seção/divisória/subdivisória (e páginas com subpáginas
   quando passam de 3 níveis); PDFs, .md, .txt e imagens viram páginas. Ignora instaladores, compactados, certificados e senhas. ===== */
const IMP_SKIP_EXT = /\.(iso|zip|7z|rar|msu|msi|exe|mkv|mp4|avi|pfx|p12|cer|crt|key|lnk|ini|db|sample|config|xla|xlam|xlsx|xls|csv|one|onetoc2|dll|cab|bin|tmp|log)$/i;
const IMP_CONV_EXT = /\.(docx?|rtf|pptx?|odt)$/i;
const IMP_SENS = /(senha|password|passwd|pwd|credencia)/i;
const IMP_IMG = /\.(png|jpe?g|gif|webp|bmp)$/i;
function impRel(f) { return (f.webkitRelativePath || f.relPath || f.name).replace(/\\/g, "/"); }
function impPlan(files) {
  const all = [...files].map(f => ({ f, rel: impRel(f) })); const root = (all[0] && all[0].rel.split("/")[0]) || "Pasta";
  const plan = { root, items: [], skipped: [], sens: [] }, mdBases = new Set(all.filter(x => /\.md$/i.test(x.rel)).map(x => x.rel.replace(/\.md$/i, "").toLowerCase()));
  all.forEach(x => { const r = x.rel, name = r.split("/").pop(), parts = r.split("/");
    if (parts.some(p => p.startsWith(".") || p === "__MACOSX") || name.startsWith("~$") || /^thumbs\.db$/i.test(name)) return;
    if (IMP_SKIP_EXT.test(name)) return plan.skipped.push(r);
    if (IMP_SENS.test(name)) return plan.sens.push(r);
    if (IMP_CONV_EXT.test(name)) { if (!mdBases.has(r.replace(/\.[^.]+$/, "").toLowerCase())) plan.skipped.push(r); return; }
    let kind = /\.pdf$/i.test(name) ? "pdf" : /\.(md|markdown)$/i.test(name) ? "md" : /\.(txt|text)$/i.test(name) ? "txt" : /\.(ps1|bat|cmd|sh|vbs|reg|py|sql)$/i.test(name) ? "code" : IMP_IMG.test(name) ? "img" : "";
    if (!kind) return plan.skipped.push(r);
    plan.items.push({ ...x, kind, dir: parts.slice(1, -1), name });
  });
  return plan;
}
function impStats(p) { const c = k => p.items.filter(x => x.kind === k).length; return { pdf: c("pdf"), md: c("md"), txt: c("txt") + c("code"), img: c("img") }; }
/* janela: escolher o caderno e ver o resumo */
function impDialog(files) {
  const p = impPlan(files); if (!p.items.length) return toast("Nada para importar nesta pasta (PDF, .md, .txt ou imagens)");
  const s = impStats(p), books = state.notebooks, def = (books.find(b => /trabalho|jbs/i.test(b.name)) || nbBook(NB.nb) || books[0] || {}).id;
  $("#impd") && $("#impd").remove(); const ov = document.createElement("div"); ov.id = "impd"; ov.className = "tpk"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Importar pasta");
  ov.innerHTML = `<div class="tpk-win imp-win"><header><div><b>📁 Importar a pasta “${esc(p.root)}”</b><small>As pastas viram seção, divisórias e subdivisórias; os arquivos viram páginas.</small></div><button type="button" class="tpk-x" data-k="x" aria-label="Fechar">✕</button></header>
    <div class="imp-b"><label class="imp-r">Caderno<select class="inp" id="imp_nb">${books.map(b => `<option value="${b.id}" ${b.id === def ? "selected" : ""}>${b.icon || "📓"} ${esc(b.name)}</option>`).join("")}</select></label>
    <label class="imp-r">Nome da seção<input class="inp" id="imp_name" value="${esc(p.root)}"></label>
    <div class="imp-st"><span>📕 <b>${s.pdf}</b> PDFs</span><span>📝 <b>${s.md}</b> documentos .md</span><span>🧾 <b>${s.txt}</b> textos e scripts</span><span>🖼️ <b>${s.img}</b> imagens</span></div>
    <details class="imp-sk"><summary>Não vão entrar: ${p.skipped.length} arquivo(s) de outros tipos${p.sens.length ? ` e ${p.sens.length} com senha` : ""}</summary><p class="meta">Instaladores (.iso, .msu, .exe), compactados, vídeos, planilhas, certificados (.pfx) e arquivos do OneNote não viram páginas. Arquivos com <b>senha</b> no nome também ficam de fora, porque o Notebook sincroniza com o GitHub.</p><ul>${p.sens.map(x => `<li>🔒 ${esc(x)}</li>`).join("")}${p.skipped.slice(0, 80).map(x => `<li>${esc(x)}</li>`).join("")}${p.skipped.length > 80 ? `<li>… e mais ${p.skipped.length - 80}</li>` : ""}</ul></details>
    <p class="meta">Se a seção já existir, as páginas que já foram importadas antes são puladas. Os PDFs e imagens ficam guardados neste navegador.</p></div>
    <footer><span class="spacer"></span><button type="button" class="btn" data-k="x">Cancelar</button><button type="button" class="btn main" data-k="go">Importar ${p.items.length} arquivos</button></footer></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  const close = () => { ov.classList.remove("in"); setTimeout(() => ov.remove(), 200); };
  ov.addEventListener("click", e => { if (e.target === ov) return close(); const b = e.target.closest("[data-k]"); if (!b) return; if (b.dataset.k === "x") return close(); if (b.dataset.k === "go") { const nb = $("#imp_nb").value, nm = $("#imp_name").value.trim() || p.root; close(); impRun(p, nb, nm); } });
}
/* progresso */
function impProg(t, pct, sub) { let o = $("#impp"); if (!o) { o = document.createElement("div"); o.id = "impp"; o.className = "impp"; o.innerHTML = `<div class="impp-w"><div class="impp-h"><span class="impp-i">📁</span><b class="impp-t"></b><span class="impp-p">0%</span></div><div class="impp-bar"><i></i></div><small class="impp-s"></small><button type="button" class="btn sm impp-c">Parar</button></div>`; document.body.appendChild(o); $(".impp-c", o).onclick = () => { IMP.stop = true; }; requestAnimationFrame(() => o.classList.add("in")); }
  $(".impp-t", o).textContent = t; $(".impp-p", o).textContent = Math.floor(pct) + "%"; $(".impp-bar i", o).style.width = pct + "%"; $(".impp-s", o).textContent = sub || ""; }
function impProgEnd() { const o = $("#impp"); if (o) { o.classList.remove("in"); setTimeout(() => o.remove(), 300); } }
const IMP = { stop: false };
async function impDataImgs(md) {
  const re = /!\[([^\]\n]*)\]\((data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+)\)/g, out = []; let last = 0, m;
  while ((m = re.exec(md))) { out.push(md.slice(last, m.index)); last = re.lastIndex; try { const b = await (await fetch(m[2])).blob(), id = uid(); await kvSet("nbimg_" + id, b); out.push(`![${m[1] || "imagem"}](nbimg:${id})`); } catch { } }
  out.push(md.slice(last)); return out.join("");
}
async function impRun(p, nbId, secName) {
  IMP.stop = false; const t0 = Date.now(), nb = nbBook(nbId); if (!nb) return;
  const sort = (a, b) => a.localeCompare(b, "pt-BR", { numeric: true, sensitivity: "base" });
  let root = state.nsec.find(s => s.nb === nbId && !s.parent && norm(s.name) === norm(secName));
  if (!root) { root = { name: secName, hue: 25, id: "ns_" + uid(), nb: nbId, parent: "" }; state.nsec.push(root); }
  const secOf = new Map([["", root]]), have = new Set(state.notes.filter(n => n.src).map(n => n.src));
  const getSec = (dir, d) => { const key = dir.slice(0, d).join("/"); if (secOf.has(key)) return secOf.get(key); const par = getSec(dir, d - 1), nm = dir[d - 1];
    let s = state.nsec.find(x => x.nb === nbId && x.parent === par.id && norm(x.name) === norm(nm)); if (!s) { s = { name: nm, hue: HUES[(state.nsec.length * 3) % HUES.length], id: "ns_" + uid(), nb: nbId, parent: par.id }; state.nsec.push(s); } secOf.set(key, s); return s; };
  /* agrupar: até 2 níveis de pasta abaixo da seção viram divisória/subdivisória; o resto vira página “pasta” com subpáginas */
  const groups = new Map(); p.items.sort((a, b) => sort(a.rel, b.rel)).forEach(it => { const sd = it.dir.slice(0, 2), rest = it.dir.slice(2), key = sd.join("/"); if (!groups.has(key)) groups.set(key, { sd, list: [] }); groups.get(key).list.push({ ...it, rest }); });
  let done = 0, made = 0, skippedDup = 0; const total = p.items.length;
  for (const [, g] of [...groups].sort((a, b) => sort(a[0], b[0]))) {
    const sec = getSec(g.sd, g.sd.length); let ord = Math.max(0, ...state.notes.filter(n => n.nb === nbId && n.sec === sec.id).map(n => n.ord || 0)) + 1;
    const folderPages = new Map();
    const pageFor = (rest, lvl) => { const k = rest.slice(0, lvl + 1).join("/"); if (folderPages.has(k)) return folderPages.get(k); if (lvl > 0) pageFor(rest, lvl - 1);
      const src = p.root + "/" + [...g.sd, ...rest.slice(0, lvl + 1)].join("/") + "/"; let n = state.notes.find(x => x.src === src);
      if (!n) { n = { id: "nt_" + uid(), title: rest[lvl], body: `> [!note] Pasta\n> Os arquivos desta pasta estão nas subpáginas abaixo.`, nb: nbId, sec: sec.id, tags: [], icon: "📁", cover: null, fav: false, pin: false, created: Date.now(), updated: Date.now(), lvl: Math.min(2, lvl), ord: ord++, src }; state.notes.push(n); made++; }
      folderPages.set(k, n); return n; };
    g.list.sort((a, b) => (a.rest.length > 0) - (b.rest.length > 0) || sort(a.rel, b.rel));
    const imgs = new Map();
    for (const it of g.list) {
      if (IMP.stop) break; done++; impProg(`Importando “${p.root}”`, done / total * 100, it.rel);
      const src = it.rel; if (have.has(src)) { skippedDup++; continue; }
      const lvl = it.rest.length ? Math.min(2, it.rest.length) : 0; if (it.rest.length) pageFor(it.rest, Math.min(1, it.rest.length - 1));
      if (it.kind === "img") { const k = it.rest.join("/"); if (!imgs.has(k)) imgs.set(k, { lvl, rest: it.rest, list: [] }); imgs.get(k).list.push(it); continue; }
      const base = it.name.replace(/\.[^.]+$/, ""); let body = "", icon = "📄";
      try {
        if (it.kind === "pdf") { const r = await nbPdfStore(it.f); if (!r) continue; try { const d = nbPdfDocs.get(r.id); nbPdfDocs.delete(r.id); d && d.destroy && d.destroy(); } catch { } r.text = (r.text || "").slice(0, 3000); body = nbPdfBody(r); icon = "📕"; }
        else if (it.kind === "md") { body = nbRedact(await impDataImgs(await it.f.text())); icon = "📝"; }
        else if (it.kind === "txt") { body = nbRedact((await it.f.text()).replace(/\r\n/g, "\n").trim()); icon = "🧾"; }
        else if (it.kind === "code") { const lang = { ps1: "powershell", bat: "bat", cmd: "bat", sh: "bash", py: "python", sql: "sql", vbs: "vb", reg: "ini" }[it.name.split(".").pop().toLowerCase()] || ""; body = "```" + lang + "\n" + (await it.f.text()).replace(/\r\n/g, "\n").trim() + "\n```"; icon = "⚙️"; }
      } catch { continue; }
      state.notes.push({ id: "nt_" + uid(), title: base, body: body || "_(arquivo vazio)_", nb: nbId, sec: sec.id, tags: [], icon, cover: null, fav: false, pin: false, created: Date.now(), updated: Date.now(), lvl, ord: ord++, src }); made++; have.add(src);
      if (made % 15 === 0) { save(); await new Promise(r => setTimeout(r, 0)); }
    }
    for (const [k, gi] of imgs) { const src = p.root + "/" + [...g.sd, ...gi.rest].join("/") + "/#imagens"; if (have.has(src)) continue; const refs = [];
      for (const it of gi.list) { try { const id = uid(); await kvSet("nbimg_" + id, it.f); refs.push(`![${it.name.replace(/[[\]]/g, "")}](nbimg:${id} "${it.name.replace(/"/g, "")}")`); } catch { } }
      if (refs.length) { state.notes.push({ id: "nt_" + uid(), title: "Imagens" + (gi.rest.length ? " · " + gi.rest[gi.rest.length - 1] : ""), body: refs.join("\n\n"), nb: nbId, sec: sec.id, tags: [], icon: "🖼️", cover: null, fav: false, pin: false, created: Date.now(), updated: Date.now(), lvl: gi.lvl, ord: ord++, src }); made++; } }
    if (IMP.stop) break;
  }
  save(); impProgEnd(); NB.nb = nbId; NB.sec = root.id; NB.sel = null; NB.pane = "list"; if (ui.view !== "notas") location.hash = "notas"; else render();
  const secs = state.nsec.filter(s => { let x = s; while (x) { if (x.id === root.id) return true; x = nbSecById(x.parent); } return false; }).length;
  toast(`📁 ${IMP.stop ? "Importação parada" : "Pronto"}: ${made} páginas em ${secs} seções/divisórias${skippedDup ? ` · ${skippedDup} já existiam` : ""} · ${Math.round((Date.now() - t0) / 1000)}s`);
}
function impPick() { const i = document.createElement("input"); i.type = "file"; i.webkitdirectory = true; i.multiple = true; i.onchange = () => { if (i.files.length) impDialog(i.files); }; i.click(); }
acts.nbFolderImport = () => impPick();
/* botão ao lado do 📕 e arrastar uma pasta para o Notebook */
{ const _l = nbListHtml; nbListHtml = function (...a) { return _l(...a).replace(/(<button class="btn sm nb-pdfbtn"[^>]*>📕<\/button>)/, `$1<button class="btn sm nb-pdfbtn" data-act="nbFolderImport" aria-label="Importar uma pasta inteira" title="Importar uma pasta inteira (pastas viram seções; PDFs, .md, .txt e imagens viram páginas)">📁</button>`); }; }
async function impWalk(entry, path, out) {
  if (entry.isFile) { const f = await new Promise((res, rej) => entry.file(res, rej)); f.relPath = path + f.name; out.push(f); }
  else if (entry.isDirectory) { const rd = entry.createReader(); let batch; do { batch = await new Promise((res, rej) => rd.readEntries(res, rej)); for (const e of batch) await impWalk(e, path + entry.name + "/", out); } while (batch.length); }
}
document.addEventListener("drop", async e => {
  if (ui.view !== "notas" || !e.dataTransfer || !e.target.closest(".nb")) return; const its = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  if (!its.some(x => x.isDirectory)) return; e.preventDefault(); e.stopImmediatePropagation(); document.body.classList.remove("nb-pdfdrop");
  const out = []; for (const en of its) await impWalk(en, "", out); if (out.length) impDialog(out);
}, true);
