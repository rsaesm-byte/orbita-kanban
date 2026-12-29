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

/* ---------- tela: cartão grande com a roda (estilo vitrine do TechMaster) ---------- */
function nbWheelOpen() {
  if (NBW.open) return; NBW.open = true; NBW.stack = [{ kind: "books" }];
  const ov = document.createElement("div"); ov.id = "nbw"; ov.className = "nbw" + (nbwCalm() ? " calm" : ""); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Roda de cadernos");
  ov.innerHTML = `<div class="nbw-card3d" id="nbw-c3"><section class="nbw-hero" id="nbw-hero">
      <div class="nbw-bgtx" id="nbw-bgtx" aria-hidden="true"></div><div class="nbw-bubs" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--b:${i}"></i>`).join("")}</div>
      <div class="nbw-left"><nav class="nbw-eye" id="nbw-crumb" aria-label="Onde você está"></nav><div class="nbw-txt" id="nbw-txt"></div>
        <div class="nbw-foot"><button type="button" class="nbw-rb" data-act="nbwStep" data-v="-1" aria-label="Anterior">‹</button><span class="nbw-cnt" id="nbw-cnt">01 / 01</span><button type="button" class="nbw-rb" data-act="nbwStep" data-v="1" aria-label="Próximo">›</button><button type="button" class="nbw-lnk" data-act="nbwBack" id="nbw-bk">Voltar</button></div></div>
      <div class="nbw-wz" id="nbw-wz"><svg id="nbw-wheel" class="nbw-wheel" aria-hidden="false" role="listbox" aria-label="Itens da roda"></svg></div>
      <button type="button" class="nbw-x" data-act="nbwClose" aria-label="Fechar">✕</button>
    </section><p class="nbw-hint">← → ou roda do mouse para girar · Enter entra · Backspace volta · letra pula · Esc fecha · arraste a roda</p></div>`;
  document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  const its = nbwItems(NBW.stack[0]), i0 = its.findIndex(x => x.id === NB.nb); nbwBuild(Math.max(0, i0), "open");
  const wz = $("#nbw-wz"); wz.addEventListener("pointerdown", nbwDown); wz.addEventListener("pointermove", nbwMove); wz.addEventListener("pointerup", nbwUp); wz.addEventListener("pointercancel", nbwUp);
  $("#nbw-hero").addEventListener("wheel", e => { e.preventDefault(); NBW.wacc = (NBW.wacc || 0) + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY); if (Math.abs(NBW.wacc) > 50) { nbwGo(NBW.idx + Math.sign(NBW.wacc)); NBW.wacc = 0; } }, { passive: false });
  if (!nbwCalm() && matchMedia("(pointer: fine)").matches) { const c3 = $("#nbw-c3"); ov.addEventListener("pointermove", e => { if (NBW.dr) return; const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5; c3.style.setProperty("--tx", (x * 5).toFixed(2) + "deg"); c3.style.setProperty("--ty", (-y * 5).toFixed(2) + "deg"); }); }
}
const NBW_ACT = () => innerWidth < 760 ? -90 : 180; /* onde fica o item escolhido: à esquerda (PC) ou no alto (celular) */
function nbwGeo() { const n = NBW.items.length, step = n ? Math.min(52, 360 / n) : 360, slots = n ? Math.max(n, Math.round(360 / step)) : 0; return { n, step: n ? 360 / slots : 360, slots }; }
function nbwPath(a0, a1, r0, r1) { const R = Math.PI / 180, p = (a, r) => [(Math.cos(a * R) * r).toFixed(2), (Math.sin(a * R) * r).toFixed(2)], [x0, y0] = p(a0, r1), [x1, y1] = p(a1, r1), [x2, y2] = p(a1, r0), [x3, y3] = p(a0, r0), lg = a1 - a0 > 180 ? 1 : 0; return `M${x0} ${y0}A${r1} ${r1} 0 ${lg} 1 ${x1} ${y1}L${x2} ${y2}A${r0} ${r0} 0 ${lg} 0 ${x3} ${y3}Z`; }
function nbwBuild(idx, how) {
  const lv = NBW.stack[NBW.stack.length - 1]; NBW.items = nbwItems(lv); const svg = $("#nbw-wheel"); if (!svg) return;
  const g = nbwGeo(); NBW.geo = g; NBW.idx = clamp(idx, 0, Math.max(0, g.n - 1));
  const R1 = 300, R0 = 128, gap = .9, deco = ["lines", "dots", "grid", "wave"];
  let h = `<defs><pattern id="nbw-p-lines" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 7h9" stroke="#fff" stroke-opacity=".14" stroke-width="3" stroke-linecap="round"/></pattern><pattern id="nbw-p-dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2" fill="#fff" fill-opacity=".14"/></pattern><pattern id="nbw-p-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0V16" fill="none" stroke="#fff" stroke-opacity=".12"/></pattern><pattern id="nbw-p-wave" width="24" height="10" patternUnits="userSpaceOnUse"><path d="M0 5q6-6 12 0t12 0" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/></pattern><radialGradient id="nbw-hub" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="oklch(.72 .13 var(--wch))"/><stop offset="1" stop-color="oklch(.4 .12 var(--wch))"/></radialGradient></defs>`;
  h += `<circle r="${R1 + 34}" class="nbw-halo"/><g class="nbw-rot" id="nbw-rot">`;
  for (let s = 0; s < g.slots; s++) {
    const it = NBW.items[s], a0 = s * g.step - g.step / 2 + gap, a1 = s * g.step + g.step / 2 - gap, mid = s * g.step, rad = mid * Math.PI / 180, cr = (R0 + R1) / 2 + 12;
    if (!it) { h += `<path class="nbw-sec ghost" d="${nbwPath(a0, a1, R0, R1)}"/>`; continue; }
    const cnt = it.pages.length;
    h += `<g class="nbw-sec-g" data-i="${s}" role="option" aria-label="${esc(it.name)}" style="--ch:${it.hue};--dx:${(Math.cos(rad) * 16).toFixed(1)}px;--dy:${(Math.sin(rad) * 16).toFixed(1)}px"><path class="nbw-sec" d="${nbwPath(a0, a1, R0, R1)}"/><path class="nbw-pat" d="${nbwPath(a0, a1, R0, R1)}" fill="url(#nbw-p-${deco[s % 4]})"/>
      <g transform="translate(${(Math.cos(rad) * cr).toFixed(1)} ${(Math.sin(rad) * cr).toFixed(1)})"><g class="nbw-up"><text class="nbw-emo" text-anchor="middle" dominant-baseline="central" y="-16">${esc(it.icon || "📁")}</text><text class="nbw-snm" text-anchor="middle" y="24">${esc(it.name.length > 16 ? it.name.slice(0, 15) + "…" : it.name)}</text><text class="nbw-scn" text-anchor="middle" y="40">${cnt} pág.</text></g></g></g>`;
  }
  const lvIc = lv.kind === "books" ? "📚" : lv.parent ? "📂" : ((nbBook(lv.nb) || {}).icon || "📓");
  h += `</g><circle r="${R0 - 10}" class="nbw-hubbg"/><circle r="${R0 - 22}" fill="url(#nbw-hub)" class="nbw-hubc"/><circle r="${R0 - 34}" class="nbw-hubring"/><text class="nbw-hubi" text-anchor="middle" dominant-baseline="central">${lvIc}</text>`;
  svg.setAttribute("viewBox", "-345 -345 690 690"); svg.innerHTML = h;
  const wz = $("#nbw-wz"); wz.classList.remove("w-in", "w-back", "w-open"); void wz.offsetWidth; wz.classList.add(how === "back" ? "w-back" : how === "open" ? "w-open" : how === "none" ? "" : "w-in");
  NBW.rot = NBW_ACT() - NBW.idx * g.step; if (how !== "none") NBW.rot += how === "back" ? 60 : -90;
  nbwApply("instant"); if (how !== "none") requestAnimationFrame(() => requestAnimationFrame(() => { NBW.rot = NBW_ACT() - NBW.idx * g.step; nbwApply(); }));
  const cr = $("#nbw-crumb"); cr.innerHTML = NBW.stack.map((l, k) => `${k ? `<span class="sep">·</span>` : ""}<button type="button" class="${k === NBW.stack.length - 1 ? "on" : ""}" data-act="nbwCrumb" data-v="${k}">${esc(nbwLevelName(l))}</button>`).join("");
  $("#nbw-bk").textContent = NBW.stack.length > 1 ? "‹ Voltar para " + nbwLevelName(NBW.stack[NBW.stack.length - 2]) : "Fechar a roda";
}
function nbwApply(mode) {
  const svg = $("#nbw-wheel"), g = NBW.geo; if (!svg || !g) return;
  svg.classList.toggle("noanim", mode === "instant" || mode === "drag" || nbwCalm()); svg.style.setProperty("--rot", NBW.rot.toFixed(2) + "deg");
  $$(".nbw-sec-g", svg).forEach(el => el.classList.toggle("on", +el.dataset.i === NBW.idx && mode !== "drag"));
  if (mode === "instant") void svg.getBoundingClientRect();
  if (mode !== "drag") nbwInfo();
}
function nbwInfo() {
  const it = NBW.items[NBW.idx], box = $("#nbw-txt"), hero = $("#nbw-hero"); if (!box) return;
  $("#nbw-cnt").textContent = `${String(NBW.idx + 1).padStart(2, "0")} / ${String(NBW.items.length).padStart(2, "0")}`;
  if (!it) { box.innerHTML = `<h2 class="nbw-h">Nada aqui</h2>`; return; }
  hero.style.setProperty("--wch", it.hue);
  const lvl = NBW.stack.length, kind = it.k === "book" ? "CADERNO" : it.k === "all" ? "VISÃO GERAL" : it.k === "here" ? "SEÇÃO" : lvl > 2 ? "DIVISÓRIA" : "SEÇÃO";
  const deep = (it.k === "book" && nbSecs(it.id).length > 0) || (it.k === "sec" && it.kids > 0), pg = it.pages.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 5);
  const kids = it.k === "book" ? nbSecs(it.id).filter(s => !s.parent).length : it.kids, kn = it.k === "book" ? (kids === 1 ? "seção" : "seções") : (kids === 1 ? "divisória" : "divisórias");
  const desc = it.pages.length ? `${it.pages.length} página${it.pages.length === 1 ? "" : "s"}${kids ? ` em ${kids} ${kn}` : ""}. Mais recentes:` : "Ainda sem páginas. Abra para criar a primeira.";
  box.innerHTML = `<div class="nbw-anim"><div class="nbw-kind">${kind}${kids ? ` · ${kids} ${kn.toUpperCase()}` : ""} · ${it.pages.length} PÁGINA${it.pages.length === 1 ? "" : "S"}</div><h2 class="nbw-h">${esc(it.name)}</h2><hr class="nbw-hr"><p class="nbw-d">${desc}</p>${pg.length ? `<div class="nbw-pl">${pg.map((n, k) => `<button type="button" data-act="nbwPage" data-id="${n.id}" style="--k:${k}">${esc(n.icon || "📄")} ${esc(nbTitle(n))}</button>`).join("")}</div>` : ""}
    <div class="nbw-cta">${deep ? `<button type="button" class="nbw-btn main" data-act="nbwEnter">ENTRAR ${it.k === "book" ? "NAS SEÇÕES" : "NAS DIVISÓRIAS"} <kbd>Enter</kbd></button><button type="button" class="nbw-btn" data-act="nbwOpen">ABRIR ${it.k === "book" ? "CADERNO" : "AQUI"} <kbd>Shift+Enter</kbd></button>` : `<button type="button" class="nbw-btn main" data-act="nbwOpen">ABRIR ${it.k === "book" ? "CADERNO" : it.k === "all" ? "TODAS AS PÁGINAS" : "SEÇÃO"} <kbd>Enter</kbd></button>`}</div></div>`;
  $("#nbw-bgtx").textContent = ">>> " + norm(it.name).replace(/\s+/g, "_");
}
function nbwGo(i) { const n = NBW.items.length; if (!n) return; const g = NBW.geo, t = ((i % n) + n) % n, req = i - NBW.idx; let d;
  if (Math.abs(req) === 1 && (i < 0 || i >= n)) d = req > 0 ? g.slots - NBW.idx + t : -(NBW.idx + g.slots - t);
  else { d = t - NBW.idx; if (g.slots === n && Math.abs(d) > n / 2) d -= Math.sign(d) * n; }
  NBW.idx = t; NBW.rot -= d * g.step; nbwApply(); }
function nbwLeave(how, then) {
  const wz = $("#nbw-wz"); if (!wz || NBW.busy) return; NBW.busy = true; const t = nbwCalm() ? 0 : 280;
  wz.classList.remove("w-in", "w-back", "w-open"); wz.classList.add(how === "back" ? "w-outb" : "w-outf"); const tx = $("#nbw-txt"); if (tx) tx.classList.add("out");
  setTimeout(() => { wz.classList.remove("w-outb", "w-outf"); if (tx) tx.classList.remove("out"); NBW.busy = false; then(); }, t);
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
/* arrastar / tocar: gira pelo ângulo do dedo em volta do centro da roda */
function nbwAng(e) { const r = $("#nbw-wheel").getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI; }
function nbwDown(e) { if (e.button > 0) return; NBW.dr = { a: nbwAng(e), r0: NBW.rot, moved: 0, x: e.clientX, y: e.clientY, sec: e.target.closest(".nbw-sec-g") }; e.currentTarget.setPointerCapture(e.pointerId); }
function nbwMove(e) { const d = NBW.dr; if (!d) return; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y)); if (d.moved < 6) return; let da = nbwAng(e) - d.a; if (da > 180) da -= 360; if (da < -180) da += 360; d.a += da; NBW.rot += da; nbwApply("drag"); }
function nbwUp() {
  const d = NBW.dr; NBW.dr = null; if (!d) return; const g = NBW.geo, n = NBW.items.length; if (!n) return;
  if (d.moved < 6) { if (d.sec) { const i = +d.sec.dataset.i; if (i === NBW.idx) nbwEnter(); else nbwGo(i); } return; }
  let K = Math.round((NBW_ACT() - NBW.rot) / g.step), sl = ((K % g.slots) + g.slots) % g.slots;
  if (sl >= n) { const kb = K - (sl - (n - 1)), kf = K + (g.slots - sl); K = Math.abs(kb - K) <= Math.abs(kf - K) ? kb : kf; sl = ((K % g.slots) + g.slots) % g.slots; }
  NBW.idx = sl; NBW.rot = NBW_ACT() - K * g.step;
  nbwApply();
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
addEventListener("resize", () => { if (NBW.open && $("#nbw-wheel")) nbwBuild(NBW.idx, "none"); });
