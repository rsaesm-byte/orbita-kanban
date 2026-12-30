/* ===== Abas de páginas (como no Obsidian): várias páginas abertas, fixar, fechar, nova aba ===== */
const NBT = (() => { let o = null; try { o = JSON.parse(localStorage.getItem("orb_nbtabs") || "null"); } catch {} return { tabs: o && Array.isArray(o.tabs) ? o.tabs : [], act: o && o.act || 0, closed: [], newNext: false, inited: false }; })();
function nbtSave() { try { localStorage.setItem("orb_nbtabs", JSON.stringify({ tabs: NBT.tabs, act: NBT.act })); } catch {} }
/* antes de escolher a página: restaura a aba ativa e diz se a aba ativa é uma “Nova aba” */
function nbtPre() {
  const T = NBT; if (!T.inited) { T.inited = true; const a = T.tabs[T.act]; if (!NB.sel && a && a.id && nbGet(a.id) && !nbGet(a.id).trashed) NB.sel = a.id; }
  const a = T.tabs[T.act]; if (a && !a.id && !NB.sel) return true; return false;
}
function nbtSync() {
  const T = NBT;
  if (!T.inited) { T.inited = true; const a = T.tabs[T.act]; if (!NB.sel && a && a.id && nbGet(a.id)) NB.sel = a.id; }
  T.tabs = T.tabs.filter(t => !t.id || (nbGet(t.id) && !nbGet(t.id).trashed) || t.id === NB.sel);
  if (NB.sel) {
    const i = T.tabs.findIndex(t => t.id === NB.sel);
    if (i >= 0) { const a = T.tabs[T.act]; if (a && !a.id && i !== T.act) { T.tabs.splice(T.act, 1); T.act = i > T.act ? i - 1 : i; } else T.act = i; }
    else { const a = T.tabs[T.act]; if (a && !a.pin && !T.newNext) a.id = NB.sel; else { const at = a ? T.act + 1 : T.tabs.length; T.tabs.splice(at, 0, { id: NB.sel }); T.act = at; } }
  }
  T.newNext = false; T.act = Math.max(0, Math.min(T.act, T.tabs.length - 1)); nbtSave();
}
function nbtTitle(t) { const n = t.id && nbGet(t.id); return n ? [n.icon || "📄", nbTitle(n) || "Sem título"] : ["✨", "Nova aba"]; }
function nbtHtml() {
  const T = NBT; if (!T.tabs.length) return "";
  return `<div class="nbt" role="tablist" aria-label="Páginas abertas">${T.tabs.map((t, i) => { const [ic, nm] = nbtTitle(t), on = i === T.act && (t.id ? t.id === NB.sel : !NB.sel);
    return `<div role="tab" tabindex="${on ? 0 : -1}" aria-selected="${on}" class="nbt-t${on ? " on" : ""}${t.pin ? " pin" : ""}${t.id ? "" : " nw"}" draggable="true" data-act="nbtGo" data-i="${i}" title="${esc(nm)}${t.pin ? " (fixada)" : ""}"><span class="nbt-ic">${ic}</span><span class="nbt-n">${esc(nm)}</span>${t.pin ? `<button type="button" class="nbt-p" data-act="nbtPin" data-i="${i}" title="Desafixar aba" aria-label="Desafixar aba">📌</button>` : `<button type="button" class="nbt-x" data-act="nbtX" data-i="${i}" title="Fechar aba (Ctrl+Alt+W)" aria-label="Fechar aba">✕</button>`}</div>`; }).join("")}
    <button type="button" class="nbt-new" data-act="nbtNew" title="Nova aba (Ctrl+Alt+T)" aria-label="Nova aba">＋</button></div>`;
}
function nbtGo(i) {
  const T = NBT, t = T.tabs[i]; if (!t) return; T.act = i; nbtSave();
  if (t.id && nbGet(t.id)) nbShow(t.id); else { NB.sel = null; NB.pane = "edit"; NB.graph = false; if (ui.view !== "notas") location.hash = "notas"; else render(); }
  setTimeout(() => { const e = $(".nbt-t.on"); e && e.scrollIntoView({ block: "nearest", inline: "nearest" }); }, 30);
}
function nbtClose(i) {
  const T = NBT, t = T.tabs[i]; if (!t) return; if (t.pin) return toast("Aba fixada: desafixe para fechar");
  T.closed.push({ ...t, at: i }); if (T.closed.length > 15) T.closed.shift();
  const was = i === T.act; T.tabs.splice(i, 1);
  if (!T.tabs.length) { T.act = 0; nbtSave(); NB.sel = null; return render(); }
  if (i < T.act) T.act--; else if (was) T.act = Math.min(i, T.tabs.length - 1);
  nbtSave(); if (was) nbtGo(T.act); else render();
}
function nbtNew(id) {
  const T = NBT, at = T.tabs.length ? T.act + 1 : 0;
  if (id) { const j = T.tabs.findIndex(t => t.id === id); if (j >= 0) return nbtGo(j); }
  T.tabs.splice(at, 0, { id: id || null }); T.act = at; nbtSave(); nbtGo(at);
}
function nbtReopen() { const c = NBT.closed.pop(); if (!c) return toast("Nenhuma aba fechada para reabrir"); if (c.id && !nbGet(c.id)) return nbtReopen(); const at = Math.min(c.at, NBT.tabs.length); NBT.tabs.splice(at, 0, { id: c.id, pin: c.pin }); nbtGo(at); }
function nbtNewPanel() {
  const q = norm(NBT.q || ""), list = state.notes.filter(n => !n.trashed && (!q || norm(nbTitle(n) + " " + n.body.slice(0, 400)).includes(q))).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 12);
  return `<div class="nbt-np"><div class="nb-bar nbt-npb"><button class="btn sm nb-back" data-act="nbBack" aria-label="Voltar para a lista">‹ Páginas</button></div><div class="nbt-nph"><span class="nbt-npi">✨</span><div><h2>Nova aba</h2><p class="meta">Abra uma página aqui ou comece uma nova.</p></div></div>
    <input class="nbt-q" id="nbt-q" type="search" placeholder="Buscar página para abrir nesta aba…" value="${esc(NBT.q || "")}" aria-label="Buscar página" autocomplete="off">
    <div class="nbt-nl" id="nbt-nl">${nbtList(list)}</div>
    <div class="nb-ebtn"><button class="btn main" data-act="nbNew">${ic("plus")}Nova página</button><button class="btn" data-act="nbDaily">📔 Diário de hoje</button><button class="btn" data-act="nbCreate">✨ Criar seção, divisória…</button>${NBT.closed.length ? `<button class="btn" data-act="nbtReopen">↺ Reabrir aba fechada</button>` : ""}</div></div>`;
}
function nbtList(list) { return list.length ? list.map((n, k) => { const b = nbBook(n.nb); return `<button type="button" class="nbt-ni" data-act="nbGo" data-id="${n.id}" style="--k:${k}"><span>${n.icon || "📄"}</span><b>${esc(nbTitle(n) || "Sem título")}</b><small>${b ? b.icon + " " + esc(b.name) : ""}</small></button>`; }).join("") : `<p class="meta">Nada encontrado.</p>`; }
document.addEventListener("input", e => { if (e.target.id !== "nbt-q") return; NBT.q = e.target.value; const q = norm(NBT.q), l = $("#nbt-nl"); if (l) l.innerHTML = nbtList(state.notes.filter(n => !n.trashed && (!q || norm(nbTitle(n) + " " + n.body.slice(0, 400)).includes(q))).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 12)); });
document.addEventListener("keydown", e => { if (e.target.id !== "nbt-q" || e.key !== "Enter") return; const b = $("#nbt-nl .nbt-ni"); if (b) { e.preventDefault(); nbShow(b.dataset.id); } });
/* o editor ganha a faixa de abas */
{ const _ed = nbEditor; nbEditor = function () {
  nbtSync(); const strip = nbtHtml(), a = NBT.tabs[NBT.act];
  if (!NB.sel && a && !a.id) { NBT.q = NBT.q || ""; return strip + nbtNewPanel(); }
  const h = _ed.apply(this, arguments); return strip ? h.replace(/^(\s*)/, "$1" + strip) : h;
}; }
/* o nome da aba acompanha o título enquanto digita */
{ const _st = nbStats; nbStats = function (n) { const r = _st.apply(this, arguments); const t = $(".nbt-t.on .nbt-n"); if (t && n && n.id === NB.sel) { const v = nbTitle(n) || "Sem título"; if (t.textContent !== v) t.textContent = v; const i = $(".nbt-t.on .nbt-ic"); if (i) i.textContent = n.icon || "📄"; } return r; }; }
acts.nbtGo = el => nbtGo(+el.dataset.i);
acts.nbtX = el => nbtClose(+el.dataset.i);
acts.nbtNew = () => nbtNew();
acts.nbtReopen = () => nbtReopen();
acts.nbtPin = el => { const t = NBT.tabs[+el.dataset.i]; if (!t) return; t.pin = !t.pin; nbtSave(); render(); toast(t.pin ? "📌 Aba fixada: fica aberta e abrir outra página cria uma aba nova" : "Aba desafixada"); };
acts.nbtOpenNew = el => nbtNew(el.dataset.id);
acts.nbtM = el => { const k = el.dataset.k, i = +el.dataset.i, T = NBT; nbCtxClose();
  if (k === "pin") return acts.nbtPin(el);
  if (k === "close") return nbtClose(i);
  if (k === "dup") { const t = T.tabs[i]; T.tabs.splice(i + 1, 0, { id: t.id }); T.newNext = false; return nbtGo(i + 1); }
  if (k === "others" || k === "right") { const keep = T.tabs.filter((t, j) => j === i || t.pin || (k === "right" && j < i)); T.tabs.forEach((t, j) => { if (!keep.includes(t)) T.closed.push({ ...t, at: j }); }); const cur = T.tabs[i]; T.tabs = keep; return nbtGo(T.tabs.indexOf(cur)); }
  if (k === "reopen") return nbtReopen();
  if (k === "new") return nbtNew();
};
function nbtMenu(i, x, y) {
  const t = NBT.tabs[i]; if (!t) return; const [ic, nm] = nbtTitle(t), b = (k, ico, l, cls) => `<button type="button" role="menuitem"${cls ? ` class="${cls}"` : ""} data-act="nbtM" data-k="${k}" data-i="${i}"><span class="nbc-i">${ico}</span>${l}</button>`;
  nbCtxOpen(`<div class="ctx-t" style="--pc:var(--accent)">${ic} ${esc(nm)}</div>` + b("pin", "📌", t.pin ? "Desafixar aba" : "Fixar aba (fica aberta)") + b("dup", "⧉", "Duplicar aba") + b("new", "＋", "Nova aba") + "<hr>"
    + (t.pin ? "" : b("close", "✕", "Fechar aba")) + (NBT.tabs.length > 1 ? b("others", "⊟", "Fechar as outras") : "") + (i < NBT.tabs.length - 1 ? b("right", "⇥", "Fechar as da direita") : "") + (NBT.closed.length ? "<hr>" + b("reopen", "↺", "Reabrir aba fechada") : ""), x, y);
}
document.addEventListener("contextmenu", e => { const t = e.target.closest && e.target.closest(".nbt-t"); if (!t) return; e.preventDefault(); e.stopPropagation(); nbtMenu(+t.dataset.i, e.clientX, e.clientY); }, true);
document.addEventListener("dblclick", e => { const t = e.target.closest && e.target.closest(".nbt-t"); if (t && !e.target.closest("button")) acts.nbtPin(t); else if (e.target.classList && e.target.classList.contains("nbt")) nbtNew(); });
/* Ctrl/⌘+clique ou botão do meio numa página: abre em nova aba; botão do meio na aba: fecha */
const nbtSrc = el => { if (!el || !el.closest) return null; const a = el.closest('[data-act="nbSel"],[data-act="nbGo"],.nb-wl'); if (!a || a.closest(".nbt")) return null; if (a.dataset.id) return a.dataset.id; const n = typeof nbResolve === "function" && nbResolve((a.dataset.wl || a.textContent).trim()); return n ? n.id : null; };
document.addEventListener("click", e => { if (!(e.ctrlKey || e.metaKey) || e.button !== 0) return; const id = nbtSrc(e.target); if (!id) return; e.preventDefault(); e.stopPropagation(); nbtNew(id); }, true);
document.addEventListener("mousedown", e => { if (e.button === 1 && (nbtSrc(e.target) || (e.target.closest && e.target.closest(".nbt-t")))) e.preventDefault(); }, true);
document.addEventListener("auxclick", e => { if (e.button !== 1) return; const t = e.target.closest && e.target.closest(".nbt-t"); if (t) { e.preventDefault(); return nbtClose(+t.dataset.i); } const id = nbtSrc(e.target); if (id) { e.preventDefault(); e.stopPropagation(); nbtNew(id); } }, true);
/* "Abrir em nova aba" no menu da página */
{ const _cn = nbCtxNote; nbCtxNote = function (id, x, y) { const r = _cn.apply(this, arguments); const o = $('#nbctx [data-k="open"]'); if (o && !$("#nbctx .nbt-cx")) o.insertAdjacentHTML("afterend", `<button type="button" role="menuitem" class="nbt-cx" data-act="nbtOpenNew" data-id="${esc(id)}"><span class="nbc-i">🗂</span>Abrir em nova aba</button>`); return r; }; }
{ const _c = acts.nbtOpenNew; acts.nbtOpenNew = el => { nbCtxClose(); _c(el); }; }
/* arrastar abas para reordenar; arrastar uma página da lista para a faixa abre em nova aba */
document.addEventListener("dragstart", e => { const t = e.target.closest && e.target.closest(".nbt-t"); if (!t) return; NBT.drag = +t.dataset.i; t.classList.add("drag"); try { e.dataTransfer.setData("text/nbtab", t.dataset.i); e.dataTransfer.effectAllowed = "move"; } catch {} });
document.addEventListener("dragend", () => { NBT.drag = null; $$(".nbt-t.drag, .nbt-t.dl, .nbt-t.dr, .nbt.dropin").forEach(x => x.classList.remove("drag", "dl", "dr", "dropin")); });
document.addEventListener("dragover", e => { const s = e.target.closest && e.target.closest(".nbt"); if (!s) return; e.preventDefault(); $$(".nbt-t.dl, .nbt-t.dr").forEach(x => x.classList.remove("dl", "dr")); const t = e.target.closest(".nbt-t"); if (NBT.drag == null) { s.classList.add("dropin"); return; } if (t) { const r = t.getBoundingClientRect(); t.classList.add(e.clientX < r.left + r.width / 2 ? "dl" : "dr"); } });
document.addEventListener("dragleave", e => { const s = e.target.closest && e.target.closest(".nbt"); if (s && !s.contains(e.relatedTarget)) s.classList.remove("dropin"); });
document.addEventListener("drop", e => { const s = e.target.closest && e.target.closest(".nbt"); if (!s) return; e.preventDefault(); e.stopPropagation(); const T = NBT, t = e.target.closest(".nbt-t");
  if (T.drag == null) { const id = (() => { try { return e.dataTransfer.getData("text/plain").replace(/^orbita-nb:/, ""); } catch { return ""; } })(); s.classList.remove("dropin"); if (id && nbGet(id)) nbtNew(id); return; }
  let to = t ? +t.dataset.i + (t.classList.contains("dr") ? 1 : 0) : T.tabs.length; const from = T.drag, cur = T.tabs[T.act], mv = T.tabs.splice(from, 1)[0]; if (from < to) to--; T.tabs.splice(to, 0, mv); T.act = T.tabs.indexOf(cur); T.drag = null; nbtSave(); render(); }, true);
/* atalhos: Ctrl+Alt+T nova, Ctrl+Alt+W fecha, Ctrl+Alt+Shift+T reabre, Ctrl+Alt+← → troca, Ctrl+Alt+1…9 vai para a aba */
document.addEventListener("keydown", e => {
  if (ui.view !== "notas" || !e.ctrlKey || !e.altKey || e.metaKey || (typeof RW !== "undefined" && RW.open)) return;
  if (!/Mac/.test(navigator.platform) && e.key.length === 1 && !/[a-z0-9]/i.test(e.key)) return; /* AltGr (?, °, ¹…) continua digitando normal */
  const T = NBT, n = T.tabs.length; let ok = true;
  if (e.code === "KeyT") e.shiftKey ? nbtReopen() : nbtNew();
  else if (e.code === "KeyW" && !e.shiftKey) n ? nbtClose(T.act) : 0;
  else if (e.key === "ArrowRight" && n > 1) nbtGo((T.act + 1) % n);
  else if (e.key === "ArrowLeft" && n > 1) nbtGo((T.act - 1 + n) % n);
  else if (/^Digit[1-9]$/.test(e.code) && n) nbtGo(e.code === "Digit9" ? n - 1 : Math.min(+e.code.slice(5) - 1, n - 1));
  else ok = false;
  if (ok) { e.preventDefault(); e.stopPropagation(); }
}, true);
/* na faixa: setas do teclado entre as abas */
document.addEventListener("keydown", e => { const t = e.target.closest && e.target.closest(".nbt-t"); if (!t || e.target !== t) return; const i = +t.dataset.i, n = NBT.tabs.length;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const j = (i + (e.key === "ArrowRight" ? 1 : -1) + n) % n; $$(".nbt-t")[j].focus(); }
  else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nbtGo(i); } else if (e.key === "Delete") { e.preventDefault(); nbtClose(i); } });

/* abas do Manual (o resto fica em 03) */
acts.manTab = el => { const v = el.dataset.v, q = $("#man_q"), had = q && q.value; if (v === ui.manTab && !had && !(v !== "home" && ui.manCh && el.closest(".man-tabs") && 0)) { if (v === "home" || !el.closest(".man-tabs")) return manRender(false); } if (q) q.value = ""; const ord = MAN_TABS.map(t => t[0]), dir = Math.sign(ord.indexOf(v) - ord.indexOf(ui.manTab)) || 1; ui.manTab = v; ui.manCh = null; manRender(true, dir); haptic && haptic(5); };
acts.manJump = el => manGo(el.dataset.v);
ins.manQ = el => { clearTimeout(ins.manQ.t); ins.manQ.t = setTimeout(() => manRender(false), 120); };
