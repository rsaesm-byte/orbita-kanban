/* ===================== Mapa de notas (grafo estilo Obsidian) =====================
   Filtros, grupos de cor, exibição e forças ajustáveis; zoom e arrastar a tela; posições guardadas
   entre uma atualização e outra (o mapa não "pula" quando o app sincroniza). */
const NBG = { pos: new Map(), view: null, raf: 0, alpha: 0, sim: null };
const NBG_DEF = { q: "", nb: "all", orph: true, tags: true, local: false, depth: 1, group: "nb", arrows: false, fade: 1, nsize: 1, lsize: 1, center: .5, repel: 10, link: 1, dist: 70, open: { f: true, g: false, d: false, o: false } };
const nbgPanel = c => c.panel === undefined ? innerWidth > 760 : c.panel !== false;
const nbgCfg = () => { const c = state.settings.nbg = Object.assign({}, NBG_DEF, state.settings.nbg || {}); c.open = Object.assign({}, NBG_DEF.open, c.open || {}); return c; };
function nbGraphHtml() {
  const c = nbgCfg(), S = (k, l, min, max, st) => `<label class="nbg-sl"><span>${l}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${c[k]}" data-nbg="${k}"></label>`, T = (k, l) => `<label class="nbg-tg"><span>${l}</span><input type="checkbox" data-nbg="${k}"${c[k] ? " checked" : ""}><i></i></label>`;
  const sec = (k, t, body) => `<details class="nbg-sec" data-k="${k}"${c.open[k] ? " open" : ""}><summary>${t}</summary><div class="nbg-sb">${body}</div></details>`;
  return `<div class="nb-bar nbg-bar"><b>🕸️ Mapa de notas</b><span class="meta" id="nb-ghint"></span><span class="spacer"></span><button class="btn sm nbg-anim" data-act="nbgDo" data-v="anim" title="As páginas aparecem uma a uma, na ordem em que foram criadas">▶ Animar</button><button class="btn sm" data-act="nbgDo" data-v="fit" title="Mostrar tudo (duplo clique no fundo)">⤢ Tudo</button><button class="btn sm" data-act="nbgDo" data-v="cur" title="Centralizar na página aberta">◎ Atual</button><button class="btn sm" data-act="nbgDo" data-v="out" title="Afastar (roda do mouse)">−</button><button class="btn sm" data-act="nbgDo" data-v="in" title="Aproximar">+</button><button class="btn sm${nbgPanel(c) ? " on" : ""}" data-act="nbgDo" data-v="panel" title="Filtros, grupos, exibição e forças">⚙ Ajustes</button><button class="btn sm" data-act="nbGraph">Fechar</button></div>
  <div class="nb-gwrap${nbgPanel(c) ? " pan-on" : ""}"><svg id="nb-g" role="group" aria-label="Mapa das ligações entre as notas"><defs><marker id="nbg-ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="nbg-arp"/></marker></defs><g id="nbg-vp"><g id="nbg-e"></g><g id="nbg-n"></g></g></svg><div class="nb-gtip" id="nb-gtip" hidden></div>
  <aside class="nbg-panel" aria-label="Ajustes do mapa">
    ${sec("f", "Filtros", `<input class="inp nbg-q" type="search" data-nbg="q" value="${esc(c.q)}" placeholder="Buscar páginas… (tag:rede)"><label class="nbg-row"><span>Caderno</span><select class="inp" data-nbg="nb"><option value="all">Todos</option>${state.notebooks.map(b => `<option value="${b.id}"${c.nb === b.id ? " selected" : ""}>${esc(b.icon || "")} ${esc(b.name)}</option>`).join("")}</select></label>${T("tags", "Tags")}${T("orph", "Órfãs (sem ligações)")}${T("local", "Só a página atual e vizinhas")}<div class="nbg-dep"${c.local ? "" : " hidden"}>${S("depth", "Profundidade", 1, 4, 1)}</div>`)}
    ${sec("g", "Grupos", `<label class="nbg-row"><span>Cor por</span><select class="inp" data-nbg="group"><option value="nb"${c.group === "nb" ? " selected" : ""}>Caderno</option><option value="sec"${c.group === "sec" ? " selected" : ""}>Seção</option><option value="none"${c.group === "none" ? " selected" : ""}>Tudo igual</option></select></label><div class="nbg-leg" id="nbg-leg"></div>`)}
    ${sec("d", "Exibição", `${T("arrows", "Setas")}${S("fade", "Mostrar nomes a partir do zoom", .3, 3, .1)}${S("nsize", "Tamanho dos pontos", .5, 3, .1)}${S("lsize", "Espessura das linhas", .3, 4, .1)}<button class="btn sm nbg-anim" data-act="nbgDo" data-v="anim">▶ Animar</button>`)}
    ${sec("o", "Forças", `${S("center", "Força do centro", 0, 1, .05)}${S("repel", "Repulsão", 0, 20, .5)}${S("link", "Força das ligações", 0, 1.5, .05)}${S("dist", "Distância das ligações", 30, 250, 5)}<button class="btn sm" data-act="nbgDo" data-v="reset">Restaurar padrão</button>`)}
  </aside><p class="meta nb-ghint2">Arraste o fundo ou use dois dedos para mover · roda, Ctrl+roda ou pinça para zoom · + − 0 · arraste um ponto para soltá-lo · clique abre a página</p></div>`;
}
function nbgData() {
  const c = nbgCfg(), all = nbLive(), byT = new Map(); all.forEach(n => { const k = norm(nbTitle(n)); if (k && !byT.has(k)) byT.set(k, n); });
  let ns = c.nb === "all" ? all.slice() : all.filter(n => n.nb === c.nb);
  const ids = new Set(ns.map(n => n.id)), E = [], seen = new Set();
  ns.forEach(n => nbLinkNames(n).forEach(nm => { const t = byT.get(norm(nm)); if (!t || !ids.has(t.id) || t.id === n.id) return; const key = n.id < t.id ? n.id + "|" + t.id : t.id + "|" + n.id; if (seen.has(key)) { const e = E.find(x => x.k === key); if (e && e.a !== n.id) e.both = true; return; } seen.add(key); E.push({ k: key, a: n.id, b: t.id }); }));
  let nodes = ns.map(n => ({ id: n.id, n, t: "pg" }));
  if (c.tags) { const tg = new Map(); ns.forEach(n => nbTagsOf(n).forEach(x => { const id = "tag:" + x; if (!tg.has(id)) tg.set(id, { id, t: "tag", name: "#" + x }); E.push({ k: n.id + "|" + id, a: n.id, b: id, tag: true }); })); nodes = nodes.concat([...tg.values()]); }
  if (c.local && nbGet(NB.sel)) { const keep = new Set([NB.sel]); for (let d = 0; d < c.depth; d++) { const add = []; E.forEach(e => { if (keep.has(e.a) && !keep.has(e.b)) add.push(e.b); if (keep.has(e.b) && !keep.has(e.a)) add.push(e.a); }); add.forEach(x => keep.add(x)); } nodes = nodes.filter(x => keep.has(x.id)); }
  const deg = new Map(); E.forEach(e => { deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1); });
  if (!c.orph) nodes = nodes.filter(x => deg.get(x.id) || x.id === NB.sel);
  if (nodes.length > 600) nodes = nodes.sort((a, b) => (deg.get(b.id) || 0) - (deg.get(a.id) || 0)).slice(0, 600);
  const live = new Set(nodes.map(x => x.id)); const edges = E.filter(e => live.has(e.a) && live.has(e.b));
  nodes.forEach(x => { x.deg = deg.get(x.id) || 0; });
  return { nodes, edges, total: all.length };
}
function nbgColor(x, c) {
  if (x.t === "tag") return { h: 300, l: .7, c: .05 };
  if (c.group === "none") return { h: 250, l: .66, c: .03 };
  if (c.group === "sec") { const s = (state.nsec || []).find(z => z.id === x.n.sec); return { h: s ? s.hue : (nbBook(x.n.nb) || {}).hue || 190, l: .63, c: .14 }; }
  const b = nbBook(x.n.nb); return { h: b ? b.hue : 190, l: .63, c: .14 };
}
function nbGraphStart() {
  const svg = $("#nb-g"); if (!svg) return; cancelAnimationFrame(NBG.raf); NBG.raf = 0; clearTimeout(NBG.animT); clearInterval(NBG.camT); NBG.animOn = false; const c = nbgCfg(), D = nbgData(), wrap = svg.parentElement;
  const W = () => svg.clientWidth || 800, H = () => svg.clientHeight || 500;
  const N = D.nodes, idx = new Map(N.map((x, i) => [x.id, i])), E = D.edges.map(e => ({ ...e, i: idx.get(e.a), j: idx.get(e.b) }));
  const ln = N.filter(x => x.t === "pg").length;
  $("#nb-ghint").textContent = N.length ? `${ln} de ${D.total} páginas · ${E.filter(e => !e.tag).length} ligações${c.tags ? " · " + (N.length - ln) + " tags" : ""}` : (D.total ? "Nada com esses filtros." : "Crie páginas para ver o mapa.");
  const leg = $("#nbg-leg"); if (leg) { const m = new Map(); N.forEach(x => { if (x.t !== "pg") return; const k = c.group === "sec" ? x.n.sec : x.n.nb; if (m.has(k)) return; const cl = nbgColor(x, c), s = (state.nsec || []).find(z => z.id === k), b = nbBook(k); m.set(k, `<span><i style="background:oklch(${cl.l} ${cl.c} ${cl.h})"></i>${esc(c.group === "sec" ? (s ? s.name : "Sem seção") : b ? b.name : "")}</span>`); }); leg.innerHTML = c.group === "none" ? "" : [...m.values()].join(""); }
  /* posições: reaproveita as guardadas; páginas novas nascem perto das vizinhas */
  let fresh = 0; const P = N.map((x, i) => { const o = NBG.pos.get(x.id); if (o) return { x: o.x, y: o.y, vx: 0, vy: 0 }; fresh++; return null; });
  N.forEach((x, i) => { if (P[i]) return; const nb = E.find(e => (e.i === i && P[e.j]) || (e.j === i && P[e.i])); const base = nb ? P[nb.i === i ? nb.j : nb.i] : { x: 0, y: 0 }; const a = i * 2.39996, r = nb ? 30 : 30 + Math.sqrt(i) * 16; P[i] = { x: base.x + Math.cos(a) * r, y: base.y + Math.sin(a) * r, vx: 0, vy: 0 }; });
  const R = i => (N[i].t === "tag" ? 4 : 5.5 + Math.sqrt(N[i].deg) * 2.6) * c.nsize;
  /* desenho */
  const gE = $("#nbg-e", svg), gN = $("#nbg-n", svg), vp = $("#nbg-vp", svg);
  gE.innerHTML = E.map(e => `<line class="nb-ge${e.tag ? " tg" : ""}"${c.arrows && !e.tag ? ' marker-end="url(#nbg-ar)"' : ""}${c.arrows && e.both ? ' marker-start="url(#nbg-ar)"' : ""}/>`).join("");
  gN.innerHTML = N.map((x, i) => { const cl = nbgColor(x, c), t = x.t === "tag" ? x.name : nbTitle(x.n); return `<g class="nb-gn${x.t === "tag" ? " tag" : ""}${x.id === NB.sel ? " cur" : ""}${x.deg >= 4 ? " big" : ""}" data-i="${i}" tabindex="0" role="button" aria-label="${esc(t)}" style="--gc:oklch(${cl.l} ${cl.c} ${cl.h})"><circle r="${R(i).toFixed(1)}"/><text y="${(R(i) + 11).toFixed(1)}" text-anchor="middle">${esc(t.length > 34 ? t.slice(0, 32) + "…" : t)}</text></g>`; }).join("");
  const lines = [...gE.children], nodes = [...gN.children];
  svg.style.setProperty("--lw", c.lsize);
  let V = NBG.view || null;
  const applyV = () => { vp.setAttribute("transform", `translate(${V.x.toFixed(1)} ${V.y.toFixed(1)}) scale(${V.s.toFixed(4)})`); svg.style.setProperty("--zs", (1 / V.s).toFixed(4)); const f = clamp((V.s - c.fade * .55) / .35, 0, 1); svg.style.setProperty("--lbl", f.toFixed(2)); NBG.view = V; };
  const paint = () => {
    for (let k = 0; k < E.length; k++) { const e = E[k], a = P[e.i], b = P[e.j], l = lines[k]; let x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y; if (c.arrows && !e.tag) { const d = Math.hypot(x2 - x1, y2 - y1) || 1, rb = R(e.j) + 2, ra = e.both ? R(e.i) + 2 : 0; x2 -= (x2 - x1) / d * rb; y2 -= (y2 - y1) / d * rb; if (ra) { x1 += (b.x - a.x) / d * ra; y1 += (b.y - a.y) / d * ra; } } l.setAttribute("x1", x1.toFixed(1)); l.setAttribute("y1", y1.toFixed(1)); l.setAttribute("x2", x2.toFixed(1)); l.setAttribute("y2", y2.toFixed(1)); }
    for (let i = 0; i < N.length; i++) nodes[i].setAttribute("transform", `translate(${P[i].x.toFixed(1)} ${P[i].y.toFixed(1)})`);
  };
  /* física (força de centro, repulsão, molas nas ligações) */
  let drag = -1; const vis = new Uint8Array(N.length).fill(1);
  const tick = () => {
    const al = NBG.alpha, rep = c.repel * 70, kL = c.link * .07, L = c.dist, gC = c.center * .045, n = P.length;
    for (let i = 0; i < n; i++) { if (!vis[i]) continue; const p = P[i]; for (let j = i + 1; j < n; j++) { if (!vis[j]) continue; const q = P[j]; let dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy; if (d2 > 250000) continue; if (d2 < 1) { dx = Math.random() - .5; dy = Math.random() - .5; d2 = 1; } const f = rep / d2 * al; p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f; } p.vx -= p.x * gC * al; p.vy -= p.y * gC * al; }
    for (const e of E) { if (!vis[e.i] || !vis[e.j]) continue; const a = P[e.i], b = P[e.j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - (e.tag ? L * .7 : L)) * kL * al / d; a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f; }
    for (let i = 0; i < n; i++) { const p = P[i]; if (!vis[i]) continue; if (i === drag) { p.vx = p.vy = 0; continue; } p.vx *= .6; p.vy *= .6; const v = Math.hypot(p.vx, p.vy); if (v > 40) { p.vx *= 40 / v; p.vy *= 40 / v; } p.x += p.vx; p.y += p.vy; }
    NBG.alpha = Math.max(drag >= 0 ? .3 : 0, al * .985);
  };
  const keep = () => P.forEach((p, i) => NBG.pos.set(N[i].id, { x: p.x, y: p.y }));
  const loop = () => { if (!svg.isConnected) return; for (let s = 0; s < 2; s++) tick(); paint(); if (NBG.alpha > .02 || drag >= 0 || NBG.animOn) NBG.raf = requestAnimationFrame(loop); else { keep(); NBG.raf = 0; } };
  const heat = a => { NBG.alpha = Math.max(NBG.alpha, a); if (!NBG.raf) NBG.raf = requestAnimationFrame(loop); };
  const fit = (anim, only) => { const ii = (only || P.map((_, i) => i)).filter(i => vis[i]); if (!ii.length) { V = { x: W() / 2, y: H() / 2, s: 1 }; return applyV(); } let x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9; ii.forEach(i => { x1 = Math.min(x1, P[i].x); y1 = Math.min(y1, P[i].y); x2 = Math.max(x2, P[i].x); y2 = Math.max(y2, P[i].y); }); const pnl = wrap.classList.contains("pan-on") && W() > 760 ? 262 : 0, aw = W() - pnl, pad = 60, s = clamp(Math.min((aw - pad * 2) / Math.max(1, x2 - x1), (H() - pad * 2) / Math.max(1, y2 - y1)), .15, only ? 1.6 : 2.2), to = { s, x: aw / 2 - (x1 + x2) / 2 * s, y: H() / 2 - (y1 + y2) / 2 * s }; zoomTo(to, anim); };
  const zoomTo = (to, anim) => { if (!anim || !V || state.settings.calm) { V = to; return applyV(); } const fr = { ...V }, t0 = performance.now(), d = 420; const st = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); V = { x: fr.x + (to.x - fr.x) * e, y: fr.y + (to.y - fr.y) * e, s: fr.s + (to.s - fr.s) * e }; applyV(); if (k < 1 && svg.isConnected) requestAnimationFrame(st); }; requestAnimationFrame(st); };
  const zoomAt = (f, cx, cy, anim) => { const s = clamp(V.s * f, .1, 6), to = { s, x: cx - (cx - V.x) * s / V.s, y: cy - (cy - V.y) * s / V.s }; zoomTo(to, anim); };
  /* ▶ Animar: as páginas aparecem uma a uma, na ordem em que foram criadas (como no Obsidian) */
  const nbgAnimate = () => {
    const btns = $$('.nbg-anim'), hint = $("#nb-ghint"), stop = (all) => { clearTimeout(NBG.animT); clearInterval(NBG.camT); NBG.animOn = false; if (all) { vis.fill(1); nodes.forEach(x => { x.style.display = ""; }); lines.forEach(x => { x.style.display = ""; }); } btns.forEach(b => { b.textContent = "▶ Animar"; b.classList.remove("on"); }); if (hint) hint.textContent = NBG.hint0 || ""; svg.classList.remove("anim"); keep(); heat(.2); setTimeout(() => fit(true), 60); };
    if (NBG.animOn) return stop(true);
    if (state.settings.calm) return toast("Desligue o modo calmo para ver a animação");
    const pages = N.map((x, i) => i).filter(i => N[i].t === "pg").sort((a, b) => (N[a].n.created || 0) - (N[b].n.created || 0)), seq = [], seen = new Set();
    pages.forEach(i => { seq.push(i); seen.add(i); E.forEach(e => { const o = e.i === i ? e.j : e.j === i ? e.i : -1; if (o >= 0 && N[o].t === "tag" && !seen.has(o)) { seq.push(o); seen.add(o); } }); });
    N.forEach((x, i) => { if (!seen.has(i)) seq.push(i); });
    NBG.hint0 = hint ? hint.textContent : ""; vis.fill(0); nodes.forEach(x => { x.style.display = "none"; x.classList.remove("pop"); }); lines.forEach(x => { x.style.display = "none"; });
    NBG.animOn = true; svg.classList.add("anim"); btns.forEach(b => { b.textContent = "■ Parar"; b.classList.add("on"); });
    const dt = clamp(Math.round(11000 / Math.max(1, seq.length)), 45, 260); let k = 0;
    const step = () => {
      if (!svg.isConnected || !NBG.animOn) return; if (k >= seq.length) return stop(false);
      const i = seq[k++], nb = E.filter(e => (e.i === i && vis[e.j]) || (e.j === i && vis[e.i])).map(e => e.i === i ? e.j : e.i);
      if (nb.length) { const o = P[nb[0]], a = Math.random() * 6.283; P[i].x = o.x + Math.cos(a) * 26; P[i].y = o.y + Math.sin(a) * 26; } else { const a = Math.random() * 6.283, r = 20 + Math.random() * 40; let cx = 0, cy = 0, m = 0; P.forEach((p, j) => { if (vis[j]) { cx += p.x; cy += p.y; m++; } }); if (m) { cx /= m; cy /= m; } P[i].x = cx + Math.cos(a) * r; P[i].y = cy + Math.sin(a) * r; }
      P[i].vx = P[i].vy = 0; vis[i] = 1; const el = nodes[i]; el.style.display = ""; el.classList.remove("pop"); void el.getBBox(); el.classList.add("pop");
      E.forEach((e, q) => { if ((e.i === i || e.j === i) && vis[e.i] && vis[e.j]) { lines[q].style.display = ""; lines[q].classList.remove("grow"); void lines[q].getBBox(); lines[q].classList.add("grow"); } });
      if (hint) { const x = N[i]; hint.textContent = `▶ ${k} de ${seq.length}` + (x.t === "pg" && x.n.created ? " · " + new Date(x.n.created).toLocaleDateString("pt-BR") : ""); }
      NBG.alpha = Math.max(NBG.alpha, .55); if (!NBG.raf) NBG.raf = requestAnimationFrame(loop);
      NBG.animT = setTimeout(step, dt);
    };
    clearInterval(NBG.camT); NBG.camT = setInterval(() => { if (!svg.isConnected || !NBG.animOn) return clearInterval(NBG.camT); fit(true); }, 650);
    V = { x: W() / 2, y: H() / 2, s: 1.4 }; applyV(); step();
  };
  NBG.api = { fit: () => fit(true), cur: () => { const i = idx.get(NB.sel); if (i == null) return toast("A página aberta não está no mapa com esses filtros"); const s = Math.max(V.s, 1.4); zoomTo({ s, x: W() / 2 - P[i].x * s, y: H() / 2 - P[i].y * s }, true); }, zin: () => zoomAt(1.35, W() / 2, H() / 2, true), zout: () => zoomAt(1 / 1.35, W() / 2, H() / 2, true),
    anim: () => nbgAnimate(), heat };
  /* primeira vez: calcula o desenho antes de mostrar (sem "explosão" na tela) */
  if (fresh > N.length * .3) { NBG.alpha = 1; const it = Math.min(320, Math.max(120, 90000 / Math.max(1, N.length))); for (let q = 0; q < it; q++) tick(); NBG.alpha = .12; keep(); }
  else NBG.alpha = fresh ? .3 : 0;
  if (!V || fresh > N.length * .3) fit(false); else applyV();
  paint(); if (NBG.alpha > .02 && !(state.settings.calm || matchMedia("(prefers-reduced-motion: reduce)").matches)) NBG.raf = requestAnimationFrame(loop); else keep();
  /* realce ao passar o mouse e busca */
  const nbr = i => { const s = new Set([i]); E.forEach(e => { if (e.i === i) s.add(e.j); if (e.j === i) s.add(e.i); }); return s; };
  const hi = i => { nodes.forEach(x => x.classList.remove("hi")); lines.forEach(x => x.classList.remove("hi")); svg.classList.toggle("hov", i >= 0); if (i < 0) return; const s = nbr(i); s.forEach(k => nodes[k].classList.add("hi")); E.forEach((e, k) => { if (e.i === i || e.j === i) lines[k].classList.add("hi"); }); };
  const qq = norm(c.q || "").replace(/^tag:/, "#"); if (qq) { svg.classList.add("srch"); const mt = []; N.forEach((x, i) => { const t = norm(x.t === "tag" ? x.name : nbTitle(x.n) + " " + nbTagsOf(x.n).map(z => "#" + z).join(" ")), m = t.includes(qq); nodes[i].classList.toggle("mt", m); if (m) mt.push(i); }); if (mt.length && NBG.lastQ !== qq) setTimeout(() => fit(true, mt), 30); } NBG.lastQ = qq;
  const tip = $("#nb-gtip"), showTip = (i, ev) => { if (i < 0) { tip.hidden = true; return; } const x = N[i], r = wrap.getBoundingClientRect(); tip.innerHTML = x.t === "tag" ? `<b>${esc(x.name)}</b><span>${x.deg} página${x.deg === 1 ? "" : "s"}</span>` : `<b>${esc(nbTitle(x.n))}</b><span>${esc(((nbBook(x.n.nb) || {}).name || ""))}${x.n.sec ? " › " + esc(((state.nsec || []).find(z => z.id === x.n.sec) || {}).name || "") : ""} · ${x.deg} ligaç${x.deg === 1 ? "ão" : "ões"}</span>`; tip.hidden = false; tip.style.left = Math.min(ev.clientX - r.left + 14, r.width - tip.offsetWidth - 8) + "px"; tip.style.top = (ev.clientY - r.top + 14) + "px"; };
  /* mouse, toque e pinça */
  const ptrs = new Map(); let pan = null, dn = null, pinch = null;
  const sp = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, w2 = ([x, y]) => [(x - V.x) / V.s, (y - V.y) / V.s];
  svg.onpointerdown = e => { if (e.button > 0) return; svg.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, sp(e));
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), s: V.s, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], v: { ...V } }; drag = -1; pan = null; return; }
    const g = e.target.closest(".nb-gn"); dn = { p: sp(e), moved: 0, g }; if (g) { drag = +g.dataset.i; heat(.3); } else pan = { p: sp(e), v: { ...V } }; svg.classList.add("grab"); };
  svg.onpointermove = e => { const p = sp(e);
    if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
    if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), s = clamp(pinch.s * d / pinch.d, .1, 6), cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2; V = { s, x: cx - (pinch.c[0] - pinch.v.x) * s / pinch.v.s, y: cy - (pinch.c[1] - pinch.v.y) * s / pinch.v.s }; applyV(); return; }
    if (dn) dn.moved = Math.max(dn.moved, Math.hypot(p[0] - dn.p[0], p[1] - dn.p[1]));
    if (drag >= 0) { const [x, y] = w2(p); P[drag].x = x; P[drag].y = y; tip.hidden = true; return; }
    if (pan) { V = { s: pan.v.s, x: pan.v.x + p[0] - pan.p[0], y: pan.v.y + p[1] - pan.p[1] }; applyV(); return; }
    const g = e.target.closest && e.target.closest(".nb-gn"), i = g ? +g.dataset.i : -1; if (i !== NBG.hov) { NBG.hov = i; hi(i); } showTip(i, e);
  };
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; svg.classList.remove("grab"); const d = dn; dn = null; const i = drag; drag = -1; pan = null; if (i >= 0) { keep(); heat(.15); } if (d && d.g && d.moved < 5 && e.type === "pointerup") { const x = N[+d.g.dataset.i]; if (x.t === "tag") { const inp = $('[data-nbg="q"]'); c.q = x.name; if (inp) inp.value = x.name; save(); nbGraphStart(); } else nbShow(x.id); } };
  svg.onpointerup = up; svg.onpointercancel = up;
  svg.onpointerleave = () => { NBG.hov = -1; hi(-1); tip.hidden = true; };
  /* zoom: Ctrl + roda do mouse, pinça no trackpad (chega como Ctrl + roda), roda do mouse sozinha; dois dedos no trackpad arrastam o mapa */
  svg.onwheel = e => { e.preventDefault(); const p = sp(e), dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY, dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaX;
    if (e.ctrlKey || e.metaKey) { zoomAt(Math.exp(-clamp(dy, -60, 60) * .012), p[0], p[1], false); return; }
    const pad = dx !== 0 || (dy % 1 !== 0) || Math.abs(dy) < 40; /* trackpad manda passos pequenos ou laterais */
    if (pad && !e.shiftKey) { V = { s: V.s, x: V.x - dx, y: V.y - dy }; applyV(); return; }
    zoomAt(Math.exp(-clamp(dy, -240, 240) * .0018), p[0], p[1], false); };
  /* Safari no Mac: pinça do trackpad */
  let gst = null; svg.addEventListener("gesturestart", e => { e.preventDefault(); gst = { s: V.s }; }); svg.addEventListener("gesturechange", e => { e.preventDefault(); if (!gst) return; const r = svg.getBoundingClientRect(), cx = (e.clientX || r.left + r.width / 2) - r.left, cy = (e.clientY || r.top + r.height / 2) - r.top; zoomAt(clamp(gst.s * e.scale, .1, 6) / V.s, cx, cy, false); }); svg.addEventListener("gestureend", e => { e.preventDefault(); gst = null; });
  NBG.key = e => { if (!svg.isConnected) return; const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return; if (e.ctrlKey || e.metaKey || e.altKey) { if ((e.ctrlKey || e.metaKey) && /^(Equal|Minus|Digit0|NumpadAdd|NumpadSubtract|Numpad0)$/.test(e.code)) { e.preventDefault(); if (/Equal|Add/.test(e.code)) zoomAt(1.25, W() / 2, H() / 2, true); else if (/Minus|Subtract/.test(e.code)) zoomAt(1 / 1.25, W() / 2, H() / 2, true); else fit(true); } return; }
    if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomAt(1.25, W() / 2, H() / 2, true); } else if (e.key === "-") { e.preventDefault(); zoomAt(1 / 1.25, W() / 2, H() / 2, true); } else if (e.key === "0") { e.preventDefault(); fit(true); }
    else if (/^Arrow/.test(e.key)) { e.preventDefault(); const d = 60; V = { s: V.s, x: V.x + (e.key === "ArrowLeft" ? d : e.key === "ArrowRight" ? -d : 0), y: V.y + (e.key === "ArrowUp" ? d : e.key === "ArrowDown" ? -d : 0) }; applyV(); } };
  svg.ondblclick = e => { if (!e.target.closest(".nb-gn")) fit(true); };
  svg.onkeydown = e => { const g = e.target.closest && e.target.closest(".nb-gn"); if (g && e.key === "Enter") { const x = N[+g.dataset.i]; if (x.t !== "tag") nbShow(x.id); } };
  if (!NBG.ro) { NBG.ro = new ResizeObserver(() => { const s = $("#nb-g"); if (s && NBG.view && NBG.lastW && Math.abs(s.clientWidth - NBG.lastW) > 2) { NBG.view.x += (s.clientWidth - NBG.lastW) / 2; NBG.lastW = s.clientWidth; const vp2 = $("#nbg-vp"); if (vp2) vp2.setAttribute("transform", `translate(${NBG.view.x} ${NBG.view.y}) scale(${NBG.view.s})`); } }); }
  NBG.ro.disconnect(); NBG.ro.observe(svg); NBG.lastW = svg.clientWidth;
}
/* ajustes do painel */
document.addEventListener("input", e => { const el = e.target.closest && e.target.closest("[data-nbg]"); if (!el || !$("#nb-g")) return; const c = nbgCfg(), k = el.dataset.nbg;
  c[k] = el.type === "checkbox" ? el.checked : el.type === "range" ? +el.value : el.value; save();
  if (k === "local") { const d = $(".nbg-dep"); if (d) d.hidden = !c.local; }
  if (["center", "repel", "link", "dist"].includes(k)) { NBG.api && NBG.api.heat(.5); return; }
  clearTimeout(NBG.t); NBG.t = setTimeout(nbGraphStart, k === "q" ? 160 : 0);
});
document.addEventListener("toggle", e => { const d = e.target; if (!d.classList || !d.classList.contains("nbg-sec")) return; const c = nbgCfg(); c.open[d.dataset.k] = d.open; save(); }, true);
acts.nbgDo = el => { const v = el.dataset.v, a = NBG.api, c = nbgCfg();
  if (v === "panel") { c.panel = !nbgPanel(c); save(); const w = $(".nb-gwrap"); if (w) w.classList.toggle("pan-on", c.panel); el.classList.toggle("on", c.panel); return; }
  if (v === "reset") { ["center", "repel", "link", "dist", "fade", "nsize", "lsize"].forEach(k => { c[k] = NBG_DEF[k]; }); save(); render(); return; }
  if (!a) return; ({ fit: a.fit, cur: a.cur, in: a.zin, out: a.zout, anim: a.anim })[v]();
};

document.addEventListener("keydown", e => { if (NBG.key && $("#nb-g")) NBG.key(e); });
