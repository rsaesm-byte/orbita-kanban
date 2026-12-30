/* ===== Roda do card: segurar o card (quadro na vertical) abre a roda; itens e ordem personalizáveis ===== */
const RWC_ALL = [["next", "⏭️", "Próxima fase", "Leva o card direto para a coluna seguinte"], ["prev", "⏮️", "Fase anterior", "Volta o card uma coluna"], ["move", "⇄", "Mover", "Escolher qualquer coluna"], ["done", "✅", "Concluir / Reabrir", "Conclui (ou reabre) a tarefa"], ["prio", "🪐", "Prioridade", "As 4 prioridades"], ["due", "⏰", "Prazo", "Hoje, amanhã, +3, +7 ou escolher"], ["status", "◉", "Status", "Os status que você criou"], ["timer", "⏱️", "Cronômetro", "Começa ou pausa o tempo"], ["open", "🔎", "Abrir", "Abre a tarefa completa"], ["top", "⤒", "Para o topo", "Coloca o card em primeiro na coluna"], ["dup", "⧉", "Duplicar", "Cria uma cópia do card"], ["board", "🧭", "Outro quadro", "Leva o card para outro quadro"], ["arch", "🗄️", "Arquivar", "Tira do quadro, mas fica nos relatórios"], ["del", "🗑️", "Lixeira", "Apaga (fica 30 dias na lixeira)"]];
const RWC_DEF = ["next", "prev", "prio", "due", "done", "move", "timer", "open"];
const rwcOrder = () => { const o = Array.isArray(state.settings.rwCard) ? state.settings.rwCard.filter(k => RWC_ALL.some(x => x[0] === k)) : null; return o && o.length >= 2 ? o : RWC_DEF.slice(); };
{ const _items = rwCardItems; rwCardItems = function (id) {
  const t = task(id), base = _items(id), M = {}, key = { "Status": "status", "Prioridade": "prio", "Mover": "move", "Prazo": "due", "Reabrir": "done", "Concluir": "done", "Pausar": "timer", "Cronometrar": "timer", "Outro quadro": "board", "Abrir": "open" };
  base.forEach(x => { const k = key[x.n]; if (k) M[k] = x; });
  const cs = cols(boardOf(t)), i = cs.findIndex(c => c.id === t.col), nx = cs[i + 1], pv = cs[i - 1];
  const go = (c, lab) => () => { const was = isDone(t); snapshotUndo(lab + " " + c.name); moveTask(id, c.id); rwAfter(t, !was && isDone(t) ? "done" : 1); };
  M.next = { ic: "⏭️", n: nx ? nx.name : "Próxima fase", ok: !!nx, d: nx ? `Leva para <b>${esc(nx.name)}</b>${nx.done ? " (conclui)" : ""}` : "Já está na última coluna", fn: nx && go(nx, "Movido para") };
  M.prev = { ic: "⏮️", n: pv ? pv.name : "Fase anterior", ok: !!pv, d: pv ? `Volta para <b>${esc(pv.name)}</b>` : "Já está na primeira coluna", fn: pv && go(pv, "Voltou para") };
  M.top = { ic: "⤒", n: "Para o topo", d: "Coloca o card em primeiro na coluna", fn: () => { snapshotUndo("Card no topo da coluna"); const a = state.tasks, j = a.indexOf(t); a.splice(j, 1); const f = a.findIndex(x => x.col === t.col); a.splice(f < 0 ? a.length : f, 0, t); rwAfter(t); } };
  M.dup = { ic: "⧉", n: "Duplicar", d: "Cria uma cópia logo abaixo e abre", fn: () => acts.dup({ dataset: { id } }) };
  M.arch = { ic: "🗄️", n: "Arquivar", d: "Tira do quadro; continua nos relatórios e na busca", fn: () => { snapshotUndo("Tarefa arquivada"); if (state.timer && state.timer.id === id) stopTimer(); t.archived = true; save(); render(); } };
  M.del = { ic: "🗑️", n: "Lixeira", d: "Apaga a tarefa (fica 30 dias na lixeira)", fn: () => acts.del({ dataset: { id } }) };
  return rwcOrder().map(k => M[k]).filter(Boolean).slice(0, 10);
}; }
/* engrenagem no título da roda do card */
{ const _o = rwCardOpen; rwCardOpen = function (id, hold) { _o(id, hold); const tt = $("#nbrad .nbr-title"); if (tt && !$(".nbr-cfg", tt)) tt.insertAdjacentHTML("beforeend", `<button type="button" class="nbr-cfg" data-act="rwcCfg" title="Personalizar esta roda" aria-label="Personalizar a roda do card">⚙</button>`); }; }
acts.rwcCfg = () => { radClose(); setTimeout(rwcPanel, 120); };
/* painel de personalizar */
function rwcPanel() {
  $("#rwcfg") && $("#rwcfg").remove(); let ord = rwcOrder();
  const ov = document.createElement("div"); ov.id = "rwcfg"; ov.className = "rwc"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Personalizar a roda do card");
  const draw = () => {
    const on = ord.map(k => RWC_ALL.find(x => x[0] === k)), off = RWC_ALL.filter(x => !ord.includes(x[0])), n = on.length, step = 360 / n;
    const prev = `<svg viewBox="-110 -110 220 220" class="rwc-svg"><circle r="106" class="rwc-bg"/>${on.map((x, i) => { const a0 = -90 + i * step - step / 2 + 1.5, a1 = -90 + i * step + step / 2 - 1.5, m = (-90 + i * step) * Math.PI / 180, cr = 72; return `<g class="rwc-s" style="--k:${i}"><path d="${nbwPath(a0, a1, 40, 102)}"/><text x="${(Math.cos(m) * cr).toFixed(1)}" y="${(Math.sin(m) * cr).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${x[1]}</text><text class="rwc-n" x="${(Math.cos(m) * 50).toFixed(1)}" y="${(Math.sin(m) * 50).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${i + 1}</text></g>`; }).join("")}<circle r="34" class="rwc-hub"/><text class="rwc-ht" text-anchor="middle" dominant-baseline="central">${n}/10</text></svg>`;
    const row = (x, i, isOn) => `<li class="rwc-r${isOn ? "" : " off"}" draggable="${isOn}" data-k="${x[0]}"${isOn ? ` style="--i:${i}"` : ""}><span class="rwc-g" aria-hidden="true">${isOn ? "⋮⋮" : ""}</span><span class="rwc-i">${x[1]}</span><span class="rwc-t"><b>${x[2]}</b><small>${x[3]}</small></span>${isOn ? `<button type="button" data-m="up" data-k="${x[0]}" ${i ? "" : "disabled"} aria-label="Subir">↑</button><button type="button" data-m="down" data-k="${x[0]}" ${i < n - 1 ? "" : "disabled"} aria-label="Descer">↓</button><button type="button" class="rwc-x" data-m="off" data-k="${x[0]}" ${n <= 2 ? "disabled" : ""} aria-label="Tirar da roda">−</button>` : `<button type="button" class="rwc-add" data-m="on" data-k="${x[0]}" ${n >= 10 ? "disabled" : ""} aria-label="Pôr na roda">＋</button>`}</li>`;
    ov.innerHTML = `<div class="rwc-win"><header><div><b>◎ Personalizar a roda do card</b><small>Escolha o que aparece e em que ordem. A primeira fica no topo e as outras seguem no sentido do relógio.</small></div><button type="button" class="rwc-close" data-m="close" aria-label="Fechar">✕</button></header>
      <div class="rwc-body"><div class="rwc-pv">${prev}<p class="meta">Prévia da roda (${n} de no máximo 10). Os números são os atalhos de teclado 1–9.</p></div>
      <div class="rwc-lists"><h4>Na roda <span>arraste ⋮⋮ ou use ↑ ↓</span></h4><ol class="rwc-on">${on.map((x, i) => row(x, i, true)).join("")}</ol>
      ${off.length ? `<h4>Disponíveis <span>toque em ＋ para pôr</span></h4><ul class="rwc-offl">${off.map(x => row(x, 0, false)).join("")}</ul>` : ""}</div></div>
      <footer><button type="button" class="btn" data-m="reset">↺ Padrão</button><span class="spacer"></span><button type="button" class="btn main" data-m="close">Pronto</button></footer></div>`;
  };
  const commit = () => { state.settings.rwCard = ord.slice(); save(); draw(); };
  draw(); document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add("in"));
  ov.addEventListener("click", e => { if (e.target === ov) return close(); const b = e.target.closest("[data-m]"); if (!b || b.disabled) return; const m = b.dataset.m, k = b.dataset.k, i = ord.indexOf(k);
    if (m === "close") return close(); if (m === "reset") { ord = RWC_DEF.slice(); return commit(); }
    if (m === "up" && i > 0) [ord[i - 1], ord[i]] = [ord[i], ord[i - 1]]; else if (m === "down" && i < ord.length - 1) [ord[i + 1], ord[i]] = [ord[i], ord[i + 1]]; else if (m === "off") ord.splice(i, 1); else if (m === "on" && ord.length < 10) ord.push(k);
    commit(); haptic(6); const r = $(`.rwc-r[data-k="${k}"]`, ov); if (r) { r.classList.add("flash"); r.scrollIntoView({ block: "nearest" }); } });
  let dk = null; ov.addEventListener("dragstart", e => { const r = e.target.closest(".rwc-r:not(.off)"); if (!r) return; dk = r.dataset.k; r.classList.add("drag"); try { e.dataTransfer.setData("text/plain", dk); } catch {} });
  ov.addEventListener("dragover", e => { const r = e.target.closest(".rwc-on .rwc-r"); if (!dk || !r) return; e.preventDefault(); $$(".rwc-r.dt, .rwc-r.db", ov).forEach(x => x.classList.remove("dt", "db")); const b = r.getBoundingClientRect(); r.classList.add(e.clientY < b.top + b.height / 2 ? "dt" : "db"); });
  ov.addEventListener("drop", e => { const r = e.target.closest(".rwc-on .rwc-r"); if (!dk || !r) return; e.preventDefault(); const after = r.classList.contains("db"), tk = r.dataset.k; ord.splice(ord.indexOf(dk), 1); let j = ord.indexOf(tk) + (after ? 1 : 0); ord.splice(j, 0, dk); dk = null; commit(); });
  ov.addEventListener("dragend", () => { dk = null; $$(".rwc-r.drag, .rwc-r.dt, .rwc-r.db", ov).forEach(x => x.classList.remove("drag", "dt", "db")); });
  const close = () => { ov.classList.remove("in"); ov.classList.add("out"); setTimeout(() => ov.remove(), 220); document.removeEventListener("keydown", esc2, true); toast("◎ Roda do card salva"); };
  const esc2 = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } }; document.addEventListener("keydown", esc2, true);
}
acts.rwcPanel = () => rwcPanel();
/* segurar o card no quadro vertical: a roda aparece debaixo do dedo; deslize até a fatia e solte */
const BVH = { t: 0, active: false };
$("#view").addEventListener("pointerdown", e => {
  if (!bvOn() || e.pointerType !== "touch" || ui.view !== "quadro" || e.button > 0) return; const k = e.target.closest(".card[data-id]"); if (!k || k.classList.contains("mini") || e.target.closest("button,input,label,a")) return;
  e.stopPropagation(); /* não deixa o “levantar para arrastar” começar: aqui segurar abre a roda */
  clearTimeout(BVH.t); BVH.id = k.dataset.id; BVH.pid = e.pointerId; BVH.x = e.clientX; BVH.y = e.clientY; BVH.moved = false; BVH.card = k;
  hrRing(e.clientX, e.clientY, 450); BVH.t = setTimeout(() => { hrRingOff(); if (BVS.on) return; BVH.active = true; RW.ncu = Infinity; k.classList.add("bv-hold"); haptic(18); rwCardOpen(BVH.id, true); RW.hold = true; RW.touch = true; const tp = $("#nbrad .nbr-tip"); if (tp) tp.textContent = "Sem tirar o dedo, deslize até a opção e solte · soltou no meio? A roda fica aberta para tocar com calma · ⚙ personaliza"; setTimeout(() => k.classList.remove("bv-hold"), 400); }, 450);
});
/* antes de abrir: mexeu o dedo = cancela (é rolagem ou deslize) */
window.addEventListener("pointermove", e => { if (e.pointerId !== BVH.pid || BVH.active) return; if (BVH.t && Math.hypot(e.clientX - BVH.x, e.clientY - BVH.y) > 10) { clearTimeout(BVH.t); BVH.t = 0; hrRingOff(); } }, true);
window.addEventListener("pointerup", e => { if (e.pointerId === BVH.pid && !BVH.active && BVH.t) { clearTimeout(BVH.t); BVH.t = 0; hrRingOff(); } }, true);
window.addEventListener("pointercancel", e => { if (e.pointerId === BVH.pid && !BVH.active && BVH.t) { clearTimeout(BVH.t); BVH.t = 0; hrRingOff(); } }, true);
/* depois de abrir: segue o dedo pelos eventos de toque (continuam chegando mesmo se o navegador cancelar o ponteiro) */
function bvhAim(x, y) { const w = $("#nbrad .nbr-win"); if (!w || !RW.open) return; const r = w.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2, dist = Math.hypot(dx, dy) / (r.width / 400);
  if (dist < 50) return; let a = Math.atan2(dy, dx) * 180 / Math.PI + 90; a = ((a % 360) + 360) % 360; const n = RW.items.length, i = Math.round(a / (360 / n)) % n; BVH.moved = true; if (i !== RW.idx) radSel(i); }
window.addEventListener("pointermove", e => { if (BVH.active && e.pointerId === BVH.pid) bvhAim(e.clientX, e.clientY); }, true);
window.addEventListener("touchmove", e => { if (!BVH.active) return; e.preventDefault(); const t = e.touches[0]; if (t) bvhAim(t.clientX, t.clientY); }, { passive: false, capture: true });
window.addEventListener("touchend", e => { if (!BVH.active) return; if (e.touches.length) return; BVH.active = false; clearTimeout(BVH.t); BVH.t = 0;
  RW.ncu = Date.now() + 500; suppressClick = true; setTimeout(() => { suppressClick = false; }, 500); e.preventDefault();
  if (!RW.open) return; RW.hold = false; if (BVH.moved) radPick(); else { const tp = $("#nbrad .nbr-tip"); if (tp) tp.textContent = "Toque numa opção · gire com o dedo pela roda · toque fora ou Esc para fechar"; } }, { passive: false, capture: true });
window.addEventListener("touchcancel", () => { if (BVH.active) { BVH.active = false; RW.ncu = Date.now() + 500; if (RW.open) RW.hold = false; } }, true);
/* só bloqueia o menu do toque longo (dedo); o botão direito do mouse continua abrindo o menu do card */
document.addEventListener("contextmenu", e => { const touch = e.pointerType === "touch" || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) || BVH.active || BVH.t || (typeof HR !== "undefined" && (HR.t || HR.active)); if (touch && e.target.closest && e.target.closest("#view .card[data-id]")) { e.preventDefault(); e.stopPropagation(); } }, true);
