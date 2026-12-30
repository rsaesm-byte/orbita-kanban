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
