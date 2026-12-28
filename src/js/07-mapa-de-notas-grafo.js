/* ---------- mapa de notas (grafo) ---------- */
function nbGraphHtml() {
  return `<div class="nb-bar"><b>🕸️ Mapa de notas</b><span class="spacer"></span><span class="meta nb-gleg">${state.notebooks.map(b => `<span><i style="--ch:${b.hue}"></i>${esc(b.name)}</span>`).join("")}</span><button class="btn sm" data-act="nbGraph">Fechar</button></div><div class="nb-gwrap"><svg id="nb-g" role="group" aria-label="Mapa das ligações entre as notas"></svg><div class="nb-gtip" id="nb-gtip" hidden></div><p class="meta nb-ghint" id="nb-ghint"></p></div>`;
}
function nbGraphStart() {
  const svg = $("#nb-g"); if (!svg) return; const W = svg.clientWidth || 800, H = svg.clientHeight || 500; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const ns = nbLive().slice(0, 150), idx = new Map(ns.map((n, i) => [n.id, i])), ed = [], seen = new Set(), deg = ns.map(() => 0);
  ns.forEach((n, i) => nbLinkNames(n).forEach(nm => { const t = nbResolve(nm); if (!t || !idx.has(t.id) || t.id === n.id) return; const j = idx.get(t.id), key = Math.min(i, j) + "_" + Math.max(i, j); if (seen.has(key)) return; seen.add(key); ed.push([i, j]); deg[i]++; deg[j]++; }));
  $("#nb-ghint").textContent = ns.length ? (ed.length ? `${ns.length} notas · ${ed.length} ligações. Arraste os pontos; clique para abrir.` : "Ainda sem ligações. Escreva [[nome de outra nota]] dentro de uma nota para conectá-las.") : "Crie notas para ver o mapa.";
  const P = ns.map((n, i) => ({ x: W / 2 + Math.cos(i * 2.4) * (30 + i * 5), y: H / 2 + Math.sin(i * 2.4) * (30 + i * 5), vx: 0, vy: 0 })), R = i => 6 + Math.min(deg[i], 8) * 1.6;
  svg.innerHTML = `<g>${ed.map(([a, b]) => `<line class="nb-ge"/>`).join("")}</g><g>${ns.map((n, i) => { const b = nbBook(n.nb); return `<g class="nb-gn${n.id === NB.sel ? " cur" : ""}" data-i="${i}" style="--ch:${b ? b.hue : 190}" tabindex="0" role="button" aria-label="${esc(nbTitle(n))}"><circle r="${R(i)}"/><text y="${R(i) + 12}" text-anchor="middle">${esc(nbTitle(n).slice(0, 22))}</text></g>`; }).join("")}</g>`;
  const lines = $$(".nb-ge", svg), nodes = $$(".nb-gn", svg); let it = 0, drag = -1, moved = 0;
  const paint = () => { ed.forEach(([a, b], k) => { const l = lines[k]; l.setAttribute("x1", P[a].x); l.setAttribute("y1", P[a].y); l.setAttribute("x2", P[b].x); l.setAttribute("y2", P[b].y); }); nodes.forEach((g, i) => g.setAttribute("transform", `translate(${P[i].x.toFixed(1)} ${P[i].y.toFixed(1)})`)); };
  const sim = () => {
    const k = Math.max(.15, 1 - it / 320);
    for (let i = 0; i < P.length; i++) { for (let j = i + 1; j < P.length; j++) { let dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d2 = dx * dx + dy * dy + .5; const f = 700 / d2; dx *= f; dy *= f; P[i].vx += dx; P[i].vy += dy; P[j].vx -= dx; P[j].vy -= dy; } P[i].vx += (W / 2 - P[i].x) * .03; P[i].vy += (H / 2 - P[i].y) * .03; }
    ed.forEach(([a, b]) => { const dx = P[b].x - P[a].x, dy = P[b].y - P[a].y, d = Math.hypot(dx, dy) || 1, f = (d - 80) * .03; P[a].vx += dx / d * f; P[a].vy += dy / d * f; P[b].vx -= dx / d * f; P[b].vy -= dy / d * f; });
    P.forEach((p, i) => { if (i === drag) { p.vx = p.vy = 0; return; } p.vx *= .8; p.vy *= .8; p.x = clamp(p.x + p.vx * k, 60, W - 60); p.y = clamp(p.y + p.vy * k, 20, H - 28); }); it++;
  };
  const step = () => { if (!document.body.contains(svg)) return; sim(); paint(); if (it < 340 || drag >= 0) requestAnimationFrame(step); };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches || state.settings.calm; if (reduced) { for (let q = 0; q < 300; q++) sim(); it = 340; paint(); } else requestAnimationFrame(step);
  const pt = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  svg.onpointerdown = e => { const g = e.target.closest(".nb-gn"); if (!g) return; drag = +g.dataset.i; moved = 0; svg.setPointerCapture(e.pointerId); it = Math.min(it, 200); requestAnimationFrame(step); };
  svg.onpointermove = e => { if (drag < 0) return; const [x, y] = pt(e); moved += Math.abs(x - P[drag].x) + Math.abs(y - P[drag].y); P[drag].x = clamp(x, 40, W - 40); P[drag].y = clamp(y, 20, H - 28); };
  svg.onpointerup = () => { if (drag < 0) return; const i = drag; drag = -1; if (moved < 6) nbShow(ns[i].id); };
  svg.onkeydown = e => { if (e.key === "Enter") { const g = e.target.closest(".nb-gn"); if (g) nbShow(ns[+g.dataset.i].id); } };
  svg.onpointerover = e => { const g = e.target.closest(".nb-gn"); svg.classList.toggle("hov", !!g); nodes.forEach(x => x.classList.remove("hi")); lines.forEach(x => x.classList.remove("hi")); if (!g) return; const i = +g.dataset.i; g.classList.add("hi"); ed.forEach(([a, b], k) => { if (a === i || b === i) { lines[k].classList.add("hi"); nodes[a].classList.add("hi"); nodes[b].classList.add("hi"); } }); };
  svg.onpointerleave = () => { svg.classList.remove("hov"); $$(".hi", svg).forEach(x => x.classList.remove("hi")); };
}
document.addEventListener("click", e => { const p = $("#nbpal"); if (p && !p.hidden && !e.target.closest("#nbpal, [data-act='nbPal']")) nbPalClose(); }, true);
document.addEventListener("toggle", e => { const d = e.target; if (!d || d.id !== "top-more" || !d.open) return; const m = d.querySelector(".tm-body"); m.style.right = "0px"; m.style.left = "auto"; const r = m.getBoundingClientRect(); if (r.left < 8) m.style.right = (r.left - 8) + "px"; else if (r.right > innerWidth - 8) m.style.right = (r.right - innerWidth + 8) + "px"; }, true);
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".tm-body > .btn"); if (b) setTimeout(() => { const d = $("#top-more"); if (d) d.open = false; }, 0); else if ($("#top-more") && $("#top-more").open && !e.target.closest("#top-more")) $("#top-more").open = false; });
document.addEventListener("mousedown", e => { if (e.target.closest("#nb-menu, .nb-tb, .nb-emo-g button, #nbpal, .nb-rib button")) e.preventDefault(); });

const nbSideRefresh = () => { const a = $(".nb-side"); if (a) a.innerHTML = nbSide(); };
/* status: Enter cria, arrastar reordena */
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target && e.target.id === "st_new") { e.preventDefault(); acts.stAdd(); } if (e.key === "Enter" && e.target && e.target.matches && e.target.matches("[data-in=stName]")) { e.preventDefault(); stRefresh(); } });
document.addEventListener("change", e => { if (e.target && e.target.matches && e.target.matches("[data-in=stName]")) { save(); render(); } });
(() => { let dId = null;
  document.addEventListener("dragstart", e => { const r = e.target.closest && e.target.closest(".st-row"); if (!r) return; if (e.target.closest("input")) { e.preventDefault(); return; } dId = r.dataset.st; e.dataTransfer.effectAllowed = "move"; try { e.dataTransfer.setData("text/plain", dId); } catch {} r.classList.add("dragging"); });
  document.addEventListener("dragover", e => { if (!dId) return; const r = e.target.closest && e.target.closest(".st-row"); $$(".st-row.dropb, .st-row.dropa").forEach(x => x.classList.remove("dropb", "dropa")); if (!r || r.dataset.st === dId) return; e.preventDefault(); const b = r.getBoundingClientRect(); r.classList.add(e.clientY < b.top + b.height / 2 ? "dropb" : "dropa"); });
  document.addEventListener("drop", e => { if (!dId) return; const r = e.target.closest && e.target.closest(".st-row"); const id = dId; dId = null; $$(".st-row").forEach(x => x.classList.remove("dropb", "dropa", "dragging")); if (!r || r.dataset.st === id) return; e.preventDefault(); const a = state.statuses, x = a.find(y => y.id === id); if (!x) return; a.splice(a.indexOf(x), 1); const b = r.getBoundingClientRect(); let k = a.findIndex(y => y.id === r.dataset.st); if (e.clientY >= b.top + b.height / 2) k++; a.splice(k, 0, x); stRefresh(); });
  document.addEventListener("dragend", () => { dId = null; $$(".st-row").forEach(x => x.classList.remove("dropb", "dropa", "dragging")); });
})();
/* teclado na lista de páginas: Tab/Shift+Tab recuam, Alt+↑/↓ reordenam, ↑/↓ navegam */
document.addEventListener("keydown", e => {
  if (ui.view !== "notas") return; const t = e.target;
  if (t && t.id && t.id.startsWith("nbsec_") && e.key === "Enter") { e.preventDefault(); return acts.nbSecEdit({ dataset: { id: t.id.slice(6) } }); }
  const rz = t && t.closest && t.closest(".nb-rz"); if (rz && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { e.preventDefault(); const k = rz.dataset.rz === "1" ? "nbW1" : "nbW2", cur = state.settings[k] ?? (k === "nbW1" ? 236 : 316); state.settings[k] = clamp(cur + (e.key === "ArrowRight" ? 16 : -16), k === "nbW1" ? 150 : 190, k === "nbW1" ? 460 : 620); save(); render(); const r2 = $(`.nb-rz[data-rz="${rz.dataset.rz}"]`); if (r2) r2.focus(); return; }
  const it = t && t.closest && t.closest(".nb-item"); if (!it || t !== it) return;
  if (e.key === "Tab" && nbHier()) { e.preventDefault(); NB.sel = it.dataset.id; return nbPgLv(it.dataset.id, e.shiftKey ? -1 : 1); }
  if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); if (nbHier()) { NB.sel = it.dataset.id; nbPgMv(it.dataset.id, e.key === "ArrowUp" ? -1 : 1); } return; }
  if (!e.altKey && !e.ctrlKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) { e.preventDefault(); const all = $$(".nb-item"), nx = all[all.indexOf(it) + (e.key === "ArrowUp" ? -1 : 1)]; if (nx) nx.focus(); }
});
/* alças para redimensionar as colunas do Notebook (como no OneNote) */
(function nbRz() {
  let d = null;
  document.addEventListener("pointerdown", e => { const h = e.target.closest && e.target.closest(".nb-rz"); if (!h || e.button > 0) return; e.preventDefault(); const nb = h.closest(".nb"), cs = getComputedStyle(nb); d = { k: h.dataset.rz, x: e.clientX, w1: parseFloat(cs.getPropertyValue("--nbw1")) || 0, w2: parseFloat(cs.getPropertyValue("--nbw2")) || 0, nb, h, c: null }; try { h.setPointerCapture(e.pointerId); } catch {} h.classList.add("on"); nb.classList.add("rzing"); });
  document.addEventListener("pointermove", e => { if (!d) return; const dx = e.clientX - d.x, tot = d.nb.clientWidth; let w1 = d.w1, w2 = d.w2;
    if (d.k === "1") w1 = d.w1 + dx; else w2 = d.w2 + dx;
    w1 = w1 < 100 ? 0 : clamp(w1, 150, 460); w2 = w2 < 110 ? 0 : clamp(w2, 190, 620);
    if (tot - w1 - w2 < 380) { if (d.k === "1") w1 = Math.max(0, tot - 380 - w2); else w2 = Math.max(0, tot - 380 - w1); }
    d.nb.style.setProperty("--nbw1", w1 + "px"); d.nb.style.setProperty("--nbw2", w2 + "px"); d.nb.classList.toggle("nside", !w1); d.nb.classList.toggle("nlist", !w2); d.c = [w1, w2]; });
  const end = () => { if (!d) return; const c = d.c; d.h.classList.remove("on"); d.nb.classList.remove("rzing"); d = null; if (c) { state.settings.nbW1 = c[0]; state.settings.nbW2 = c[1]; save(); if (!c[0] || !c[1]) toast(!c[0] ? "Cadernos ocultos: arraste a borda ou use ☰ para mostrar" : "Lista de páginas oculta: arraste a borda ou use ‹ Páginas para mostrar"); } };
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
  document.addEventListener("dblclick", e => { const h = e.target.closest && e.target.closest(".nb-rz"); if (!h) return; delete state.settings[h.dataset.rz === "1" ? "nbW1" : "nbW2"]; save(); render(); });
})();
const nbReEsc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ---------- configurações, ajuda, pendências ---------- */

/* ===== Queimar cartão: folha de caderno pegando fogo e virando cinza ===== */
function burnCard(id) {
  try {
    if (state.settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = document.querySelector('.card[data-id="' + id + '"]'); const t = task(id); if (!el || !t) return;
    const r = el.getBoundingClientRect(); if (r.width < 40 || r.height < 20 || r.bottom < 0 || r.top > innerHeight) return;
    const W = Math.round(r.width), H = Math.round(r.height), PAD = 70, dpr = Math.min(2, devicePixelRatio || 1);
    const box = document.createElement("div"); box.className = "burn-box"; box.style.cssText = `left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px`;
    const paper = document.createElement("div"); paper.className = "burn-paper"; paper.innerHTML = `<i class="bp-m"></i><span>${esc(t.title)}</span>`;
    const fx = document.createElement("canvas"); fx.className = "burn-fx"; fx.width = (W + PAD * 2) * dpr; fx.height = (H + PAD * 2) * dpr; fx.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${W + PAD * 2}px;height:${H + PAD * 2}px`;
    box.append(paper, fx); document.body.append(box);
    const mk = document.createElement("canvas"); mk.width = Math.ceil(W / 2); mk.height = Math.ceil(H / 2); const mc = mk.getContext("2d");
    const fc = fx.getContext("2d"); fc.scale(dpr, dpr);
    const seed = Math.random() * 100, DUR = 1500, parts = []; let t0 = 0;
    const noise = (x, tt) => Math.sin(x * .09 + seed) * 7 + Math.sin(x * .23 + seed * 2 + tt * 5) * 4 + Math.sin(x * .55 + tt * 11) * 2;
    const frame = now => {
      if (!t0) t0 = now; const k = Math.min(1, (now - t0) / DUR), e = k * k * (3 - 2 * k), tt = k;
      const front = H + 14 - e * (H + 44); // frente do fogo sobe de baixo para cima
      mc.clearRect(0, 0, mk.width, mk.height); mc.fillStyle = "#000";
      mc.beginPath(); mc.moveTo(0, 0); for (let x = 0; x <= W; x += 4) mc.lineTo(x / 2, (front + noise(x, tt)) / 2); mc.lineTo(W / 2, 0); mc.closePath(); mc.fill();
      const url = `url(${mk.toDataURL()})`; paper.style.webkitMaskImage = paper.style.maskImage = url; paper.style.webkitMaskSize = paper.style.maskSize = "100% 100%";
      fc.clearRect(0, 0, W + PAD * 2, H + PAD * 2); fc.save(); fc.translate(PAD, PAD);
      // faixa chamuscada e brasa na borda
      const inten = Math.max(0, Math.min(1, (front - 2) / 34)); for (let x = 0; x < W; x += 3) { const y = front + noise(x, tt); if (y > H + 6 || y < -4 || inten <= 0) continue;
        const g = fc.createLinearGradient(0, y - 16, 0, y + 5); g.addColorStop(0, "rgba(40,20,5,0)"); g.addColorStop(.55, `rgba(70,28,6,${.85 * inten})`); g.addColorStop(.8, `rgba(255,120,20,${.95 * inten})`); g.addColorStop(1, "rgba(255,230,120,.0)");
        fc.fillStyle = g; fc.fillRect(x, y - 16, 3.4, 21);
        if (Math.random() < .5 * inten) parts.push({ x, y, vx: (Math.random() - .5) * .8, vy: -(.6 + Math.random() * 1.9), l: 0, m: 22 + Math.random() * 22, s: 1 + Math.random() * 2.4, ash: Math.random() < .35 });
        if (Math.random() < .025 * inten) parts.push({ x, y, vx: (Math.random() - .5) * .3, vy: -(1 + Math.random() * 1), l: 0, m: 14 + Math.random() * 12, s: 3 + Math.random() * 4, fl: true }); }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.l++; q.x += q.vx + Math.sin(q.l * .2 + q.y) * .3; q.y += q.vy; q.vy *= .985; const edge = Math.max(0, Math.min(1, (q.y + PAD - 6) / 40)); const a = (1 - q.l / q.m) * edge; if (a <= 0 || q.l > q.m) { parts.splice(i, 1); continue; }
        if (q.fl) { const g = fc.createRadialGradient(q.x, q.y, 0, q.x, q.y, Math.max(.1, q.s * 2)); g.addColorStop(0, `rgba(255,220,100,${a * .7})`); g.addColorStop(.5, `rgba(255,110,20,${a * .35})`); g.addColorStop(1, "rgba(255,60,0,0)"); fc.fillStyle = g; fc.beginPath(); fc.arc(q.x, q.y, Math.max(.1, q.s * 2), 0, 7); fc.fill(); }
        else { fc.fillStyle = q.ash ? `rgba(60,55,50,${a * .8})` : `rgba(255,${120 + a * 120 | 0},40,${a})`; fc.fillRect(q.x, q.y, q.s, q.s); } }
      fc.restore();
      if (k < 1 || parts.length) { if (now - t0 < DUR + 900) { if (k >= 1) fx.style.opacity = Math.max(0, parts.length / 40).toFixed(2); return requestAnimationFrame(frame); } }
      box.remove();
    };
    requestAnimationFrame(frame);
  } catch (e) {}
}
/* ===== Bloqueio do app: senha ou padrão, com animação de TV de tubo e cadeado ===== */
var LK = { ready: false, fails: 0, until: 0, busy: false, hiddenAt: 0, tm: 0 };
function lkCfg() { try { const L = state.settings && state.settings.lock; if (L && L.h) return L; if (!LK.ready) return JSON.parse(localStorage.getItem("orbita_lock") || "null"); } catch {} return null; }
function lkOn() { return !!(state.settings.lock && state.settings.lock.h); }
function lkLocked() { return document.documentElement.dataset.locked === "1"; }
function lkAnim() { return !(state.settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches); }
function lkMirror() {
  if (!LK.ready) return;
  try { const L = state.settings.lock; if (L && L.h) localStorage.setItem("orbita_lock", JSON.stringify({ t: L.t, s: L.s, h: L.h })); else { localStorage.removeItem("orbita_lock"); localStorage.removeItem("orbita_bio"); if (lkLocked()) lkReveal(false); } } catch {}
}
async function lkHash(secret, salt) {
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""), te = new TextEncoder();
  try { if (crypto && crypto.subtle) { const k = await crypto.subtle.importKey("raw", te.encode(secret), "PBKDF2", false, ["deriveBits"]); return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: te.encode(salt), iterations: 150000 }, k, 256)); } } catch {}
  let h = 2166136261; for (let r = 0; r < 3000; r++) for (const c of secret + "|" + salt) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return "f" + h.toString(16);
}
const LK_SVG = `<svg class="padlock" viewBox="0 0 64 64" aria-hidden="true"><g class="shackle"><path d="M20 30V21a12 12 0 0 1 24 0v9" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round"/></g><rect class="pl-body" x="12" y="29" width="40" height="29" rx="7" fill="currentColor"/><circle cx="32" cy="42" r="4.3" fill="#05070b"/><rect x="30.2" y="43" width="3.6" height="8" rx="1.8" fill="#05070b"/></svg>`;
const PAT_SVG = `<div class="pat"><svg viewBox="0 0 240 240" class="pat-svg" aria-label="Grade de 9 pontos para o padrão"><polyline class="pat-line" points=""/>${Array.from({ length: 9 }, (_, i) => `<circle class="pat-dot" cx="${40 + (i % 3) * 80}" cy="${40 + Math.floor(i / 3) * 80}" r="9"/><circle class="pat-hit" cx="${40 + (i % 3) * 80}" cy="${40 + Math.floor(i / 3) * 80}" r="30"/>`).join("")}</svg></div>`;
function patPad(root, onDone) {
  const svg = $(".pat-svg", root), line = $(".pat-line", svg), dots = $$(".pat-dot", svg); let seq = [], drawing = false, pt = null;
  const P = i => [40 + (i % 3) * 80, 40 + Math.floor(i / 3) * 80];
  const toSvg = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) * 240 / r.width, (e.clientY - r.top) * 240 / r.height]; };
  const draw = () => { const pts = seq.map(P); if (drawing && pt) pts.push(pt); line.setAttribute("points", pts.map(q => q.join(",")).join(" ")); dots.forEach((d, i) => d.classList.toggle("on", seq.includes(i))); };
  const hit = q => { for (let i = 0; i < 9; i++) { const c = P(i); if (!seq.includes(i) && Math.hypot(q[0] - c[0], q[1] - c[1]) < 28) { seq.push(i); try { navigator.vibrate && navigator.vibrate(8); } catch {} } } };
  svg.addEventListener("pointerdown", e => { e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch {} if (svg.dataset.busy) return; seq = []; drawing = true; pt = toSvg(e); hit(pt); draw(); });
  svg.addEventListener("pointermove", e => { if (!drawing) return; pt = toSvg(e); hit(pt); draw(); });
  const end = () => { if (!drawing) return; drawing = false; pt = null; draw(); if (seq.length) { svg.dataset.busy = "1"; onDone(seq.slice()); } };
  svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", end);
  return { flash(cls) { svg.classList.add(cls); setTimeout(() => { svg.classList.remove(cls); seq = []; draw(); delete svg.dataset.busy; }, 650); }, free() { seq = []; draw(); delete svg.dataset.busy; } };
}
const lkSecret = (t, v) => t === "pat" ? "P:" + v.join("") : "S:" + v;
function lkRender(boot) {
  const L = lkCfg(); if (!L) return; const el = $("#lockscreen"), pat = L.t === "pat";
  el.className = boot && lkAnim() ? "boot" : "";
  el.innerHTML = `<div class="ls-in">${LK_SVG}<h2>Órbita bloqueado</h2><p class="ls-msg" id="ls-msg">${pat ? "Desenhe seu padrão para entrar" : "Digite sua senha para entrar"}</p>${pat ? PAT_SVG : `<form class="ls-form" id="ls-form" autocomplete="off"><input type="password" id="ls-pw" class="inp" placeholder="Senha" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Senha"><button class="btn main" type="submit">Entrar</button></form>`}</div>`;
  if (bioId() && bioOk()) { $(".ls-in", el).insertAdjacentHTML("beforeend", `<button class="btn ls-bio" id="ls-bio" type="button">${ic("lock")}Usar biometria</button>`); $("#ls-bio").addEventListener("click", () => lkBio(false)); setTimeout(() => lkBio(true), boot && lkAnim() ? 1100 : 500); }
  if (pat) { const pad = patPad(el, seq => lkTry("P:" + seq.join(""), pad)); }
  else { const f = $("#ls-form"), i = $("#ls-pw"); f.addEventListener("submit", e => { e.preventDefault(); if (i.value) lkTry("S:" + i.value, { flash: c => { f.classList.add(c); setTimeout(() => { f.classList.remove(c); i.value = ""; i.focus(); }, 500); } }); }); setTimeout(() => i.focus({ preventScroll: true }), boot && lkAnim() ? 900 : 50); }
}
function lkMsg(t, bad) { const m = $("#ls-msg"); if (m) { m.textContent = t; m.classList.toggle("bad", !!bad); } }
async function lkTry(secret, pad) {
  if (LK.busy) return; const L = lkCfg(); if (!L) return;
  if (Date.now() < LK.until) { pad.flash("bad"); return; }
  LK.busy = true; const ok = (await lkHash(secret, L.s)) === L.h; LK.busy = false;
  if (ok) { LK.fails = 0; return lkUnlock(); }
  LK.fails++; pad.flash("bad"); try { navigator.vibrate && navigator.vibrate([40, 40, 40]); } catch {}
  if (LK.fails >= 5) { LK.until = Date.now() + 30000; LK.fails = 0; const tick = () => { const r = Math.ceil((LK.until - Date.now()) / 1000); if (r <= 0) return lkMsg(L.t === "pat" ? "Desenhe seu padrão para entrar" : "Digite sua senha para entrar"); lkMsg("Muitas tentativas. Aguarde " + r + " s", true); setTimeout(tick, 500); }; tick(); }
  else lkMsg((L.t === "pat" ? "Padrão incorreto" : "Senha incorreta") + ". Restam " + (5 - LK.fails) + " tentativas", true);
}
function lkInert(on) { $$("body > *:not(#lockscreen):not(#crtfx)").forEach(e => { if (on) e.setAttribute("inert", ""); else e.removeAttribute("inert"); }); }
function lkUnlock() {
  const el = $("#lockscreen"), pl = $(".padlock", el); if (pl) pl.classList.add("open"); lkMsg("Aberto", false); el.classList.add("ok");
  setTimeout(() => lkReveal(true), lkAnim() ? 700 : 0);
}
function lkReveal(anim) {
  const r = document.documentElement, b = document.body, fx = $("#crtfx"); r.removeAttribute("data-locked"); lkInert(false); $("#lockscreen").className = "";
  if (anim && lkAnim()) { r.classList.add("crt"); b.classList.add("crt-on"); fx.className = "on"; setTimeout(() => { b.classList.remove("crt-on"); r.classList.remove("crt"); fx.className = ""; }, 850); }
  setTimeout(() => { try { document.activeElement && document.activeElement.blur(); } catch {} }, 0);
}
function lkLock(animate) {
  if (!lkOn()) return; if (lkLocked() || LK.busy2) return;
  if (ui.overlay || ui.drawer) closeLayer(); { const m = $("#board-menu"); if (m) m.open = false; }
  const r = document.documentElement, b = document.body, fx = $("#crtfx"), go = () => { lkRender(false); r.setAttribute("data-locked", "1"); lkInert(true); b.classList.remove("crt-off"); r.classList.remove("crt"); fx.className = "";
    const el = $("#lockscreen"), pl = $(".padlock", el); if (pl && lkAnim() && animate) { el.classList.add("closing"); pl.classList.add("open"); setTimeout(() => pl.classList.remove("open"), 260); setTimeout(() => pl.classList.add("clack"), 760); } LK.busy2 = false; };
  if (animate && lkAnim()) { LK.busy2 = true; r.classList.add("crt"); b.classList.add("crt-off"); fx.className = "off"; setTimeout(go, 760); } else go();
}
/* cor do ícone do botão Atualizar: escolhe preto ou branco conforme o destaque do tema, para sempre ter contraste */
function updInk() { try { const r = document.documentElement, c = getComputedStyle(r).getPropertyValue("--accent").trim(); if (!c) return; const cv = updInk.cv || (updInk.cv = document.createElement("canvas")); cv.width = cv.height = 1; const x = cv.getContext("2d"); x.clearRect(0, 0, 1, 1); x.fillStyle = "#000"; x.fillStyle = c; x.fillRect(0, 0, 1, 1); const [R, G, B] = x.getImageData(0, 0, 1, 1).data, f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, L = .2126 * f(R) + .7152 * f(G) + .0722 * f(B); r.style.setProperty("--upd-ink", (1.05 / (L + .05)) >= ((L + .05) / .05) ? "#ffffff" : "#111111"); } catch {} }
new MutationObserver(() => requestAnimationFrame(updInk)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin", "data-theme"] }); requestAnimationFrame(updInk);
/* ===== modo fundo: botão do olho esconde o quadro e mostra só a animação ===== */
const REST = { busy: false, hintT: 0, since: 0 };
const restOn = () => document.documentElement.hasAttribute("data-rest");
function restTv(mid, done) { const r = document.documentElement, b = document.body, fx = $("#crtfx"); if (!lkAnim()) { mid(); done && done(); return; } REST.busy = true; r.classList.add("crt"); b.classList.add("crt-off"); fx.className = "off";
  setTimeout(() => { b.classList.remove("crt-off"); mid(); b.classList.add("crt-on"); fx.className = "on"; setTimeout(() => { b.classList.remove("crt-on"); r.classList.remove("crt"); fx.className = ""; REST.busy = false; done && done(); }, 850); }, 760); }
function restEnter() { if (restOn() || REST.busy || lkLocked()) return; if (ui.overlay || ui.drawer) closeLayer(); { const m = $("#board-menu"); if (m) m.open = false; } try { document.activeElement && document.activeElement.blur(); } catch {}
  restTv(() => { document.documentElement.setAttribute("data-rest", ""); let b = $("#rest-exit"); if (!b) { b = document.createElement("button"); b.id = "rest-exit"; b.type = "button"; b.setAttribute("aria-label", "Sair do modo fundo"); b.innerHTML = ic("eye"); b.title = "Voltar ao quadro"; document.body.appendChild(b); } const r = $("#btn-rest") && $("#btn-rest").getBoundingClientRect(); if (r && r.width) { b.style.top = r.top + "px"; b.style.left = r.left + "px"; b.style.right = "auto"; b.style.width = r.width + "px"; b.style.height = r.height + "px"; } }); }
function restExit() { if (!restOn() || REST.busy) return; restTv(() => document.documentElement.removeAttribute("data-rest")); }
(function () {
  addEventListener("keydown", e => { if (!restOn()) return; e.preventDefault(); e.stopPropagation(); if (!REST.busy && e.key === "Escape") restExit(); }, true);
  ["pointerdown", "pointerup", "click", "dblclick", "contextmenu", "wheel"].forEach(ev => addEventListener(ev, e => { if (!restOn() && !REST.busy) return; if (e.target instanceof Element && e.target.closest("#rest-exit")) { if (ev === "click" && !REST.busy) restExit(); return; } e.preventDefault(); e.stopPropagation(); }, { capture: true, passive: false }));
})();

/* ===== calendário próprio para os campos de data: a semana começa na segunda-feira ===== */
const DP = { el: null, inp: null, y: 0, m: 0 };
function dpClose() { if (DP.el) DP.el.remove(); DP.el = null; DP.inp = null; }
function dpSet(v) { const i = DP.inp; if (!i) return; i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); dpClose(); }
function dpRender() {
  const { y, m } = DP, f = new Date(y, m, 1), off = (f.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), today = ymd(new Date()), sel = (DP.inp.value || "").slice(0, 10);
  let c = ""; for (let i = 0; i < off; i++) c += "<span></span>";
  for (let d = 1; d <= days; d++) { const k = `${y}-${pad2(m + 1)}-${pad2(d)}`, wd = (off + d - 1) % 7; c += `<button type="button" class="dp-d${k === today ? " td" : ""}${k === sel ? " on" : ""}${wd > 4 ? " we" : ""}" data-dp="${k}" aria-label="${d} de ${MESES[m]}">${d}</button>`; }
  DP.el.innerHTML = `<div class="dp-h"><button type="button" data-dpn="-1" aria-label="Mês anterior">‹</button><b>${MESES[m]} ${y}</b><button type="button" data-dpn="1" aria-label="Próximo mês">›</button></div><div class="dp-g">${["seg", "ter", "qua", "qui", "sex", "sáb", "dom"].map(x => `<i>${x}</i>`).join("")}${c}</div><div class="dp-f"><button type="button" data-dp="${today}">Hoje</button><button type="button" data-dp="">Limpar</button></div>`;
}
function dpOpen(inp) { dpClose(); DP.inp = inp; const v = /^\d{4}-\d{2}-\d{2}/.test(inp.value || "") ? new Date(inp.value.slice(0, 10) + "T12:00:00") : new Date(); DP.y = v.getFullYear(); DP.m = v.getMonth(); DP.el = document.createElement("div"); DP.el.className = "dp-pop"; DP.el.setAttribute("role", "dialog"); DP.el.setAttribute("aria-label", "Escolher data"); document.body.appendChild(DP.el); dpRender();
  const r = inp.getBoundingClientRect(), W = DP.el.offsetWidth, H = DP.el.offsetHeight; let x = Math.min(Math.max(8, r.left), innerWidth - W - 8), y = r.bottom + 6; if (y + H > innerHeight - 8) y = Math.max(8, r.top - H - 6); DP.el.style.left = x + "px"; DP.el.style.top = y + "px"; }
const isDateInp = t => t instanceof HTMLInputElement && t.type === "date" && !t.disabled && !t.readOnly;
["pointerdown", "mousedown", "touchstart"].forEach(ev => document.addEventListener(ev, e => { const t = e.target; if (DP.el && DP.el.contains(t)) { if (ev !== "touchstart") e.preventDefault(); return; } if (isDateInp(t)) { if (e.cancelable) e.preventDefault(); if (ev === "pointerdown") { if (DP.inp === t) dpClose(); else dpOpen(t); } return; } if (DP.el && ev === "pointerdown") dpClose(); }, { capture: true, passive: false }));
document.addEventListener("click", e => { if (isDateInp(e.target)) { e.preventDefault(); return; } if (!DP.el) return; const b = e.target.closest && e.target.closest("[data-dp],[data-dpn]"); if (b && DP.el.contains(b)) { e.preventDefault(); e.stopPropagation(); if (b.dataset.dpn) { DP.m += +b.dataset.dpn; if (DP.m < 0) { DP.m = 11; DP.y--; } if (DP.m > 11) { DP.m = 0; DP.y++; } dpRender(); } else dpSet(b.dataset.dp); } }, true);
document.addEventListener("keydown", e => { if (DP.el && e.key === "Escape") { e.stopPropagation(); e.preventDefault(); dpClose(); } }, true);
addEventListener("resize", dpClose); document.addEventListener("scroll", e => { if (DP.el && !DP.el.contains(e.target)) dpClose(); }, true);

/* ===== gaveta da tarefa: arrastar a borda esquerda muda a largura; dois cliques na borda voltam ao padrão ===== */
(function () {
  let d = null; const isMob = () => document.documentElement.dataset.layout === "mobile" || matchMedia("(max-width: 720px)").matches;
  const edge = e => { const dr = e.target instanceof Element && e.target.closest(".drawer"); if (!dr || isMob()) return null; const r = dr.getBoundingClientRect(); return e.clientX - r.left <= 8 ? dr : null; };
  document.addEventListener("pointerdown", e => { const dr = edge(e); if (!dr || e.button !== 0) return; e.preventDefault(); e.stopPropagation(); d = { x: e.clientX, w: dr.getBoundingClientRect().width }; document.documentElement.classList.add("dw-drag"); }, true);
  addEventListener("pointermove", e => { if (!d) return; const w = Math.round(Math.max(360, Math.min(innerWidth * .96, d.w + (d.x - e.clientX)))); document.documentElement.style.setProperty("--dw", w + "px"); d.nw = w; }, true);
  addEventListener("pointerup", () => { if (!d) return; if (d.nw) { state.settings.drawerW = d.nw; save(); } d = null; document.documentElement.classList.remove("dw-drag"); }, true);
  document.addEventListener("dblclick", e => { if (!edge(e)) return; e.preventDefault(); delete state.settings.drawerW; save(); document.documentElement.style.removeProperty("--dw"); toast("Painel da tarefa no tamanho padrão"); }, true);
})();

/* ===== arrastar a borda direita de uma coluna muda o tamanho de todas as colunas e cartões ===== */
(function () {
  let d = null; const isMob = () => document.documentElement.dataset.layout === "mobile" || matchMedia("(max-width: 720px)").matches;
  const edge = e => { const c = e.target instanceof Element && e.target.closest(".board .col"); if (!c || isMob()) return null; const r = c.getBoundingClientRect(); return r.right - e.clientX <= 8 && r.right - e.clientX >= -4 ? c : null; };
  document.addEventListener("pointermove", e => { if (d) return; const c = edge(e); document.documentElement.classList.toggle("cw-hover", !!c); }, true);
  document.addEventListener("pointerdown", e => { const c = edge(e); if (!c || e.button !== 0) return; e.preventDefault(); e.stopPropagation(); d = { x: e.clientX, w: c.getBoundingClientRect().width, v: +state.settings.cardSize || 100 }; document.documentElement.classList.add("cw-drag"); }, true);
  addEventListener("pointermove", e => { if (!d) return; const v = Math.round(Math.max(70, Math.min(160, d.v * (d.w + e.clientX - d.x) / d.w)) / 5) * 5; if (v !== state.settings.cardSize) { state.settings.cardSize = v; document.documentElement.style.setProperty("--cs", (v / 100).toFixed(2)); csSync(); } }, true);
  addEventListener("pointerup", () => { if (!d) return; d = null; save(); document.documentElement.classList.remove("cw-drag"); }, true);
})();
/* Enter nos campos da janela Tipos de serviço */
document.addEventListener("keydown", e => { if (e.key !== "Enter" || ui.overlay !== "tipos" || e.isComposing) return; const id = e.target && e.target.id;
  if (id === "tia") { e.preventDefault(); acts.tiAdd(e.target); } else if (id === "tfnn") { e.preventDefault(); const b = $("[data-act=tfNew]"); if (b) acts.tfNew(b); } else if (id === "tn_name") { e.preventDefault(); acts.tipoCreate(); } });
/* ===== biometria (WebAuthn, autenticador do aparelho) ===== */
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))), unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const bioId = () => { try { return localStorage.getItem("orbita_bio") || ""; } catch { return ""; } };
const bioOk = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
async function bioEnroll() {
  const ch = crypto.getRandomValues(new Uint8Array(32)), cr = await navigator.credentials.create({ publicKey: { challenge: ch, rp: { name: "Órbita Kanban", id: location.hostname }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "orbita", displayName: "Órbita" }, pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }], authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000, attestation: "none" } });
  localStorage.setItem("orbita_bio", b64(cr.rawId));
}
async function bioCheck() {
  const id = bioId(); if (!id) return false;
  const a = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname, allowCredentials: [{ type: "public-key", id: unb64(id), transports: ["internal"] }], userVerification: "required", timeout: 60000 } });
  return !!a;
}
async function lkBio(auto) {
  if (LK.bioBusy || !lkLocked() || Date.now() < LK.until) return; LK.bioBusy = true;
  try { if (await bioCheck()) { LK.fails = 0; LK.bioBusy = false; return lkUnlock(); } } catch (e) { if (!auto || (e && e.name !== "NotAllowedError")) lkMsg("Biometria não reconhecida. Use o código", true); }
  LK.bioBusy = false;
}
function lkSection() {
  const L = state.settings.lock, on = !!(L && L.h), seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(L && L.auto || "manual") === String(v) ? "on" : ""}" data-act="lkAuto" data-v="${v}">${l}</button>`).join("")}</div>`;
  if (!on) return `<p class="meta" style="margin:0 0 8px">Proteja o app com uma <b>senha</b> ou um <b>padrão</b> de pontos, como no Android. Ao abrir o app (ou ao tocar em bloquear) ele pede o código, com a animação de TV de tubo e cadeado.</p>
    <div class="set-row"><button class="btn main" data-act="lkSetup" data-v="pwd">${ic("lock")}Definir senha</button><button class="btn" data-act="lkSetup" data-v="pat">${ic("lock")}Definir padrão</button></div>
    <p class="meta" style="margin:8px 0 0">Aviso: é uma trava de privacidade na tela. Ela não criptografa os dados guardados no navegador. Se esquecer o código, será preciso limpar os dados do site (faça antes um backup ou use a sincronização).</p>`;
  return `<div class="set-row"><span class="lk-state">${ic("lock")} Ativo · ${L.t === "pat" ? "padrão" : "senha"}</span><button class="btn" data-act="lock">Bloquear agora</button></div>
    <div class="set-row"><span class="lbl" style="width:110px">Bloquear sozinho</span>${seg("auto", [["manual", "Só manual"], ["hide", "Ao sair do app"], ["1", "Após 1 min"], ["5", "Após 5 min"], ["15", "Após 15 min"]])}</div>
    ${bioOk() ? `<div class="set-row"><span class="lbl" style="width:110px">Biometria</span><button class="btn ${bioId() ? "on" : ""}" data-act="bioToggle">${bioId() ? "Ligada neste aparelho · desligar" : "Ligar impressão digital / rosto"}</button></div>` : ""}
    <div class="set-row"><button class="btn" data-act="lkSetup" data-v="pwd">Trocar por senha</button><button class="btn" data-act="lkSetup" data-v="pat">Trocar por padrão</button><button class="btn danger" data-act="lkSetup" data-v="off">Remover bloqueio</button></div>
    <p class="meta" style="margin:6px 0 0">Ao abrir o app ele sempre pede o código. Atalho para bloquear: <kbd>Alt</kbd> + <kbd>L</kbd>.</p>`;
}
function lkFlow(goal) {
  const cur = state.settings.lock && state.settings.lock.h ? state.settings.lock : null, steps = [];
  if (cur) steps.push({ k: "verify", t: cur.t }); if (goal !== "off") { steps.push({ k: "new", t: goal }); steps.push({ k: "confirm", t: goal }); }
  let i = 0, first = null; ui.overlay = "lkset";
  const title = st => ({ verify: "Confirme o código atual", new: goal === "pat" ? "Novo padrão" : "Nova senha", confirm: goal === "pat" ? "Desenhe de novo para confirmar" : "Repita a senha" })[st.k];
  const show = (msg, bad) => { const st = steps[i], pat = st.t === "pat";
    $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal lk-modal" role="dialog" aria-label="Bloqueio"><div class="d-head" style="border-top:0"><h2>${title(st)}</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body" style="display:grid;gap:12px;justify-items:center;padding:18px">
      <p class="ls-msg ${bad ? "bad" : ""}" id="lk-msg">${esc(msg || (pat ? (st.k === "new" ? "Ligue pelo menos 4 pontos" : st.k === "verify" ? "Desenhe o padrão atual" : "Repita o mesmo padrão") : (st.k === "new" ? "Use pelo menos 4 caracteres" : st.k === "verify" ? "Digite a senha atual" : "Digite a mesma senha")))}</p>
      ${pat ? PAT_SVG : `<form id="lk-form" class="ls-form" autocomplete="off"><input type="password" class="inp" id="lk-pw" placeholder="Senha" autocomplete="new-password" spellcheck="false" aria-label="Senha"><button class="btn main" type="submit">Continuar</button></form>`}</div></div>`;
    const m = $(".lk-modal"), flash = c => { m.classList.add(c); setTimeout(() => m.classList.remove(c), 500); };
    const submit = async v => { const raw = lkSecret(st.t, v), len = pat ? v.length : v.length;
      if (st.k === "verify") { if ((await lkHash(raw, cur.s)) !== cur.h) return { bad: "Código incorreto" }; return { next: true }; }
      if (st.k === "new") { if (len < 4) return { bad: pat ? "Ligue pelo menos 4 pontos" : "Use pelo menos 4 caracteres" }; first = raw; return { next: true }; }
      if (raw !== first) { i = steps.length - 2; return { back: pat ? "Os padrões não conferem. Desenhe de novo" : "As senhas não conferem. Digite de novo" }; }
      return { done: raw }; };
    const handle = async (v, pad) => { const r = await submit(v);
      if (r.bad) { if (pad) pad.flash("bad"); else { flash("shake"); } $("#lk-msg").textContent = r.bad; $("#lk-msg").classList.add("bad"); const pw = $("#lk-pw"); if (pw) { pw.value = ""; pw.focus(); } return; }
      if (r.back) return show(r.back, true);
      if (r.next) { i++; return show(); }
      const salt = Array.from(crypto.getRandomValues(new Uint8Array(12)), x => x.toString(16).padStart(2, "0")).join("");
      state.settings.lock = { t: goal, s: salt, h: await lkHash(r.done, salt), auto: (cur && cur.auto) || "manual" }; save(); applySettings(); closeLayer(); toast("Bloqueio ativado. Toque no cadeado do topo (ou Alt+L) para bloquear."); openSettings(); };
    if (pat) { const pad = patPad(m, seq => handle(seq, pad)); } else { const f = $("#lk-form"), inp = $("#lk-pw"); f.addEventListener("submit", e => { e.preventDefault(); if (inp.value) handle(inp.value); }); setTimeout(() => inp.focus(), 60); }
  };
  if (goal === "off" && !cur) return;
  if (goal === "off") { steps.push({ k: "done" }); }
  // remover: só precisa confirmar o código atual
  if (goal === "off") { const st0 = steps[0], pat = st0.t === "pat"; steps.length = 1;
    const sub = async v => { const raw = lkSecret(st0.t, v); if ((await lkHash(raw, cur.s)) !== cur.h) return false; state.settings.lock = null; save(); applySettings(); closeLayer(); toast("Bloqueio removido"); openSettings(); return true; };
    $("#layer").innerHTML = `<div class="scrim" data-act="close"></div><div class="modal lk-modal" role="dialog" aria-label="Remover bloqueio"><div class="d-head" style="border-top:0"><h2>Remover o bloqueio</h2><span class="spacer"></span><button class="icon-btn" data-act="close" aria-label="Fechar">${ic("x")}</button></div><div class="m-body" style="display:grid;gap:12px;justify-items:center;padding:18px"><p class="ls-msg" id="lk-msg">${pat ? "Desenhe o padrão atual para remover" : "Digite a senha atual para remover"}</p>${pat ? PAT_SVG : `<form id="lk-form" class="ls-form" autocomplete="off"><input type="password" class="inp" id="lk-pw" placeholder="Senha" autocomplete="off" aria-label="Senha"><button class="btn danger" type="submit">Remover</button></form>`}</div></div>`;
    const m = $(".lk-modal"), bad = () => { $("#lk-msg").textContent = "Código incorreto"; $("#lk-msg").classList.add("bad"); m.classList.add("shake"); setTimeout(() => m.classList.remove("shake"), 500); };
    if (pat) { const pad = patPad(m, async seq => { if (!(await sub(seq))) { pad.flash("bad"); bad(); } }); } else { const f = $("#lk-form"), inp = $("#lk-pw"); f.addEventListener("submit", async e => { e.preventDefault(); if (inp.value && !(await sub(inp.value))) { bad(); inp.value = ""; inp.focus(); } }); setTimeout(() => inp.focus(), 60); }
    return; }
  show();
}
document.addEventListener("visibilitychange", () => {
  if (!lkOn() || lkLocked()) return; const m = state.settings.lock.auto || "manual";
  if (document.hidden) { LK.hiddenAt = Date.now(); if (m === "hide") lkLock(false); }
  else if (m !== "manual" && m !== "hide" && LK.hiddenAt && Date.now() - LK.hiddenAt >= +m * 60000) lkLock(false);
});
addEventListener("pageshow", e => { if (e.persisted && lkOn() && !lkLocked()) lkLock(false); });
(function lkBoot() { const go = () => { if (lkLocked() && lkCfg()) lkRender(true); }; if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go(); lkInert(lkLocked()); document.addEventListener("DOMContentLoaded", () => lkInert(lkLocked())); })();

let skTab = "st", skTab0 = true;
function skinGrid() {
  if (SKIN_DEF[state.settings.skin] && skTab0) { skTab = ["terra","vialactea","braindance","boot","matrix","matrixrgb","commit","invadido","classico","luna","fluent","fichariovivo","fichariovivoesc","fliperama","abissal","aurora"].includes(state.settings.skin) ? "an" : "st"; } skTab0 = false;
  const cur = SKIN_DEF[state.settings.skin] ? state.settings.skin : "", dark = getComputedStyle(document.documentElement).colorScheme.includes("dark");
  const card = (id, d) => { const f = d ? d.body : "inherit";
    const th = d ? `<div class="sk-th" style="--f:${esc(f)};background:${esc(d.pv || d.bg)};color:${d.ink};font-family:${esc(f)};border-radius:${Math.max(6, d.r - 2)}px"><div class="sk-hd" style="background:${d.acc};color:${d.base === "dark" && d.acc.length ? "#000" : "#fff"}"><span style="font-family:${esc(d.disp)}">Aa · Quadro</span></div><div class="sk-bd"><i style="background:${d.panel};border:1px solid ${d.ink}22;border-radius:${Math.round(d.r / 3)}px;color:${d.ink}">Trocar toner</i><i style="background:${d.panel};border:1px solid ${d.ink}22;border-radius:${Math.round(d.r / 3)}px;color:${d.ink}99">Revisar chamado</i></div><div class="sk-nv"><b style="background:${d.sel}"></b><b style="background:${d.ink}"></b><b style="background:${d.ink}"></b></div></div>`
      : `<div class="sk-th" style="--f:var(--body);background:${dark ? "#0c1415" : "#f5f6f8"};color:${dark ? "#e6f1ef" : "#161a22"}"><div class="sk-hd" style="background:${dark ? "#4fd6cf" : "#0f7f86"};color:${dark ? "#000" : "#fff"}"><span>Aa · Quadro</span></div><div class="sk-bd"><i style="background:${dark ? "#172527" : "#fff"};border:1px solid #8883;color:inherit">Trocar toner</i><i style="background:${dark ? "#172527" : "#fff"};border:1px solid #8883;color:inherit">Revisar chamado</i></div><div class="sk-nv"><b style="background:currentColor"></b><b style="background:currentColor"></b><b style="background:currentColor"></b></div></div>`;
    return `<div class="skin-wrap">${d ? `<button class="skin-x" data-act="skinHide" data-v="${id}" title="Apagar este tema da lista" aria-label="Apagar o tema ${esc(d.n)}">${ic("x")}</button>` : ""}<button class="skin-card ${cur === id ? "on" : ""}" data-act="skinSet" data-v="${id}" aria-pressed="${cur === id}">${th}<b>${d ? d.n : "Padrão"}${cur === id ? "<em>✓ em uso</em>" : d && d.nv ? '<i class="nv">Novo</i>' : ""}</b><small>${d ? esc(d.d) : "O visual original do Órbita, com claro, escuro ou automático."}</small></button></div>`; };
  const hid = new Set(state.settings.hiddenSkins || []), ids = Object.keys(SKIN_DEF).filter(id => !hid.has(id)), grp = (t, b, anim) => { const l = ids.filter(id => SKIN_DEF[id].base === b && ANIM.has(id) === !!anim); return l.length ? `<h5 class="sk-grp">${t}</h5>` + l.sort((x, y) => (SKIN_DEF[y].nv || 0) - (SKIN_DEF[x].nv || 0)).map(id => card(id, SKIN_DEF[id])).join("") : ""; };
  const gone = [...hid].filter(id => SKIN_DEF[id]);
  const ANIM = new Set(["terra","vialactea","braindance","boot","matrix","matrixrgb","commit","invadido","classico","luna","fluent","fichariovivo","fichariovivoesc","fliperama","abissal","aurora"]);
  const sec = (t, sub, anim) => { const a = grp("☾ Escuros", "dark", anim), b = grp("☀ Claros", "light", anim); return (a || b) ? `<h4 class="sk-sec">${t}<small>${sub}</small></h4>` + a + b : ""; };
  return `<div class="sk-tabs" role="tablist"><button class="chip ${skTab === "st" ? "on" : ""}" data-act="skTab" data-v="st">🖼 Estáticos</button><button class="chip ${skTab === "an" ? "on" : ""}" data-act="skTab" data-v="an">✨ Animados</button></div>` + (skTab === "an" ? sec("Animados", "Cenas em movimento no fundo (usam mais bateria)", 1) : card("", null) + sec("Estáticos", "Fundo parado, leves e econômicos", 0)) + (gone.length ? `<div class="sk-gone"><span class="meta">Temas apagados (${gone.length}). Toque para trazer de volta:</span>${gone.map(id => `<button class="chip" data-act="skinShow" data-v="${id}">↺ ${esc(SKIN_DEF[id].n)}</button>`).join("")}<button class="btn sm ghost" data-act="skinShowAll">Restaurar todos</button></div>` : "");
}