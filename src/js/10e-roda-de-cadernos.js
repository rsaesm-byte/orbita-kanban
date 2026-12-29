/* ===================== Roda de cadernos 3D =====================
   Um carrossel 3D para andar entre cadernos › seções › divisórias › subdivisórias.
   Girar: ← → / roda do mouse / arrastar. Entrar: Enter ou ↓. Voltar: Backspace ou ↑. Fechar: Esc. */
const NB_WHEEL_IC = `<svg class="nbw-ic" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><g class="nbw-sp" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 3.5v17M3.5 12h17M6 6l12 12M18 6 6 18"/></g><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>`;
const NBW = { open: false, stack: [], idx: 0, rot: 0, items: [], busy: false };
const nbwCalm = () => !!state.settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches;
function nbwSubtree(id) { const out = new Set([id]); let grow = true; while (grow) { grow = false; state.nsec.forEach(s => { if (s.parent && out.has(s.parent) && !out.has(s.id)) { out.add(s.id); grow = true; } }); } return out; }
function nbwItems(lv) {
  const live = nbLive();
  if (lv.kind === "books") return nbBooksOrdered().map(b => { const secs = nbSecs(b.id).filter(s => !s.parent); return { k: "book", id: b.id, nb: b.id, name: b.name, icon: b.icon || "📓", hue: b.hue ?? 260, pages: live.filter(n => n.nb === b.id), kids: secs.length }; });
  const all = nbSecs(lv.nb), base = all.filter(s => (s.parent || "") === (lv.parent || "")), out = [];
  if (!lv.parent) { const b = nbBook(lv.nb); out.push({ k: "all", id: "", nb: lv.nb, name: "Todas as páginas", icon: "🗂️", hue: b ? b.hue : 260, pages: live.filter(n => n.nb === lv.nb), kids: 0 }); }
  else { const p = nbSecById(lv.parent); if (p) out.push({ k: "here", id: p.id, nb: lv.nb, name: "Só " + p.name, icon: "📂", hue: p.hue, pages: live.filter(n => n.sec === p.id), kids: 0 }); }
  base.forEach(s => { const sub = nbwSubtree(s.id); out.push({ k: "sec", id: s.id, nb: lv.nb, name: s.name, icon: "", hue: s.hue ?? 200, pages: live.filter(n => n.nb === lv.nb && sub.has(n.sec)), kids: all.filter(x => x.parent === s.id).length }); });
  return out;
}
function nbwLevelName(lv) { if (lv.kind === "books") return "Cadernos"; if (!lv.parent) return (nbBook(lv.nb) || {}).name || "Caderno"; return (nbSecById(lv.parent) || {}).name || "Seção"; }
function nbWheelOpen() {
  if (NBW.open) return; NBW.open = true; NBW.stack = [{ kind: "books" }];
  const ov = document.createElement("div"); ov.id = "nbw"; ov.className = "nbw" + (nbwCalm() ? " calm" : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Roda de cadernos");
  ov.innerHTML = `<div class="nbw-stars" aria-hidden="true"></div><div class="nbw-top"><nav class="nbw-crumb" id="nbw-crumb" aria-label="Onde você está"></nav><span class="spacer"></span><button type="button" class="btn sm nbw-x" data-act="nbwClose" aria-label="Fechar">✕ <span>Esc</span></button></div>
    <div class="nbw-scene" id="nbw-scene"><div class="nbw-floor" aria-hidden="true"></div><div class="nbw-ring" id="nbw-ring"></div><button type="button" class="nbw-arr l" data-act="nbwStep" data-v="-1" aria-label="Girar para a esquerda">‹</button><button type="button" class="nbw-arr r" data-act="nbwStep" data-v="1" aria-label="Girar para a direita">›</button></div>
    <div class="nbw-info" id="nbw-info" aria-live="polite"></div>
    <div class="nbw-hint meta">← → girar · Enter entrar · Backspace voltar · letra pula para o nome · Esc fechar</div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  // começa no caderno aberto
  const its = nbwItems(NBW.stack[0]), i0 = its.findIndex(x => x.id === NB.nb);
  nbwBuild(Math.max(0, i0), "open");
  const sc = $("#nbw-scene"); sc.addEventListener("pointerdown", nbwDown); sc.addEventListener("pointermove", nbwMove); sc.addEventListener("pointerup", nbwUp); sc.addEventListener("pointercancel", nbwUp);
  sc.addEventListener("wheel", e => { e.preventDefault(); NBW.wacc = (NBW.wacc || 0) + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); if (Math.abs(NBW.wacc) > 55) { nbwGo(NBW.idx + Math.sign(NBW.wacc)); NBW.wacc = 0; } }, { passive: false });
}
function nbwGeo() {
  const n = NBW.items.length, small = innerWidth < 720, cw = small ? 150 : 215, step = Math.min(360 / Math.max(n, 1), small ? 30 : 34), r = Math.min(small ? 640 : 1100, Math.max(small ? 230 : 300, (cw * .72) / Math.tan(step * Math.PI / 360)));
  return { n, cw, step, r };
}
function nbwCard(it, i) {
  const cnt = it.pages.length, sub = it.kids ? ` · ${it.kids} ${NBW.stack.length === 1 ? (it.kids === 1 ? "seção" : "seções") : (it.kids === 1 ? "divisória" : "divisórias")}` : "";
  const cls = it.k === "book" ? "book" : it.k === "sec" ? "tab" : "all";
  return `<button type="button" class="nbw-card ${cls}" data-i="${i}" style="--ch:${it.hue};--i:${i}" tabindex="-1" aria-label="${esc(it.name)}, ${cnt} página${cnt === 1 ? "" : "s"}${sub}">
    ${it.k === "book" ? `<span class="nbw-spine" aria-hidden="true"></span><span class="nbw-pages" aria-hidden="true"></span>` : `<span class="nbw-tabear" aria-hidden="true"></span>`}
    <span class="nbw-face"><span class="nbw-ico">${it.icon ? esc(it.icon) : `<i class="nbw-dot"></i>`}</span><b class="nbw-nm">${esc(it.name)}</b><span class="nbw-ct">${cnt} página${cnt === 1 ? "" : "s"}${sub}</span>${it.kids ? `<span class="nbw-in" aria-hidden="true">▾</span>` : ""}<span class="nbw-shine" aria-hidden="true"></span></span></button>`;
}
function nbwBuild(idx, how) {
  const lv = NBW.stack[NBW.stack.length - 1]; NBW.items = nbwItems(lv); const ring = $("#nbw-ring"); if (!ring) return;
  const g = nbwGeo(); NBW.geo = g; NBW.idx = clamp(idx, 0, Math.max(0, g.n - 1)); NBW.rot = -NBW.idx * g.step;
  ring.style.setProperty("--r", g.r + "px"); ring.style.setProperty("--cw", g.cw + "px");
  ring.innerHTML = g.n ? NBW.items.map((it, i) => nbwCard(it, i)).join("") : `<div class="nbw-empty">Nada aqui ainda.</div>`;
  $$(".nbw-card", ring).forEach((c, i) => { c.style.transform = `rotateY(${i * g.step}deg) translateZ(${g.r}px)`; });
  ring.classList.remove("in-back", "in-front", "spin"); void ring.offsetWidth;
  ring.classList.add(how === "back" ? "in-front" : how === "open" ? "spin" : "in-back"); nbwApply(true);
  // migalhas
  const cr = $("#nbw-crumb"); cr.innerHTML = NBW.stack.map((l, k) => `${k ? `<span class="sep">›</span>` : ""}<button type="button" class="${k === NBW.stack.length - 1 ? "on" : ""}" data-act="nbwCrumb" data-v="${k}">${k === 0 ? NB_WHEEL_IC + " " : ""}${esc(nbwLevelName(l))}</button>`).join("");
}
function nbwApply(noAnim) {
  const ring = $("#nbw-ring"), g = NBW.geo; if (!ring || !g) return;
  ring.style.transition = noAnim === "drag" || nbwCalm() ? "none" : "";
  ring.style.transform = `translateZ(calc(var(--r) * -1)) rotateY(${NBW.rot}deg)`;
  const cur = -NBW.rot / g.step;
  $$(".nbw-card", ring).forEach((c, i) => { let d = Math.abs(((i - cur) * g.step % 360 + 540) % 360 - 180); const f = Math.min(1, d / 90); c.style.opacity = d > 110 ? 0 : (1 - f * .72).toFixed(2); c.style.pointerEvents = d > 100 ? "none" : ""; c.style.filter = d < 4 ? "" : `brightness(${(1 - f * .45).toFixed(2)}) saturate(${(1 - f * .4).toFixed(2)})`; c.classList.toggle("front", i === NBW.idx && noAnim !== "drag"); });
  if (noAnim !== "drag") nbwInfo();
}
function nbwInfo() {
  const it = NBW.items[NBW.idx], box = $("#nbw-info"); if (!box) return; if (!it) { box.innerHTML = ""; return; }
  const pg = it.pages.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 6), deep = it.kids > 0 || it.k === "book" && nbSecs(it.id).length > 0;
  box.innerHTML = `<div class="nbw-ib"><div class="nbw-it" style="--ch:${it.hue}"><span>${it.icon ? esc(it.icon) : "📁"}</span><div><b>${esc(it.name)}</b><small>${it.pages.length} página${it.pages.length === 1 ? "" : "s"}${it.kids ? " · " + it.kids + (NBW.stack.length === 1 ? " seções" : " divisórias") : ""}</small></div></div>
    <div class="nbw-act">${deep ? `<button type="button" class="btn sm main" data-act="nbwEnter">Entrar ▾ <kbd>Enter</kbd></button><button type="button" class="btn sm" data-act="nbwOpen">Abrir ${it.k === "book" ? "caderno" : "aqui"} <kbd>Shift+Enter</kbd></button>` : `<button type="button" class="btn sm main" data-act="nbwOpen">Abrir <kbd>Enter</kbd></button>`}${NBW.stack.length > 1 ? `<button type="button" class="btn sm" data-act="nbwBack">▴ Voltar <kbd>⌫</kbd></button>` : ""}</div></div>
    ${pg.length ? `<div class="nbw-pl">${pg.map((n, k) => `<button type="button" data-act="nbwPage" data-id="${n.id}" style="--k:${k}"><span>${esc(n.icon || "📄")}</span>${esc(nbTitle(n))}</button>`).join("")}</div>` : `<div class="meta nbw-pl0">Ainda sem páginas aqui.</div>`}`;
}
function nbwGo(i) { const n = NBW.items.length; if (!n) return; const g = NBW.geo, cur = NBW.idx; let t = ((i % n) + n) % n; let d = t - cur; if (Math.abs(d) > n / 2 && n * g.step >= 359) d -= Math.sign(d) * n; NBW.idx = t; NBW.rot -= d * g.step; nbwApply(); }
function nbwLeave(how, then) {
  const ring = $("#nbw-ring"); if (!ring || NBW.busy) return; NBW.busy = true; const t = nbwCalm() ? 0 : 300;
  ring.classList.remove("in-back", "in-front", "spin"); ring.classList.add(how === "back" ? "out-back" : "out-front");
  setTimeout(() => { ring.classList.remove("out-back", "out-front"); NBW.busy = false; then(); }, t);
}
function nbwEnter() {
  const it = NBW.items[NBW.idx]; if (!it) return;
  if (it.k === "book" && nbSecs(it.id).length) { nbwLeave("front", () => { NBW.stack.push({ kind: "secs", nb: it.id, parent: "", from: NBW.idx }); nbwBuild(0, "enter"); }); return; }
  if (it.k === "sec" && it.kids) { nbwLeave("front", () => { NBW.stack.push({ kind: "secs", nb: it.nb, parent: it.id, from: NBW.idx }); nbwBuild(0, "enter"); }); return; }
  nbwOpen();
}
function nbwBack() { if (NBW.stack.length < 2) return nbwClose(); const lv = NBW.stack.pop(); nbwLeave("back", () => nbwBuild(lv.from || 0, "back")); }
function nbwClose(cb) {
  const ov = $("#nbw"); NBW.open = false; if (!ov) { if (cb) cb(); return; }
  ov.classList.remove("in"); ov.classList.add(cb ? "dive" : "out"); setTimeout(() => { ov.remove(); if (cb) cb(); }, nbwCalm() ? 0 : cb ? 420 : 220);
}
function nbwToNotes() { if (ui.view === "notas") render(); else location.hash = "#notas"; }
function nbwOpen() {
  const it = NBW.items[NBW.idx]; if (!it) return;
  nbwClose(() => { NB.nb = it.nb; NB.sec = it.k === "book" ? "" : it.id; NB.editSec = null; NB.graph = false; NB.tag = ""; NB.q = ""; NB.side = false; NB.pane = "list"; NB.sel = null; NB.focus = false; nbwToNotes(); toast("📍 " + (it.k === "book" ? it.name : ((nbBook(it.nb) || {}).name || "") + " › " + it.name.replace(/^Só /, ""))); });
}
acts.nbWheel = () => nbWheelOpen();
acts.nbwClose = () => nbwClose();
acts.nbwStep = el => nbwGo(NBW.idx + +el.dataset.v);
acts.nbwEnter = () => nbwEnter();
acts.nbwOpen = () => nbwOpen();
acts.nbwBack = () => nbwBack();
acts.nbwCrumb = el => { const k = +el.dataset.v; if (k >= NBW.stack.length - 1) return; const from = NBW.stack[k + 1].from || 0; nbwLeave("back", () => { NBW.stack = NBW.stack.slice(0, k + 1); nbwBuild(from, "back"); }); };
acts.nbwPage = el => { const id = el.dataset.id; nbwClose(() => { nbShow(id); nbwToNotes(); }); };
/* arrastar / tocar */
function nbwDown(e) { if (e.target.closest("button:not(.nbw-card)")) return; NBW.dr = { x: e.clientX, r0: NBW.rot, moved: 0, card: e.target.closest(".nbw-card") }; e.currentTarget.setPointerCapture(e.pointerId); }
function nbwMove(e) { const d = NBW.dr; if (!d) return; const dx = e.clientX - d.x; d.moved = Math.max(d.moved, Math.abs(dx)); if (d.moved < 6) return; NBW.rot = d.r0 + dx * .28; nbwApply("drag"); }
function nbwUp() {
  const d = NBW.dr; NBW.dr = null; if (!d) return; const g = NBW.geo;
  if (d.moved < 6) { if (d.card) { const i = +d.card.dataset.i; if (i === NBW.idx) nbwEnter(); else nbwGo(i); } return; }
  const n = NBW.items.length; let k = Math.round(-NBW.rot / g.step); NBW.rot = -k * g.step; NBW.idx = ((k % n) + n) % n; if (n * g.step < 359) { NBW.idx = clamp(k, 0, n - 1); NBW.rot = -NBW.idx * g.step; } nbwApply();
}
/* teclado */
document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === "KeyN") { e.preventDefault(); return NBW.open ? nbwClose() : nbWheelOpen(); }
  if (!NBW.open || !$("#nbw")) return; const k = e.key;
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (k === "Escape") { stop(); return nbwClose(); }
  if (k === "ArrowRight") { stop(); return nbwGo(NBW.idx + 1); } if (k === "ArrowLeft") { stop(); return nbwGo(NBW.idx - 1); }
  if (k === "Enter" || k === "ArrowDown") { if (e.target.closest && e.target.closest(".nbw-pl, .nbw-act, .nbw-crumb")) return; stop(); return e.shiftKey ? nbwOpen() : nbwEnter(); }
  if (k === "Backspace" || k === "ArrowUp") { stop(); return nbwBack(); }
  if (k === "Home") { stop(); return nbwGo(0); } if (k === "End") { stop(); return nbwGo(NBW.items.length - 1); }
  if (k.length === 1 && !e.ctrlKey && !e.metaKey && /\p{L}|\p{N}/u.test(k)) { stop(); const q = norm(k), n = NBW.items.length; for (let s = 1; s <= n; s++) { const i = (NBW.idx + s) % n; if (norm(NBW.items[i].name).startsWith(q)) return nbwGo(i); } }
  if (k === "Tab") { const f = $$("#nbw button:not([tabindex='-1'])"); if (!f.length) return; const i = f.indexOf(document.activeElement); stop(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
}, true);
addEventListener("resize", () => { if (NBW.open && $("#nbw-ring")) nbwBuild(NBW.idx, "none"); });
