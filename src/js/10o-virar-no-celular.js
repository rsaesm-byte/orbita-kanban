/* ===== Celular: deslize rápido para cima em cima do card para virar (frente ↔ verso) ===== */
const FLK = { on: false };
document.getElementById("view").addEventListener("touchstart", e => {
  if (ui.view !== "quadro" || !BV_MQ.matches || e.touches.length !== 1) { FLK.on = false; return; }
  const k = e.target.closest(".card[data-id]"); if (!k || k.classList.contains("mini") || e.target.closest("button,input,label,a,textarea")) { FLK.on = false; return; }
  const t = e.touches[0], v = $("#view"); Object.assign(FLK, { on: true, k, id: k.dataset.id, x: t.clientX, y: t.clientY, t: performance.now(), st: v.scrollTop, sl: v.scrollLeft });
}, { passive: true });
document.getElementById("view").addEventListener("touchend", e => {
  if (!FLK.on) return; FLK.on = false; const t = e.changedTouches[0]; if (!t) return;
  if ((typeof RW !== "undefined" && RW.open) || (typeof BVS !== "undefined" && BVS.on) || (typeof BVH !== "undefined" && BVH.active) || touchDrag) return;
  const dx = t.clientX - FLK.x, dy = t.clientY - FLK.y, dt = performance.now() - FLK.t;
  if (!(dy < -42 && dy > -170 && Math.abs(dx) < Math.abs(dy) * .5 && dt < 300)) return;
  /* foi um “peteleco” para cima: vira o card e desfaz a rolagem que o navegador começou */
  const v = $("#view"); v.style.overflow = "hidden"; v.scrollTop = FLK.st; v.scrollLeft = FLK.sl; setTimeout(() => { v.style.overflow = ""; v.scrollTop = FLK.st; }, 380);
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
  const k = $(`.card[data-id="${FLK.id}"]`) || FLK.k; if (!k) return; const id = FLK.id;
  ui.flipped.has(id) ? ui.flipped.delete(id) : ui.flipped.add(id); k.classList.toggle("flipped"); k.classList.remove("flk"); void k.offsetWidth; k.classList.add("flk"); haptic(12);
  try { if (!localStorage.getItem("orbita_flk_tip")) { localStorage.setItem("orbita_flk_tip", "1"); toast("↺ Card virado. Deslize rápido para cima de novo para voltar à frente."); } } catch {}
}, { passive: true });
