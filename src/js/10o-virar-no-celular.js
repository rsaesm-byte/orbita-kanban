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
/* ===== Computador: deixe o ponteiro parado 2 s em cima do card e deslize dois dedos no trackpad para virar ===== */
const FLD = { t: 0, k: null, x: 0, y: 0, acc: 0, cool: 0, last: 0 };
function fldDisarm() { clearTimeout(FLD.t); FLD.t = 0; if (FLD.k) FLD.k.classList.remove("flk-armed"); FLD.k = null; FLD.acc = 0; }
document.addEventListener("mousemove", e => {
  if (BV_MQ.matches || ui.view !== "quadro") return;
  if (FLD.k && Math.hypot(e.clientX - FLD.x, e.clientY - FLD.y) < 4) return; /* tremidinha não desarma */
  fldDisarm(); if (e.buttons) return; FLD.x = e.clientX; FLD.y = e.clientY;
  const k = e.target.closest && e.target.closest("#view .card[data-id]"); if (!k || k.classList.contains("mini") || k.classList.contains("ghost")) return;
  FLD.t = setTimeout(() => { if (!k.isConnected || (typeof RW !== "undefined" && RW.open) || drag) return; FLD.k = k; FLD.acc = 0; k.classList.add("flk-armed"); }, 2000);
}, { passive: true });
document.addEventListener("mousedown", fldDisarm, true);
document.getElementById("view").addEventListener("wheel", e => {
  const k = FLD.k; if (!k || !k.isConnected || e.ctrlKey || !k.contains(e.target)) return;
  if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  e.preventDefault(); const now = performance.now();
  if (now < FLD.cool) { FLD.cool = now + 260; return; } /* engole o “embalo” do trackpad depois de virar */
  FLD.acc += e.deltaY; k.style.setProperty("--flkp", Math.min(1, Math.abs(FLD.acc) / 70).toFixed(2)); k.classList.add("flk-pre");
  clearTimeout(FLD.rs); FLD.rs = setTimeout(() => { FLD.acc = 0; k.classList.remove("flk-pre"); k.style.removeProperty("--flkp"); }, 220);
  if (Math.abs(FLD.acc) > 70) { FLD.acc = 0; FLD.cool = now + 450; const id = k.dataset.id; ui.flipped.has(id) ? ui.flipped.delete(id) : ui.flipped.add(id); k.classList.remove("flk-pre"); k.style.removeProperty("--flkp"); k.classList.toggle("flipped"); k.classList.remove("flk"); void k.offsetWidth; k.classList.add("flk"); }
}, { passive: false });
