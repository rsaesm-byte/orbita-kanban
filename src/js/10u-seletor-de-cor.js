/* ===== Cor personalizada (roda de cores estilo Photoshop) =====
   Além das bolinhas prontas, o botão 🎨 abre uma roda: escolhe o tom girando o anel e a saturação e o brilho no quadrado
   ou nos controles. A cor vira um “tom com casas decimais” (ex.: 217.013) e o app guarda a saturação e o brilho dele em
   state.settings.hx; uma folha de estilo aplica --cs (saturação) e --cl (brilho) a tudo que usa esse tom. */
const HX_ACTS = {   // qual lista de cores -> onde fica a cor atual
  stHue: id => (state.statuses.find(x => x.id === id) || {}).hue,
  tagHue: id => (state.tags.find(x => x.id === id) || {}).hue,
  colHue: id => (typeof col === "function" && col(id) || {}).hue,
  nbSecHue: id => (state.nsec.find(x => x.id === id) || {}).hue,
  nbBookHue: id => (nbBook(id) || {}).hue,
  nbcHue: () => NBC.hue
};
const hxMap = () => (state.settings.hx = state.settings.hx || {});
const hxOf = h => hxMap()[String(h)] || [1, 0];
/* a folha de estilo que dá saturação e brilho a cada tom personalizado */
function hxStyle() {
  let el = document.getElementById("hx-style"); if (!el) { el = document.createElement("style"); el.id = "hx-style"; document.head.appendChild(el); }
  el.textContent = Object.entries(hxMap()).map(([k, [s, l]]) => `[style*="--ch:${k}"],[style*="--h:${k}"]{--cs:${s};--cl:${l}}`).join("\n");
}
/* guarda a combinação e devolve o “tom” que a representa (reaproveita se já existir) */
function hxKey(h, s, l) {
  h = ((Math.round(h) % 360) + 360) % 360; s = +(+s).toFixed(2); l = +(+l).toFixed(3);
  if (Math.abs(s - 1) < .01 && Math.abs(l) < .003) return h;   // igual a uma cor comum: não precisa de registro
  const m = hxMap(); for (const [k, v] of Object.entries(m)) if (Math.floor(+k) === h && v[0] === s && v[1] === l) return +k;
  for (let n = 1; n < 1000; n++) { if (n % 10 === 0) continue; const k = String(+(h + n / 1000).toFixed(3)); if (!m[k]) { m[k] = [s, l]; return +k; } }
  return h;
}
/* limpa registros que nenhuma cor usa mais */
function hxPrune() {
  const used = new Set(); const add = v => v != null && used.add(String(v));
  state.statuses.forEach(x => add(x.hue)); state.tags.forEach(x => add(x.hue)); (state.columns || []).forEach(x => add(x.hue)); state.nsec.forEach(x => add(x.hue)); state.notebooks.forEach(x => add(x.hue)); add(NBC.hue); Object.values(state.ntags || {}).forEach(x => add(x.hue));
  const m = hxMap(); Object.keys(m).forEach(k => { if (!used.has(k)) delete m[k]; });
}
const hxCss = (h, s, l, L = .62, C = .14) => `oklch(${Math.max(0, Math.min(1, L + l))} ${Math.max(0, C * s)} ${h})`;
const HXP = { h: 220, s: 1, l: 0 };
function hxPick(btn) {
  const act = btn.dataset.for, id = btn.dataset.id || "", cur = HX_ACTS[act] ? HX_ACTS[act](id) : 220, hv = cur == null ? 220 : +cur;
  const [s0, l0] = hxOf(hv); Object.assign(HXP, { h: Math.floor(hv), s: s0, l: l0, act, id, h0: hv });
  $("#hxp") && $("#hxp").remove();
  const ov = document.createElement("div"); ov.id = "hxp"; ov.className = "hxp"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-label", "Escolher cor");
  const strips = Array.from({ length: 24 }, (_, i) => `<i data-i="${i}"></i>`).join("");
  ov.innerHTML = `<div class="hxp-w"><header><b>🎨 Escolher cor</b><button type="button" class="hxp-x" data-k="x" aria-label="Fechar">✕</button></header>
    <div class="hxp-pick"><div class="hxp-ring" aria-label="Tom: gire o anel"><span class="hxp-knob"></span><div class="hxp-sq" aria-label="Saturação (para os lados) e brilho (para cima e para baixo)">${strips}<span class="hxp-dot"></span></div></div></div>
    <label class="hxp-r"><span>Tom</span><input type="range" min="0" max="359" step="1" data-hx="h"><output data-o="h"></output></label>
    <label class="hxp-r"><span>Saturação</span><input type="range" min="0" max="2.2" step="0.05" data-hx="s"><output data-o="s"></output></label>
    <label class="hxp-r"><span>Brilho</span><input type="range" min="-0.3" max="0.25" step="0.01" data-hx="l"><output data-o="l"></output></label>
    <div class="hxp-prev"><span class="hxp-tab">Aba</span><span class="hxp-chip">Etiqueta</span><span class="hxp-bar"></span></div>
    <div class="hxp-rec"></div>
    <footer><button type="button" class="btn sm" data-k="reset" title="Volta para a saturação e o brilho normais">Padrão</button><span class="spacer"></span><button type="button" class="btn sm" data-k="x">Cancelar</button><button type="button" class="btn sm main" data-k="ok">Aplicar</button></footer></div>`;
  document.body.appendChild(ov);
  /* posiciona perto do botão (no celular, embaixo como folha) */
  const w = $(".hxp-w", ov), r = btn.getBoundingClientRect();
  if (innerWidth > 640) { const x = Math.min(innerWidth - 310, Math.max(10, r.left - 130)), y = r.bottom + 8 + 470 > innerHeight ? Math.max(10, r.top - 478) : r.bottom + 8; w.style.left = x + "px"; w.style.top = y + "px"; } else ov.classList.add("sheet");
  requestAnimationFrame(() => ov.classList.add("in"));
  hxPaint();
  const close = () => { ov.classList.remove("in"); setTimeout(() => ov.remove(), 180); document.removeEventListener("keydown", key, true); };
  const key = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } if (e.key === "Enter" && !/^(INPUT|BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); apply(); } };
  document.addEventListener("keydown", key, true);
  const apply = (reset) => {
    const v = reset ? HXP.h : hxKey(HXP.h, HXP.s, HXP.l);
    if (!reset) { const rc = state.settings.hxRecent = (state.settings.hxRecent || []).filter(x => !(x[0] === HXP.h && x[1] === HXP.s && x[2] === HXP.l)); rc.unshift([HXP.h, +HXP.s.toFixed(2), +HXP.l.toFixed(3)]); rc.length = Math.min(rc.length, 10); }
    /* guarda a rolagem das janelas abertas (a lista de tags/status é refeita depois de mudar a cor) */
    const keep = []; for (let e = btn.parentElement; e && e !== document.body; e = e.parentElement) if (e.scrollTop > 0 && e.classList.length) keep.push([e.classList[0], e.scrollTop]);
    close(); hxStyle(); const a = acts[act]; if (a) a({ dataset: { id, v: String(v) }, closest: () => null }); hxPrune(); hxStyle(); save();
    keep.forEach(([c, t]) => { const e = document.getElementsByClassName(c)[0]; if (e) e.scrollTop = t; });
  };
  ov.addEventListener("click", e => { if (e.target === ov) return close(); const b = e.target.closest("[data-k]"); if (b) { if (b.dataset.k === "x") close(); else if (b.dataset.k === "ok") apply(); else if (b.dataset.k === "reset") { HXP.s = 1; HXP.l = 0; apply(true); } return; }
    const rc = e.target.closest("[data-rc]"); if (rc) { const [h, s, l] = JSON.parse(rc.dataset.rc); Object.assign(HXP, { h, s, l }); hxPaint(); } });
  ov.addEventListener("input", e => { const k = e.target.dataset.hx; if (!k) return; HXP[k] = +e.target.value; hxPaint(); });
  /* arrastar no anel (tom) e no quadrado (saturação x brilho) */
  const ring = $(".hxp-ring", ov), sq = $(".hxp-sq", ov);
  const drag = (el, fn) => el.addEventListener("pointerdown", e => { if (el === ring && e.target.closest(".hxp-sq")) return; e.preventDefault(); el.setPointerCapture(e.pointerId); fn(e); const mv = ev => fn(ev), up = () => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); }; el.addEventListener("pointermove", mv); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); });
  drag(ring, e => { const b = ring.getBoundingClientRect(), a = Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)); HXP.h = Math.round(((a * 180 / Math.PI) + 90 + 360) % 360); hxPaint(); });
  drag(sq, e => { const b = sq.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)); HXP.s = +(x * 2.2).toFixed(2); HXP.l = +(.25 - y * .55).toFixed(3); hxPaint(); });
  setTimeout(() => { const f = $(".hxp-ring", ov); f && f.focus && f.focus(); }, 50);
}
function hxPaint() {
  const ov = $("#hxp"); if (!ov) return; const { h, s, l } = HXP;
  $$(".hxp-sq i", ov).forEach((el, i) => { const ss = (i + .5) / 24 * 2.2; el.style.background = `linear-gradient(${hxCss(h, ss, .25)}, ${hxCss(h, ss, 0)} 45%, ${hxCss(h, ss, -.3)})`; });
  const dot = $(".hxp-dot", ov); dot.style.left = (s / 2.2 * 100) + "%"; dot.style.top = ((.25 - l) / .55 * 100) + "%"; dot.style.background = hxCss(h, s, l);
  const kn = $(".hxp-knob", ov); kn.style.transform = `rotate(${h}deg)`; kn.style.setProperty("--kc", hxCss(h, 1, 0, .7, .16));
  $("[data-hx=h]", ov).value = h; $("[data-hx=s]", ov).value = s; $("[data-hx=l]", ov).value = l;
  $("[data-o=h]", ov).textContent = h + "°"; $("[data-o=s]", ov).textContent = Math.round(s * 100) + "%"; $("[data-o=l]", ov).textContent = (l > 0 ? "+" : "") + Math.round(l * 100);
  const pv = $(".hxp-prev", ov); pv.style.setProperty("--pa", hxCss(h, s, l)); pv.style.setProperty("--pb", hxCss(h, s, l, .94, .035)); pv.style.setProperty("--pc", hxCss(h, s, l, .42, .1));
  const rc = state.settings.hxRecent || []; $(".hxp-rec", ov).innerHTML = rc.length ? `<span class="meta">Recentes</span>${rc.map(x => `<button type="button" data-rc="${JSON.stringify(x)}" style="background:${hxCss(x[0], x[1], x[2])}" aria-label="Cor recente"></button>`).join("")}` : "";
}
acts.huePick = el => hxPick(el);
/* coloca o botão 🎨 no fim de cada fileira de cores (status, tags, colunas, cadernos, seções e na roda de criar) */
const HX_SEL = ".hues, .nb-hues, .nbcr-hues";
function hxDecorate(root) {
  (root || document).querySelectorAll(HX_SEL).forEach(box => {
    if (box.querySelector(".hue-more")) return; const b0 = box.querySelector("[data-act]"); if (!b0 || !HX_ACTS[b0.dataset.act]) return;
    const act = b0.dataset.act, id = b0.dataset.id || "", cur = HX_ACTS[act](id), custom = cur != null && !box.querySelector(".on");
    const b = document.createElement("button"); b.type = "button"; b.className = "hue-more" + (custom ? " on" : ""); b.dataset.act = "huePick"; b.dataset.for = act; if (id) b.dataset.id = id;
    b.title = "Mais cores: escolher tom, saturação e brilho"; b.setAttribute("aria-label", "Mais cores");
    if (custom) { b.style.setProperty("--mc", hxCss(Math.floor(cur), ...hxOf(cur))); }
    box.appendChild(b);
  });
}
{ let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; hxDecorate(); }); }).observe(document.body, { childList: true, subtree: true }); }
/* nbcHue: os botões de cor da roda de criar marcam “on” pelo número; com tom personalizado, nenhum fica marcado */
hxStyle(); hxDecorate();
/* quando os dados chegam (abrir o app, sincronizar, restaurar cópia), refaz a folha de estilo das cores */
{ const _r = render; let last = ""; render = function (...a) { const j = JSON.stringify(state.settings.hx || {}); if (j !== last) { last = j; hxStyle(); } return _r.apply(this, a); }; }
