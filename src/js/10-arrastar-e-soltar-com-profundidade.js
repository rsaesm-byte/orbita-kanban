/* ---------- arrastar e soltar com profundidade ---------- */
let drag = null, suppressClick = false;
const haptic = p => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
let hold = null, holdGuard = 0, touchDrag = false, dragTimer = 0, upOk = false;
$("#view").addEventListener("pointerdown", e => {
  if (e.button !== 0 || ui.view !== "quadro") return;
  const card = e.target.closest(".card"); if (!card || e.target.closest("button,input,label,a")) return;
  if (e.pointerType === "touch") {   /* toque longo: o cartão "levanta" e pode ser arrastado; se soltar parado, abre o menu */
    clearTimeout(hold && hold.t); hold = { id: card.dataset.id, card, x: e.clientX, y: e.clientY, pid: e.pointerId, fired: false };
    hold.t = setTimeout(() => { if (!hold) return; hold.fired = true; card.classList.add("holding"); haptic(16); touchDrag = true;
      try { $("#view").setPointerCapture(hold.pid); } catch {}
      drag = { id: hold.id, card, sx: hold.x, sy: hold.y, lx: hold.x, started: false, touch: true }; }, 380);
    return;
  }
  drag = { id: card.dataset.id, card, sx: e.clientX, sy: e.clientY, lx: e.clientX, started: false };
});
$("#view").addEventListener("touchmove", e => { if (touchDrag || (cd && cd.started)) e.preventDefault(); }, { passive: false });
function dragPlace(x, y, touch) {
  const d = drag; if (!d || !d.started) return; d.px = x; d.py = y;
  const c = document.elementFromPoint(x, y), colEl = c && c.closest(".col");
  if (colEl) { const list = $(".col-list", colEl), em = $(".empty", list); if (em) em.remove(); const before = $$(".card:not(.lifted)", list).find(k => { const r = k.getBoundingClientRect(); return y < r.top + r.height / 2; }); before ? list.insertBefore(d.ph, before) : list.append(d.ph); }
  const m = $("#view"), mr = m.getBoundingClientRect(), z = touch ? 64 : 70, v = touch ? 18 : 16;
  if (x > mr.right - z) m.scrollLeft += v; else if (x < mr.left + z) m.scrollLeft -= v;
}
window.addEventListener("pointermove", e => {
  scene(e); lens(e); if (orb) return orbDrag(e);
  if (hold && !hold.fired && e.pointerType === "touch" && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 9) { clearTimeout(hold.t); hold = null; }
  if (!drag) return tilt(e);
  const d = drag;
  if (!d.started) {
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    const r = d.card.getBoundingClientRect(); d.started = true; d.ox = d.sx - r.left; d.oy = d.sy - r.top; if (d.touch) { clearInterval(dragTimer); dragTimer = setInterval(() => { if (drag && drag.started && drag.px != null) dragPlace(drag.px, drag.py, true); }, 40); haptic(8); }
    d.ghost = d.card.cloneNode(true); d.ghost.classList.add("ghost"); d.ghost.classList.remove("flipped"); d.ghost.style.width = r.width + "px"; document.body.append(d.ghost);
    d.ph = document.createElement("div"); d.ph.className = "ph"; d.ph.style.height = r.height + "px"; d.card.after(d.ph); d.card.classList.add("lifted"); document.body.classList.add("dragging");
  }
  const vx = clamp((e.clientX - d.lx) * 1.4, -14, 14); d.lx = e.clientX;
  d.ghost.style.transform = `translate(${e.clientX - d.ox}px,${e.clientY - d.oy}px)`;
  const inn = $(".card-in", d.ghost); inn.style.setProperty("--ry", vx + "deg"); inn.style.setProperty("--rx", "8deg");
  dragPlace(e.clientX, e.clientY, d.touch);
});
/* arrastar listas (colunas) pela alça ⋮⋮ do cabeçalho */
let cd = null;
$("#view").addEventListener("pointerdown", e => {
  if (e.button !== 0 || ui.view !== "quadro" || drag) return;
  const h = e.target.closest(".col-grip, .col-h"); if (!h || e.target.closest("input,button,details,summary,a,label")) return;
  if (!h.classList.contains("col-grip") && e.pointerType === "touch") return;      // no toque, só pela alça
  const el = h.closest(".col"); if (!el) return; e.preventDefault();
  cd = { id: el.dataset.col, el, sx: e.clientX, sy: e.clientY, x: e.clientX, started: false };
});
function cdPlace() {
  const c = cd; if (!c || !c.started) return; const st = $(".stage"); if (!st) return;
  const before = $$(".stage > .col:not(.lifted)").find(k => { const r = k.getBoundingClientRect(); return c.x < r.left + r.width / 2; });
  const ref = before || $(".col-add", st); if (c.ph.nextElementSibling !== ref) st.insertBefore(c.ph, ref || null);
}
window.addEventListener("pointermove", e => {
  const c = cd; if (!c) return; c.x = e.clientX;
  if (!c.started) {
    if (Math.hypot(e.clientX - c.sx, e.clientY - c.sy) < 6) return;
    const r = c.el.getBoundingClientRect(), gw = Math.min(r.width, 270); c.started = true; c.ox = clamp(c.sx - r.left, 24, gw - 24); c.oy = clamp(c.sy - r.top, 10, 40);
    c.ghost = document.createElement("div"); c.ghost.className = "col ghost-col"; c.ghost.style.width = gw + "px"; c.ghost.style.setProperty("--ch", c.el.style.getPropertyValue("--ch")); c.ghost.innerHTML = c.el.querySelector(".col-h").outerHTML + `<div class="gc-n">${$$(".card", c.el).length} tarefa(s)</div>`; document.body.append(c.ghost);
    c.ph = document.createElement("div"); c.ph.className = "col-ph"; c.ph.style.width = r.width + "px"; c.ph.style.height = Math.min(r.height, 520) + "px"; c.el.after(c.ph); c.el.classList.add("lifted"); document.body.classList.add("dragging"); haptic(8);
    c.timer = setInterval(() => { const m = $("#view"), mr = m.getBoundingClientRect(); if (c.x > mr.right - 70) m.scrollLeft += 16; else if (c.x < mr.left + 70) m.scrollLeft -= 16; cdPlace(); }, 40);
  }
  c.ghost.style.transform = `translate(${e.clientX - c.ox}px,${e.clientY - c.oy}px) rotate(-1.5deg)`; cdPlace();
});
function cdEnd() {
  const c = cd; cd = null; if (!c || !c.started) return; clearInterval(c.timer);
  const ids = [...$(".stage").children].filter(n => n === c.ph || (n.classList.contains("col") && !n.classList.contains("lifted"))).map(n => n === c.ph ? c.id : n.dataset.col);
  c.ghost.remove(); c.ph.remove(); document.body.classList.remove("dragging"); suppressClick = true; setTimeout(() => suppressClick = false, 50);
  const bid = board().id, slots = state.columns.map((x, i) => x.board === bid ? i : -1).filter(i => i >= 0), by = Object.fromEntries(state.columns.map(x => [x.id, x]));
  if (ids.length === slots.length && ids.every(i => by[i])) { slots.forEach((si, k) => state.columns[si] = by[ids[k]]); save(); haptic(10); }
  render();
}
window.addEventListener("pointerup", cdEnd); window.addEventListener("pointercancel", cdEnd);
function endDrag() {
  const d = drag; drag = null; touchDrag = false; clearInterval(dragTimer);
  if (hold) { const hd = hold; clearTimeout(hd.t); hold = null; hd.card.classList.remove("holding"); holdGuard = Date.now() + 700; if (hd.fired) { suppressClick = true; setTimeout(() => suppressClick = false, 450); } if (hd.fired && upOk && d && !d.started) openCtx(hd.id, hd.x, hd.y); }
  if (!d || !d.started) return;
  if (d.touch) haptic(10);
  suppressClick = true; setTimeout(() => suppressClick = false, 50);
  const colEl = d.ph.closest(".col"); let n = d.ph.nextElementSibling; while (n && (!n.classList.contains("card") || n.classList.contains("lifted"))) n = n.nextElementSibling;
  d.ghost.remove(); document.body.classList.remove("dragging");
  const t = task(d.id), was = t && isDone(t);
  if (colEl) moveTask(d.id, colEl.dataset.col, n && n.dataset.id);
  render(); fxLand(d.id, t && !was && isDone(t));
}
window.addEventListener("pointerup", () => { upOk = true; endDrag(); upOk = false; }); window.addEventListener("pointercancel", endDrag);
/* inclinação dos cartões sob o cursor */
let tilted = null, orb = null;
function scene() { /* a câmera da bancada ficou parada: o 3D agora vem da profundidade dos cartões, não de girar o quadro */ }
$("#view").addEventListener("pointerdown", e => { if (ui.view !== "orbita" || !e.target.closest(".orbit") || e.target.closest(".planet")) return; cancelAnimationFrame(ORB.ir); ORB.v = 0; orb = { x: e.clientX, y: e.clientY, so: ui.so || 0, tilt: ui.tilt || 62, lx: e.clientX, lt: e.timeStamp }; });
function orbDrag(e) { const o = $(".orbit"); if (!o) return; const dt = Math.max(1, e.timeStamp - orb.lt); ORB.v = (ORB.v || 0) * .6 + (-(e.clientX - orb.lx) * .35 / dt) * .4; orb.lx = e.clientX; orb.lt = e.timeStamp; ui.so = orb.so - (e.clientX - orb.x) * .35; ui.tilt = clamp(orb.tilt - (e.clientY - orb.y) * .25, 15, 82); o.style.setProperty("--so", ui.so + "deg"); o.style.setProperty("--tilt", ui.tilt + "deg"); }
function orbInertia() { cancelAnimationFrame(ORB.ir); const step = () => { const o = $(".orbit"); if (!o || Math.abs(ORB.v) < .002 || !fxOn()) { ORB.v = 0; return; } ui.so = (ui.so || 0) + ORB.v * 16; ORB.v *= .94; o.style.setProperty("--so", ui.so + "deg"); ORB.ir = requestAnimationFrame(step); }; step(); }
addEventListener("pointerup", () => { if (orb && Math.abs(ORB.v || 0) > .003) orbInertia(); orb = null; }); addEventListener("pointercancel", () => { orb = null; });
/* legenda <-> cena: passar o mouse destaca, tocar/clicar fixa; planeta sob o mouse acende o item da legenda */
(function () {
  const v = $("#view"), put = (k, val) => { const o = $(".obs"); if (!o) return; if (val == null) delete o.dataset[k]; else o.dataset[k] = val; };
  const paint = () => { $$(".obs-item").forEach(b => { const on = ORB.lock && ((ORB.lock.k === "hr" && b.dataset.ring === ORB.lock.v) || (ORB.lock.k === "hp" && b.dataset.pri === ORB.lock.v)); b.classList.toggle("on", !!on); b.setAttribute("aria-pressed", on ? "true" : "false"); }); };
  v.addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; const it = e.target.closest(".obs-item"), pl = e.target.closest(".planet");
    if (it && !ORB.lock) { put("hr", it.dataset.ring ?? null); put("hp", it.dataset.pri ?? null); } if (pl) { put("lr", pl.dataset.r); put("lp", pl.dataset.p); } });
  v.addEventListener("pointerout", e => { if (e.pointerType !== "mouse") return; const it = e.target.closest(".obs-item"), pl = e.target.closest(".planet"); if (it && !ORB.lock) { put("hr", null); put("hp", null); } if (pl) { put("lr", null); put("lp", null); } });
  v.addEventListener("click", e => { const it = e.target.closest(".obs-item"); if (!it) return; const k = it.dataset.ring != null ? "hr" : "hp", val = it.dataset.ring ?? it.dataset.pri;
    put("hr", null); put("hp", null); if (ORB.lock && ORB.lock.k === k && ORB.lock.v === val) ORB.lock = null; else { ORB.lock = { k, v: val }; put(k, val); } paint(); });
  v.addEventListener("pointerdown", e => { const o = e.target.closest && e.target.closest(".obs.cine"); if (o && Date.now() < ORB.until && !e.target.closest("button")) orbSkip(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && Date.now() < ORB.until && $(".obs.cine")) orbSkip(); if (e.key === "Escape" && BD.live) bdEnd(); });
  v.addEventListener("pointerdown", () => { if (BD.live) bdEnd(); });
  v.addEventListener("toggle", e => { if (e.target.classList && e.target.classList.contains("obs-more")) ORB.more = e.target.open; }, true);
  window.orbPaint = paint;
})();
/* vidro e luz: a luz acompanha o cursor e bate em todos os cartões por perto, acendendo a borda de cada um */
let lensRaf = 0, lensE = null, lit = [];
const glassOn = () => state.settings.glass !== "off" && fxOn();
function lens(e) { lensE = e; if (!lensRaf) lensRaf = requestAnimationFrame(lensFrame); }
function lensFrame() {
  lensRaf = 0; const e = lensE, sp = $("#spot"), next = [], bd = $(".board");
  const on = glassOn() && !ui.overlay && !ctxId && e.pointerType !== "touch" && !!(e.target.closest && e.target.closest("main"));
  sp.classList.toggle("on", on);
  if (on) { sp.style.setProperty("--mx", e.clientX + "px"); sp.style.setProperty("--my", e.clientY + "px"); }
  if (bd) bd.classList.toggle("focus", !!(on && ui.view === "quadro" && !drag && e.target.closest(".card")));
  if (on && ui.view === "quadro") $$(".stage .card").forEach(c => { const r = c.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom)); if (d > 280) return;
    const st = c.style; st.setProperty("--gx", Math.round(e.clientX - r.left) + "px"); st.setProperty("--gy", Math.round(e.clientY - r.top) + "px"); st.setProperty("--glare", (1 - d / 280).toFixed(2)); next.push(c); });
  lit.forEach(c => { if (!next.includes(c)) c.style.removeProperty("--glare"); }); lit = next;
}
document.documentElement.addEventListener("mouseleave", () => { $("#spot").classList.remove("on"); const b = $(".board"); if (b) b.classList.remove("focus"); lit.forEach(c => c.style.removeProperty("--glare")); lit = []; });
/* poeira em suspensão: partículas em três profundidades que derivam e acompanham a câmera (só no Total) */
(function motes() {
  const c = $("#motes"), x = c.getContext("2d"); let W = 0, H = 0, mx = .5, my = .5, sx = .5, sy = .5, raf = 0, color = "", tc = 0;
  const P = Array.from({ length: 54 }, () => ({ x: Math.random(), y: Math.random(), z: .15 + Math.random() * .85, v: .00010 + Math.random() * .00032, w: Math.random() * 6.28 }));
  const size = () => { W = c.width = innerWidth; H = c.height = innerHeight; };
  function frame(ts) { raf = 0;
    if (document.hidden || !fxOn() || state.settings.depth < 2) { x.clearRect(0, 0, W, H); return void setTimeout(tick, 900); }
    if (ts - tc > 1500) { color = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0aa"; tc = ts; }
    sx += (mx - sx) * .04; sy += (my - sy) * .04; x.clearRect(0, 0, W, H); x.fillStyle = color;
    P.forEach(p => { p.y -= p.v * p.z; p.w += .004; if (p.y < -.05) { p.y = 1.05; p.x = Math.random(); }
      x.globalAlpha = .08 + p.z * .3; x.beginPath(); x.arc((p.x + Math.sin(p.w) * .01 - (sx - .5) * .12 * p.z) * W, (p.y - (sy - .5) * .1 * p.z) * H, Math.max(.1, .8 + p.z * 2.6), 0, 6.3); x.fill(); });
    tick(); }
  function tick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener("resize", size); addEventListener("pointermove", e => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }); size(); tick();
})();

/* instalar como app + funcionar sem internet */
let installEv = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEv = e; });
addEventListener("appinstalled", () => { installEv = null; toast("App instalado"); });
/* ===== puxar para atualizar (celular) ===== */
(function ptr() {
  const el = document.createElement("div"); el.id = "ptr"; el.setAttribute("aria-hidden", "true"); el.innerHTML = "<i>↓</i>"; document.body.append(el);
  const TH = 80; let st = null;
  const skip = t => t.closest && t.closest(".card, .ag-t, input, textarea, select, .modal, #layer, .drawer, #lockscreen, canvas, .pat-svg, [contenteditable], .ck-scroll, dialog, [role=dialog]");
  const scrolled = t => { for (let n = t; n && n !== document.body; n = n.parentElement) { if (n.scrollTop > 0) return true; } return false; };
  addEventListener("touchstart", e => { st = null; if (e.touches.length !== 1 || lkLocked() || ui.overlay || ui.drawer || skip(e.target) || scrolled(e.target) || el.classList.contains("spin")) return; st = { x: e.touches[0].clientX, y: e.touches[0].clientY, on: false, d: 0 }; }, { passive: true });
  addEventListener("touchmove", e => { if (!st) return; const t = e.touches[0], dy = t.clientY - st.y, dx = t.clientX - st.x;
    if (!st.on) { if (dy < 0 || Math.abs(dx) > 12 && Math.abs(dx) > dy) { st = null; return; } if (dy > 14 && dy > Math.abs(dx) * 1.5) st.on = true; else return; }
    e.preventDefault(); st.d = Math.min(dy * .55, 120); el.classList.add("on"); el.style.transform = `translateY(${st.d - 30 + 16}px)`; el.firstChild.style.transform = `rotate(${Math.min(st.d / TH, 1) * 180}deg)`;
    const rdy = st.d >= TH; if (rdy && !el.classList.contains("rdy")) haptic(10); el.classList.toggle("rdy", rdy); }, { passive: false });
  const end = () => { if (!st) return; const go = st.on && st.d >= TH; st = null; if (go) { el.classList.add("spin"); el.firstChild.style.transform = ""; el.firstChild.textContent = "⟳"; el.style.transform = "translateY(64px)"; acts.appUpdate(); } else { el.classList.remove("on", "rdy"); el.style.transform = ""; } };
  addEventListener("touchend", end); addEventListener("touchcancel", end);
})();
if ("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !EMBED) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
/* ===== parar o mouse 2 s sobre Atualizar mostra a versão instalada e se há uma nova ===== */
(function () {
  let tm = 0, tip = null; const fmtV = v => { const m = /^(\d{4})(\d{2})(\d{2})\.(\d{2})(\d{2})$/.exec(v || ""); return m ? `${m[3]}/${m[2]}/${m[1]} às ${m[4]}:${m[5]}` : v; };
  const hide = () => { clearTimeout(tm); if (tip) { tip.remove(); tip = null; } };
  const place = () => { const b = $("#btn-upd"); if (!b || !tip) return; const r = b.getBoundingClientRect(), w = tip.offsetWidth; tip.style.top = r.bottom + 8 + "px"; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + "px"; };
  const show = async () => { const b = $("#btn-upd"); if (!b) return; hide(); tip = document.createElement("div"); tip.id = "upd-tip"; tip.setAttribute("role", "status");
    tip.innerHTML = `<b>Órbita Kanban</b><span>Versão instalada: <code>${APP_BUILD}</code></span><span class="ut-d">${fmtV(APP_BUILD)}</span><span class="ut-s ut-wait">Procurando atualização…</span>`; document.body.appendChild(tip); place();
    const st = tip.querySelector(".ut-s"), me = tip; let v = null;
    try { if (!/^https?:/.test(location.protocol) || navigator.onLine === false) throw 0; const r = await fetch("versao.json?t=" + Date.now(), { cache: "no-store" }); if (r.ok) v = (await r.json()).versao; } catch {}
    if (tip !== me) return; st.classList.remove("ut-wait");
    if (!v) { st.className = "ut-s ut-off"; st.textContent = navigator.onLine === false ? "Sem internet: não deu para verificar" : "Não consegui verificar agora"; }
    else if (v === APP_BUILD) { st.className = "ut-s ut-ok"; st.textContent = "✓ Você está na versão mais recente"; }
    else { st.className = "ut-s ut-new"; st.innerHTML = `⬆ Nova versão disponível: <code>${esc(v)}</code><small>${fmtV(v)} · clique para atualizar</small>`; }
    place(); };
  document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest && e.target.closest("#btn-upd"); if (!b || tip || tm) return; tm = setTimeout(() => { tm = 0; show(); }, 2000); });
  document.addEventListener("pointerout", e => { const b = e.target.closest && e.target.closest("#btn-upd"); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; clearTimeout(tm); tm = 0; hide(); });
  document.addEventListener("pointerdown", hide, true); addEventListener("scroll", hide, true);
})();
/* ===== aviso de versão nova ===== */
const UPD = { last: 0, v: "" };
async function updCheck(force) {
  if (EMBED || APP_BUILD === "dev" || !/^https?:/.test(location.protocol) || navigator.onLine === false) return;
  if (!force && Date.now() - UPD.last < 45000) return; UPD.last = Date.now();
  try {
    const r = await fetch("versao.json?t=" + Date.now(), { cache: "no-store" }); if (!r.ok) return; const j = await r.json();
    if (!j || !j.versao || j.versao === APP_BUILD) return updHide();
    let sn = null; try { sn = JSON.parse(localStorage.getItem("orbita_upd_snooze")); } catch {}
    if (!force && sn && sn.v === j.versao && sn.until > Date.now()) return;
    updShow(j.versao);
  } catch {}
}
function updShow(v) {
  UPD.v = v; const b = $("#btn-upd"); if (b) b.classList.add("has-upd"); if ($("#upd-bar")) return;
  const el = document.createElement("div"); el.id = "upd-bar"; el.className = "upd-bar"; el.setAttribute("role", "alert");
  el.innerHTML = `<span class="ub-ic" aria-hidden="true">⬆</span><div class="ub-t"><b>Nova versão disponível</b><small>Atualize para receber as melhorias. Seus dados não são apagados.</small></div><button class="btn main" data-act="updNow">Atualizar agora</button><button class="btn ghost" data-act="updLater">Depois</button>`;
  document.body.append(el); haptic(10);
  try { if (document.hidden && "Notification" in window && Notification.permission === "granted" && localStorage.getItem("orbita_upd_notified") !== v) { localStorage.setItem("orbita_upd_notified", v); new Notification("Órbita Kanban", { body: "Nova versão disponível. Abra o app para atualizar." }); } } catch {}
}
function updHide() { const e = $("#upd-bar"); if (e) e.remove(); const b = $("#btn-upd"); if (b) b.classList.remove("has-upd"); }
if (!EMBED) { addEventListener("load", () => setTimeout(() => updCheck(true), 3500)); setInterval(() => updCheck(), 5 * 60 * 1000); document.addEventListener("visibilitychange", () => { if (!document.hidden) updCheck(); }); addEventListener("online", () => updCheck(true)); }

/* colunas: barra de navegação e coluna ativa (celular) */
function colnav() {
  const n = $("#colnav"); if (!n) return; document.body.dataset.view = ui.view;
  if (ui.view !== "quadro") { n.innerHTML = ""; return; }
  const tasks = live().filter(passes), key = cols().map(c => c.id + c.name + tasks.filter(t => t.col === c.id).length).join("|");
  if (n.dataset.key !== key) { n.dataset.key = key; n.innerHTML = cols().map(c => `<button data-act="goCol" data-v="${c.id}" style="--ch:${c.hue}" data-c="${c.id}">${esc(c.name)} <b>${tasks.filter(t => t.col === c.id).length}</b></button>`).join(""); }
  colActive();
}
let navRaf = 0;
function colActive() {
  const v = $("#view"), n = $("#colnav"); if (!v || !n || ui.view !== "quadro") return; const mid = v.getBoundingClientRect().left + v.clientWidth / 2; let best = null, bd = 1e9;
  $$(".col", v).forEach(c => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } });
  if (!best) return; let on = null; $$("button", n).forEach(b => { const a = b.dataset.c === best.dataset.col; b.classList.toggle("on", a); if (a) on = b; });
  if (on && n.dataset.act !== best.dataset.col) { n.dataset.act = best.dataset.col; n.scrollTo({ left: on.offsetLeft - (n.clientWidth - on.offsetWidth) / 2, behavior: "smooth" }); }
}
$("#view").addEventListener("scroll", () => { cancelAnimationFrame(navRaf); navRaf = requestAnimationFrame(colActive); }, { passive: true });
new MutationObserver(() => requestAnimationFrame(colnav)).observe($("#view"), { childList: true });

/* gestos: deslizar para fechar gaveta, janelas e menu; deslizar nas abas troca de visão */
(function swipes() {
  let s = null;
  document.addEventListener("pointerdown", e => {
    if (e.pointerType !== "touch" || e.button !== 0) return;
    const el = e.target.closest(".drawer, .modal, .ctx, .tabs"); if (!el) return;
    const r = el.getBoundingClientRect(), inHead = !!e.target.closest(".d-head, .ctx-t"), edge = el.classList.contains("drawer") && e.clientX - r.left < 26;
    if (el.classList.contains("tabs")) { s = { el, kind: "tabs", x: e.clientX, y: e.clientY }; return; }
    if (!inHead && !edge) return;
    s = { el, kind: el.classList.contains("drawer") ? "x" : "y", x: e.clientX, y: e.clientY, d: 0, on: false };
  });
  document.addEventListener("pointermove", e => {
    if (!s || s.kind === "tabs") return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) { if (s.kind === "x" ? (dx > 12 && dx > Math.abs(dy) * 1.4) : (dy > 12 && dy > Math.abs(dx) * 1.4)) { s.on = true; s.el.style.transition = "none"; s.el.style.animation = "none"; try { s.el.setPointerCapture(e.pointerId); } catch {} } else return; }
    s.d = Math.max(0, s.kind === "x" ? dx : dy); s.el.style.transform = s.kind === "x" ? `translateX(${s.d}px)` : `${s.el.classList.contains("modal") ? "" : ""}translateY(${s.d}px)`; s.el.style.opacity = String(1 - Math.min(.6, s.d / 500));
  });
  const end = e => {
    if (!s) return; const t = s; s = null;
    if (t.kind === "tabs") { if (window.__tabDrag) return; const dx = e.clientX - t.x, dy = e.clientY - t.y; if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.5) { const VV = viewsVis(), i = VV.findIndex(v => v[0] === ui.view), j = clamp(i + (dx < 0 ? 1 : -1), 0, VV.length - 1); if (j !== i) { haptic(8); location.hash = VV[j][0]; } } return; }
    if (!t.on) return; const lim = Math.min(120, (t.kind === "x" ? t.el.offsetWidth : t.el.offsetHeight) * .3);
    if (t.d > lim) { haptic(8); t.el.classList.contains("ctx") ? closeCtx() : closeLayer(); }
    else { t.el.style.transition = "transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s"; t.el.style.transform = ""; t.el.style.opacity = ""; setTimeout(() => { t.el.style.transition = ""; t.el.style.animation = ""; }, 280); }
  };
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", () => { s = null; });
})();
/* janelas (Configurações, Temas, etc.) no celular: arrastar para baixo em qualquer ponto fecha, quando o conteúdo já está no topo */
(function () {
  let g = null;
  const scroller = (t, root) => { for (let n = t; n && n !== root.parentElement; n = n.parentElement) { if (n.scrollHeight > n.clientHeight + 2) { const oy = getComputedStyle(n).overflowY; if (oy === "auto" || oy === "scroll") return n; } } return null; };
  document.addEventListener("touchstart", e => {
    g = null; if (e.touches.length !== 1) return; const t = e.target, el = t.closest && t.closest("#layer .modal, #layer .drawer"); if (!el || t.closest(".d-head, .ctx-t, textarea, select, input[type=range], canvas, [contenteditable], .no-swipe, .ck-scroll")) return;
    if (!matchMedia("(max-width: 720px), (pointer: coarse) and (max-width: 1000px)").matches) return;
    const sc = scroller(t, el); if (sc && sc.scrollTop > 0) return;
    g = { el, sc, x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now(), d: 0, on: false };
  }, { passive: true });
  document.addEventListener("touchmove", e => {
    if (!g) return; const dx = e.touches[0].clientX - g.x, dy = e.touches[0].clientY - g.y;
    if (!g.on) { if (dy > 10 && dy > Math.abs(dx) * 1.4 && !(g.sc && g.sc.scrollTop > 0)) { g.on = true; g.el.style.transition = "none"; g.el.style.animation = "none"; } else if (Math.abs(dx) > 10 || dy < -6) { g = null; return; } else return; }
    e.preventDefault(); g.d = Math.max(0, dy); g.el.style.transform = `translateY(${g.d}px)`; g.el.style.opacity = String(1 - Math.min(.5, g.d / 600));
    const sc = $("#layer .scrim"); if (sc) sc.style.opacity = String(1 - Math.min(1, g.d / 300));
  }, { passive: false });
  const end = () => {
    if (!g) return; const t = g; g = null; if (!t.on) return; const v = t.d / Math.max(1, Date.now() - t.t), sc = $("#layer .scrim");
    if (t.d > 110 || (v > .55 && t.d > 40)) { haptic(8); t.el.style.transition = "transform .2s ease-in, opacity .2s"; t.el.style.transform = "translateY(100vh)"; t.el.style.opacity = "0"; setTimeout(() => closeLayer(), 190); }
    else { t.el.style.transition = "transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s"; t.el.style.transform = ""; t.el.style.opacity = ""; if (sc) sc.style.opacity = ""; setTimeout(() => { t.el.style.transition = ""; t.el.style.animation = ""; }, 280); }
  };
  document.addEventListener("touchend", end); document.addEventListener("touchcancel", end);
})();
/* camadas: a cena recua quando algo abre na frente dela */
let layerKind = "";
new MutationObserver(() => { const L = $("#layer"), k = ui.overlay ? ui.overlay + (ui.drawer || "") : "", el = $(".drawer,.modal,.pop", L);
  if (el && k !== layerKind) el.classList.add("enter"); layerKind = el ? k : "";
  document.body.classList.toggle("push-side", !!$(".drawer", L)); document.body.classList.toggle("push-back", !!$(".modal", L)); }).observe($("#layer"), { childList: true });
function leaveCard(c) {
  c.style.removeProperty("--px"); c.style.removeProperty("--py"); c.style.removeProperty("--mag"); setPersp(c, false); if (!glassOn()) c.style.removeProperty("--glare");
  $$(".card", c.closest(".col-list") || document).forEach(k => k.style.removeProperty("--ty"));
}
/* levitar: o cartão sobe reto na direção de quem olha, os vizinhos abrem espaço e o conteúdo desliza em camadas com o mouse (sem girar nada de lado) */
function tilt(e) {
  const card = e.target.closest && e.target.closest(".card:not(.ghost)");
  if (tilted && tilted !== card) { leaveCard(tilted); tilted = null; }
  if (!card || calm.matches || state.settings.calm || !state.settings.depth || e.pointerType === "touch") return;
  const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, d3 = state.settings.depth === 2;
  card.style.setProperty("--px", ((px - .5) * 2).toFixed(2)); card.style.setProperty("--py", ((py - .5) * 2).toFixed(2));
  if (tilted !== card) {
    const list = $$(".card:not(.lifted)", card.closest(".col-list") || document), at = list.indexOf(card);
    list.forEach((k, n) => { if (k !== card) k.style.setProperty("--ty", ((n < at ? -1 : 1) * (Math.abs(n - at) === 1 ? 12 : 5)) + "px"); });
    if (!d3) card.style.setProperty("--mag", "1.035");
    if (d3) { setPersp(card, true);   /* depois de assentar, mede o cartão de verdade e recentra na coluna */
      setTimeout(() => { if (tilted !== card) return; const col = card.closest(".col"); if (!col) return; const a = card.getBoundingClientRect(), c = col.getBoundingClientRect();
        card.style.setProperty("--cx", ((parseFloat(card.style.getPropertyValue("--cx")) || 0) + (c.left + c.width / 2) - (a.left + a.width / 2)).toFixed(1) + "px"); }, 460); }
  }
  if (!glassOn()) { card.style.setProperty("--gx", px * 100 + "%"); card.style.setProperty("--gy", py * 100 + "%"); card.style.setProperty("--glare", "1"); }
  tilted = card;
}
/* perspectiva sem "escorregar": a perspectiva afasta do centro tudo o que sobe no eixo Z (cartões da esquerda iam para a esquerda, da direita para a direita).
   Cada cartão recebe o deslocamento inverso, então fica no lugar certo da coluna e só ganha o leve aumento de tamanho. */
function setPersp(card, hover) {
  const col = card.closest(".col"), b = $(".board"); if (!col || !b) return;
  const br = b.getBoundingClientRect(), cr = col.getBoundingClientRect(), p = +card.style.getPropertyValue("--p") || (card.className.match(/\bp(\d)\b/) || [0, 2])[1] * 1;
  const z = hover ? 78 + 26 : 8 + (3 - p) * 15, dx = (cr.left - br.left + cr.width / 2) - br.width / 2;
  card.style.setProperty("--cx", (-dx * z / 1500).toFixed(1) + "px");
}
function fitPersp() { if (state.settings.depth !== 2 || ui.view !== "quadro") return; $$(".stage .card").forEach(c => { if (c !== tilted) setPersp(c, false); }); }
let fitRaf = 0; const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitPersp); };
addEventListener("resize", fitSoon); new MutationObserver(fitSoon).observe($("#view"), { childList: true });
/* dicas dos gráficos e da órbita */
document.addEventListener("mousemove", e => { const el = e.target.closest && e.target.closest("[data-tip]"), tip = $("#tip"); if (!el || drag) { tip.hidden = true; return; } tip.textContent = el.dataset.tip; tip.hidden = false; tip.style.left = clamp(e.clientX + 12, 4, innerWidth - tip.offsetWidth - 4) + "px"; tip.style.top = (e.clientY - 34 < 4 ? e.clientY + 16 : e.clientY - 34) + "px"; });
