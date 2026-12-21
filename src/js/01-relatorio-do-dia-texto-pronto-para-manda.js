/* ===== relatório do dia: texto pronto para mandar ao gestor ===== */
function dayReportText(all) {
  const now = Date.now(), d0 = sod(now), d1 = d0 + DAY, d2 = d1 + DAY, bs = all ? state.boards : [board()], L = [];
  const fmt = t => `- ${t.ticket ? "#" + t.ticket + " " : ""}${t.title}${(t.info || {}).usuario ? " (" + t.info.usuario + ")" : ""}`;
  L.push(`Relatório do dia - ${new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" })}`);
  bs.forEach(b => {
    const ts = state.tasks.filter(t => boardOf(t) === b.id), done = ts.filter(t => t.doneAt && t.doneAt >= d0 && t.doneAt < d1), open = ts.filter(t => !t.archived && !isDone(t));
    const doing = open.filter(t => (t.stAt && t.stAt >= d0) || t.createdAt >= d0 || (state.timer && state.timer.id === t.id)), wait = open.filter(t => { const x = stOf(t); return x && x.pause; }), over = open.filter(t => { const di = dueInfo(t); return di && di.ms < 0; }), tom = open.filter(t => { const di = dueInfo(t); return di && di.ms >= 0 && t.due && new Date(t.due.length > 10 ? t.due : t.due + "T12:00").getTime() < d2; });
    if (bs.length > 1) L.push("", `== ${b.name} ==`);
    L.push("", `Concluídos hoje (${done.length})`, ...(done.length ? done.map(fmt) : ["- nenhum"]));
    if (doing.length) L.push("", `Em andamento hoje (${doing.length})`, ...doing.map(t => fmt(t) + (stOf(t) ? " - " + stOf(t).name : "")));
    if (wait.length) L.push("", `Aguardando (${wait.length})`, ...wait.map(t => fmt(t) + " - " + stOf(t).name + " há " + fmtAge(stAge(t))));
    if (over.length) L.push("", `Atrasados (${over.length})`, ...over.map(t => fmt(t) + " - prazo " + t.due.replace("T", " ").split("-").reverse().join("/").replace(/^(\d\d:\d\d) (\d\d)/, "$2 $1")));
    if (tom.length) L.push("", `Para hoje e amanhã (${tom.length})`, ...tom.map(fmt));
  });
  const sig = bSig(bcfg(ui.board)); if (sig) L.push("", sig);
  return L.join("\n");
}
function dayReportOpen() {
  ui.overlay = "dr"; ui.drawer = null; const txt = dayReportText(!!ui.drAll);
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal enter" role="dialog" aria-label="Relatório do dia"><div class="d-head" style="border-top:0"><h2>📝 Relatório do dia</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body">
    <div class="set-row"><div class="seg"><button class="${ui.drAll ? "" : "on"}" data-act="drScope" data-v="">Este quadro</button><button class="${ui.drAll ? "on" : ""}" data-act="drScope" data-v="1">Todos os quadros</button></div><span class="meta">Dá para editar o texto antes de copiar.</span></div>
    <textarea class="inp mono" id="dr_txt" rows="16" aria-label="Texto do relatório" style="width:100%;font-size:13px;line-height:1.5">${esc(txt)}</textarea>
    <div class="set-row" style="margin-top:8px"><button class="btn main" data-act="drCopy">${ic("copy")}Copiar</button><button class="btn" data-act="drMail">✉ Abrir no e-mail</button><button class="btn ghost" data-act="close">Fechar</button></div></div></div>`;
}
function openArchive() {
  ui.overlay = "arch"; ui.drawer = null; const q = norm(ui.archQ || "");
  const all = state.tasks.filter(t => t.archived).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)), list = all.filter(t => !q || norm(t.title + " " + t.ticket + " " + t.tags.map(g => (tag(g) || {}).name || "").join(" ")).includes(q));
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal enter" role="dialog" aria-label="Tarefas arquivadas"><div class="d-head" style="border-top:0"><h2>Tarefas arquivadas (${all.length})</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body" style="max-height:72vh;overflow:auto">
    <p class="meta" style="margin:0 0 8px">Tarefas concluídas ficam aqui depois de ${AA().days} dias${AA().on ? "" : " (arquivamento automático desligado)"}. Elas continuam nos relatórios e na busca.</p>
    <input class="inp" id="arch_q" data-in="archQ" placeholder="Buscar nas arquivadas…" value="${esc(ui.archQ || "")}" aria-label="Buscar nas arquivadas">
    ${list.length ? list.slice(0, 200).map(t => `<div class="tpl-box"><div class="set-row"><span class="spacer" style="flex:1;min-width:0"><b>${t.ticket ? `<span class="mono">#${esc(t.ticket)}</span> ` : ""}${esc(t.title)}</b><br><span class="meta">${esc((bcfg(boardOf(t)) || {}).name || "")}${t.doneAt ? " · concluída em " + fmtDT(t.doneAt) : ""}</span></span><button class="btn sm" data-act="archOpen" data-id="${t.id}">Abrir</button><button class="btn sm main" data-act="archRestore" data-id="${t.id}">Restaurar</button></div></div>`).join("") + (list.length > 200 ? `<p class="meta">Mostrando 200 de ${list.length}. Use a busca.</p>` : "") : `<p class="meta" style="margin-top:10px">${all.length ? "Nada encontrado." : "Nenhuma tarefa arquivada ainda."}</p>`}
    ${all.length ? `<div class="set-row" style="margin-top:10px"><button class="btn sm" data-act="unarchive2">Restaurar todas</button></div>` : ""}</div></div>`;
}
function trashPurge() { const lim = Date.now() - TRASH_DAYS * 864e5, old = (state.trash || []).filter(e => e.deletedAt < lim); if (!old.length) return; tomb(...old.map(e => e.id)); state.trash = state.trash.filter(e => e.deletedAt >= lim); save(); gcAnexos(); }
function mergeById(a = [], b = [], dead) { const ids = new Set(a.map(x => x.id)); return a.filter(x => !dead[x.id]).concat(b.filter(x => !ids.has(x.id) && !dead[x.id])); }
function mergeStates(p, s) {
  p = Object.assign(defaultState(), p); s = Object.assign(defaultState(), s);
  const dead = Object.assign({}, s.deleted, p.deleted), o = Object.assign(defaultState(), s, p); o.deleted = dead;
  SAVE_CFG.listas.forEach(k => o[k] = mergeById(p[k], s[k], dead));
  return normalize(o);
}
function refresh() { applySettings(); render(); if (ui.drawer) { if (!task(ui.drawer)) closeLayer(); } else if (ui.overlay === "set") openSettings(); else if (ui.overlay === "wiz") closeLayer(); setSaveStatus(); }

/* ===== camada 1: navegador (IndexedDB + localStorage) ===== */
let persistT = 0;
const persistFlush = () => { if (persistT) { clearTimeout(persistT); persistT = 0; persistir(); } };
function save() { state.updatedAt = Date.now(); rev++; clearTimeout(persistT); persistT = setTimeout(() => { persistT = 0; persistir(); }, 350); localSalvoEm = new Date().toISOString(); agendar(); queueRemote(); }   // chamada após toda alteração
async function persistir() {
  const salvoEm = new Date().toISOString(); localSalvoEm = salvoEm; const rec = { salvoEm, rev, dados: state };
  try { const j = JSON.stringify(rec); j.length < 4.5e6 ? localStorage.setItem(SAVE_CFG.lsKey, j) : localStorage.removeItem(SAVE_CFG.lsKey); } catch {}
  lastBrowserSave = new Date(); setSaveStatus();
  try { await kvSet("dados", JSON.parse(JSON.stringify(rec))); } catch {}
}
function persistirSync() { if (!rev) return; try { const j = JSON.stringify({ salvoEm: new Date().toISOString(), rev, dados: state }); if (j.length < 4.5e6) localStorage.setItem(SAVE_CFG.lsKey, j); } catch {} }
async function carregar() {
  let ls = null, ix = null;
  try { const raw = localStorage.getItem(SAVE_CFG.lsKey); if (raw) ls = JSON.parse(raw); } catch {}
  try { ix = await esperar(kvGet("dados"), 2000); } catch {}
  const best = [ls, ix].filter(x => x && valido(x.dados)).sort((a, b) => String(b.salvoEm || "").localeCompare(String(a.salvoEm || "")))[0];
  if (!best) return false;
  state = normalize(best.dados); rev = best.rev || 1; localSalvoEm = best.salvoEm || ""; lastBrowserSave = best.salvoEm ? new Date(best.salvoEm) : null; return true;
}

/* ===== camada 2: arquivo .json (File System Access API, Chrome/Edge) ===== */
function agendar() { if (!handle) return; clearTimeout(fileTimer); fileTimer = setTimeout(gravarArquivo, SAVE_CFG.debounceMs); setSaveStatus(); }
async function lerArquivo(h) {
  const f = await h.getFile(), txt = await f.text();
  if (!txt.trim()) return { empty: true, lastModified: f.lastModified };
  const obj = JSON.parse(txt), dados = obj && obj.dados ? obj.dados : obj;
  if (!valido(dados)) throw new Error("formato");
  let sha = obj.sha256 || null, ok = true;
  if (obj.sha256) { const c = await sha256(JSON.stringify(obj.dados)); ok = !c || c === obj.sha256; } else sha = await sha256(JSON.stringify(dados));
  return { dados, sha, ok, salvoEm: obj.salvoEm || "", lastModified: f.lastModified };
}
async function gravarArquivo() {
  if (!handle) return; if (gravando) { agendar(); return; }
  gravando = true; clearTimeout(fileTimer); setSaveStatus(); const r0 = rev;
  try {
    if (!overwriteNext && lastFileSha) {                       // outro computador mexeu? junta antes
      const f = await lerArquivo(handle).catch(() => null);
      if (f && !f.empty && f.sha && f.sha !== lastFileSha) { state = mergeStates(state, f.dados); persistir(); refresh(); }
    }
    const json = JSON.stringify(state), sha = await sha256(json);
    const w = await handle.createWritable();
    await w.write(`{"app":${JSON.stringify(SAVE_CFG.appId)},"formato":1,"salvoEm":"${new Date().toISOString()}","rev":${r0},"sha256":${JSON.stringify(sha)},"dados":${json}}`);
    await w.close();
    const f2 = await handle.getFile(); lastFileMod = f2.lastModified; lastFileSha = sha; lastFileTime = new Date(); overwriteNext = false;
    if (rev !== r0) agendar(); else fileRev = r0;               // editou durante a gravação: grava de novo
  } catch (e) {
    let perm = "denied"; try { perm = await handle.queryPermission({ mode: "readwrite" }); } catch {}
    if (perm !== "granted") { pendingHandle = handle; handle = null; } else setTimeout(agendar, 5000);
  }
  gravando = false; setSaveStatus();
}
async function conectar(h, carregarDoArquivo) {
  if (carregarDoArquivo) {
    const d = await lerArquivo(h);                              // lança erro se não for um arquivo do app
    handle = h; pendingHandle = null; try { await kvSet("arquivo", h); } catch {}
    lastFileMod = d.lastModified;
    if (d.empty) overwriteNext = true;
    else {
      if (!d.ok) toast("Atenção: o SHA-256 não confere. O arquivo foi editado fora do app");
      const pristino = !state.updatedAt;                        // só exemplos na tela: usa o arquivo como está
      state = pristino ? normalize(d.dados) : (d.salvoEm || "") > (localSalvoEm || "") ? mergeStates(d.dados, state) : mergeStates(state, d.dados);
      lastFileSha = d.sha; if (!rev) rev = 1;
      if (d.sha && d.sha === await sha256(JSON.stringify(state))) { fileRev = rev; lastFileTime = new Date(d.lastModified); persistir(); refresh(); return; }
    }
  } else { handle = h; pendingHandle = null; try { await kvSet("arquivo", h); } catch {} overwriteNext = true; }
  save(); refresh();
}
async function ativarArquivo() {       // "Criar arquivo de dados" (precisa de clique)
  if (!FS_OK) return toast("Para salvar em arquivo, abra o .html no Chrome ou Edge. Aqui, use o backup");
  try { const h = await showSaveFilePicker({ suggestedName: SAVE_CFG.arquivoSugerido, types: [{ description: "JSON", accept: { "application/json": [".json"] } }] }); await conectar(h, false); toast("Arquivo conectado. Cada alteração é gravada nele"); }
  catch (e) { if (e.name !== "AbortError") toast("Não foi possível criar o arquivo"); }
}
async function abrirArquivo() {        // "Abrir arquivo existente"
  if (!FS_OK) return toast("Para salvar em arquivo, abra o .html no Chrome ou Edge. Aqui, use o backup");
  try { const [h] = await showOpenFilePicker({ types: [{ description: "JSON", accept: { "application/json": [".json"] } }] });
    if (await h.requestPermission({ mode: "readwrite" }) !== "granted") return;
    await conectar(h, true); toast("Arquivo conectado: " + h.name); }
  catch (e) { if (e.name !== "AbortError") toast(e.message === "formato" || e instanceof SyntaxError ? "Este arquivo não é do Órbita Kanban" : "Não foi possível abrir o arquivo"); }
}
async function reconectarArquivo() {   // "Reconectar arquivo" (precisa de clique)
  if (!pendingHandle) return;
  try { if (await pendingHandle.requestPermission({ mode: "readwrite" }) === "granted") await conectar(pendingHandle, true); } catch { toast("Não foi possível reconectar. Abra o arquivo de novo em Configurações"); }
  setSaveStatus();
}
async function desconectarArquivo() { handle = null; pendingHandle = null; fileRev = -1; lastFileSha = null; clearTimeout(fileTimer); try { await kvSet("arquivo", undefined); } catch {} refresh(); }
async function iniciarArquivo() {      // ao abrir a página
  if (!FS_OK) return; let h = null; try { h = await esperar(kvGet("arquivo"), 2000); } catch {} if (!h) return;
  let perm = "prompt"; try { perm = await h.queryPermission({ mode: "readwrite" }); } catch {}
  if (perm === "granted") { try { await conectar(h, true); } catch { pendingHandle = h; handle = null; } } else pendingHandle = h;
  setSaveStatus();
}
setInterval(async () => {              // a cada 20 s: outro computador mudou o arquivo?
  if (!handle || gravando) return;
  try { const f = await handle.getFile(); if (lastFileMod === null || f.lastModified === lastFileMod) return;
    const d = await lerArquivo(handle); lastFileMod = d.lastModified;
    if (d.empty || !d.sha || d.sha === lastFileSha || overwriteNext) return;
    if (rev === fileRev) { state = normalize(d.dados); lastFileSha = d.sha; persistir(); refresh(); }
    else { state = mergeStates(state, d.dados); lastFileSha = d.sha; save(); refresh(); }
  } catch {}
}, SAVE_CFG.conferirArquivoMs);

setInterval(() => { if (remote && remote.gist && !document.hidden) pull(); }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && remote && remote.gist) pull(); });
/* ===== camada 3: redes de segurança ===== */
function semArquivo() { if (remote && ui.sync !== "err") return dirty || pushing; return handle ? (rev !== fileRev || gravando) : rev > Math.max(revAoAbrir, meta.exportRev || 0, meta.dlRev || 0); }
addEventListener("visibilitychange", () => { if (document.hidden) { persistFlush(); persistirSync(); } }); addEventListener("pagehide", () => { persistFlush(); persistirSync(); });
addEventListener("beforeunload", e => { persistFlush(); persistirSync(); if (semArquivo()) { e.preventDefault(); e.returnValue = ""; } });
addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); if (handle) gravarArquivo(); else if (pendingHandle) reconectarArquivo(); else if (FS_OK) ativarArquivo(); else exportar(); } });
async function wrapJSON() { const json = JSON.stringify(state), sha = await sha256(json); return `{"app":${JSON.stringify(SAVE_CFG.appId)},"formato":1,"salvoEm":"${new Date().toISOString()}","rev":${rev},"sha256":${JSON.stringify(sha)},"dados":${json}}`; }
async function exportar() { await saveFile(`${SAVE_CFG.appId}-backup-${dkey(Date.now())}.json`, await wrapJSON()); meta.exportRev = rev; saveMeta(); setSaveStatus(); }
function importar(texto) {
  let d; try { const o = JSON.parse(texto); d = o && o.dados ? o.dados : o; } catch {}
  if (!valido(d)) return toast("Este arquivo não é um backup do Órbita Kanban. Escolha o .json baixado em Configurações");
  if (!Array.isArray(d.notes)) { d.notes = state.notes; d.notebooks = state.notebooks; } if (!Array.isArray(d.nsec)) d.nsec = state.nsec;   /* backup anterior ao Notebook: mantém suas notas */
  snapshotUndo("Backup restaurado"); state = normalize(d); overwriteNext = true; save(); closeLayer(); refresh();
}
function baixarAuto(nome, txt) { try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], { type: "application/json" })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); meta.dlRev = rev; saveMeta(); setSaveStatus(); } catch {} }
if (SAVE_CFG.AUTO_DOWNLOAD_SEM_API) setInterval(async () => {   // sem arquivo conectado: cópia automática a cada 10 min com alterações
  if (handle || gravando) return;
  if (rev > Math.max(revAoAbrir, meta.dlRev || 0, meta.exportRev || 0)) baixarAuto(`${SAVE_CFG.appId}-autobackup-${Date.now()}.json`, await wrapJSON());
}, 600000);

/* indicador na tela */
function saveInfo() {
  const hora = d => d ? d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
  if (gravando) return ["busy", "Salvando no arquivo…"];
  if (handle && rev !== fileRev) return ["busy", "Alterações pendentes…"];
  if (handle) return ["", "Salvo em " + handle.name + (lastFileTime ? " às " + hora(lastFileTime) : "")];
  if (pendingHandle) return ["busy", "Salvo só no navegador. Reconecte o arquivo"];
  if (remote || ui.sync !== "local") return [ui.sync === "busy" ? "busy" : ui.sync === "err" ? "err" : "", { cloud: remote && remote.gist ? "Sincronizado com o GitHub" + (ui.syncAt ? " às " + hora(ui.syncAt) : "") : "Salvo na nuvem", busy: remote && remote.gist ? "Sincronizando…" : "Salvando…", err: "Sem sincronizar, salvo só aqui", local: "Salvo no navegador" }[ui.sync]];
  return [semArquivo() ? "busy" : "", "Salvo no navegador" + (lastBrowserSave ? " às " + hora(lastBrowserSave) : "")];
}
function setSaveStatus() { const el = $("#sync"), rb = $("#reconnectBtn"); if (!el) return; const [c, t] = saveInfo(); el.className = "sync " + c; el.textContent = t; if (rb) rb.hidden = !pendingHandle; }
function setSync(s) { ui.sync = s; setSaveStatus(); }

/* ===== sincronização entre computadores: GitHub Gist privado (token só neste navegador) ===== */
const GIST = { FILE: "orbita-kanban-dados.json", LS: "orbita_gist_cfg", cfg: null, busy: null };
try { GIST.cfg = JSON.parse(localStorage.getItem(GIST.LS)) || null; } catch {}
const gistCfgSave = c => { GIST.cfg = c; try { c ? localStorage.setItem(GIST.LS, JSON.stringify(c)) : localStorage.removeItem(GIST.LS); } catch {} };
async function gh(path, opt = {}) {
  const get = !opt.method || opt.method === "GET";
  const r = await fetch("https://api.github.com" + path + (get ? (path.includes("?") ? "&" : "?") + "_=" + Date.now() : ""), { method: opt.method || "GET", body: opt.body, headers: Object.assign({ Accept: "application/vnd.github+json", Authorization: "Bearer " + GIST.cfg.token }, opt.body ? { "Content-Type": "application/json" } : {}) });
  if (!r.ok) { const e = new Error("github " + r.status); e.status = r.status; throw e; }
  return r;
}
/* criptografia de ponta a ponta do Gist: AES-GCM 256 com chave derivada da senha (PBKDF2-SHA256) */
const b64e = u => { const a = new Uint8Array(u); let x = ""; for (let i = 0; i < a.length; i += 32768) x += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(x); };
const b64d = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
const CRY_IT = 310000;
async function cryDerive(pass, salt) { const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]); return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: CRY_IT, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]); }
const cryKey = () => crypto.subtle.importKey("raw", b64d(GIST.cfg.key), "AES-GCM", false, ["encrypt", "decrypt"]);
async function cryEnable(pass) { const salt = crypto.getRandomValues(new Uint8Array(16)), k = await cryDerive(pass, salt); GIST.cfg.key = b64e(await crypto.subtle.exportKey("raw", k)); GIST.cfg.salt = b64e(salt); GIST.cfg.encReq = false; gistCfgSave(GIST.cfg); await gistSync("up"); }
async function cryUnlock(pass) { const o = GIST.encFile; if (!o || !o.cripto) throw new Error("sem"); const k = await cryDerive(pass, b64d(o.cripto.salt)); try { await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(o.cripto.iv) }, k, b64d(o.dados)); } catch { throw new Error("senha"); } GIST.cfg.key = b64e(await crypto.subtle.exportKey("raw", k)); GIST.cfg.salt = o.cripto.salt; gistCfgSave(GIST.cfg); }
async function cryOpen(o) { if (!GIST.cfg.key || GIST.cfg.salt !== o.cripto.salt) { GIST.encFile = o; GIST.cfg.encReq = true; gistCfgSave(GIST.cfg); const e = new Error("cripto"); e.cripto = true; throw e; } const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64d(o.cripto.iv) }, await cryKey(), b64d(o.dados)); return JSON.parse(new TextDecoder().decode(pt)); }
async function cryPack(json) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryKey(), new TextEncoder().encode(json)); return JSON.stringify({ app: SAVE_CFG.appId, formato: 2, salvoEm: new Date().toISOString(), cripto: { alg: "AES-GCM-256", kdf: "PBKDF2-SHA256", it: CRY_IT, salt: GIST.cfg.salt, iv: b64e(iv) }, dados: b64e(ct) }); }
async function gistRead() {                         // null = o Gist (ou o arquivo) não existe
  if (!GIST.cfg.id) return null;
  let g; try { g = await (await gh("/gists/" + GIST.cfg.id)).json(); } catch (e) { if (e.status === 404) return null; throw e; }
  const f = g.files && g.files[GIST.FILE]; if (!f) return null;
  const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content, o = JSON.parse(txt), d = o && o.cripto ? await cryOpen(o) : o && o.dados ? o.dados : o;
  if (!valido(d)) throw new Error("formato"); return d;
}
async function gistWrite() {
  if (GIST.cfg.encReq) { const e = new Error("cripto"); e.cripto = true; throw e; }
  const json = JSON.stringify(state), at = state.updatedAt || 0, files = { [GIST.FILE]: { content: GIST.cfg.key ? await cryPack(json) : `{"app":${JSON.stringify(SAVE_CFG.appId)},"formato":1,"salvoEm":"${new Date().toISOString()}","dados":${json}}` } };
  const create = async () => { const g = await (await gh("/gists", { method: "POST", body: JSON.stringify({ description: "Órbita Kanban: dados (não apague)", public: false, files }) })).json(); GIST.cfg.id = g.id; };
  if (!GIST.cfg.id) await create(); else { try { await gh("/gists/" + GIST.cfg.id, { method: "PATCH", body: JSON.stringify({ files }) }); } catch (e) { if (e.status === 404) await create(); else throw e; } }
  return at;
}
function gistAdopt(d) { state = normalize(d); rev++; persistir(); refresh(); }
async function gistSync(force) {                    // force: "down" (nuvem vence) | "up" (este aparelho vence)
  if (!GIST.cfg) return; if (GIST.busy) return GIST.busy;
  return GIST.busy = (async () => {
    const R = force === "up" ? (GIST.cfg.id ? { updatedAt: -1 } : null) : await gistRead(), c = GIST.cfg;
    if (R && R.columns && (!state.updatedAt || force === "down")) gistAdopt(R);
    else if (R && R.columns && R.updatedAt !== c.syncedAt && R.updatedAt !== state.updatedAt) {
      if (state.updatedAt === c.syncedAt) gistAdopt(R);                                   // só a nuvem mudou: puxa
      else { state = mergeStates(state, R); state.updatedAt = Date.now(); rev++; persistir(); refresh(); }   // os dois mudaram: junta
    }
    if (!R || !R.columns || state.updatedAt !== R.updatedAt) c.syncedAt = await gistWrite(); else c.syncedAt = state.updatedAt;
    gistCfgSave(c); ui.syncAt = new Date();
  })().finally(() => { GIST.busy = null; });
}
function gistErr(e) {
  if (e && e.cripto) return toast("Os dados no GitHub estão protegidos por senha. Digite a senha em Configurações → Sincronizar", "Abrir", () => openSettings());
  if (e && e.status === 401) toast("O token do GitHub não vale mais. Conecte de novo em Configurações");
  else if (e && e.status === 403) toast("O GitHub recusou (limite de uso ou permissão do token)");
}
async function gistStart() {
  if (!GIST.cfg || !GIST.cfg.token) return;
  remote = { gist: true, set: () => gistSync() };
  setSync("busy"); try { await gistSync(); setSync("cloud"); } catch (e) { setSync("err"); gistErr(e); }
}
async function gistConnect() {
  const tok = ($("#gist_tok") || {}).value; if (!tok || !tok.trim()) return toast("Cole o token do GitHub no campo");
  GIST.cfg = { token: tok.trim() }; setSync("busy");
  try {
    const u = await gh("/user"), sc = u.headers.get("x-oauth-scopes"); const login = (await u.json()).login;
    if (sc !== null && !/\bgist\b/.test(sc)) { GIST.cfg = null; setSync("local"); return toast("Esse token não tem a permissão \"gist\". Crie outro marcando só essa caixa"); }
    let id = null; for (let pg = 1; pg <= 5 && !id; pg++) { const l = await (await gh("/gists?per_page=100&page=" + pg)).json(); const g = l.find(x => x.files && x.files[GIST.FILE]); if (g) id = g.id; if (l.length < 100) break; }
    GIST.cfg = { token: tok.trim(), login, id, syncedAt: undefined }; gistCfgSave(GIST.cfg);
    remote = { gist: true, set: () => gistSync() };
    await gistSync(); setSync("cloud"); toast(id ? "Conectado. Seus dados do GitHub foram carregados" : "Conectado. Seus dados foram enviados ao GitHub"); refresh();
  } catch (e) { if (e && e.cripto) { setSync("err"); toast("Conectado. Os dados no GitHub estão protegidos por senha: digite a senha logo abaixo"); return openSettings(); } GIST.cfg = null; remote = null; setSync("local"); if (e && e.status === 401) toast("Token inválido. Confira se copiou inteiro"); else toast("Não consegui falar com o GitHub. Veja sua conexão"); }
}
async function gistNow(force) {
  if (!GIST.cfg) return; setSync("busy");
  try { await gistSync(force); setSync("cloud"); toast(force === "up" ? "Enviado ao GitHub" : force === "down" ? "Dados do GitHub carregados" : "Sincronizado"); refresh(); } catch (e) { setSync("err"); gistErr(e); toast("Não deu para sincronizar agora"); }
}
function gistOff() { gistCfgSave(null); remote = null; dirty = false; setSync("local"); toast("Desconectado. Os dados continuam salvos neste aparelho e no Gist"); refresh(); }
const gistEncBox = () => { const c = GIST.cfg;
  if (c.encReq) return `<div class="enc-box warn"><h4>🔒 Dados protegidos por senha</h4><p class="meta">Os dados no GitHub foram criptografados em outro aparelho. Digite a mesma senha para abrir e continuar sincronizando.</p><div class="set-row"><input class="inp" type="password" id="gist_pu" autocomplete="current-password" placeholder="Senha da criptografia" aria-label="Senha da criptografia"><button class="btn main" data-act="gistUnlock">Abrir</button></div></div>`;
  if (c.key) return `<div class="enc-box on"><h4>🔒 Criptografia ligada</h4><p class="meta">Tudo é embaralhado com a sua senha antes de sair deste aparelho (AES-256). No GitHub fica só um texto ilegível: nem quem abrir o Gist consegue ler os chamados. Em outro computador, conecte o token e digite a mesma senha. <b>Se esquecer a senha, os dados do GitHub não podem ser recuperados</b> (os deste aparelho continuam aqui).</p><div class="set-row"><button class="btn ghost" data-act="gistEncOff">${ui.armed === "encoff" ? "Clique de novo para desligar" : "Desligar criptografia"}</button></div></div>`;
  return `<div class="enc-box"><h4>🔓 Criptografia desligada</h4><p class="meta">Os chamados têm dados de colaboradores (nome, máquina, e-mail). Com a criptografia ligada, eles são embaralhados com uma senha sua antes de ir para o GitHub, o que ajuda a seguir a LGPD e a política de TI da empresa.</p><div class="set-row"><input class="inp" type="password" id="gist_p1" autocomplete="new-password" placeholder="Senha (mín. 8 caracteres)" aria-label="Senha"><input class="inp" type="password" id="gist_p2" autocomplete="new-password" placeholder="Repita a senha" aria-label="Repita a senha"><button class="btn main" data-act="gistEncOn">Ligar criptografia</button></div></div>`; };
const gistBox = () => GIST.cfg && GIST.cfg.token
  ? `<p class="meta" style="margin:0 0 6px">Conectado como <b>${esc(GIST.cfg.login || "?")}</b>. ${ui.syncAt ? "Última sincronização às " + ui.syncAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) + "." : ""} Cada alteração sobe sozinha e as de outros computadores chegam em até 1 minuto.</p><div class="set-row"><button class="btn main" data-act="gistNow">Sincronizar agora</button><button class="btn" data-act="gistUp" title="Sobrescreve o GitHub com os dados deste aparelho">Enviar deste aparelho</button><button class="btn" data-act="gistDown" title="Sobrescreve este aparelho com os dados do GitHub">Baixar do GitHub</button><button class="btn ghost" data-act="gistOff">Desconectar</button></div>${gistEncBox()}`
  : `<p class="meta" style="margin:0 0 6px">Guarda seus dados num Gist <b>privado</b> da sua conta do GitHub. Em qualquer computador, abra o link, cole o token uma vez e tudo aparece. Se dois computadores mudarem ao mesmo tempo, os dados são combinados.</p><div class="set-row"><a class="btn" href="https://github.com/settings/tokens/new?scopes=gist&description=Orbita%20Kanban" target="_blank" rel="noopener">1. Criar token no GitHub</a></div><p class="meta" style="margin:0 0 6px">No GitHub escolha <b>Generate token (classic)</b>, deixe marcada só a caixa <b>gist</b>, gere e copie o código (começa com ghp_).</p><div class="set-row"><input class="inp" id="gist_tok" type="password" autocomplete="off" placeholder="2. Cole o token aqui (ghp_…)" aria-label="Token do GitHub"><button class="btn main" data-act="gistConnect">Conectar</button></div><p class="meta" style="margin:0">O token fica só neste navegador (não vai para backups). Repita em cada computador.</p>`;

/* nuvem do artefato (só quando aberto pelo Claude) */
let remote = null, pushing = false, dirty = false, pushTimer = null;
function queueRemote() { if (!remote) return; dirty = true; setSync("busy"); clearTimeout(pushTimer); pushTimer = setTimeout(push, 1200); }
async function push() {
  if (!remote || pushing || !dirty) return;
  pushing = true; dirty = false;
  try { await remote.set({ v: 1, updatedAt: state.updatedAt, json: JSON.stringify(state) }); setSync(dirty ? "busy" : "cloud"); }
  catch (e) { setSync("err"); if (e && e.code === "invalid_argument") remote = null; }
  pushing = false;
  if (dirty && remote) pushTimer = setTimeout(push, 1200);
}
async function pull() {
  if (!remote || dirty || pushing) return;
  if (remote.gist) { try { await gistSync(); if (ui.sync !== "busy") setSync("cloud"); } catch (e) { setSync("err"); } return; }
  try {
    const snap = await remote.get();
    if (snap.exists) { const d = snap.data(); if (d && d.json && d.updatedAt > (state.updatedAt || 0)) { state = normalize(JSON.parse(d.json)); rev++; persistir(); refresh(); } else if (d && (d.updatedAt || 0) < (state.updatedAt || 0)) { dirty = true; push(); return; } }
    else if (state.updatedAt) { dirty = true; push(); return; }
    if (ui.sync !== "busy") setSync("cloud");
  } catch { setSync("err"); }
}
async function initRemote() {
  if (remote || !EMBED || !window.claude || !window.claude.use) return;
  try {
    const [db, user] = await Promise.all([window.claude.use("db"), window.claude.use("user")]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    remote = db.doc("data/users/" + id + "/board");
    await pull();
  } catch { setSync("local"); }
}
function mostrarAssistente() {
  ui.overlay = "wiz";
  $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal" role="dialog" aria-label="Onde salvar"><div class="d-head" style="border-top:0"><h2>Onde guardar suas tarefas?</h2></div><div class="m-body">
  <p style="margin:0">Com um arquivo de dados, cada alteração é gravada sozinha em um <span class="mono">.json</span> no seu computador. Numa pasta do OneDrive ou Google Drive, o mesmo arquivo serve para vários computadores.</p>
  <div class="set-row"><button class="btn main" data-act="fileOpen">Usar o arquivo baixado</button><button class="btn" data-act="fileCreate">Criar novo arquivo</button><button class="btn ghost" data-act="close">Agora não</button></div>
  <p class="meta" style="margin:0">Dá para mudar depois em Configurações, na seção Dados.</p></div></div>`;
}
async function iniciarSalvamento() {
  let temDados = await carregar();
  if (!temDados) { try { const old = JSON.parse(localStorage.getItem(LS)); if (valido(old) && old.updatedAt) { state = normalize(old); rev = 1; persistir(); temDados = true; } } catch {} }
  if (!temDados) state = normalize(demoState());
  LK.ready = true; revAoAbrir = rev; applySettings(); route(); checkDue(true);
  await iniciarArquivo(); gistStart(); initRemote(); setTimeout(gcAnexos, 4000); setTimeout(() => { trashPurge(); bakSnap(); }, 6000); setTimeout(() => autoArchive(), 5000); setInterval(() => autoArchive(), 36e5); document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(() => autoArchive(), 800); }); setTimeout(dailySummary, 2600); setInterval(() => bakSnap(), 30 * 6e4);
  if (!EMBED && !handle && !pendingHandle && !localStorage.getItem(SAVE_CFG.lsKey + "_wizard")) {   // primeiro acesso: já salva e baixa o arquivo de dados sozinho
    try { localStorage.setItem(SAVE_CFG.lsKey + "_wizard", "1"); } catch {}
    if (!rev) { rev = 1; persistir(); }
    bootMsg("first", "Seus dados ficam salvos neste navegador" + (FS_OK ? ". Se quiser, conecte também um arquivo" : ""), FS_OK ? "Conectar arquivo" : null, mostrarAssistente);
  }
}
function snapshotUndo(label) { ui.undo = JSON.stringify(state); toast(label, "Desfazer", () => { if (!ui.undo) return; state = normalize(JSON.parse(ui.undo)); ui.undo = null; overwriteNext = true; save(); refresh(); }); }
