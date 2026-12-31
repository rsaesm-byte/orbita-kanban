/* ===== Desempenho: “Mostrar mais” nas listas longas ===== */
acts.moreRows = el => {
  const k = el.dataset.v; ui.more = ui.more || {}; ui.more[k] = moreLim(k) + MORE_STEP[k];
  if (k === "nb") { const l = $("#nb-items"); if (l) { const y = l.scrollTop; l.innerHTML = nbItems(); l.scrollTop = y; return; } }
  const v = $("#view"), y = v ? v.scrollTop : 0, en = ui.enter; ui.enter = false; render(); ui.enter = en; if (v) v.scrollTop = y;
};
/* ao trocar de tela, filtro ou busca, volta a mostrar só o primeiro pedaço */
{ const _r = render; let last = ""; render = function (...a) { const key = ui.view + "|" + (ui.board || "") + "|" + (NB.nb || "") + "|" + (NB.sec || "") + "|" + (NB.q || "") + "|" + (NB.tag || ""); if (key !== last) { last = key; ui.more = {}; } return _r.apply(this, a); }; }
