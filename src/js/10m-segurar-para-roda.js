/* ===== Segurar parado 2 s em cima do card (mouse ou dedo, horizontal ou vertical): anel carregando e depois a roda ===== */
const HR = { t: 0, active: false };
function hrRing(x, y, ms) {
  hrRingOff(); const r = document.createElement("div"); r.id = "hr-ring"; r.className = "hr-ring"; r.style.left = x + "px"; r.style.top = y + "px"; r.style.setProperty("--d", ms + "ms");
  r.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="hr-tr" cx="32" cy="32" r="26"/><circle class="hr-pr" cx="32" cy="32" r="26"/></svg><span>◎</span>`;
  document.body.appendChild(r); requestAnimationFrame(() => r.classList.add("go"));
}
function hrRingOff(done) { const r = $("#hr-ring"); if (!r) return; r.removeAttribute("id"); r.classList.add(done ? "done" : "out"); setTimeout(() => r.remove(), done ? 320 : 160); }
function hrCancel() { if (HR.t) { clearTimeout(HR.t); HR.t = 0; hrRingOff(); } }
document.getElementById("view").addEventListener("pointerdown", e => {
  if (ui.view !== "quadro" || e.button !== 0 || HR.active) return; const k = e.target.closest(".card[data-id]"); if (!k || k.classList.contains("ghost") || e.target.closest("button,input,label,a,textarea")) return;
  if (e.pointerType === "touch" && bvOn()) return; /* na vertical o dedo já tem a roda rápida (meio segundo) */
  hrCancel(); HR.id = k.dataset.id; HR.pid = e.pointerId; HR.x = e.clientX; HR.y = e.clientY; HR.type = e.pointerType; HR.moved = false;
  const ms = 2000; hrRing(e.clientX, e.clientY, ms);
  HR.t = setTimeout(() => { HR.t = 0; if (!task(HR.id)) return hrRingOff();
    /* cancela o arrastar e o menu do toque longo, que começaram no mesmo toque */
    try { if (hold) { clearTimeout(hold.t); if (hold.card) hold.card.classList.remove("holding"); } } catch {} hold = null; touchDrag = false;
    if (drag) { try { if (drag.card) drag.card.classList.remove("holding", "lifted"); } catch {} drag = null; }
    suppressClick = true; hrRingOff(true); HR.active = true; BVH.moved = false; RW.ncu = Infinity; haptic(20);
    rwCardOpen(HR.id, true); RW.hold = true;
    const tp = $("#nbrad .nbr-tip"); if (tp) tp.textContent = HR.type === "touch" ? "Sem tirar o dedo, deslize até a opção e solte · soltou no meio? A roda fica aberta" : "Sem soltar o botão, leve o mouse até a opção e solte · soltou no meio? A roda fica aberta · roda do mouse gira";
    if (HR.type === "touch") { BVH.active = true; BVH.pid = HR.pid; BVH.moved = false; HR.active = false; } /* o toque é seguido pelo mesmo código da vertical */
  }, ms);
}, true);
window.addEventListener("pointermove", e => {
  if (e.pointerId !== HR.pid) return;
  if (HR.t && Math.hypot(e.clientX - HR.x, e.clientY - HR.y) > 8) { hrCancel(); return; }
  if (HR.active && HR.type !== "touch") { bvhAim(e.clientX, e.clientY); }
}, true);
window.addEventListener("pointerup", e => {
  if (e.pointerId !== HR.pid) return; if (HR.t) return hrCancel(); if (!HR.active) return;
  HR.active = false; RW.ncu = Date.now() + 400; setTimeout(() => { suppressClick = false; }, 400);
  if (!RW.open) return; RW.hold = false; if (BVH.moved) { BVH.moved = false; radPick(); } else { const tp = $("#nbrad .nbr-tip"); if (tp) tp.textContent = "Clique numa opção · roda do mouse ou setas giram · Esc fecha"; }
}, true);
window.addEventListener("pointercancel", e => { if (e.pointerId === HR.pid && HR.t) hrCancel(); }, true);
/* se o arrastar de verdade começar, o anel some */
window.addEventListener("dragstart", hrCancel, true);
document.addEventListener("scroll", () => { if (HR.t && HR.type === "touch") hrCancel(); }, true);
