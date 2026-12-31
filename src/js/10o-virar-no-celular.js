/* ===== Celular: deslizar DOIS dedos para cima em cima do card vira o card (de novo = volta à frente) ===== */
const FLK = { on: false };
const flkAvg = ts => { let x = 0, y = 0; for (const t of ts) { x += t.clientX; y += t.clientY; } return { x: x / ts.length, y: y / ts.length }; };
document.getElementById("view").addEventListener("touchstart", e => {
  if (ui.view !== "quadro" || !BV_MQ.matches) return;
  if (e.touches.length === 2) {
    const k = [...e.touches].map(t => t.target && t.target.closest && t.target.closest(".card[data-id]")).find(Boolean); if (!k || k.classList.contains("mini")) { FLK.on = false; return; }
    const a = flkAvg(e.touches); Object.assign(FLK, { on: true, k, id: k.dataset.id, x: a.x, y: a.y, done: false, dy: 0, dx: 0 });
    /* dois dedos no card: cancela o segurar/arrastar/deslizar de um dedo que começou antes */
    try { if (typeof BVH !== "undefined") { clearTimeout(BVH.t); BVH.t = 0; } if (typeof HR !== "undefined" && HR.t) hrCancel(); if (hold) { clearTimeout(hold.t); hold = null; } if (typeof BVS !== "undefined" && BVS.c) { bvReset(BVS.c); BVS.c = null; } } catch {}
    if (typeof hrRingOff === "function") hrRingOff();
  } else if (e.touches.length > 2) FLK.on = false;
}, { passive: true });
document.getElementById("view").addEventListener("touchmove", e => {
  if (!FLK.on || e.touches.length !== 2) return; e.preventDefault(); /* nada de rolar ou dar zoom enquanto vira */
  const a = flkAvg(e.touches); FLK.dx = a.x - FLK.x; FLK.dy = a.y - FLK.y;
  const k = FLK.k; if (k && !FLK.done) k.style.setProperty("--flkp", Math.max(0, Math.min(1, -FLK.dy / 60)).toFixed(2)), k.classList.add("flk-pre");
  if (!FLK.done && FLK.dy < -40 && Math.abs(FLK.dx) < Math.abs(FLK.dy)) { FLK.done = true; flkFlip(); }
}, { passive: false });
const flkEnd = e => { if (!FLK.on) return; if (e.touches.length) return; FLK.on = false; const k = FLK.k; if (k) { k.classList.remove("flk-pre"); k.style.removeProperty("--flkp"); } if (FLK.done) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 400); } };
document.getElementById("view").addEventListener("touchend", flkEnd, { passive: true });
document.getElementById("view").addEventListener("touchcancel", flkEnd, { passive: true });
function flkFlip() {
  const id = FLK.id, k = $(`.card[data-id="${id}"]`) || FLK.k; if (!k) return;
  ui.flipped.has(id) ? ui.flipped.delete(id) : ui.flipped.add(id); k.classList.remove("flk-pre", "flk"); void k.offsetWidth; k.classList.toggle("flipped"); k.classList.add("flk"); haptic(14);
  try { if (!localStorage.getItem("orbita_flk2_tip")) { localStorage.setItem("orbita_flk2_tip", "1"); toast("↺ Card virado. Deslize dois dedos para cima de novo para voltar à frente."); } } catch {}
}
/* ===== Computador =====
   1) ponteiro parado 2 s em cima do card: ele vira sozinho (mexa o ponteiro e espere de novo para desvirar)
   2) trackpad: um deslize rápido de dois dedos em cima do card vira; rolar devagar continua rolando */
function fldToggle(k) { const id = k.dataset.id; ui.flipped.has(id) ? ui.flipped.delete(id) : ui.flipped.add(id); k.classList.remove("flk-pre", "flk-wait"); k.style.removeProperty("--flkp"); k.classList.toggle("flipped"); k.classList.remove("flk"); void k.offsetWidth; k.classList.add("flk"); }
const FLD = { t: 0, k: null, x: 0, y: 0 };
function fldStop() { clearTimeout(FLD.t); FLD.t = 0; if (FLD.k) FLD.k.classList.remove("flk-wait"); FLD.k = null; }
document.addEventListener("mousemove", e => {
  if (BV_MQ.matches || ui.view !== "quadro") return;
  if (FLD.used && Math.hypot(e.clientX - FLD.x, e.clientY - FLD.y) < 5) return;   /* já virou: só conta de novo depois de mexer */
  if (FLD.k && Math.hypot(e.clientX - FLD.x, e.clientY - FLD.y) < 5) return;      /* tremidinha não reinicia */
  fldStop(); FLD.used = false; FLD.x = e.clientX; FLD.y = e.clientY; if (e.buttons || state.settings.hoverFlip === false) return;
  const k = e.target.closest && e.target.closest("#view .card[data-id]"); if (!k || k.classList.contains("mini") || k.classList.contains("ghost") || e.target.closest("button,input,a,textarea,.c-meta .icon-btn")) return;
  FLD.k = k; k.classList.remove("flk-wait"); void k.offsetWidth; k.classList.add("flk-wait");
  FLD.t = setTimeout(() => { FLD.t = 0; if (!k.isConnected || (typeof RW !== "undefined" && RW.open) || drag || $("#ctx:not([hidden])")) return fldStop(); FLD.used = true; FLD.k = null; fldToggle(k); }, 2000);
}, { passive: true });
document.addEventListener("mousedown", fldStop, true);
document.getElementById("view").addEventListener("mouseleave", fldStop);
addEventListener("scroll", fldStop, true);
/* trackpad: peteleco de dois dedos */
const FLW = { g: 0, acc: 0, t0: 0, st: 0, sl: 0, k: null, swallow: 0 };
document.getElementById("view").addEventListener("wheel", e => {
  if (BV_MQ.matches || ui.view !== "quadro" || e.ctrlKey) return;
  const now = performance.now(), v = $("#view");
  if (now < FLW.swallow) { e.preventDefault(); FLW.swallow = now + 220; return; }   /* engole o embalo depois de virar */
  const pad = e.deltaMode === 0 && Math.abs(e.deltaY) < 60 && Math.abs(e.deltaY) > Math.abs(e.deltaX);   /* parece trackpad e é vertical */
  if (now - FLW.g > 260) { const k = pad && e.target.closest && e.target.closest(".card[data-id]"); FLW.k = k && !k.classList.contains("mini") ? k : null; FLW.acc = 0; FLW.t0 = now; FLW.st = v.scrollTop; FLW.sl = v.scrollLeft; }
  FLW.g = now; if (!FLW.k || !pad) return;
  FLW.acc += e.deltaY;
  if (Math.abs(FLW.acc) > 90 && now - FLW.t0 < 230) { const k = FLW.k; FLW.k = null; e.preventDefault(); v.scrollTop = FLW.st; v.scrollLeft = FLW.sl; FLW.swallow = now + 260; fldStop(); fldToggle(k); }
  else if (now - FLW.t0 >= 230) FLW.k = null;   /* devagar = rolagem normal */
}, { passive: false });
/* liga/desliga no menu ⋯ (computador) */
document.addEventListener("toggle", e => { if (e.target.id !== "top-more" || !e.target.open || BV_MQ.matches) return; const body = $("#top-more .tm-body"); if (!body) return; let el = $("#tm-hflip", body); if (!el) { const j = $("#tm-json", body); (j ? j.previousElementSibling : null); body.insertAdjacentHTML("beforeend", `<label class="tm-hflip" id="tm-hflip"><input type="checkbox" id="tm-hflip-c"> Virar o card ao deixar o ponteiro 2 s em cima</label>`); el = $("#tm-hflip", body); } $("#tm-hflip-c", el).checked = state.settings.hoverFlip !== false; }, true);
document.addEventListener("change", e => { if (e.target.id !== "tm-hflip-c") return; state.settings.hoverFlip = e.target.checked; save(); if (!e.target.checked) fldStop(); toast(e.target.checked ? "↺ Ponteiro parado 2 s vira o card" : "Virar com o ponteiro desligado"); });
