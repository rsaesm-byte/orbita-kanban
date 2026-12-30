/* ---------- anexos: os arquivos ficam no IndexedDB deste navegador; a tarefa guarda só nome, tipo e tamanho ---------- */
const attUrls = new Map(), fmtSize = n => n < 1024 ? n + " B" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1).replace(".", ",") + " MB", isImg = f => /^image\//.test(f.type);
async function attURL(id) { if (attUrls.has(id)) return attUrls.get(id); let b = null; try { b = await kvGet("att_" + id); } catch {} if (!b) return null; const u = URL.createObjectURL(b); attUrls.set(id, u); return u; }
async function addFiles(t, files) {
  let n = 0;
  for (const f of files) { if (f.size > 30 * 1048576) { toast(`“${f.name}” passa de 30 MB e não foi anexado`); continue; } const id = uid();
    try { await kvSet("att_" + id, f); } catch { toast("Não foi possível guardar o arquivo neste navegador"); continue; }
    t.files.push({ id, name: f.name || "imagem-colada.png", type: f.type || "", size: f.size, at: Date.now() }); n++; }
  if (!n) return; save(); render(); if (ui.drawer === t.id) renderDrawer();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch {}
}
function filesBlock(t) {
  return `<div class="field" id="d_files" data-bf="files"><span class="lbl">Anexos ${t.files.length || ""}</span>${t.files.length ? `<div class="att-grid">${t.files.map(f => `<div class="att">${isImg(f) ? `<button class="att-thumb" data-act="attOpen" data-v="${f.id}" aria-label="Ampliar ${esc(f.name)}"><img data-att="${f.id}" alt=""></button>` : `<button class="att-thumb doc" data-act="attOpen" data-v="${f.id}" aria-label="Abrir ${esc(f.name)}"><span>${esc((f.name.split(".").pop() || "arq").slice(0, 5))}</span></button>`}<div class="att-n" title="${esc(f.name)}">${esc(f.name)}</div><div class="att-a"><small>${fmtSize(f.size)}</small><button class="icon-btn" data-act="attSave" data-v="${f.id}" title="Baixar" aria-label="Baixar ${esc(f.name)}">${ic("chev")}</button><button class="icon-btn" data-act="attDel" data-v="${f.id}" title="Remover" aria-label="Remover ${esc(f.name)}">${ic("x")}</button></div></div>`).join("")}</div>` : ""}
      <div class="set-row"><button class="btn sm" data-act="attPick">${ic("clip")}Adicionar imagem ou arquivo</button><span class="meta">Arraste para cá ou cole com Ctrl+V.</span></div>
      <span class="meta">Os anexos ficam guardados neste navegador (até 30 MB cada). Eles não vão dentro do arquivo .json nem para outro computador.</span></div>`;
}
function fillThumbs() { $$("img[data-att]").forEach(img => attURL(img.dataset.att).then(u => { if (u) img.src = u; else { img.replaceWith(Object.assign(document.createElement("small"), { textContent: "indisponível aqui" })); } })); }
$("#att-in").addEventListener("change", e => { const fs = [...e.target.files]; e.target.value = ""; if (cur() && fs.length) addFiles(cur(), fs); });
document.addEventListener("dragover", e => { if (!ui.drawer || !e.dataTransfer || ![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); const d = $(".drawer"); if (d) d.classList.add("dropping"); });
document.addEventListener("dragleave", e => { if (!e.relatedTarget) { const d = $(".drawer"); if (d) d.classList.remove("dropping"); } });
document.addEventListener("drop", e => { const d = $(".drawer"); if (d) d.classList.remove("dropping"); if (!ui.drawer || !e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); addFiles(cur(), [...e.dataTransfer.files]); });
async function gcAnexos() { try { const used = new Set(state.tasks.concat((state.trash || []).map(e => e.task)).flatMap(t => (t.files || []).map(f => "att_" + f.id))); (await kvKeys()).filter(k => String(k).startsWith("att_") && !used.has(k)).forEach(k => kvSet(k, undefined)); const nbUsed = new Set(); (state.notes || []).forEach(n => String(n.body || "").replace(/nbimg:([\w-]+)/g, (_, i) => nbUsed.add("nbimg_" + i))); (await kvKeys()).filter(k => String(k).startsWith("nbimg_") && !nbUsed.has(k)).forEach(k => kvSet(k, undefined)); } catch {} }

/* ---------- exportar a tarefa como nota Markdown (frontmatter, callouts e wikilinks do Obsidian) ---------- */
function htmlToMd(html) {
  const tpl = document.createElement("template"); tpl.innerHTML = cleanHTML(html);
  const wrap = (x, a, b = a) => { const m = x.match(/^(\s*)([\s\S]*?)(\s*)$/); return m[2] ? m[1] + a + m[2] + b + m[3] : x; };
  function walk(n) { let out = ""; n.childNodes.forEach(c => {
    if (c.nodeType === 3) { out += c.textContent.replace(/\u00a0/g, " "); return; } if (c.nodeType !== 1) return;
    const tg = c.tagName, st = c.style || {};
    if (tg === "BR") { out += "\n"; return; }
    if (tg === "UL" || tg === "OL") { let i = 0; out += "\n" + [...c.children].map(li => (tg === "OL" ? (++i) + ". " : "- ") + walk(li).trim().replace(/\n+/g, " ")).join("\n") + "\n"; return; }
    let x = walk(c);
    if (tg === "B" || tg === "STRONG" || st.fontWeight === "bold") x = wrap(x, "**");
    if (tg === "I" || tg === "EM" || st.fontStyle === "italic") x = wrap(x, "*");
    if (tg === "S" || tg === "STRIKE" || /line-through/.test(st.textDecoration || "")) x = wrap(x, "~~");
    if (tg === "U" || /underline/.test(st.textDecoration || "")) x = wrap(x, "<u>", "</u>");
    if (st.backgroundColor) x = wrap(x, "==");
    const col = st.color || c.getAttribute("color"); if (col) x = wrap(x, `<span style="color:${col}">`, "</span>");
    if (tg === "A" && c.getAttribute("href")) x = `[${x.trim()}](${c.getAttribute("href")})`;
    if (tg === "DIV" || tg === "P" || tg === "LI") x = "\n" + x + "\n";
    out += x; }); return out; }
  return walk(tpl.content).replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
const mdName = t => ((t.ticket ? t.ticket + " " : "") + t.title).replace(/[\\/:*?"<>|#^\[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 110) || "tarefa";
function taskMd(t) {
  const di = dueInfo(t), c = col(t.col), done = isDone(t), tg = t.tags.map(tag).filter(Boolean), slug = x => norm(x).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), q = x => '"' + String(x).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"';
  const dt = x => { const [d, h] = x.split("T"); return d.split("-").reverse().join("/") + (h ? " " + h : ""); }, cell = x => String(x).replace(/\|/g, "\\|").replace(/\n/g, " ");
  const L = ["---", "titulo: " + q(t.title), t.ticket ? "chamado: " + q(t.ticket) : "", "modelo: " + q(modelOf(t).name), ...infoOf(t).map(([, n, v]) => slug(n) + ": " + q(v)), "status: " + q(c.name), "quadro: " + q(bname(t)), "prioridade: " + PRI[t.priority], t.due ? "prazo: " + t.due : "", "criada: " + dkey(t.createdAt), t.doneAt ? "concluida: " + dkey(t.doneAt) : "", spent(t) >= 6e4 ? "tempo_registrado: " + q(fmtDur(spent(t))) : "", "tags:", "  - kanban", ...tg.map(g => "  - " + slug(g.name)), "---", ""].filter((x, i, a) => x !== "" || i === a.length - 1);
  L.push("# " + (t.ticket ? t.ticket + " · " : "") + t.title, "");
  L.push("> [!info] Tarefa", `> **Quadro:** [[${bname(t)}]] · **Coluna:** ${c.name}`, `> **Prioridade:** ${PRI[t.priority]}`);
  if (t.ticket) L.push(`> **Chamado:** ${t.ticket}`);
  infoOf(t).forEach(([, n, v]) => L.push(`> **${n}:** ${v}`));
  if (t.due) L.push(`> **Prazo:** ${dt(t.due)}${di && !done && di.day <= 7 ? " (" + di.label.toLowerCase() + ")" : ""}`);
  if (tg.length) L.push("> **Tags:** " + tg.map(g => "#" + slug(g.name)).join(" "));
  if (spent(t) >= 6e4) L.push("> **Tempo registrado:** " + fmtDur(spent(t)));
  L.push("");
  if (done) L.push("> [!success] Concluída" + (t.doneAt ? " em " + fmtDT(t.doneAt) : ""), "");
  else if (di && di.ms < 0) L.push("> [!danger] " + di.label, "> O prazo era " + dt(t.due) + ".", "");
  if (t.desc.trim()) L.push("## Descrição", "", t.desc.trim(), "");
  if (t.check.length) L.push(`## Checklist (${t.check.filter(x => x.d).length}/${t.check.length})`, "", ...t.check.map(x => `- [${x.d ? "x" : " "}] ${x.t}`), "");
  if (t.notes) L.push("## Observações", "", htmlToMd(t.notes), "");
  const rows = [...state.fields.filter(f => t.custom[f.id]).map(f => [f.name, t.custom[f.id]]), ...t.extra.filter(x => x.k || x.v).map(x => [x.k, x.v])];
  if (rows.length) L.push("## Informações adicionais", "", "| Campo | Informação |", "| --- | --- |", ...rows.map(r => `| ${cell(r[0])} | ${cell(r[1])} |`), "");
  richOf(t).forEach(([f, h]) => L.push("## " + f.name, "", htmlToMd(h), ""));
  if (diaryOf(t).length) { L.push("## Diário de anotações", ""); const g = {}; diaryOf(t).forEach(e => (g[e.theme || "Geral"] = g[e.theme || "Geral"] || []).push(e)); Object.keys(g).sort((a, b) => a.localeCompare(b)).forEach(th => { L.push("### " + th, ""); g[th].slice().sort((a, b) => (a.date || "").localeCompare(b.date || "")).forEach(e => L.push("#### " + (e.date ? dt(e.date) : "Sem data"), "", htmlToMd(e.html), "")); }); }
  if (t.block && t.block.d) L.push("## Bloco no calendário", "", `- ${dt(t.block.d + "T" + t.block.s)}, duração ${fmtDur(t.block.m * 6e4)}`, "");
  if (t.files.length) L.push("## Anexos", "", ...t.files.map(f => (isImg(f) || /\.pdf$/i.test(f.name) ? "!" : "") + `[[${f.name}]]`), "");
  L.push("---", `*Exportado do Órbita Kanban em ${fmtDT(Date.now())}. Criada em ${fmtDT(t.createdAt)}.*`, "");
  return L.join("\n");
}

/* ---------- menu do botão direito no cartão ---------- */
let ctxId = null, ctxPos = [0, 0], ctxScroll = [0, 0];
function closeCtx() { const m = $("#ctx"); if (m && !m.hidden) { m.hidden = true; m.innerHTML = ""; } ctxId = null; }
function openCtx(id, x, y) {
  const t = task(id), m = $("#ctx"); if (!t) return; ctxId = id; ctxPos = [x, y]; ctxScroll = [$("#view").scrollLeft, $("#view").scrollTop];
  const run = state.timer && state.timer.id === id, chip = (act, v, l, on) => `<button class="chip ${on ? "on" : ""}" data-act="${act}" data-v="${v}">${l}</button>`;
  m.innerHTML = `<div class="ctx-t p${t.priority}">${esc(t.title)}</div>
  <button data-act="cxOpen">${ic("search")}Abrir tarefa</button>
  <span class="lbl">Prioridade</span><div class="pri-seg">${PRI.map((p, i) => `<button class="p${i} ${t.priority === i ? "on" : ""}" data-act="cxPri" data-v="${i}">${p}</button>`).join("")}</div>
  <span class="lbl">Prazo${dueInfo(t) ? ": " + dueInfo(t).label.toLowerCase() : ""}</span><div class="chips">${chip("cxDue", 0, "Hoje")}${chip("cxDue", 1, "Amanhã")}${chip("cxDue", 7, "+7 dias")}${t.due ? chip("cxDue", "x", "Sem prazo") : ""}</div>
  <input class="inp" type="date" id="cx_due" aria-label="Escolher data do prazo" data-in="cxDate" value="${t.due.slice(0, 10)}">
  <span class="lbl">Mover para</span><div class="chips">${cols(boardOf(t)).map(c => chip("cxCol", c.id, esc(c.name), c.id === t.col)).join("")}</div>
  ${state.tags.length ? `<span class="lbl">Tags</span><div class="tags">${tagsSorted().map(g => `<button class="tag ${t.tags.includes(g.id) ? "on" : ""}" style="--h:${g.hue}" data-act="cxTag" data-v="${g.id}">${esc(g.name)}</button>`).join("")}</div>` : ""}
  <hr><div class="ctx-g"><button data-act="cxTimer">${ic(run ? "pause" : "play")}${run ? "Pausar" : "Cronometrar"}</button>
  <button data-act="cxBlock">${ic("cal")}Outlook</button><button data-act="mdExport">${ic("note")}Exportar .md</button><button data-act="cxDup">${ic("copy")}Duplicar</button><button data-act="cxArchive">${ic("check")}Arquivar</button><button class="danger" data-act="cxDel">${ic("trash")}Apagar</button></div>`;
  m.hidden = false; m.style.left = clamp(x, 6, innerWidth - m.offsetWidth - 6) + "px"; m.style.top = clamp(y, 6, Math.max(6, innerHeight - m.offsetHeight - 6)) + "px";
}
document.addEventListener("contextmenu", e => { if (hold || Date.now() < holdGuard) return void e.preventDefault(); const el = e.target.closest && e.target.closest(".card, tr[data-id], .planet"); if (!el || el.classList.contains("ghost") || e.target.closest("input,textarea")) return; e.preventDefault(); if (ui.overlay) closeLayer(); openCtx(el.dataset.id, e.clientX, e.clientY); });
$("#view").addEventListener("scroll", () => { const v = $("#view"); if (ctxId && Math.hypot(v.scrollLeft - ctxScroll[0], v.scrollTop - ctxScroll[1]) > 40) closeCtx(); });

/* ================= ações ================= */
const cur = () => task(ui.drawer);
function layoutSet(n) { try { save(); localStorage.setItem("orbita_layout", n); } catch {} toast("Layout: " + { auto: "automático", mobile: "celular", desktop: "computador" }[n] + ". Recarregando…"); setTimeout(() => location.reload(), 450); }
const acts = {
  soundTest: el => playSound(el.dataset.v, true),
  ics: () => { const t = cur(); if (!t.block) { t.block = blockOf(t); save(); render(); renderDrawer(); } saveFile("tarefa-" + (t.ticket || t.id) + ".ics", icsText(t)); },
  blockClear: () => { delete cur().block; save(); render(); renderDrawer(); },
  dtabEdit: () => { ui.dtabEdit = !ui.dtabEdit; renderDrawer(); },
  dtabMove: el => { const o = dTabOrder(), i = o.indexOf(el.dataset.v), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; state.settings.dtabs = o; save(); renderDrawer(); },
  dtabReset: () => { delete state.settings.dtabs; save(); renderDrawer(); },
  dTab: el => { ui.dtab = el.dataset.v; $$(".d-tabs button").forEach(b => { const on = b.dataset.v === ui.dtab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }); $$(".dtab").forEach(x => { x.hidden = x.dataset.tab !== ui.dtab; }); const b = $(".d-body"); if (b) b.scrollTop = 0; },
  rt: el => { const ed = (el.closest(".info-row, .dentry, .field") || document).querySelector(".rt") || $("#d_notes"); if (!ed) return; ed.focus(); try { document.execCommand("styleWithCSS", false, /Color$/.test(el.dataset.v)); el.dataset.v === "stamp" ? document.execCommand("insertHTML", false, "<b>" + fmtDT(Date.now()) + "</b>&nbsp;") : document.execCommand(el.dataset.v, false, el.dataset.c || null); } catch {} const h = ins[ed.dataset.in]; if (h) h(ed); },
  xSyncYes: el => { const t = task(el.dataset.id), d = t && xDiff(t); if (!d) return closeLayer(); d.list.forEach(x => { const f = { id: "i_" + uid(), name: x.k.trim(), type: "text", pin: false }; d.m.fields.push(f); if (x.v) t.info[f.id] = x.v; t.extra = t.extra.filter(y => y.id !== x.id); }); save(); closeLayer(); render(); toast(`Modelo “${d.m.name}” atualizado com ${d.list.length} campo${d.list.length > 1 ? "s" : ""}`); },
  xSyncNo: el => { const t = task(el.dataset.id), d = t && xDiff(t); if (d) { t.xAsk = (t.xAsk || []).concat(d.list.map(x => norm(x.k.trim()))); save(); } closeLayer(); },
  xAdd: () => { const x = { id: uid(), k: "", v: "" }; cur().extra.push(x); save(); renderDrawer(); const i = $("#xk_" + x.id); if (i) i.focus(); },
  xDel: el => { const t = cur(); t.extra = t.extra.filter(x => x.id !== el.dataset.v); save(); render(); renderDrawer(); },
  mdExport: async el => { const t = task((el && el.dataset.id) || ctxId); if (!t) return; await saveFile(mdName(t) + ".md", taskMd(t)); if (t.files.length) toast(`A nota cita ${t.files.length} anexo${t.files.length > 1 ? "s" : ""}. Coloque-os no cofre para aparecerem`, "Baixar anexos", async () => { for (const f of t.files) { let b = null; try { b = await kvGet("att_" + f.id); } catch {} if (b) await saveFile(f.name, b); } }); },
  mdCopy: async () => { const t = cur() || task(ctxId); if (!t) return; try { await navigator.clipboard.writeText(taskMd(t)); toast("Markdown copiado"); } catch { toast("Não foi possível copiar aqui"); } },
  tplForm: () => { ui.tplForm = !ui.tplForm; renderDrawer(); const i = $("#d_tplname"); if (i) { i.focus(); i.select(); } },
  tplSave: () => { const t = cur(), name = ($("#d_tplname").value || "").trim(); if (!name) return toast("Dê um nome ao modelo"); const items = t.check.map(c => c.t).filter(x => x.trim()); let tp = state.templates.find(x => norm(x.name) === norm(name)); const existed = !!tp; if (tp) { tp.items = items; } else { tp = { id: uid(), name, items }; state.templates.push(tp); t.tplId = tp.id; t.tplBase = ckList(t); } if (tp.id) { t.tplId = tp.id; t.tplBase = ckList(t); } ui.tplForm = false; save(); renderDrawer(); toast(existed ? `Modelo “${name}” atualizado` : `Modelo “${name}” salvo com ${items.length} itens`); },
  toggleDone: el => { const id = el.dataset.id, t = task(id); if (!t) return; const cs = cols(boardOf(t)), was = isDone(t), tgt = was ? cs.find(c => !c.done) : cs.find(c => c.done);
    if (!tgt) return toast("Marque uma coluna como “concluídas” em Configurações"); haptic(was ? 10 : [12, 40, 18]); moveTask(id, tgt.id); render(); fxLand(id, !was); },
  goCol: el => { const c = $(`.col[data-col="${el.dataset.v}"]`); if (c) c.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }); },
  tplSyncOver: el => { const t = task(el.dataset.id), d = tplDiff(t); if (!d) return closeLayer(); d.tp.items = d.cur.slice(); t.tplBase = d.cur.slice(); t.tplAsked = ""; save(); const was = ui.overlay === "tplsync"; if (was) closeLayer(); else renderDrawer(); toast(`Modelo “${d.tp.name}” atualizado`); },
  tplSyncNew: el => { const t = task(el.dataset.id), d = tplDiff(t); if (!d) return closeLayer(); let nm = d.tp.name + " (novo)", i = 2; while (state.templates.some(x => norm(x.name) === norm(nm))) nm = d.tp.name + " (novo " + i++ + ")"; const np = { id: uid(), name: nm, items: d.cur.slice() }; state.templates.push(np); t.tplId = np.id; t.tplBase = d.cur.slice(); t.tplAsked = ""; save(); if (ui.overlay === "tplsync") closeLayer(); else renderDrawer(); toast(`Novo modelo “${nm}” salvo. Você pode renomeá-lo em Configurações`); },
  appInstall: async () => {
    const msg = t => { const m = $("#install-msg"); if (m) m.textContent = t; toast(t); };
    if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) return msg("O app já está instalado neste aparelho.");
    if (EMBED || location.protocol === "file:") return msg("Para instalar, abra o link do app (rsaesm-byte.github.io/orbita-kanban) no Chrome do celular.");
    if (installEv) { const e = installEv; installEv = null; e.prompt(); const r = await e.userChoice.catch(() => null); return msg(r && r.outcome === "accepted" ? "Instalando… o ícone vai aparecer na tela inicial." : "Instalação cancelada."); }
    msg(/iPhone|iPad/.test(navigator.userAgent) ? "No Safari: toque em Compartilhar → Adicionar à Tela de Início." : "No Chrome: toque em ⋮ (menu) → Instalar app (ou Adicionar à tela inicial).");
  },
  layout: () => { const o = localStorage.getItem("orbita_layout") || "auto", n = { auto: "mobile", mobile: "desktop", desktop: "auto" }[o]; layoutSet(n); },
  layoutSet: el => layoutSet(el.dataset.v),
  appUpdate: async el => { if (el && el.classList) el.classList.add("busy"); toast("Atualizando…"); try { save(); if (self.caches) for (const k of await caches.keys()) await caches.delete(k); if (navigator.serviceWorker) for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); } catch (_) {}
    if (location.protocol === "file:" || EMBED) return void location.reload(); const u = new URL(location.href); u.searchParams.set("v", Date.now()); location.replace(u.toString()); },
  tplAdd: () => { const tp = { id: uid(), name: "Novo tipo de tarefa", items: [] }; state.templates.push(tp); save(); openSettings(); const i = $("#tp_" + tp.id); if (i) { i.focus(); i.select(); } },
  tplDel: el => { snapshotUndo("Modelo apagado"); tomb(el.dataset.id); state.templates = state.templates.filter(x => x.id !== el.dataset.id); save(); openSettings(); },
  attPick: () => $("#att-in").click(),
  nbImgOpen: el => { if (!el.src) return; const lb = $("#lb"); $("img", lb).src = el.src; lb.hidden = false; },
  attOpen: async el => { const t = cur(), f = t && t.files.find(x => x.id === el.dataset.v); if (!f) return; const u = await attURL(f.id); if (!u) return toast("Este anexo não está guardado neste navegador"); if (isImg(f)) { const lb = $("#lb"); $("img", lb).src = u; lb.hidden = false; } else if (EMBED) acts.attSave(el); else { const a = document.createElement("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; document.body.append(a); a.click(); a.remove(); } },
  attSave: async el => { const t = cur(), f = t && t.files.find(x => x.id === el.dataset.v); if (!f) return; let b = null; try { b = await kvGet("att_" + f.id); } catch {} if (!b) return toast("Este anexo não está guardado neste navegador"); saveFile(f.name, b); },
  attDel: el => { const t = cur(); snapshotUndo("Anexo removido"); t.files = t.files.filter(x => x.id !== el.dataset.v); save(); render(); renderDrawer(); },
  lbClose: () => { $("#lb").hidden = true; },
  cxOpen: () => openTask(ctxId),
  cxBlock: () => { ui.dtab = "tempo"; openTask(ctxId); setTimeout(() => { const b = $("#d_outlook"); if (b) b.scrollIntoView({ block: "center" }); }, 80); },
  cxPri: el => { task(ctxId).priority = +el.dataset.v; save(); render(); },
  cxDue: el => { const t = task(ctxId), tm = t.due.slice(11); t.due = el.dataset.v === "x" ? "" : dkey(Date.now() + (+el.dataset.v) * DAY) + (tm ? "T" + tm : ""); save(); render(); },
  cxCol: el => { const t = task(ctxId), id = ctxId, was = isDone(t); if (t.col === el.dataset.v) return; moveTask(id, el.dataset.v); render(); fxLand(id, !was && isDone(t)); },
  cxTag: el => { const t = task(ctxId), v = el.dataset.v, i = t.tags.indexOf(v); i < 0 ? t.tags.push(v) : t.tags.splice(i, 1); save(); render(); openCtx(ctxId, ...ctxPos); },
  cxTimer: () => toggleTimer(ctxId),
  cxDup: () => acts.dup({ dataset: { id: ctxId } }),
  cxArchive: () => { const t = task(ctxId); snapshotUndo("Tarefa arquivada. Ela continua nos relatórios e na busca"); if (state.timer && state.timer.id === t.id) stopTimer(); t.archived = true; save(); render(); },
  cxDel: () => acts.del({ dataset: { id: ctxId } }),
  close: closeLayer, palette: openPalette, settings: openSettings, help: openHelp, bell: openBell,
  open: el => { closeLayer(); openTask(el.dataset.id); },
  newTask: () => { const t = addTask(cols()[0].id, {}); render(); openTask(t.id); const i = $("#d_title"); if (i) { i.focus(); i.select(); } },
  flip: el => { const id = el.dataset.id; ui.flipped.has(id) ? ui.flipped.delete(id) : ui.flipped.add(id); el.closest(".card").classList.toggle("flipped"); },
  timer: el => toggleTimer(el.dataset.id),
  timeReset: () => { cur().timeMs = 0; save(); render(); renderDrawer(); },
  del: el => { const t = task(el.dataset.id); burnCard(t.id); snapshotUndo("Tarefa apagada. Fica 30 dias na lixeira"); toTrash(t, boardOf(t) ? (state.boards.find(b => b.id === boardOf(t)) || {}).name : ""); tomb(t.id); if (state.timer && state.timer.id === t.id) state.timer = null; state.tasks.splice(state.tasks.indexOf(t), 1); save(); closeLayer(); render(); },
  dup: el => { const t = task(el.dataset.id), c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.title += " (cópia)"; c.createdAt = Date.now(); c.timeMs = 0; c.demo = false; c.check.forEach(k => k.id = uid()); state.tasks.splice(state.tasks.indexOf(t) + 1, 0, c); save(); render(); openTask(c.id); },
  repDateAdd: () => { const t = cur(), i = $("#rep_date"); if (!t || !t.rep || !i || !i.value) return; t.rep.dates = [...new Set([...(t.rep.dates || []), i.value])]; save(); render(); renderDrawer(); },
  repDateDel: el => { const t = cur(); if (!t || !t.rep) return; t.rep.dates = (t.rep.dates || []).filter(x => x !== el.dataset.v); save(); render(); renderDrawer(); },
  fold: el => { const k = el.dataset.v; FOLD[k] = !FOLD[k]; try { localStorage.setItem("orbita_fold", JSON.stringify(FOLD)); } catch {} const h = el, b = h.nextElementSibling; h.setAttribute("aria-expanded", !FOLD[k]); if (b && b.classList.contains("fold-body")) b.hidden = !!FOLD[k]; },
  repDay: el => { const t = cur(); if (!t || !t.rep) return; const d = +el.dataset.v, a = t.rep.days || []; t.rep.days = a.includes(d) ? a.filter(x => x !== d) : [...a, d]; save(); render(); renderDrawer(); },
  tPri: el => { cur().priority = +el.dataset.v; save(); render(); renderDrawer(); },
  tTag: el => { const t = cur(), v = el.dataset.v, i = t.tags.indexOf(v); i < 0 ? t.tags.push(v) : t.tags.splice(i, 1); save(); render(); renderDrawer(); },
  ckStyle: el => { ui.ckStyle = ui.ckStyle === el.dataset.v ? null : el.dataset.v; renderDrawer(); },
  ckColor: el => { const c = cur().check.find(x => x.id === el.dataset.id); if (!c) return; if (el.dataset.v === "") delete c.color; else c.color = +el.dataset.v; save(); render(); renderDrawer(); },
  ckIcon: el => { const c = cur().check.find(x => x.id === el.dataset.id); if (!c) return; if (el.dataset.v === "") delete c.icon; else c.icon = el.dataset.v; ui.ckStyle = null; save(); render(); renderDrawer(); },
  ckDel: el => { const t = cur(); t.check = t.check.filter(c => c.id !== el.dataset.v); save(); render(); renderDrawer(); },
  fPri: el => { const v = +el.dataset.v, s = ui.f.pri; s.has(v) ? s.delete(v) : s.add(v); render(); fPopFill(); },
  fPop: el => { const p = $("#fpop"); if (p && !p.hidden && p.dataset.k === el.dataset.v) return fPopClose(); fPopOpen(el, el.dataset.v); },
  fPopClose: () => fPopClose(),
  fPopClear: () => { const p = $("#fpop"); if (p && p.dataset.k === "pri") ui.f.pri.clear(); else ui.f.due = ""; render(); fPopFill(); },
  fDueSet: el => { ui.f.due = el.dataset.v || ""; render(); fPopFill(); },
  tagPop: el => { const p = $("#tagpop"); p && !p.hidden ? tagPopClose() : tagPopOpen(el); },
  tagPopT: el => { const v = el.dataset.v, t = ui.f.tags; t.has(v) ? t.delete(v) : t.add(v); render(); tagPopFill(); },
  tagPopClear: () => { ui.f.tags.clear(); render(); tagPopFill(); },
  tagPopClose: () => tagPopClose(),
  fTag: el => { const v = el.dataset.v, s = ui.f.tags; s.has(v) ? s.delete(v) : s.add(v); render(); },
  fDue: el => { ui.f.due = ui.f.due === el.dataset.v ? "" : el.dataset.v; render(); },
  fClear: () => { ui.f = { pri: new Set(), tags: new Set(), due: "" }; render(); },
  sort: el => { const k = el.dataset.v; ui.sort = { k, dir: ui.sort.k === k ? -ui.sort.dir : 1 }; renderView(); },
  period: el => { ui.period = +el.dataset.v; renderView(); },
  colAdd: () => { const dc = cols().find(c => c.done), done = dc ? state.columns.indexOf(dc) : -1, c = { id: uid(), name: "Nova coluna", hue: HUES[state.columns.length % HUES.length], wip: 0, done: false, board: board().id }; done >= 0 ? state.columns.splice(done, 0, c) : state.columns.push(c); save(); location.hash = "quadro"; ui.view = "quadro"; render(); const i = $(`.col[data-col="${c.id}"] .col-name`); if (i) { i.focus(); i.select(); } },
  colHue: el => { col(el.dataset.id).hue = +el.dataset.v; save(); render(); },
  colMove: el => { const cs = cols(), a = col(el.dataset.id), b = cs[cs.indexOf(a) + (+el.dataset.v)]; if (!b) return; const i = state.columns.indexOf(a), j = state.columns.indexOf(b); state.columns[i] = b; state.columns[j] = a; save(); render(); },
  colDel: el => { const id = el.dataset.id; if (cols().length < 2) return toast("O quadro precisa de pelo menos uma coluna"); if (ui.armed !== "col" + id) { ui.armed = "col" + id; el.textContent = "Clique de novo para apagar"; return; } ui.armed = null; snapshotUndo("Coluna apagada. As tarefas foram para a primeira coluna"); tomb(id); state.columns = state.columns.filter(c => c.id !== id); state.tasks.forEach(t => { if (t.col === id) setCol(t, cols()[0].id); }); save(); render(); },
  archive: el => { const list = state.tasks.filter(t => t.col === el.dataset.id && !t.archived); if (!list.length) return; snapshotUndo(list.length + " tarefas arquivadas. Elas continuam nos relatórios e na busca"); list.forEach(t => t.archived = true); save(); render(); },
  unarchive: () => { state.tasks.forEach(t => { if (t.archived) { t.archived = false; t.restoredAt = Date.now(); } }); save(); render(); openSettings(); },
  archOpen: el => { closeLayer(); openTask(el.dataset.id); },
  archRestore: el => { const t = task(el.dataset.id); if (!t) return; t.archived = false; t.restoredAt = Date.now(); delete t.archivedAt; save(); render(); openArchive(); toast("Tarefa restaurada no quadro"); },
  unarchive2: () => { state.tasks.forEach(t => { if (t.archived) { t.archived = false; t.restoredAt = Date.now(); } }); save(); render(); openArchive(); },
  archView: () => { const m = $("#board-menu"); if (m) m.open = false; openArchive(); },
  aaToggle: el => { const a = AA(); state.settings.autoArch = { on: !a.on, days: a.days }; save(); el.classList.toggle("on", !a.on); el.textContent = !a.on ? "Ligado" : "Desligado"; if (!a.on) autoArchive(); },
  aaNow: () => { const n = autoArchive(); if (!n) toast("Nada para arquivar agora: nenhuma concluída passou de " + AA().days + " dias"); },
  boardGo: el => { $("#board-menu").open = false; ui.armed = null; const id = el.dataset.id; if (id === board().id) return; transit("turn", () => { setBoard(id); render(); }); },
  boardAdd: () => { $("#board-menu").open = false; const b = { id: uid(), name: "Novo quadro" }; state.boards.push(b); state.columns.push(...newCols(b.id)); setBoard(b.id); save(); if (ui.overlay) closeLayer(); location.hash = "quadro"; ui.view = "quadro"; render(); const i = $("#board-name"); i.value = b.name; i.focus(); i.select(); },
  boardRename: () => { $("#board-menu").open = false; const i = $("#board-name"); i.focus(); i.select(); },
  boardDup: () => {
    $("#board-menu").open = false; const src = board(), b = { id: uid(), name: src.name + " (cópia)", model: src.model }, cmap = {};
    state.boards.push(b); cols(src.id).forEach(c => { const nc = Object.assign({}, c, { id: uid(), board: b.id }); cmap[c.id] = nc.id; state.columns.push(nc); });
    const live0 = state.tasks.filter(t => cmap[t.col] && !t.archived); live0.forEach(t => { const k = JSON.parse(JSON.stringify(t)); k.id = uid(); k.col = cmap[t.col]; k.timeMs = 0; k.block = null; (k.check || []).forEach(c => c.id = uid()); (k.extra || []).forEach(x => x.id = uid()); (k.diary || []).forEach(d => d.id = uid()); k.createdAt = Date.now(); state.tasks.push(k); });
    setBoard(b.id); save(); toast(`Quadro duplicado com ${live0.length} tarefas`); transit("turn", () => render());
  },
  boardArchive: () => { $("#board-menu").open = false; const cs = cols().map(c => c.id), list = state.tasks.filter(t => cs.includes(t.col) && isDone(t) && !t.archived); if (!list.length) return toast("Não há tarefas concluídas neste quadro"); snapshotUndo(list.length + " tarefas concluídas arquivadas. Elas continuam nos relatórios e na busca"); list.forEach(t => t.archived = true); save(); render(); },
  boardDel: el => { if (state.boards.length < 2) return; if (ui.armed !== "board") { ui.armed = "board"; el.textContent = "Clique de novo para apagar"; return; } ui.armed = null; $("#board-menu").open = false;
    const b = board(), cids = cols(b.id).map(c => c.id), tids = state.tasks.filter(t => cids.includes(t.col)).map(t => t.id);
    snapshotUndo(`Quadro “${b.name}” apagado com ${tids.length} tarefas. Elas ficam 30 dias na lixeira`); state.tasks.filter(t => tids.includes(t.id)).forEach(t => toTrash(t, b.name)); tomb(b.id, ...cids, ...tids);
    if (state.timer && tids.includes(state.timer.id)) state.timer = null;
    state.tasks = state.tasks.filter(t => !tids.includes(t.id)); state.columns = state.columns.filter(c => c.board !== b.id); state.boards = state.boards.filter(x => x.id !== b.id);
    setBoard(state.boards[0].id); save(); render(); },
  agNav: el => { const c = ui.cal, v = +el.dataset.v, d = new Date(c.ref + "T12:00:00"); if (!v) c.ref = ymd(new Date()); else { if (c.mode === "week") d.setDate(d.getDate() + 7 * v); else { d.setDate(1); d.setMonth(d.getMonth() + v); } c.ref = ymd(d); } render(); },
  agMode: el => { ui.cal.mode = el.dataset.v; render(); },
  agWeek: el => { ui.cal.mode = "week"; ui.cal.ref = el.dataset.day; render(); },
  agAdd: el => { const t = addTask(cols()[0].id, { due: el.dataset.day }); render(); openTask(t.id); const i = $("#d_title"); if (i) { i.focus(); i.select(); } },
  foDone: el => { const t = task(el.dataset.id); if (!t) return; const c = cols(boardOf(t)).find(c => c.done); if (!c) return toast("Este quadro não tem coluna de concluídas"); if (state.timer && state.timer.id === t.id) stopTimer(); snapshotUndo("Tarefa concluída"); setCol(t, c.id); save(); render(); },
  fSave: () => { const f = ui.f; if (!(f.pri.size || f.tags.size || f.due)) return; const nm = [...[...f.pri].sort().map(i => PRI[i]), ...[...f.tags].map(id => (tag(id) || {}).name).filter(Boolean), ({ over: "Atrasadas", today: "Hoje", week: "7 dias" })[f.due]].filter(Boolean).join(" + "); state.settings.savedF.push({ id: uid(), board: ui.board, name: nm, pri: [...f.pri], tags: [...f.tags], due: f.due }); save(); render(); toast("Filtro salvo como “" + nm + "”. Renomeie em Configurações, na aba deste quadro"); },
  fApply: el => { const x = state.settings.savedF.find(y => y.id === el.dataset.id); if (!x) return; ui.f = { pri: new Set(x.pri), tags: new Set(x.tags.filter(id => tag(id))), due: x.due || "" }; render(); },
  fsDel: el => { snapshotUndo("Filtro apagado"); state.settings.savedF = state.settings.savedF.filter(x => x.id !== el.dataset.id); save(); openSettings(); render(); },
  rest: () => restEnter(),
  tInfoYN: el => { const t = cur(); if (!t) return; t.info = t.info || {}; const k = el.dataset.v, cur0 = t.info[k] === "nao" ? "nao" : t.info[k] ? "sim" : ""; t.info[k] = cur0 === el.dataset.x ? "" : el.dataset.x; save(); render(); renderDrawer(); },
  tipoDup: el => { const tp = tpOf(el); if (!tp) return; const c = JSON.parse(JSON.stringify(tp)); c.id = uid(); let nm = tp.name + " (cópia)", i = 2; while (state.templates.some(x => norm(x.name) === norm(nm))) nm = tp.name + " (cópia " + i++ + ")"; c.name = nm; if (!Array.isArray(c.fields)) c.fields = tpList(tp); c.model = tpModel(tp).id; state.templates.splice(state.templates.indexOf(tp) + 1, 0, c); ui.tipoSel = c.id; ui.tipoNewForm = false; save(); openTipos(); setTimeout(() => { const e = $("#tpn_" + c.id); if (e) { e.scrollIntoView({ block: "center" }); e.focus(); e.select(); } }, 60); },
  tmNew: el => { const tp = tpOf(el); const m = { id: "m_" + uid(), name: "Novo modelo", diary: false, fields: [] }; state.models.push(m); if (tp) { tp.model = m.id; delete tp.fields; } save(); tpRefresh(); const i = $(`#tpf_${tp && tp.id} [data-in=tmName]`); if (i) { i.focus(); i.select(); } },
  tmDup: el => { const tp = tpOf(el), m = tmOf(el); if (!m) return; const c = JSON.parse(JSON.stringify(m)); c.id = "m_" + uid(); c.name = m.name + " (cópia)"; state.models.push(c); if (tp) tp.model = c.id; save(); tpRefresh(); toast(`Modelo “${c.name}” criado`); },
  tmDel: el => { const m = tmOf(el); if (!m || state.models.length < 2) return; if (!confirm(`Apagar o modelo “${m.name}” e os campos dele? As tarefas que usam esse modelo passam para “${state.models.find(x => x.id !== m.id).name}”.`)) return; snapshotUndo("Modelo apagado"); tomb(m.id); state.models = state.models.filter(x => x.id !== m.id); state.tasks.forEach(t => { if (t.model === m.id) delete t.model; }); state.boards.forEach(b => { if (b.model === m.id) delete b.model; }); state.templates.forEach(x => { if (x.model === m.id) { delete x.model; delete x.fields; } }); save(); render(); tpRefresh(); },
  tfAdd: el => { const tp = tpOf(el), m = tmOf(el); if (!m) return; const ty = ($("#tfnt_" + el.dataset.id) || {}).value || "text", f = { id: "i_" + uid(), name: "Novo campo", type: ty, pin: false }; if (ty === "select") f.opts = ["Opção 1", "Opção 2"]; m.fields.push(f); state.templates.forEach(x => { if (Array.isArray(x.fields) && tpModel(x).id === m.id && x === tp) x.fields.push(f.id); }); save(); tpRefresh(); const i = $(`#tpf_${el.dataset.id} [data-in=tfName][data-v="${f.id}"]`); if (i) { i.focus(); i.select(); } },
  tfDup: el => { const tp = tpOf(el), m = tmOf(el), k = m ? m.fields.findIndex(x => x.id === el.dataset.v) : -1; if (k < 0) return; const c = Object.assign(JSON.parse(JSON.stringify(m.fields[k])), { id: "i_" + uid(), name: m.fields[k].name + " (cópia)" }); m.fields.splice(k + 1, 0, c); if (tp && Array.isArray(tp.fields) && tp.fields.includes(m.fields[k].id)) tp.fields.push(c.id); save(); tpRefresh(); },
  tfDel: el => { const m = tmOf(el), f = m && m.fields.find(x => x.id === el.dataset.v); if (!f) return; if (!confirm(`Apagar o campo “${f.name}” do modelo “${m.name}”? Ele some de todas as tarefas desse modelo.`)) return; snapshotUndo("Campo apagado"); m.fields = m.fields.filter(x => x.id !== f.id); state.templates.forEach(x => { if (Array.isArray(x.fields)) x.fields = x.fields.filter(id => id !== f.id); }); if (!state.models.some(x => x.fields.some(y => y.id === f.id))) state.tasks.forEach(t => { if (t.info) delete t.info[f.id]; }); save(); render(); tpRefresh(); },
  tplFieldsAll: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; delete tp.fields; save(); const box = $("#tpf_" + tp.id); if (box) box.outerHTML = tpFieldsHTML(tp); },
  tplFieldsNone: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; tp.fields = []; save(); const box = $("#tpf_" + tp.id); if (box) box.outerHTML = tpFieldsHTML(tp); },
  cardSizeReset: () => { state.settings.cardSize = 100; save(); applySettings(); csSync(); const i = $("[data-in=cardSize]"); if (i) i.value = 100; const b = $("#cs_v"); if (b) b.textContent = "100%"; },
  csUp: () => { state.settings.cardSize = Math.min(160, (+state.settings.cardSize || 100) + 10); save(); applySettings(); csSync(); },
  csDown: () => { state.settings.cardSize = Math.max(70, (+state.settings.cardSize || 100) - 10); save(); applySettings(); csSync(); },
  allFields: () => { ui.allFields = !ui.allFields; renderDrawer(); },
  tpFieldsEdit: () => { const t = cur(); if (!t) return; ui.tipoNewForm = false; openTipos(t.id); },
  updNow: () => { updHide(); acts.appUpdate($("#btn-upd")); },
  updLater: () => { try { localStorage.setItem("orbita_upd_snooze", JSON.stringify({ v: UPD.v, until: Date.now() + 4 * 36e5 })); } catch {} const e = $("#upd-bar"); if (e) e.remove(); toast("Aviso adiado por 4 horas. O botão de atualizar continua piscando no topo."); },
  nbNew: el => { NB.tpl = false; nbNew(el.dataset.v); },
  nbTplToggle: () => { NB.tpl = !NB.tpl; nbSideRefresh(); },
  nbDaily: el => nbDaily(el.dataset.v),
  nbC: el => { const k = el.dataset.k, id = NB.ctx && NB.ctx.id, v = el.dataset.v, w = el.dataset.w; nbCtxClose(); const n = id && nbGet(id);
    if (k === "open" && n) return nbShow(n.id);
    if (k === "fav" && n) { n.fav = !n.fav; n.updated = Date.now(); save(); return render(); }
    if (k === "pin" && n) { n.pin = !n.pin; save(); return render(); }
    if (k === "copy" && n) return nbClipSet(n, false);
    if (k === "cut" && n) return nbClipSet(n, true);
    if (k === "dup" && n) { nbCopyTo(n, n.nb, n.sec || "", true); return; }
    if (k === "paste") return nbPaste(v || NB.ctx.nb, w === undefined ? NB.ctx.sec : w);
    if (k === "new") return nbNew("", { nb: v, sec: w || "" });
    if (k === "mv" && n) return nbMoveTo(n.id, v, w || "", false);
    if (k === "exp" && n) return saveFile(nbSlug(nbTitle(n)) + ".md", nbMdFile(n));
    if (k === "del" && n) return nbTrashNote(n);
    if (k === "rest" && n) { n.trashed = null; save(); render(); return toast("Nota restaurada"); }
    if (k === "kill" && n) { snapshotUndo("Nota apagada de vez"); tomb(n.id); state.notes = state.notes.filter(x => x !== n); if (NB.sel === n.id) NB.sel = null; save(); return render(); }
    if (k === "bopen") return acts.nbBook({ dataset: { id: v } });
    if (k === "bsec") return acts.nbSecAdd({ dataset: { p: "", nb: v } });
    if (k === "bsug") { acts.nbBook({ dataset: { id: v } }); return acts.nbSecQuick({ dataset: { v: nbSug(v).join("|") } }); }
    if (k === "bedit") { NB.editBook = v; NB.side = true; return render(); }
    if (k === "bdel") return acts.nbBookDel({ dataset: { id: v } });
    if (k === "secedit") { NB.sec = v; NB.editSec = v; NB.pane = "list"; NB.sel = null; return render(); }
    if (k === "secmv") return acts.nbSecMove({ dataset: { id: v, d: w } });
    if (k === "secdel") return acts.nbSecDel({ dataset: { id: v } });
    if (k === "secadd") return acts.nbSecAdd({ dataset: { p: v, nb: w } });
    if (k === "seclv") return acts.nbSecLv({ dataset: { id: v, d: w } });
    if (k === "pgsub" && n) { NB.sel = n.id; return acts.nbPgSub(); }
    if (k === "pglv" && n) return nbPgLv(n.id, +v);
  },
  nbSec: el => { const id = el.dataset.id, x = nbSecById(id); if (x) NB.nb = x.nb; else if (el.dataset.nb && nbBook(el.dataset.nb)) NB.nb = el.dataset.nb; if (!nbBook(NB.nb)) return; NB.sec = id; if (NB.editSec && NB.editSec !== id) NB.editSec = null; NB.graph = false; NB.tag = ""; NB.q = ""; NB.side = false; NB.pane = "list"; NB.sel = null; if (x) nbSecPath(id).slice(0, -1).forEach(p => nbIsFold(p.id) && nbFoldTog(p.id, false)); render(); },
  nbSecQuick: el => { const b = nbBook(NB.nb); if (!b) return; const names = (el.dataset.v || "").split("|").filter(Boolean); if (!names.length) return; snapshotUndo(names.length > 1 ? "Seções criadas em " + b.name : "Seção “" + names[0] + "” criada"); let first = null; names.forEach(nm => { const x = { id: "ns_" + uid(), nb: b.id, name: nm, parent: "", hue: NB_COV[(nbKids(b.id, "").length + 1) % NB_COV.length] }; state.nsec.push(x); first = first || x; }); NB.sec = first.id; save(); render(); },
  nbSecAdd: el => { const ds = (el && el.dataset) || {}, nbId = ds.nb || NB.nb, b = nbBook(nbId); if (!b) return toast("Escolha um caderno primeiro"); let p = ds.p !== undefined ? ds.p : (NB.sec && NB.sec !== "none" && nbBook(NB.nb) && NB.nb === nbId ? NB.sec : ""); let ps = nbSecById(p); if (p && (!ps || ps.nb !== nbId)) { p = ""; ps = null; } let d = ps ? nbDepth(ps) + 1 : 0; if (d > 2) { p = ps.parent || ""; ps = nbSecById(p); d = 2; }
    const x = { id: "ns_" + uid(), nb: b.id, name: ["Nova seção", "Nova divisória", "Nova subdivisória"][d], parent: p, hue: ps ? (ps.hue + 30 * (nbKids(b.id, p).length + 1)) % 360 : NB_COV[(nbKids(b.id, "").length + 1) % NB_COV.length] }; state.nsec.push(x); if (ps) nbFoldTog(ps.id, false); nbFoldTog(b.id, false); NB.nb = b.id; NB.sec = x.id; NB.editSec = x.id; NB.side = false; NB.graph = false; NB.pane = "list"; NB.sel = null; save(); render(); setTimeout(() => { const i = $("#nbsec_" + x.id); if (i) { i.focus(); i.select(); } }, 40); },
  nbSecEdit: el => { const id = el.dataset.id, x = nbSecById(id); if (NB.editSec === id) { NB.editSec = null; return render(); } if (!x) return; NB.editSec = id; NB.nb = x.nb; NB.sec = id; NB.side = false; NB.graph = false; NB.pane = "list"; NB.sel = null; render(); setTimeout(() => { const i = $("#nbsec_" + id); if (i) i.focus(); }, 40); },
  nbSecHue: el => { const x = state.nsec.find(y => y.id === el.dataset.id); if (x) { x.hue = +el.dataset.v; save(); render(); } },
  nbSecMove: el => { const x = nbSecById(el.dataset.id); if (!x) return; const sib = nbKids(x.nb, x.parent), i = sib.indexOf(x), j = i + +el.dataset.d; if (j < 0 || j >= sib.length) return; const a = state.nsec.indexOf(sib[i]), b = state.nsec.indexOf(sib[j]); [state.nsec[a], state.nsec[b]] = [state.nsec[b], state.nsec[a]]; save(); render(); },
  nbSecLv: el => { const x = nbSecById(el.dataset.id); if (!x) return; const d = +el.dataset.d;
    if (d < 0) { if (!x.parent) return toast("Já está no primeiro nível (Seção)"); const p = nbSecById(x.parent); x.parent = (p && p.parent) || ""; state.nsec.splice(state.nsec.indexOf(x), 1); state.nsec.splice(state.nsec.indexOf(p) + 1, 0, x); }
    else { const sib = nbKids(x.nb, x.parent), i = sib.indexOf(x); if (i < 1) return toast("Precisa haver uma " + nbLvName(nbDepth(x)).toLowerCase() + " acima para entrar nela"); if (nbDepth(x) + 1 + nbSubH(x) > 2) return toast("Limite: Seção › Divisória › Subdivisória"); x.parent = sib[i - 1].id; nbFoldTog(x.parent, false); }
    save(); render(); toast("Agora é " + nbLvName(nbDepth(x)).toLowerCase()); },
  nbSecDel: el => { const x = nbSecById(el.dataset.id); if (!x) return; const p = x.parent || "", pn = p ? (nbSecById(p) || {}).name : (nbBook(x.nb) || {}).name, now = Date.now(); snapshotUndo(`${nbLvName(nbDepth(x))} “${x.name}” excluída. Páginas e divisórias foram para “${pn}”`); let o = nbNextOrd(x.nb, p); nbPages(x.nb, x.id).forEach(n => { n.sec = p; n.ord = o++; n.updated = now; }); state.nsec.forEach(y => { if (y.parent === x.id) y.parent = p; }); state.nsec = state.nsec.filter(y => y !== x); tomb(x.id); NB.sec = p || ""; NB.editSec = null; save(); render(); },
  nbBook: el => { NB.sec = ""; NB.editSec = null; NB.nb = el.dataset.id; NB.graph = false; NB.tag = ""; NB.side = false; NB.pane = "list"; NB.sel = null; if (nbBook(NB.nb)) nbFoldTog(NB.nb, false); render(); },
  nbTreeFold: el => { nbFoldTog(el.dataset.id); nbSideRefresh(); },
  nbPgFold: el => { nbFoldTog(el.dataset.id); nbListRefresh(); },
  nbPgLv: el => nbPgLv(NB.sel, +el.dataset.d),
  nbPgMv: el => nbPgMv(NB.sel, +el.dataset.d),
  nbPgSub: () => { const n = nbGet(NB.sel); if (!n || n.trashed) return toast("Abra uma página primeiro"); if ((n.lvl || 0) >= 2) toast("Limite de 3 níveis: a nova página fica no mesmo nível"); nbNew("", { nb: n.nb, sec: n.sec || "", lvl: Math.min(2, (n.lvl || 0) + 1), after: n.id }); nbFoldTog(n.id, false); },
  nbV: el => nbVeCmd(el.dataset.v),
  nbEmoCat: el => { NB.emoCat = +el.dataset.v; const g = el.closest(".nb-emo-g"); if (!g) return; const big = g.classList.contains("big"), first = g.querySelector(".nb-emo-list button"), act = first ? first.dataset.act : "nbIcon", id = first && first.dataset.id; g.outerHTML = nbEmoGrid(act, id ? ` data-id="${id}"` : "", big); },
  nbLocMenu: el => { const n = nbGet(NB.sel); if (!n) return; const r = el.getBoundingClientRect(); NB.ctx = { id: n.id, nb: n.nb, sec: n.sec || "" };
    nbCtxOpen(`<div class="ctx-t" style="--pc:oklch(.6 .14 ${(nbBook(n.nb) || {}).hue || 190})">Colocar “${esc(nbTitle(n))}” em</div><div class="nbc-mv">${state.notebooks.map(k => `<button type="button" role="menuitem" class="${n.nb === k.id && !n.sec ? "on" : ""}" data-act="nbC" data-k="mv" data-v="${k.id}"><span class="nbc-i">${k.icon}</span>${esc(k.name)}</button>${nbTreeFlat(k.id).map(([x, d]) => `<button type="button" role="menuitem" class="sub${n.sec === x.id ? " on" : ""}" style="--ch:${x.hue};--d:${d}" data-act="nbC" data-k="mv" data-v="${k.id}" data-w="${x.id}">${esc(x.name)}</button>`).join("")}`).join("")}</div><hr><button type="button" role="menuitem" data-act="nbC" data-k="secadd" data-v="${n.sec || ""}" data-w="${n.nb}"><span class="nbc-i">🗂️</span>${n.sec && nbDepth(nbSecById(n.sec)) < 2 ? "Nova " + nbLvName(nbDepth(nbSecById(n.sec)) + 1).toLowerCase() + " aqui" : "Nova seção em " + esc((nbBook(n.nb) || {}).name || "")}</button>`, r.left, r.bottom + 4); },
  nbEdMode: el => { const v = el.dataset.v === "md" ? "md" : "ve"; if ((state.settings.nbEd || "ve") === v) return; state.settings.nbEd = v; save(); render(); toast(v === "md" ? "Editor Markdown (texto puro)" : "Editor visual, como no OneNote"); },
  nbHl: () => { NB.graph = NB.graph === "hl" ? false : "hl"; NB.side = false; NB.pane = "edit"; render(); },
  nbHlF: el => { NB.hlf = el.dataset.v; render(); },
  nbAutoTog: () => { state.settings.nbAuto = state.settings.nbAuto === false; save(); toast(state.settings.nbAuto ? "Menções a títulos de outras páginas viram links sozinhas" : "Ligação automática desligada"); if (state.settings.nbAuto) nbAutoRun(); render(); },
  nbLinkAll: el => { const t = nbGet(el.dataset.v); if (!t) return; let c = 0; nbUnlinked(t).forEach(m => { const re = new RegExp(nbReEsc(t.title.trim()), "i"); if (re.test(m.body)) { m.body = m.body.replace(re, x => "[[" + (x === t.title.trim() ? x : t.title.trim() + "|" + x) + "]]"); m.updated = Date.now(); c++; } }); save(); nbPaint(true); toast(c + " página" + (c === 1 ? "" : "s") + " ligada" + (c === 1 ? "" : "s")); },
  nbBookEdit: el => { NB.editBook = NB.editBook === el.dataset.id ? null : el.dataset.id; nbSideRefresh(); },
  nbBookAdd: () => { const b = { id: "nb_" + uid(), name: "Novo caderno", icon: NB_EMO[(state.notebooks.length * 3) % NB_EMO.length], hue: NB_COV[state.notebooks.length % NB_COV.length] }; state.notebooks.push(b); NB.editBook = b.id; save(); nbSideRefresh(); setTimeout(() => { const i = $(".nb-bedit input"); if (i) { i.focus(); i.select(); } }, 30); },
  nbBookDel: el => { const b = nbBook(el.dataset.id); if (!b) return; if (state.notebooks.length < 2) return toast("Mantenha pelo menos um caderno"); const to = state.notebooks.find(x => x.id !== b.id); snapshotUndo("Caderno “" + b.name + "” excluído. As notas foram para “" + to.name + "”"); state.notes.forEach(n => { if (n.nb === b.id) { n.nb = to.id; n.sec = ""; n.updated = Date.now(); } }); state.notebooks = state.notebooks.filter(x => x !== b); tomb(b.id); state.nsec.filter(x => x.nb === b.id).forEach(x => tomb(x.id)); state.nsec = state.nsec.filter(x => x.nb !== b.id); NB.editBook = null; if (NB.nb === b.id) NB.nb = "all"; save(); render(); },
  nbBookIcon: el => { const b = nbBook(el.dataset.id); if (b) { b.icon = el.dataset.v; save(); render(); } },
  nbBookHue: el => { const b = nbBook(el.dataset.id); if (b) { b.hue = +el.dataset.v; save(); render(); } },
  nbSel: el => { NB.sel = el.dataset.id; NB.pane = "edit"; NB.emo = false; render(); },
  nbGo: el => nbShow(el.dataset.id),
  nbMake: el => { const c = nbGet(NB.sel); nbNew("blank", Object.assign({ title: el.dataset.v }, c ? { nb: c.nb } : {})); },
  nbTag: el => { NB.tag = NB.tag === el.dataset.v ? "" : el.dataset.v; NB.graph = false; NB.pane = "list"; NB.side = false; if (ui.view !== "notas") location.hash = "notas"; else render(); },
  nbFav: () => { const n = nbGet(NB.sel); if (n) { n.fav = !n.fav; save(); render(); } },
  nbPin: () => { const n = nbGet(NB.sel); if (n) { n.pin = !n.pin; save(); render(); } },
  nbFocus: () => { NB.focus = !NB.focus; const e = $(".nb"); if (e) e.classList.toggle("focus", NB.focus); },
  nbMode: el => { NB.mode = el.dataset.v; const ed = $(".nb-ed"); if (ed) ed.dataset.mode = NB.mode; $$(".nb-seg:not(.nb-edm) button").forEach(b => b.classList.toggle("on", b.dataset.v === NB.mode)); nbPaint(true); },
  nbFmt: el => { nbPalClose(); nbFmt(el.dataset.v); },
  nbPal: el => { const p = $("#nbpal"); if (p && !p.hidden && p.dataset.k === el.dataset.v) return nbPalClose(); nbPalOpen(el, el.dataset.v); $("#nbpal").dataset.k = el.dataset.v; },
  nbColor: el => { nbColor(el.dataset.k, el.dataset.v); nbPalClose(); },
  nbPick: el => nbPick(+el.dataset.i),
  nbCopy: async el => { if (await copyText(NB.codes[+el.dataset.i] || "")) { el.textContent = "Copiado ✓"; setTimeout(() => { el.textContent = "Copiar"; }, 1200); } },
  nbIcon: el => { const n = nbGet(NB.sel); if (n) { n.icon = el.dataset.v; NB.emo = false; save(); render(); } },
  nbEmo: () => { NB.emo = !NB.emo; render(); },
  nbCover: el => { const n = nbGet(NB.sel); if (!n) return; if (el.dataset.v === "x") n.cover = null; else { const i = NB_COV.indexOf(n.cover); n.cover = i < 0 ? NB_COV[0] : i + 1 < NB_COV.length ? NB_COV[i + 1] : null; } save(); render(); },
  nbDel: () => { const n = nbGet(NB.sel); if (!n) return; n.trashed = Date.now(); NB.sel = null; save(); render(); toast("Nota movida para a lixeira", "Desfazer", () => { n.trashed = null; save(); render(); }); },
  nbRestore: () => { const n = nbGet(NB.sel); if (n) { n.trashed = null; NB.nb = "all"; save(); render(); toast("Nota restaurada"); } },
  nbPurgeOne: () => { const n = nbGet(NB.sel); if (!n) return; tomb(n.id); state.notes = state.notes.filter(x => x !== n); NB.sel = null; save(); render(); },
  nbEmpty: () => { const t = state.notes.filter(n => n.trashed); if (!t.length) return; snapshotUndo("Lixeira de notas esvaziada"); tomb(...t.map(n => n.id)); state.notes = state.notes.filter(n => !n.trashed); NB.sel = null; save(); render(); },
  nbGraph: () => { NB.graph = NB.graph === true ? false : true; NB.side = false; NB.pane = "edit"; render(); },
  nbExport: () => { const n = nbGet(NB.sel); if (n) saveFile(nbSlug(nbTitle(n)) + ".md", nbMdFile(n)); },
  nbExportAll: () => { const a = nbLive(); if (!a.length) return toast("Nenhuma nota para exportar"); saveFile("orbita-notas-" + dkey(Date.now()) + ".md", a.map(nbMdFile).join("\n\n<!-- ======== -->\n\n")); },
  nbImport: () => { const i = document.createElement("input"); i.type = "file"; i.multiple = true; i.accept = ".md,.markdown,.txt,text/plain,text/markdown"; i.onchange = async () => { let c = 0; for (const f of i.files) { try { nbImportText(f.name, await f.text()); c++; } catch {} } if (c) { save(); NB.nb = "all"; NB.sel = null; render(); toast(c + " nota(s) importada(s)"); } }; i.click(); },
  nbSide: () => { if (matchMedia("(min-width: 761px)").matches && state.settings.nbW1 === 0) { delete state.settings.nbW1; save(); return render(); } NB.side = !NB.side; const e = $(".nb"); if (e) e.classList.toggle("side-open", NB.side); },
  nbBack: () => { if (matchMedia("(min-width: 761px)").matches && state.settings.nbW2 === 0) { delete state.settings.nbW2; save(); return render(); } NB.pane = "list"; render(); },
  nbCalNav: el => { const d = new Date(NB.cal || Date.now()); d.setDate(1); d.setMonth(d.getMonth() + +el.dataset.v); NB.cal = +d; nbSideRefresh(); },
  nbDup: () => { const n = nbGet(NB.sel); if (!n) return; const now = Date.now(), c = Object.assign(JSON.parse(JSON.stringify(n)), { id: "nt_" + uid(), title: nbTitle(n) + " (cópia)", date: undefined, created: now, updated: now, pin: false }); state.notes.unshift(c); nbPlace(c, n.id, n.lvl || 0); save(); nbShow(c.id); },
  nbCopyNote: async () => { const n = nbGet(NB.sel); if (n && await copyText(n.body)) toast("Texto copiado"); },
  nbLink: el => { const m = nbGet(el.dataset.id), t = nbGet(el.dataset.v); if (!m || !t) return; const re = new RegExp(nbReEsc(t.title.trim()), "i"); if (!re.test(m.body)) return toast("Não consegui localizar o trecho exato"); m.body = m.body.replace(re, x => "[[" + x + "]]"); m.updated = Date.now(); save(); nbPaint(); toast("Link criado em “" + nbTitle(m) + "”"); },
  depDel: el => { const t = cur(); t.dep = (t.dep || []).filter(x => x !== el.dataset.id); save(); render(); renderDrawer(); },
  snooze: el => { const t = task(el.dataset.id); if (!t) return; const h = el.dataset.h; if (h === "tm") { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); t.snooze = +d; } else t.snooze = Date.now() + (+h) * 36e5; save(); openBell(); renderChrome(); toast("Aviso adiado"); },
  dailyToggle: el => { state.settings.daily = state.settings.daily === false; save(); openSettings(); },
  quietToggle: el => { state.settings.quiet.on = !state.settings.quiet.on; save(); openSettings(); },
  repPdf: () => { saveFile("relatorio-" + dkey(Date.now()) + ".pdf", pdfDoc(reportItems())); },
  repCsv: () => saveFile("relatorio-" + dkey(Date.now()) + ".csv", reportCsv()),
  stab: el => stabShow(el.dataset.v),
  iconSet: el => { state.settings.appIcon = el.dataset.id; save(); applyIcon(); const g = $("#ic-grid"); if (g) g.innerHTML = iconGrid(); haptic && haptic(); },
  slaToggle: el => { const b = bcfg(el.dataset.id); if (!b.sla) b.sla = JSON.parse(JSON.stringify(state.settings.sla)); b.sla.on = !b.sla.on; save(); el.classList.toggle("on", b.sla.on); el.textContent = b.sla.on ? "Ligado" : "Desligado"; },
  tiposOpen: el => openTipos(el && el.dataset && el.dataset.id || null),
  tiposClose: () => tiposClose(),
  tipoSel: el => { ui.tipoNewForm = false; ui.tipoSel = el.dataset.id; openTipos(); const t = $(".tipos-main"); if (t && innerWidth < 721) t.scrollIntoView({ block: "start", behavior: "smooth" }); },
  tipoNewCancel: () => { ui.tipoNewForm = false; openTipos(); },
  tipoCreate: () => { const name = ($("#tn_name").value || "").trim(); if (!name) { toast("Dê um nome ao tipo"); $("#tn_name").focus(); return; } if (state.templates.some(x => norm(x.name) === norm(name))) return toast("Já existe um tipo com esse nome");
    const base = state.templates.find(x => x.id === $("#tn_base").value), tp = base ? Object.assign(JSON.parse(JSON.stringify(base)), { id: uid(), name }) : { id: uid(), name, items: [], fields: [] }; if (base) { tp.fields = tpList(base); tp.model = tpModel(base).id; }
    state.templates.push(tp); ui.tipoSel = tp.id; ui.tipoNewForm = false; save(); if (ui.tiposAuto && ui.tiposFrom && task(ui.tiposFrom)) { applyTpl(task(ui.tiposFrom), tp); ui.tiposAuto = false; } openTipos(); toast(`Tipo “${name}” criado`); },
  tipoTab: el => { ui.tipoTab = el.dataset.v; openTipos(); },
  tfNone: el => { const tp = tpOf(el); if (!tp) return; const before = tp.fields ? tp.fields.slice() : undefined; tp.fields = []; tp.model = tpModel(tp).id; save(); openTipos(); toast("Todos os campos tirados deste tipo. Escolha os que ele usa", "Desfazer", () => { if (before) tp.fields = before; else delete tp.fields; save(); openTipos(); }); },
  tfAll: el => { const tp = tpOf(el); if (!tp) return; tp.fields = tpModel(tp).fields.map(f => f.id); tp.model = tpModel(tp).id; save(); openTipos(); },
  tfOnB: el => { const tp = tpOf(el); if (!tp) return; const l = tpList(tp); if (!l.includes(el.dataset.v)) l.push(el.dataset.v); tp.fields = l; tp.model = tpModel(tp).id; save(); openTipos(); },
  tfMove: el => { const tp = tpOf(el); if (!tp) return; const l = tpList(tp), k = +el.dataset.i, j = k + (+el.dataset.d); if (j < 0 || j >= l.length) return; [l[k], l[j]] = [l[j], l[k]]; tp.fields = l; tp.model = tpModel(tp).id; save(); openTipos(); },
  tiBulk: el => { const tp = tpOf(el), ta = $("#tibulk"); if (!tp || !ta) return; const add = ta.value.split("\n").map(x => x.replace(/^\s*([-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean); if (!add.length) return ta.focus(); tp.items.push(...add); save(); openTipos(); toast(`${add.length} passo${add.length > 1 ? "s" : ""} adicionado${add.length > 1 ? "s" : ""}`); },
  tfOff: el => { const tp = tpOf(el); if (!tp) return; tp.fields = tpList(tp).filter(id => id !== el.dataset.v); tp.model = tpModel(tp).id; save(); openTipos(); },
  tfNew: el => { const tp = tpOf(el), m = tmOf(el); if (!tp || !m) return; const nm = ($("#tfnn").value || "").trim(); if (!nm) { toast("Escreva o nome do campo"); $("#tfnn").focus(); return; } let f = m.fields.find(x => norm(x.name) === norm(nm)); if (!f) { f = { id: "i_" + uid(), name: nm, type: $("#tfnt").value || "text", pin: false }; if (f.type === "select") f.opts = ["Opção 1", "Opção 2"]; m.fields.push(f); } const l = tpList(tp); if (!l.includes(f.id)) l.push(f.id); tp.fields = l; tp.model = m.id; save(); openTipos(); const i = $("#tfnn"); if (i) i.focus(); },
  tiAdd: el => { const tp = tpOf(el), i = $("#tia"); if (!tp || !i) return; const v = i.value.trim(); if (!v) return i.focus(); tp.items.push(v); save(); openTipos(); const n = $("#tia"); if (n) n.focus(); },
  tiDel: el => { const tp = tpOf(el); if (!tp) return; tp.items.splice(+el.dataset.i, 1); save(); openTipos(); },
  tiMove: el => { const tp = tpOf(el); if (!tp) return; const k = +el.dataset.i, j = k + (+el.dataset.d); if (j < 0 || j >= tp.items.length) return; [tp.items[k], tp.items[j]] = [tp.items[j], tp.items[k]]; save(); openTipos(); },
  tipoNew: () => { ui.tipoNewForm = true; ui.tipoBase = ui.tipoSel || ""; openTipos(); },
  tipoNewOld: () => { ui.tipoWiz = { step: 1, name: "", items: "", reply: "", rn: "", rt: "Olá, {nome}!\n\nO chamado {chamado} ({titulo}) foi concluído.\nSe precisar de algo mais ou o problema voltar, é só responder este chamado.\n\n{assinatura}" }; openTipos(); const i = $("#tw_name"); if (i) i.focus(); },
  twCancel: () => { ui.tipoWiz = null; openTipos(); },
  twBack: () => { twRead(); ui.tipoWiz.step--; openTipos(); },
  twNext: () => { const w = ui.tipoWiz; if (!w) return; twRead();
    if (w.step === 1) { if (!w.name.trim()) return toast("Dê um nome ao tipo de tarefa"); if (state.templates.some(x => norm(x.name) === norm(w.name))) return toast("Já existe um tipo com esse nome"); w.step = 2; openTipos(); const i = $("#tw_items"); if (i) i.focus(); return; }
    if (w.step === 2) { if (!w.items.split("\n").some(x => x.trim())) return toast("Coloque pelo menos um item no checklist"); w.step = 3; openTipos(); return; }
    let rid = w.reply === "__new" || !state.replies.length ? "" : w.reply;
    if (w.reply === "__new" || !state.replies.length) { if (w.rn.trim() || w.rt.trim()) { if (!w.rn.trim()) return toast("Dê um nome à mensagem"); const r = { id: uid(), name: w.rn.trim(), text: w.rt }; state.replies.push(r); rid = r.id; } }
    const tp = { id: uid(), name: w.name.trim(), items: w.items.split("\n").map(x => x.trim()).filter(Boolean), reply: rid }; state.templates.push(tp); ui.tipoWiz = null; save(); const from = ui.tiposFrom, auto = ui.tiposAuto; if (from && auto && task(from)) { tiposClose(); applyTpl(task(from), tp); return; } openTipos(); toast(`Tipo “${tp.name}” criado`); },
  tipoDel: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; snapshotUndo("Tipo de tarefa apagado"); tomb(tp.id); state.templates = state.templates.filter(x => x.id !== tp.id); state.tasks.forEach(t => { if (t.tplId === tp.id) { delete t.tplId; delete t.tplBase; } }); save(); openTipos(); },
  rpAdd2: () => { const r = { id: uid(), name: "Nova mensagem", text: "Olá, {nome}!\n\n\n\n{assinatura}" }; state.replies.push(r); save(); openTipos(); setTimeout(() => { const e = $("#rp_" + r.id); if (e) { e.scrollIntoView({ block: "center" }); e.focus(); e.select(); } }, 50); },
  rpDel2: el => { snapshotUndo("Mensagem apagada"); tomb(el.dataset.id); state.replies = state.replies.filter(x => x.id !== el.dataset.id); state.templates.forEach(tp => { if (tp.reply === el.dataset.id) tp.reply = ""; }); save(); openTipos(); },
  tipoMsg: async el => { const t = task(el.dataset.id), tp = t && state.templates.find(x => x.id === t.tplId), r = tp && state.replies.find(x => x.id === tp.reply); if (!r) return toast("Este tipo não tem mensagem de finalização"); toast(await copyText(repFill(r.text, t)) ? `“${r.name}” copiada. Cole no chamado` : "Não consegui copiar"); },
  rpAdd: () => { const r = { id: uid(), name: "Nova resposta", text: "Olá, {nome}!\n\n\n\n{assinatura}" }; state.replies.push(r); save(); openSettings(); setTimeout(() => { const e = $("#rp_" + r.id); if (e) { e.scrollIntoView({ block: "center" }); e.focus(); e.select(); } }, 60); },
  rpDel: el => { snapshotUndo("Resposta apagada"); tomb(el.dataset.id); state.replies = state.replies.filter(x => x.id !== el.dataset.id); save(); openSettings(); },
  impOpen: el => { if (el && el.dataset && el.dataset.id && el.dataset.id !== ui.board) { setBoard(el.dataset.id); render(); } openImport(); },
  impRun: () => { const o = impParse($("#imp_txt").value); if (!o.length) return toast("Não encontrei chamados no texto"); snapshotUndo(o.length + " chamado(s) importado(s)"); const c = cols()[0].id; o.forEach(x => { const t = addTask(c, { title: x.title, ticket: x.ticket, priority: x.priority, due: x.due || "", tags: x.tags || [] }); if (x.user) { t.info = t.info || {}; t.info.usuario = x.user; } }); save(); closeLayer(); render(); },
  tplNew: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; const t = addTask(cols()[0].id, { title: tp.name.replace(/^Exemplo:\s*/i, "") }); applyTpl(t, tp); closeLayer(); render(); openTask(t.id); },
  trRestore: el => { const e = (state.trash || []).find(x => x.id === el.dataset.id); if (!e) return; const t = JSON.parse(JSON.stringify(e.task)); t.id = uid(); if (!col(t.col)) { const c = (state.columns.find(c => c.name === e.colName && c.board === ui.board) || cols()[0]); t.col = c.id; } t.archived = false; state.tasks.push(t); tomb(e.id); state.trash = state.trash.filter(x => x.id !== e.id); save(); render(); toast("Tarefa restaurada em “" + col(t.col).name + "”", "Abrir", () => openTask(t.id)); safeBox(); },
  trDel: el => { const e = (state.trash || []).find(x => x.id === el.dataset.id); if (!e) return; tomb(e.id); state.trash = state.trash.filter(x => x.id !== e.id); save(); gcAnexos(); safeBox(); },
  trEmpty: el => { if (ui.armed !== "trE") { ui.armed = "trE"; el.textContent = "Clique de novo: apagar de vez"; return; } ui.armed = null; tomb(...state.trash.map(e => e.id)); state.trash = []; save(); gcAnexos(); safeBox(); toast("Lixeira esvaziada"); },
  bakNow: async () => { await bakSnap(true); safeBox(); toast("Backup feito"); },
  bakRestore: async el => { const b = await kvGet(el.dataset.k); if (!b) return; if (ui.armed !== "bak" + el.dataset.k) { ui.armed = "bak" + el.dataset.k; el.textContent = "Clique de novo para restaurar"; return; } ui.armed = null; await bakSnap(true); const raw = JSON.parse(b.json); if (!Array.isArray(raw.notes)) { raw.notes = state.notes; raw.notebooks = state.notebooks; } const d = normalize(raw); snapshotUndo("Backup de " + fdt(b.ts) + " restaurado"); state = d; overwriteNext = true; save(); closeLayer(); refresh(); },
  palRun: el => palRun(+el.dataset.v),
  lock: () => { if (!lkOn()) { toast("Defina uma senha ou padrão para poder bloquear o app"); openSettings(); setTimeout(() => { const e = $("#sec-lock"); if (e) e.scrollIntoView({ block: "start" }); }, 60); return; } lkLock(true); },
  lkSetup: el => lkFlow(el.dataset.v),
  bioToggle: async el => { if (bioId()) { try { localStorage.removeItem("orbita_bio"); } catch {} toast("Biometria desligada"); return openSettings(); } try { await bioEnroll(); toast("Biometria ligada. Na próxima vez o app pede a digital ou o rosto"); } catch (e) { toast(e && e.name === "NotAllowedError" ? "Cancelado ou sem biometria cadastrada no aparelho" : "Este aparelho/navegador não permite biometria aqui"); } openSettings(); },
  lkAuto: el => { if (!state.settings.lock) return; state.settings.lock.auto = el.dataset.v; save(); const sec = $("#sec-lock"); if (sec) sec.innerHTML = `<h3>🔒 Bloqueio do app</h3>${lkSection()}`; },
  skinHide: el => { const v = el.dataset.v, d = SKIN_DEF[v]; if (!d) return; const h = new Set(state.settings.hiddenSkins || []); h.add(v); state.settings.hiddenSkins = [...h]; const was = state.settings.skin === v; if (was) state.settings.skin = ""; save(); if (was) { applySettings(); render(); } const g = $("#skin-grid"); if (g) g.innerHTML = skinGrid(); toast(`Tema “${d.n}” apagado${was ? ". Voltei para o Padrão" : ""}`, "Desfazer", () => { state.settings.hiddenSkins = (state.settings.hiddenSkins || []).filter(x => x !== v); if (was) state.settings.skin = v; save(); applySettings(); render(); const g2 = $("#skin-grid"); if (g2) g2.innerHTML = skinGrid(); }); },
  skinShow: el => { state.settings.hiddenSkins = (state.settings.hiddenSkins || []).filter(x => x !== el.dataset.v); save(); const g = $("#skin-grid"); if (g) g.innerHTML = skinGrid(); },
  skinShowAll: () => { state.settings.hiddenSkins = []; save(); const g = $("#skin-grid"); if (g) g.innerHTML = skinGrid(); },
  doneFold: () => { ui.doneOpen = null; render(); },
  tabOrderReset: () => { delete state.settings.tabOrder; save(); tabOrderApply(); renderChrome(); openSettings(); toast("Abas de volta à ordem original"); },
  skTab: el => { skTab = el.dataset.v; skTab0 = false; const g = $("#skin-grid"); if (g) g.innerHTML = skinGrid(); },
  skinSet: el => { const v = el.dataset.v; state.settings.skin = v; save(); applySettings(); render(); const g = $("#skin-grid"); if (g) g.innerHTML = skinGrid(); },
  setOpt: el => { const k = el.dataset.k, v = el.dataset.v; state.settings[k] = k === "accent" || k === "depth" ? +v : v; save(); applySettings(); if (k === "doneMini") { ui.doneOpen = null; render(); } openSettings(); },
  askNotif: async () => { try { const r = await Notification.requestPermission(); toast(r === "granted" ? "Avisos do navegador ativados" : "O navegador bloqueou os avisos aqui. As pendências continuam no sino"); } catch { toast("O navegador bloqueou os avisos aqui. As pendências continuam no sino"); } openSettings(); },
  tagsEdit: () => { const f = ui.drawer; ui.stab = "Tipos e tags"; closeLayer(); openSettings(); setTimeout(() => { const i = $(".modal .m-body section [data-in=tagName]"); if (i) i.scrollIntoView({ block: "center" }); }, 80); },
  tagAdd: () => { const g = { id: uid(), name: "Nova tag", hue: HUES[state.tags.length % HUES.length] }; state.tags.push(g); save(); render(); openSettings(); const i = $("#tg_" + g.id); if (i) { i.focus(); i.select(); } },
  storePersist: async () => { let ok = false; try { ok = await navigator.storage.persist(); } catch {} toast(ok ? "Pronto: o navegador não vai apagar os dados sozinho" : "O navegador não liberou agora. Instalar o app (Adicionar à tela inicial) costuma liberar"); storeBox(); },
  gistEncOn: async () => { const p = ($("#gist_p1") || {}).value || "", p2 = ($("#gist_p2") || {}).value || ""; if (p.length < 8) return toast("Use uma senha com pelo menos 8 caracteres"); if (p !== p2) return toast("As duas senhas não são iguais"); try { await cryEnable(p); toast("Criptografia ligada. Guarde a senha: sem ela ninguém abre os dados, nem você"); } catch { toast("Não consegui ligar a criptografia neste navegador"); } openSettings(); },
  gistEncOff: async () => { if (ui.armed !== "encoff") { ui.armed = "encoff"; openSettings(); return; } ui.armed = null; GIST.cfg.key = null; GIST.cfg.salt = null; GIST.cfg.encReq = false; gistCfgSave(GIST.cfg); try { await gistSync("up"); } catch {} toast("Criptografia desligada. O Gist volta a guardar o texto aberto"); openSettings(); },
  gistUnlock: async () => { const p = ($("#gist_pu") || {}).value || ""; if (!p) return toast("Digite a senha"); try { await cryUnlock(p); GIST.cfg.encReq = false; gistCfgSave(GIST.cfg); await gistSync(); setSync("cloud"); toast("Senha certa. Dados sincronizados"); refresh(); } catch (e) { toast(e && e.message === "senha" ? "Senha errada" : "Não consegui abrir os dados"); } openSettings(); },
  stSet: el => { const t = task(el.dataset.id); if (!t) return; const v = el.dataset.v || ""; if (t.status === v) return; const snap = { status: t.status, col: t.col, due: t.due, pauseAt: t.pauseAt, stAt: t.stAt, doneAt: t.doneAt }, c0 = t.col; stApply(t, v); t.updated = Date.now(); const x = stOf(t), moved = t.col !== c0; nbCtxClose(); stRefresh(); toast((x ? "Status: " + x.name : "Status removido") + (moved ? " · cartão movido para " + (col(t.col) || {}).name : "") + (x && x.pause && t.pauseAt ? " · prazo pausado" : ""), "Desfazer", () => { Object.assign(t, snap); if (!snap.pauseAt) delete t.pauseAt; stRefresh(); }); haptic(8); },
  colMore: el => { ui.colShow = ui.colShow || {}; ui.colShow[el.dataset.id] = colLim(el.dataset.id) + COL_STEP; render(); },
  tkpCreate: () => tkpCreate(),
  drScope: el => { ui.drAll = !!el.dataset.v; dayReportOpen(); },
  drCopy: async () => { const ok = await copyText(($("#dr_txt") || {}).value || ""); toast(ok ? "Relatório copiado. É só colar no e-mail ou no chat" : "Não consegui copiar"); },
  drMail: () => { const b = ($("#dr_txt") || {}).value || ""; location.href = "mailto:?subject=" + encodeURIComponent("Relatório do dia - " + new Date().toLocaleDateString("pt-BR")) + "&body=" + encodeURIComponent(b.slice(0, 1800)); },
  goManual: () => { location.hash = "manual"; },
  tkPaste: () => tkPasteOpen(""),
  dayReport: () => dayReportOpen(),
  stCol: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (!x) return; x.col = el.value; save(); },
  stLim: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (!x) return; x.lim = Math.max(0, +el.value || 0); save(); render(); },
  stPause: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (!x) return; x.pause = el.checked; save(); },
  stLinkTog: () => { state.settings.stLink = state.settings.stLink === false; stRefresh(); toast(state.settings.stLink !== false ? "Status e colunas ligados" : "Status e colunas independentes"); },
  stQuick: el => { const t = task(el.dataset.id); if (!t) return; const r = el.getBoundingClientRect(); nbCtxOpen(`<div class="ctx-t">Status</div>${(state.statuses || []).map(x => `<button type="button" role="menuitem" class="${t.status === x.id ? "on" : ""}" data-act="stSet" data-id="${t.id}" data-v="${x.id}"><span class="nbc-i"><span class="st-dot" style="--h:${x.hue}"></span></span>${esc(x.name)}</button>`).join("")}${t.status ? `<hr><button type="button" role="menuitem" data-act="stSet" data-id="${t.id}" data-v=""><span class="nbc-i">✕</span>Tirar o status</button>` : ""}`, r.left, r.bottom + 4); },
  stEdTog: () => { ui.stEd = !ui.stEd; renderDrawer(); },
  stHue: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (x) { x.hue = +el.dataset.v; stRefresh(); } },
  stMove: el => { const a = state.statuses, i = a.findIndex(y => y.id === el.dataset.id), j = i + +el.dataset.d; if (i < 0 || j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; stRefresh(); },
  stDel: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (!x) return; const n = state.tasks.filter(t => t.status === x.id).length; snapshotUndo(`Status “${x.name}” apagado` + (n ? ` (${n} tarefa${n > 1 ? "s" : ""} ficaram sem status)` : "")); state.statuses = state.statuses.filter(y => y !== x); state.tasks.forEach(t => { if (t.status === x.id) t.status = ""; }); stRefresh(); },
  stAdd: () => { const i = $("#st_new"), nm = (i && i.value.trim()) || "Novo status"; state.statuses.push({ id: "st_" + uid(), name: nm, hue: HUES[state.statuses.length % HUES.length] }); stRefresh(); setTimeout(() => { const n = $("#st_new"); if (n) n.focus(); }, 30); },
  stDefaults: () => { state.statuses = DEF_STATUS(); stRefresh(); },
  tagHue: el => { tag(el.dataset.id).hue = +el.dataset.v; save(); render(); openSettings(); },
  tagDel: el => { const id = el.dataset.id; snapshotUndo("Tag apagada"); tomb(id); state.tags = state.tags.filter(g => g.id !== id); state.tasks.forEach(t => t.tags = t.tags.filter(x => x !== id)); ui.f.tags.delete(id); save(); render(); openSettings(); },
  infoAdd: () => { const t = cur(); if (!t) return; const ty = ($("#nf_type") || {}).value || "text", f = { id: "i_" + uid(), name: "Novo campo", type: ty, pin: false }; if (ty === "select") f.opts = ["Opção 1", "Opção 2"]; modelOf(t).fields.push(f); { const tp = t.tplId && state.templates.find(x => x.id === t.tplId); if (tp && Array.isArray(tp.fields) && tpModel(tp).id === modelOf(t).id) tp.fields.push(f.id); } save(); renderDrawer(); const i = $(`.info-row[data-k="${f.id}"] .lbl-inp`); if (i) { i.scrollIntoView({ block: "center" }); i.focus(); i.select(); } },
  infoPin: el => { const f = modelOf(cur()).fields.find(x => x.id === el.dataset.v); if (!f) return; f.pin = !f.pin; save(); render(); renderDrawer(); },
  starSet: el => { const t = cur(), k = el.dataset.f, n = +el.dataset.v; t.info = t.info || {}; t.info[k] = +t.info[k] === n ? 0 : n; save(); render(); renderDrawer(); },
  modelPanel: () => { ui.modelPanel = !ui.modelPanel; renderDrawer(); if (ui.modelPanel) { const i = $("#m_name"); if (i) i.focus(); } },
  modelAdd: () => { const m = { id: "m_" + uid(), name: "Novo modelo", diary: false, fields: [] }; state.models.push(m); cur().model = m.id; ui.modelPanel = true; save(); render(); renderDrawer(); const i = $("#m_name"); if (i) { i.focus(); i.select(); } },
  modelDup: () => { const m = modelOf(cur()), c = JSON.parse(JSON.stringify(m)); c.id = "m_" + uid(); c.name = m.name + " (cópia)"; state.models.push(c); cur().model = c.id; ui.modelPanel = true; save(); render(); renderDrawer(); const i = $("#m_name"); if (i) { i.focus(); i.select(); } },
  modelDel: () => { if (state.models.length < 2) return; const m = modelOf(cur()); snapshotUndo("Modelo apagado"); tomb(m.id); state.models = state.models.filter(x => x.id !== m.id); state.tasks.forEach(t => { if (t.model === m.id) delete t.model; }); state.boards.forEach(b => { if (b.model === m.id) delete b.model; }); ui.modelPanel = false; save(); render(); renderDrawer(); },
  dAdd: () => { const t = cur(); if (!t) return; t.diary = t.diary || []; const last = t.diary[t.diary.length - 1], e = { id: uid(), date: dkey(Date.now()), theme: ui.dTheme || (last && last.theme) || "Geral", html: "", at: Date.now() }; t.diary.push(e); save(); render(); renderDrawer(); const ed = $("#de_" + e.id); if (ed) { ed.scrollIntoView({ block: "center" }); ed.focus(); } },
  dDel: el => { const t = cur(); snapshotUndo("Anotação apagada"); tomb(el.dataset.e); t.diary = t.diary.filter(e => e.id !== el.dataset.e); save(); render(); renderDrawer(); },
  dFilter: el => { ui.dTheme = el.dataset.v || ""; renderDrawer(); },
  bfHide: el => { const m = modelOf(cur()), k = el.dataset.v; snapshotUndo("Campo ocultado no modelo “" + m.name + "”. Restaure no fim da gaveta"); m.hide = [...new Set([...(m.hide || []), k])]; save(); renderDrawer(); },
  bfShow: el => { const m = modelOf(cur()); m.hide = (m.hide || []).filter(k => k !== el.dataset.v); save(); renderDrawer(); },
  infoDel: el => { const t = cur(), id = el.dataset.v, tp = t && t.tplId && state.templates.find(x => x.id === t.tplId);
    if (tp) { const before = tp.fields ? tp.fields.slice() : undefined; tp.fields = tpList(tp).filter(x => x !== id); tp.model = tpModel(tp).id; ui.allFields = false; save(); renderDrawer(); const f = tpModel(tp).fields.find(x => x.id === id); return toast(`“${f ? f.name : "Campo"}” não aparece mais em ${tp.name.replace(/^Exemplo:\s*/i, "")}`, "Desfazer", () => { if (before) tp.fields = before; else delete tp.fields; save(); renderDrawer(); }); }
    const m = modelOf(t); if (!confirm("Apagar este campo de todas as tarefas?")) return; snapshotUndo("Campo apagado"); m.fields = m.fields.filter(f => f.id !== id); if (!state.models.some(x => x.fields.some(f => f.id === id))) state.tasks.forEach(k => { if (k.info) delete k.info[id]; }); save(); render(); renderDrawer(); },
  orbReplay: () => { if (!fxOn()) return toast("As animações estão desligadas (efeito 3D ou movimento reduzido)."); ui.orbReplay = true; ui.enter = true; renderView(); },
  orbSkip: () => orbSkip(),
  ckTap: el => {
    const t = task(el.dataset.id), c = t && t.check.find(x => x.id === el.dataset.ck); if (!c) return; c.d = !c.d; save();
    if (ui.drawer) { render(); renderDrawer(); return; }
    const card = el.closest(".card"), strip = el.closest(".ckl"); if (!card) return;
    el.classList.toggle("d", c.d); el.title = c.d ? "Desmarcar" : "Marcar como feito"; $("b", el).innerHTML = c.d ? ic("tick") : ""; $("em", el).textContent = c.d ? "feito" : "falta";
    el.classList.remove("hit"); void el.offsetWidth; el.classList.add("hit");
    const i = [...strip.querySelectorAll(".ckl-i")].indexOf(el), dot = strip.querySelectorAll(".ckl-dots i")[i]; if (dot) dot.classList.toggle("d", c.d);
    const n = t.check.filter(x => x.d).length, tot = t.check.length, bar = $(".bar i", card); if (bar) bar.style.width = n / tot * 100 + "%";
    const pct = $(".pct", card); if (pct) { pct.lastChild.textContent = `${n}/${tot} · ${Math.round(n / tot * 100)}%`; pct.classList.toggle("all", n === tot); pct.title = `Checklist: ${n} de ${tot} itens`; }
    strip._hold = Date.now() + 3000;
  },
  bdReplay: () => { if (!fxOn()) return toast("As animações estão desligadas (efeito 3D ou movimento reduzido)."); closeLayer(); ui.bdReplay = true; ui.enter = true; if (ui.view !== "quadro") location.hash = "#quadro"; else renderView(); },
  fieldAdd: () => { const f = { id: uid(), name: "Novo campo", type: "text" }; state.fields.push(f); save(); openSettings(); const i = $("#fd_" + f.id); if (i) { i.focus(); i.select(); } },
  fieldDel: el => { snapshotUndo("Campo apagado"); tomb(el.dataset.id); state.fields = state.fields.filter(f => f.id !== el.dataset.id); save(); openSettings(); },
  exportJson: () => exportar(),
  manJump: el => { const q = $("#man_q"); if (q && q.value) { q.value = ""; ins.manQ(q); } const t = $("#m-" + el.dataset.v); if (!t) return; if (ui.manTab && ui.manTab !== "all" && t.dataset.grp !== ui.manTab) { ui.manTab = t.dataset.grp; manTabApply(true); } t.classList.add("in"); t.scrollIntoView({ behavior: state.settings.calm || calm.matches ? "auto" : "smooth", block: "start" }); },
  manLetter: el => { const t = $(`.man-gl[data-l="${el.dataset.v}"]`); if (!t) return; t.scrollIntoView({ behavior: state.settings.calm || calm.matches ? "auto" : "smooth", block: "center" }); t.classList.add("flash"); setTimeout(() => t.classList.remove("flash"), 1400); },
  manDo: el => { const v = el.dataset.v; if (v.startsWith("view:")) location.hash = v.slice(5); else if (v === "settings") openSettings(); else if (v === "help") openHelp(); else if (v === "palette") openPalette(); else if (v === "newTask") acts.newTask(); else if (v === "calm") acts.calm(); else if (v === "boards") { scrollTo(0, 0); $("#board-menu").open = true; } },
  scene: () => { state.settings.scene = !state.settings.scene; save(); applySettings(); renderChrome(); toast(state.settings.scene ? "Modo cena ligado: colunas recolhidas" : "Modo cena desligado"); },
  calm: () => { state.settings.calm = !state.settings.calm; save(); applySettings(); renderChrome(); if (ui.overlay === "set") openSettings(); toast(state.settings.calm ? "Modo calmo ligado: sem animações e sem sons" : "Modo calmo desligado"); if (ui.view === "quadro" || ui.view === "orbita") renderView(); },
  qaOpen: el => { const f = el.closest(".quick"); f.classList.add("open"); const i = $("input", f); i.focus(); },
  qaClose: el => { const f = el.closest(".quick"); $("input", f).value = ""; f.classList.remove("open"); },
  gistConnect: () => gistConnect(), gistNow: () => gistNow(), gistUp: () => gistNow("up"), gistDown: () => { if (confirm("Isto troca os dados deste aparelho pelos do GitHub. Continuar?")) gistNow("down"); }, gistOff: () => gistOff(),
  fileCreate: () => ativarArquivo(), fileOpen: () => abrirArquivo(), fileReconnect: () => reconectarArquivo(), fileSave: () => gravarArquivo(), fileDisconnect: () => desconectarArquivo(),
  importJson: () => $("#file-in").click(),
  csv: () => saveFile("tarefas-" + dkey(Date.now()) + ".csv", csvText()),
  copyRep: async () => { try { await navigator.clipboard.writeText(reportText()); toast("Resumo copiado"); } catch { toast("Não foi possível copiar aqui"); } },
  clearDemo: () => { snapshotUndo("Exemplos removidos"); tomb(...state.tasks.filter(t => t.demo).map(t => t.id)); state.tasks = state.tasks.filter(t => !t.demo); if (state.timer && !task(state.timer.id)) state.timer = null; save(); render(); openSettings(); },
  reset: el => { if (ui.armed !== "reset") { ui.armed = "reset"; el.textContent = "Clique de novo para apagar tudo"; return; } ui.armed = null; snapshotUndo("Quadro reiniciado"); state = defaultState(); overwriteNext = true; save(); closeLayer(); refresh(); }
};
document.addEventListener("click", e => {
  if (suppressClick) { suppressClick = false; return; }
  const inCtx = e.target.closest("#ctx"); if (!inCtx) closeCtx();
  if (e.target.closest("#d_outlook")) { const t = cur(); if (t && !t.block) { t.block = blockOf(t); save(); setTimeout(() => { render(); renderDrawer(); }, 50); } return; }
  const el = e.target.closest("[data-act]");
  if (el) { if (el.tagName === "TR" || !el.disabled) { e.preventDefault(); const a = el.dataset.act; acts[a](el, e); if (inCtx && a !== "cxTag") closeCtx(); } return; }
  const card = e.target.closest(".card");
  if (card && card.classList.contains("mini") && !e.target.closest("input,label,button,a")) { ui.doneOpen = card.dataset.id; render(); const n = $(`.card[data-id="${card.dataset.id}"]`); if (n) n.focus({ preventScroll: true }); return; }
  if (card && !e.target.closest("input,label,button,a")) return openTask(card.dataset.id);
  $$("details.menu[open]").forEach(d => { if (!d.contains(e.target)) d.open = false; });
});
/* entradas */
const csSync = () => { const v = +state.settings.cardSize || 100; $$(".cs-v").forEach(b => b.textContent = v + "%"); const i = $("[data-in=cardSize]"); if (i) i.value = v; const b = $("#cs_v"); if (b) b.textContent = v + "%"; };
const ins = {
  tmName: el => { const m = tmOf(el); if (!m) return; m.name = el.value.trim() || "Modelo"; clearTimeout(ins.tmT); ins.tmT = setTimeout(() => { save(); $$("select[data-in=tplModel] option[value='" + m.id + "']").forEach(o => o.textContent = m.name); }, 250); },
  tfName: el => { const m = tmOf(el), f = m && m.fields.find(x => x.id === el.dataset.v); if (!f) return; f.name = el.value.trim() || "Campo"; clearTimeout(ins.tfT); ins.tfT = setTimeout(save, 300); },
  cardSize: el => { const v = Math.max(70, Math.min(160, +el.value || 100)); state.settings.cardSize = v; document.documentElement.style.setProperty("--cs", (v / 100).toFixed(2)); const b = $("#cs_v"); if (b) b.textContent = v + "%"; $$(".cs-v").forEach(x => x.textContent = v + "%"); clearTimeout(ins.csT); ins.csT = setTimeout(save, 300); },
  tagPopQ: () => tagPopFill(),
  manQ: el => { const q = norm(el.value.trim()), man = $(".man"); if (!man) return; let n = 0; $$(".man-sec", man).forEach(s => { const hit = !q || norm(s.textContent).includes(q); s.hidden = !hit; if (hit) { n++; s.classList.add("in"); } }); $$(".man-toc a[data-sec]", man).forEach(a => { const s = $("#m-" + a.dataset.sec, man); a.hidden = !!s && s.hidden; }); $(".man-empty", man).hidden = n > 0; $(".man-hero", man).hidden = !!q; man.classList.toggle("man-searching", !!q); manTabApply(false); },
  infoName: el => { el.value = el.value.replace(/\n/g, " "); fitName(el); el.title = (el.value || "Campo") + " (toque para renomear)"; const f = modelOf(cur()).fields.find(x => x.id === el.dataset.v); if (f) { f.name = el.value.trim() || "Campo"; save(); } },
  nbQ: el => { NB.q = el.value; const l = $("#nb-items"); if (l) l.innerHTML = nbItems(); },
  nbTitle: el => { const n = nbGet(el.dataset.id); if (!n) return; n.title = el.value; n.updated = Date.now(); nbSoon(); },
  nbSty: el => { const v = el.value; nbVeCmd(v === "blockquote" ? "quote" : v); },
  nbSecName: el => { const x = state.nsec.find(y => y.id === el.dataset.id); if (!x) return; x.name = el.value.trim() || "Seção"; save(); $$(`[data-secl="${x.id}"]`).forEach(e => e.textContent = x.name); },
  nbBookName: el => { const b = nbBook(el.dataset.id); if (b) { b.name = el.value.trim() || "Caderno"; save(); } },
  mName: el => { const m = modelOf(cur()); m.name = el.value.trim() || "Modelo"; save(); const o = $("#d_model option:checked"); if (o) o.textContent = m.name; },
  tRich: el => { const t = cur(); if (!t) return; t.info = t.info || {}; const h = cleanHTML(el.innerHTML); t.info[el.dataset.v] = plain(h) ? h : ""; save(); },
  dHtml: el => { const t = cur(), e = t && (t.diary || []).find(x => x.id === el.dataset.e); if (!e) return; const h = cleanHTML(el.innerHTML); e.html = plain(h) ? h : ""; save(); },
  boardName: (el) => { board().name = el.value; save(); },
  colName: (el) => { col(el.dataset.id).name = el.value || "Sem nome"; save(); },
  repCn: el => chg.repCn(el),
  repN: el => { const t = cur(); if (t && t.rep) { t.rep.n = clamp(parseInt(el.value) || 2, 1, 365); save(); render(); renderDrawerRepHint(t); } },
  tTitle: el => { cur().title = el.value; cur().demo = false; save(); render(); },
  tInfo: el => { const t = cur(); t.info = t.info || {}; t.info[el.dataset.v] = el.value.trim(); save(); clearTimeout(tInfo_t); tInfo_t = setTimeout(render, 250); },
  tTicket: el => { cur().ticket = el.value.replace(/^#/, "").trim(); save(); render(); },
  tDesc: el => { cur().desc = el.value; save(); },
  twName: el => { if (ui.tipoWiz) ui.tipoWiz.name = el.value; }, twItems: el => { if (ui.tipoWiz) ui.tipoWiz.items = el.value; }, twRn: el => { if (ui.tipoWiz) ui.tipoWiz.rn = el.value; }, twRt: el => { if (ui.tipoWiz) ui.tipoWiz.rt = el.value; },
  tplName: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (tp) { tp.name = el.value; const b = $("#tpl_" + tp.id); if (b) b.textContent = el.value || "Sem nome"; save(); } },
  tiItem: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; tp.items[+el.dataset.i] = el.value; clearTimeout(ins.tiT); ins.tiT = setTimeout(() => { tp.items = tp.items.map(x => x.trim()); save(); }, 300); },
  tNotes: el => { const t = cur(); if (!t) return; const h = cleanHTML(el.innerHTML); t.notes = plain(h) ? h : ""; save(); },
  xKey: el => { el.title = el.value; const x = cur().extra.find(x => x.id === el.dataset.x); if (x) { x.k = el.value; save(); } },
  xVal: el => { const x = cur().extra.find(x => x.id === el.dataset.x); if (x) { x.v = el.value; save(); } },
  tCustom: el => { cur().custom[el.dataset.v] = el.value; save(); },
  ckIconCustom: el => { const c = cur().check.find(x => x.id === el.dataset.id); if (!c) return; const v = el.value.trim(); const f = v ? ((window.Intl && Intl.Segmenter) ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(v)][0].segment : Array.from(v)[0]) : ""; if (f) c.icon = f; else delete c.icon; if (f) ui.ckStyle = null; save(); render(); renderDrawer(); },
  ckText: el => { const c = cur().check.find(c => c.id === el.dataset.ck); if (c) { c.t = el.value; save(); } },
  setVol: el => { state.settings.volume = +el.value; save(); },
  fsName: el => { const x = state.settings.savedF.find(y => y.id === el.dataset.id); if (x) { x.name = el.value || "Filtro"; save(); renderChrome(); } },
  sigSet: el => { const b = bcfg(el.dataset.id); b.sig = el.value; save(); },
  bdName: el => { const b = bcfg(el.dataset.id); b.name = el.value || "Quadro"; save(); renderChrome(); const t = $(`.set-tabs [data-v="b:${b.id}"]`); if (t) t.textContent = "📋 " + b.name; const h = $(`#bdn_${b.id}`) && $(`#bdn_${b.id}`).closest("section").querySelector("h3"); if (h) h.textContent = "📋 " + b.name; },
  bdModel: el => { const b = bcfg(el.dataset.id); if (el.value) b.model = el.value; else delete b.model; save(); },
  slaH: el => { const b = bcfg(el.dataset.id); if (!b.sla) b.sla = JSON.parse(JSON.stringify(state.settings.sla)); b.sla.h[+el.dataset.p] = clamp(+el.value || 0, 0, 999); save(); },
  rpName: el => { const r = state.replies.find(x => x.id === el.dataset.id); if (r) { r.name = el.value || "Resposta"; save(); } },
  rpText: el => { const r = state.replies.find(x => x.id === el.dataset.id); if (r) { r.text = el.value; save(); } },
  setHours: el => { state.settings.notifyHours = clamp(+el.value || 24, 1, 168); save(); renderChrome(); },
  archQ: el => { ui.archQ = el.value; const pos = el.selectionStart; openArchive(); const i = $("#arch_q"); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch {} } },
  aaDays: el => { const a = AA(); state.settings.autoArch = { on: a.on, days: clamp(+el.value || 7, 1, 365) }; save(); },
  tkpRaw: () => tkpFill(),
  stCol: el => acts.stCol(el), stLim: el => acts.stLim(el), stPause: el => acts.stPause(el),
  stName: el => { const x = state.statuses.find(y => y.id === el.dataset.id); if (!x) return; x.name = el.value; save(); $$(`.st-c[data-v="${x.id}"]`).forEach(b => { b.lastChild.textContent = el.value; }); },
  stNewName: () => {},
  tagName: el => { tag(el.dataset.id).name = el.value; save(); render(); },
  fieldName: el => { state.fields.find(f => f.id === el.dataset.id).name = el.value; save(); },
  pal: el => { ui.pal.q = el.value; ui.pal.i = 0; renderPal(); }
};
const chg = {
  tfOn: el => { const tp = tpOf(el); if (!tp || !el.value) return; const l = tpList(tp); if (!l.includes(el.value)) l.push(el.value); tp.fields = l; tp.model = tpModel(tp).id; save(); openTipos(); },
  tfType: el => { const m = tmOf(el), f = m && m.fields.find(x => x.id === el.dataset.v); if (!f) return; f.type = el.value; if (f.type === "select" && !Array.isArray(f.opts)) f.opts = ["Opção 1", "Opção 2"]; save(); },
  tplModel: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; tp.model = el.value; delete tp.fields; save(); const box = $("#tpf_" + tp.id); if (box) box.outerHTML = tpFieldsHTML(tp); },
  tplField: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (!tp) return; const m = tpModel(tp), cur0 = Array.isArray(tp.fields) ? tp.fields.filter(id => m.fields.some(f => f.id === id)) : m.fields.map(f => f.id); const set = new Set(cur0); if (el.checked) set.add(el.dataset.v); else set.delete(el.dataset.v); const list = m.fields.map(f => f.id).filter(id => set.has(id)); if (list.length === m.fields.length) delete tp.fields; else tp.fields = list; save(); },
  tRep: el => { const t = cur(), o = t.rep || {}; if (!el.value) t.rep = null; else { t.rep = { k: el.value, days: o.days || (el.value === "days" ? [1, 3, 5] : []), n: o.n || (el.value === "custom" ? 1 : 2), u: o.u || "w", dates: o.dates || [], end: o.end || "" }; if (!t.due) t.due = dkey(Date.now()); } save(); render(); renderDrawer(); },
  repCn: el => { const t = cur(); if (t && t.rep) { t.rep.n = clamp(parseInt(el.value) || 1, 1, 365); save(); render(); const h = $(".rep-hint"); if (h) { renderDrawerRepHint(t); } } },
  repU: el => { const t = cur(); if (t && t.rep) { t.rep.u = el.value; save(); render(); renderDrawer(); } },
  repEnd: el => { const t = cur(); if (t && t.rep) { t.rep.end = el.value || ""; save(); render(); renderDrawerRepHint(t); } },
  tModel: el => { const t = cur(); t.model = el.value; save(); render(); renderDrawer(); },
  tInfoCk: el => { const t = cur(); t.info = t.info || {}; t.info[el.dataset.v] = el.checked ? 1 : ""; save(); render(); },
  infoType: el => { const f = modelOf(cur()).fields.find(x => x.id === el.dataset.v); if (!f) return; f.type = el.value; if (f.type === "select" && !f.opts) f.opts = ["Opção 1", "Opção 2"]; save(); render(); renderDrawer(); },
  infoOpts: el => { const f = modelOf(cur()).fields.find(x => x.id === el.dataset.v); if (!f) return; f.opts = el.value.split(",").map(x => x.trim()).filter(Boolean); save(); renderDrawer(); },
  mDiary: el => { modelOf(cur()).diary = el.checked; save(); renderDrawer(); },
  boardModelSel: el => { board().model = el.value; save(); toast("Novas tarefas deste quadro usarão o modelo “" + (state.models.find(m => m.id === el.value) || {}).name + "”"); },
  mDefault: el => { const b = board(), m = modelOf(cur()); if (el.checked) b.model = m.id; else delete b.model; save(); },
  dDate: el => { const t = cur(), e = t.diary.find(x => x.id === el.dataset.e); if (e) { e.date = el.value; save(); renderDrawer(); } },
  dTheme: el => { const t = cur(), e = t.diary.find(x => x.id === el.dataset.e); if (e) { e.theme = el.value.trim() || "Geral"; save(); renderDrawer(); } },
  cxDate: el => { const t = task(ctxId); if (!t) return; const tm = t.due.slice(11); t.due = el.value ? el.value + (tm ? "T" + tm : "") : ""; save(); render(); closeCtx(); },
  tBlock: el => { const t = cur(), b = blockOf(t); b[el.dataset.k] = el.dataset.k === "m" ? +el.value : el.value; if (!b.d || !b.s) return; t.block = b; save(); render(); renderDrawer(); },
  nbTitle: el => { const n = nbGet(el.dataset.id), old = (el.dataset.old || "").trim(), nw = el.value.trim(); if (!n || old === nw) return; let c = 0; if (old && nw) { const re = new RegExp("\\[\\[" + nbReEsc(old) + "(\\||\\]\\])", "gi"); state.notes.forEach(m => { if (m !== n && re.test(m.body)) { m.body = m.body.replace(re, (_, e) => "[[" + nw + e); m.updated = Date.now(); c++; } }); } el.dataset.old = el.value; save(); nbPaint(); if (c) toast("Links atualizados em " + c + " nota(s)"); },
  nbMove: el => { const n = nbGet(NB.sel); if (n) { n.nb = el.value; n.sec = ""; n.lvl = 0; n.ord = nbNextOrd(n.nb, ""); n.updated = Date.now(); NB.nb = n.nb; NB.sec = nbKids(n.nb, "").length ? "none" : ""; save(); render(); } },
  nbMoveSec: el => { const n = nbGet(NB.sel); if (n) { n.sec = el.value; n.lvl = 0; n.ord = nbNextOrd(n.nb, n.sec); n.updated = Date.now(); if (nbBook(NB.nb)) { NB.nb = n.nb; NB.sec = n.sec || "none"; } save(); render(); } },
  nbCk: el => { const n = nbGet(NB.sel); if (!n) return; const L = n.body.split("\n"), i = +el.dataset.ln; if (L[i] === undefined) return; L[i] = el.checked ? L[i].replace(/\[ \]/, "[x]") : L[i].replace(/\[[xX]\]/, "[ ]"); n.body = L.join("\n"); n.updated = Date.now(); const ta = $("#nb-ta"); if (ta) ta.value = n.body; nbSoon(); haptic(6); },
  depAdd: el => { if (!el.value) return; const t = cur(); (t.dep = t.dep || []).push(el.value); save(); render(); renderDrawer(); },
  subDone: el => { const k = task(el.dataset.id); if (!k) return; const dc = cols(boardOf(k)).find(c => c.done), fc = cols(boardOf(k)).find(c => !c.done); setCol(k, el.checked ? (dc || fc).id : fc.id); save(); render(); renderDrawer(); },
  quietS: el => { state.settings.quiet.s = el.value || "22:00"; save(); },
  quietE: el => { state.settings.quiet.e = el.value || "07:00"; save(); },
  repPick: async el => { const r = state.replies.find(x => x.id === el.value); el.value = ""; if (!r) return; const x = repFill(r.text, cur()); toast(await copyText(x) ? `“${r.name}” copiada. Cole no chamado` : "Não consegui copiar neste navegador"); },
  twReply: el => { twRead(); ui.tipoWiz.reply = el.value; openTipos(); },
  tplReply: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (tp) { tp.reply = el.value; save(); } },
  tplApply: el => { if (el.value === "__new" || el.value === "__edit") { const nw = el.value === "__new"; el.value = cur().tplId || ""; ui.tiposAuto = nw; openTipos(cur().id); if (nw) acts.tipoNew(); return; } const tp = state.templates.find(x => x.id === el.value); if (tp) applyTpl(cur(), tp); },
  tplItems: el => { const tp = state.templates.find(x => x.id === el.dataset.id); if (tp) { tp.items = el.value.split("\n").map(x => x.trim()).filter(Boolean); save(); } },
  tBoard: el => { const t = cur(), c = cols(el.value)[0]; state.tasks.splice(state.tasks.indexOf(t), 1); setCol(t, c.id); state.tasks.push(t); setBoard(el.value); save(); render(); renderDrawer(); },
  tCol: el => { const t = cur(); state.tasks.splice(state.tasks.indexOf(t), 1); setCol(t, el.value); state.tasks.push(t); save(); render(); renderDrawer(); },
  tDue: el => { const t = cur(), tm = t.due.slice(11); t.due = el.value ? el.value + (tm ? "T" + tm : "") : ""; save(); render(); renderDrawer(); },
  tDueTime: el => { const t = cur(), d = t.due.slice(0, 10); if (d) t.due = d + (el.value ? "T" + el.value : ""); save(); render(); },
  ck: el => { const t = task(el.dataset.id), c = t.check.find(c => c.id === el.dataset.ck); c.d = el.checked; save(); if (ui.drawer) { render(); renderDrawer(); } else { const card = el.closest(".card"); if (card) { const n = t.check.filter(x => x.d).length; const bar = $(".bar i", card); if (bar) bar.style.width = n / t.check.length * 100 + "%"; } } },
  colWip: el => { col(el.dataset.id).wip = Math.max(0, +el.value || 0); save(); render(); },
  colDone: el => { const c = col(el.dataset.id); c.done = el.checked; state.tasks.forEach(t => { if (t.col === c.id) t.doneAt = c.done ? (t.doneAt || Date.now()) : null; }); save(); render(); },
  fieldType: el => { state.fields.find(f => f.id === el.dataset.id).type = el.value; save(); }
};
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.classList && e.target.classList.contains("lbl-inp")) { e.preventDefault(); e.target.blur(); } });
document.addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.in; if (k && ins[k]) ins[k](e.target); });
document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.in; if (k && chg[k]) chg[k](e.target); });
document.addEventListener("keydown", e => { if (e.key === "Escape" && e.target.matches && e.target.matches(".qa-box input")) { e.stopPropagation(); const f = e.target.closest(".quick"); e.target.value = ""; f.classList.remove("open"); } }, true);
document.addEventListener("focusout", e => { const f = e.target.closest && e.target.closest(".quick"); if (f && f.classList.contains("open") && !f.contains(e.relatedTarget) && !$("input", f).value.trim()) setTimeout(() => f.classList.remove("open"), 120); });
document.addEventListener("submit", e => { e.preventDefault(); const f = e.target.closest(".quick"); if (!f) return; const inp = $("input", f), p = parseQuick(inp.value.trim()); if (!p.title) return; ui.fresh = addTask(f.dataset.col, p).id; ui.refocus = f.dataset.col; render(); p.tags.forEach(g => suggestTpl(task(ui.fresh) || state.tasks[state.tasks.length - 1], g)); });
$("#file-in").addEventListener("change", async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; importar(await f.text()); });
document.addEventListener("keydown", e => {
  if (document.documentElement.dataset.locked === "1") return;
  const tg = e.target, typing = /INPUT|TEXTAREA|SELECT/.test(tg.tagName) || tg.isContentEditable;
  if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === "KeyD") { e.preventDefault(); const m = localStorage.getItem("orbita_layout") || "auto", eff = m === "auto" ? (matchMedia("(max-width: 720px)").matches ? "mobile" : "desktop") : m; return layoutSet(eff === "mobile" ? "desktop" : "mobile"); }
  if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyL") { e.preventDefault(); return acts.lock(); }
  if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === "Equal" || e.code === "NumpadAdd")) { e.preventDefault(); return acts.csUp(); }
  if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === "Minus" || e.code === "NumpadSubtract")) { e.preventDefault(); return acts.csDown(); }
  if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && (e.code === "KeyV" || e.code === "KeyS")) { e.preventDefault(); return acts.scene(); }
  if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === "KeyR") { e.preventDefault(); return acts.appUpdate($("#btn-upd")); }
  if (e.altKey && !e.shiftKey && !e.ctrlKey && !e.metaKey && (e.code === "KeyN" || e.code === "KeyQ")) { e.preventDefault(); if (ui.overlay) closeLayer(); return e.code === "KeyN" ? acts.newTask() : acts.boardAdd(); }
  if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyC") { e.preventDefault(); return ui.overlay === "set" ? closeLayer() : openSettings(); }
  if (e.ctrlKey && !e.shiftKey && !e.altKey && e.code === "Space") { e.preventDefault(); return ui.overlay === "pal" ? closeLayer() : openPalette(); }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); return ui.overlay === "pal" ? closeLayer() : openPalette(); }
  if (e.key === "Escape") { if (!$("#lb").hidden) return acts.lbClose(); if (ctxId) return closeCtx(); if (ui.overlay) { closeLayer(); return; } if (typing) tg.blur(); return; }
  if (ui.overlay === "pal") { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = ui.pal.items.length; ui.pal.i = (ui.pal.i + (e.key === "ArrowDown" ? 1 : n - 1)) % Math.max(n, 1); renderPal(); } else if (e.key === "Enter" && (e.altKey || e.shiftKey) && palAlt(e)) { e.preventDefault(); } else if (e.key === "Enter") { e.preventDefault(); palRun(ui.pal.i); } return; }
  if (e.key === "Enter" && tg.dataset) {
    if (tg.dataset.in === "subNew" && tg.value.trim()) { const p = cur(); addTask(p.col, { title: tg.value.trim(), parent: p.id, priority: p.priority, tags: p.tags.slice() }); save(); render(); renderDrawer(); const i = $("#d_newsub"); if (i) i.focus(); return; }
    if (tg.dataset.in === "ckNew" && tg.value.trim()) { cur().check.push({ id: uid(), t: tg.value.trim(), d: false }); save(); render(); renderDrawer(); $("#d_newck").focus(); return; }
    if (tg.dataset.in === "tNewTag" && tg.value.trim()) { const n = tg.value.trim(); let g = state.tags.find(x => norm(x.name) === norm(n)); if (!g) { g = { id: uid(), name: n, hue: HUES[state.tags.length % HUES.length] }; state.tags.push(g); } if (!cur().tags.includes(g.id)) cur().tags.push(g.id); save(); render(); renderDrawer(); $("#d_newtag").focus(); return; }
    if (tg.dataset.in === "tTitle") { e.preventDefault(); tg.blur(); return; }
    if (tg.classList.contains("col-name")) return tg.blur();
    if (tg.classList.contains("card")) return openTask(tg.dataset.id);
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || ui.overlay) return;
  if (e.key === "n" || e.key === "N") { e.preventDefault(); acts.newTask(); }
  else if (e.key === "/") { e.preventDefault(); openPalette(); }
  else if (e.key === "?") openHelp();
  else if (/^[1-8]$/.test(e.key) && viewsVis()[+e.key - 1]) location.hash = viewsVis()[+e.key - 1][0];
});
