/* ================= início ================= */
function route() { const h = location.hash.slice(1), prev = ui.view; ui.view = VIEWS.some(v => v[0] === h) ? h : "quadro"; if (route.done && prev !== ui.view) { renderChrome(); transit("flip", render); } else { if (!route.done) ui.enter = true; render(); } route.done = true; }
window.addEventListener("hashchange", route);
/* roda do mouse sobre as abas (Quadro, Órbita, Lista…) troca de tela */
(function () { const el = $("#tabs"); if (!el) return; let acc = 0, last = 0;
  el.addEventListener("wheel", e => { const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (!d) return; e.preventDefault(); const now = Date.now(); if (now - last > 220) acc = 0; acc += d;
    if (Math.abs(acc) < 40 || now - last < 180) return; const VV = viewsVis(), i = VV.findIndex(v => v[0] === ui.view), j = clamp(i + (acc > 0 ? 1 : -1), 0, VV.length - 1); acc = 0; last = now; if (j !== i) location.hash = VV[j][0]; }, { passive: false }); })();
/* abas dentro do cartão: roda do mouse sobre as abas, deslize lateral do touchpad ou arrasto do dedo troca de aba */
(function () {
  const go = dir => { const o = dTabOrder(), i = o.indexOf(ui.dtab), j = clamp(i + dir, 0, o.length - 1); if (i < 0 || j === i) return false; acts.dTab({ dataset: { v: o[j] } }); const b = $(".d-tabs button.on"); if (b) b.scrollIntoView({ block: "nearest", inline: "nearest" }); const p = $(".dtab:not([hidden])"); if (p && fxOn()) { p.classList.remove("dt-in-l", "dt-in-r"); void p.offsetWidth; p.classList.add(dir > 0 ? "dt-in-r" : "dt-in-l"); } return true; };
  const skip = t => { const f = t && t.closest && t.closest("textarea, input, select, [contenteditable]"); if (t && t.closest && t.closest(".no-swipe, input[type=range]")) return true; if (f && (f === document.activeElement || f.contains(document.activeElement))) return true; return (() => { for (let n = t; n && n !== document.body && !(n.classList && n.classList.contains("d-body")); n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 2) { const ox = getComputedStyle(n).overflowX; if (ox === "auto" || ox === "scroll") return true; } } return false; })(); };
  let acc = 0, last = 0;
  document.addEventListener("wheel", e => {
    if (ui.overlay !== "drawer" || ui.dtabEdit) return;
    const onTabs = e.target.closest && e.target.closest(".d-tabs"), inBody = e.target.closest && e.target.closest(".d-body");
    if (!onTabs && !inBody) return;
    const horiz = Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.3;
    if (!onTabs && (!horiz || skip(e.target))) return;
    const d = onTabs ? (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) : e.deltaX; if (!d) return;
    e.preventDefault(); const now = Date.now(); if (now - last > 220) acc = 0; acc += d;
    if (Math.abs(acc) < (onTabs ? 40 : 70) || now - last < (onTabs ? 180 : 420)) return; acc = 0; last = now; go(d > 0 ? 1 : -1);
  }, { passive: false });
  let sx = 0, sy = 0, st = 0, ok = false;
  document.addEventListener("touchstart", e => { ok = ui.overlay === "drawer" && !ui.dtabEdit && e.touches.length === 1 && !!e.target.closest(".d-body") && !skip(e.target); if (!ok) return; sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now(); }, { passive: true });
  document.addEventListener("touchend", e => { if (!ok) return; ok = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Date.now() - st < 700 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) go(dx < 0 ? 1 : -1); }, { passive: true });
})();
/* chuva de código (temas Matrix): um canvas fixo atrás do app */
(function () {
  let cv = null, raf = 0, last = 0, cols = [], mode = "";
  const CH = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ012345789Z:.=*+-<>¦|ç", pick = () => CH[(Math.random() * CH.length) | 0];
  const stop = () => { cancelAnimationFrame(raf); raf = 0; if (cv) { cv.remove(); cv = null; } mode = ""; };
  const start = light => {
    stop(); mode = light ? "l" : "d"; cv = document.createElement("canvas"); cv.id = "mx-rain"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
    const ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 1), fs = innerWidth < 600 ? 14 : 17, BG = light ? "246,247,245" : "0,0,0";
    let W = 0, H = 0;
    const size = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = `rgb(${BG})`; ctx.fillRect(0, 0, W, H); ctx.font = `${fs}px "Share Tech Mono", "MS Gothic", monospace`; ctx.textBaseline = "top"; cols = Array.from({ length: Math.ceil(W / fs) }, () => ({ y: -Math.random() * H / fs * 1.5, v: .35 + Math.random() * .75, c: pick() })); };
    const step = () => {
      ctx.fillStyle = `rgba(${BG},${light ? .11 : .075})`; ctx.fillRect(0, 0, W, H);
      cols.forEach((c, i) => { const x = i * fs, yy = Math.floor(c.y) * fs;
        if (Math.floor(c.y + c.v) !== Math.floor(c.y)) {
          ctx.fillStyle = light ? "rgba(10,125,52,.28)" : "rgba(0,255,65,.78)"; ctx.fillText(c.c, x, yy);
          c.c = pick(); ctx.fillStyle = light ? "rgba(11,26,16,.42)" : "#e8ffe8"; ctx.shadowColor = light ? "transparent" : "#00ff41"; ctx.shadowBlur = light ? 0 : 8; ctx.fillText(c.c, x, yy + fs); ctx.shadowBlur = 0;
        }
        if (Math.random() < .015) { ctx.fillStyle = light ? "rgba(10,125,52,.18)" : "rgba(0,255,65,.55)"; ctx.fillText(pick(), x, Math.floor(Math.random() * (c.y)) * fs); }
        c.y += c.v; if (yy > H && Math.random() > .975) { c.y = -Math.random() * 12; c.v = .35 + Math.random() * .75; } });
    };
    size(); cv._size = size;
    if (!fxOn()) { for (let k = 0; k < 160; k++) step(); return; }
    const loop = now => { raf = requestAnimationFrame(loop); if (document.hidden || now - last < 50) return; last = now; step(); };
    raf = requestAnimationFrame(loop);
  };
  const sync = () => { const sk = document.documentElement.getAttribute("data-skin"), want = ""; if (!want) return stop(); const key = want + (fxOn() ? 1 : 0); if (key !== mode || !cv) { start(want === "l"); mode = key; } };
  new MutationObserver(() => setTimeout(sync, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin", "data-calm"] });
  addEventListener("resize", () => { if (cv && cv._size) cv._size(); });
  sync();
})();
/* fundos em WebGL (temas Terra e Via Láctea): texturas geradas uma vez na placa de vídeo e animadas em alta resolução */
(function () {
  const HEAD = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n#define PI 3.14159265\nuniform vec2 R; uniform float T; uniform sampler2D S0, S1;\n"
    + "float h1(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }\n"
    + "float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n"
    + "float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }\n"
    + "float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(vec2(i, 0.)), h1(vec2(i + 1., 0.)), f); }\n"
    + "float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); return length(pa - ba * h); }\n"
    + "float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }\n"
    + "float fbm4(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }\n"
    + "vec3 stars(vec2 p, float dens, float tw){ vec3 c = vec3(0.); for (int l = 0; l < 4; l++) { float fl = float(l), sc = 40. + fl * fl * 45. + fl * 30.; vec2 g = p * sc, id = floor(g), f = fract(g) - .5; float r = h1(id + fl * 17.31), th = mix(.94, .78, dens) + fl * .012; if (r > th) { vec2 o = vec2(h1(id + 3.1), h1(id + 5.7)) - .5; float b = (r - th) / (1. - th), d = length(f - o * .7), sz = (.05 + .07 * b) / (1. + fl * .5); float t = 1. - tw + tw * (.55 + .45 * sin(T * (1.5 + r * 4.) + r * 60.)); vec3 sc3 = mix(vec3(.65, .78, 1.), vec3(1., .82, .62), h1(id + 9.)); c += sc3 * smoothstep(sz, 0., d) * b * t * (1.6 - fl * .25); } } return c; }\n";
  const EARTH_A = "void main(){ vec2 f = gl_FragCoord.xy / vec2(2048., 1024.); float lon = f.x * 2. * PI - PI, lat = (f.y - .5) * PI; vec3 P = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));"
    + " float c = fbm(P * 1.6 + vec3(3.1, 1.7, .3)) + .07 * (fbm(P * 7.) - .5); float land = smoothstep(.5, .515, c); float m = fbm4(P * 5. + 7.); float rid = 1. - abs(fbm4(P * 9. + 2.) * 2. - 1.); float la = abs(P.y);"
    + " float dry = smoothstep(.47, .62, fbm4(P * 3. + 11.)) * (1. - smoothstep(.5, .75, la)) * smoothstep(.08, .3, la);"
    + " vec3 g = mix(mix(vec3(.04, .1, .035), vec3(.11, .19, .07), m), mix(vec3(.62, .46, .26), vec3(.78, .6, .38), m), dry); g = mix(g, vec3(.36, .31, .27), smoothstep(.72, .95, rid) * .65 * (1. - dry * .5));"
    + " float ice = smoothstep(.8, .87, la + .07 * (m - .5)); g = mix(g, vec3(.92, .95, .98), ice); float dep = smoothstep(.5, .36, c);"
    + " vec3 oc = mix(vec3(.05, .24, .36), vec3(.008, .035, .1), dep); oc = mix(oc, vec3(.75, .85, .92), ice * .85); gl_FragColor = vec4(mix(oc, g, land), land); }";
  const EARTH_B = "void main(){ vec2 f = gl_FragCoord.xy / vec2(2048., 1024.); float lon = f.x * 2. * PI - PI, lat = (f.y - .5) * PI; vec3 P = vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon));"
    + " vec3 w = vec3(fbm4(P * 2.), fbm4(P * 2. + 4.), fbm4(P * 2. + 8.)); float cl = fbm(P * 3. + w * 1.6 + vec3(0., 5., 0.)) + .3 * (fbm4(P * 14.) - .5); cl = smoothstep(.53, .78, cl) * (1. - .45 * smoothstep(.25, 0., abs(P.y - .35)) * smoothstep(.25, 0., abs(P.y + .35)));"
    + " float c = fbm(P * 1.6 + vec3(3.1, 1.7, .3)) + .07 * (fbm(P * 7.) - .5); float land = smoothstep(.505, .53, c); float la = abs(P.y); float dry = smoothstep(.47, .62, fbm4(P * 3. + 11.)) * (1. - smoothstep(.5, .75, la)) * smoothstep(.08, .3, la);"
    + " float zone = smoothstep(.48, .62, fbm4(P * 4. + 19.)); float sp = pow(n3(P * 220.), 4.) * 7. + pow(n3(P * 70. + 3.), 3.) * 1.4; float city = land * zone * sp * (1. - dry * .75) * (1. - smoothstep(.7, .8, la));"
    + " gl_FragColor = vec4(cl, clamp(city, 0., 1.), 0., 1.); }";
  const EARTH = "void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; float asp = R.x / R.y; vec3 col = vec3(.002, .004, .011) + stars(uv * 1.3, .15, .5) * .85;"
    + " vec2 C = vec2(asp * .12, -1.3); float RA = 1.2; vec3 L0 = vec3(-.52, .5, -.8); if (asp < 1.) { C = vec2(.16, -.98); RA = .9; L0 = vec3(-.26, .72, -.8); }"
    + " vec3 L = normalize(L0); vec2 sd = normalize(L.xy); vec2 SP = C + sd * RA * 1.004; vec2 d = uv - C; float r = length(d), px = 1.5 / R.y; float ins = smoothstep(RA + px, RA - px, r);"
    + " vec2 nd = d / max(r, 1e-4); float fw = pow(max(dot(nd, sd), 0.), 4.), h = max(r - RA, 0.);"
    + " vec3 atm = vec3(.2, .48, 1.) * exp(-h * 32.) * (.16 + 1.5 * fw) + vec3(1., .5, .18) * exp(-h * 90.) * fw * 1.4 + vec3(.25, .45, 1.) * exp(-h * 7.) * .05; col += atm * (1. - ins);"
    + " if (r < RA + px) { float rr = min(r / RA, 1.); vec3 n = vec3(nd * rr, sqrt(max(0., 1. - rr * rr))); float ct = cos(.42), st = sin(.42); vec3 m = vec3(n.x, n.y * ct - n.z * st, n.y * st + n.z * ct);"
    + " float lon = atan(m.x, m.z), lat = asin(clamp(m.y, -1., 1.)), v = lat / PI + .5; vec4 a = texture2D(S0, vec2(fract((lon + T * .01) / (2. * PI)), v)); float cl = texture2D(S1, vec2(fract((lon + T * .016) / (2. * PI)), v)).r; float city = texture2D(S1, vec2(fract((lon + T * .01) / (2. * PI)), v)).g;"
    + " float dl = dot(n, L), day = smoothstep(-.08, .32, dl); vec3 surf = mix(a.rgb, vec3(.93, .95, .98), cl * .92); vec3 e = surf * day * 1.4; vec3 H = normalize(L + vec3(0., 0., 1.));"
    + " e += vec3(1., .82, .55) * pow(max(dot(n, H), 0.), 36.) * (1. - a.a) * (1. - cl) * day * 1.6; e += vec3(1., .63, .3) * city * (1. - smoothstep(-.14, .06, dl)) * (1. - cl * .8) * 2.4;"
    + " float tw = smoothstep(-.2, 0., dl) * smoothstep(.16, 0., dl); e += vec3(1., .4, .15) * tw * .12 * (.25 + cl); float rim = pow(1. - n.z, 2.4); e += vec3(.25, .55, 1.) * rim * (.1 + 1.4 * fw) * (.25 + day); col = mix(col, e, ins); }"
    + " vec2 sv = uv - SP; float sr = length(sv), ang = atan(sv.y, sv.x); vec3 su = vec3(1., .94, .84); float pul = 1. + .04 * sin(T * .7);"
    + " col += su * exp(-sr * sr * 2600.) * 4. * (1. - ins); col += su * (exp(-sr * 9.) * .85 + exp(-sr * 2.2) * .3) * (1. - ins * .75) * pul;"
    + " float ry = pow(.5 + .5 * sin(ang * 14. + T * .03) * sin(ang * 9. - T * .05 + 1.), 8.) * exp(-sr * 3.2) * .32 + pow(.5 + .5 * sin(ang * 31. - T * .02), 14.) * exp(-sr * 5.) * .2; col += su * ry * (1. - ins * .85);"
    + " col += vec3(.55, .72, 1.) * exp(-abs(sv.y) * 170.) * exp(-abs(sv.x) * 1.1) * .9 * (1. - ins * .4);"
    + " vec2 ax = -SP * 1.6; for (int i = 0; i < 6; i++) { float fi = float(i), k = .3 + fi * .2; vec2 g = SP + ax * k; float gd = length(uv - g), sz = .012 + .04 * fract(fi * .618); vec3 gc = .5 + .5 * cos(6.28 * (fi * .17 + vec3(0., .33, .67))); col += gc * (smoothstep(sz, sz * .4, gd) * .035 + smoothstep(sz * 1.5, sz * 1.4, gd) * smoothstep(sz * 1.3, sz * 1.4, gd) * .03); }"
    + " float s2 = fract(T * .011); vec2 sp2 = vec2(mix(-asp * .75, asp * .75, s2), .43 - .17 * s2); col += vec3(1., .96, .9) * smoothstep(2.6 / R.y, 0., length(uv - sp2)) * (.45 + .55 * step(.5, fract(T * 1.1)));"
    + " col = 1. - exp(-col * 1.25); gl_FragColor = vec4(col, 1.); }";
  const MW_S = 2.3;
  const MW_A = "void main(){ vec2 p = (gl_FragCoord.xy / 2048. - .5) * 2. * " + MW_S.toFixed(2) + "; vec2 bd = normalize(vec2(1., .52)), bn = vec2(-bd.y, bd.x); float al = dot(p, bd);"
    + " float ac = dot(p, bn) + .07 * sin(al * 1.3) + .1 * (fbm4(vec3(al * 1.2, 0., 1.)) - .5); float w = .15 + .04 * sin(al * 1.7 + 1.);"
    + " float band = exp(-ac * ac / (w * w)); vec2 cp = p - bd * .35 - bn * .02; float core = exp(-dot(cp, cp) * 9.) * exp(-ac * ac * 40.) * 1.3 + exp(-length(cp * vec2(.8, 2.6)) * 9.) * .7;"
    + " float ne = fbm(vec3(p * 3.4, 1.3)), ne2 = fbm(vec3(p * 9., 4.1)), fil = fbm(vec3(p * vec2(16., 16.) + bn * ac * 6., 2.2));"
    + " vec3 g = vec3(.5, .56, .82) * band * (.12 + .75 * ne * ne2 * 1.5) + vec3(1., .8, .55) * core * (.5 + .7 * ne2 * ne) + vec3(.6, .65, .85) * exp(-ac * ac / (w * w * 5.)) * .08;"
    + " float rn = 1. - abs(fbm(vec3(p * 3.6 + vec2(0., ac * 2.), 7.)) * 2. - 1.); float du = (smoothstep(.62, .92, rn) * .9 + smoothstep(.55, .75, fbm4(vec3(p * 5., 3.))) * .4) * exp(-ac * ac / (w * w * .45)); float du2 = smoothstep(.55, .8, fil) * band; g *= 1. - clamp(du * .92 + du2 * .35, 0., .95);"
    + " g += vec3(.95, .22, .42) * smoothstep(.6, .82, fbm(vec3(p * 6., 11.))) * band * .55 * (1. - du); g += vec3(.28, .5, 1.) * smoothstep(.63, .84, fbm(vec3(p * 5., 21.))) * band * .38; g += vec3(.95, .55, .3) * smoothstep(.66, .86, fbm(vec3(p * 12., 31.))) * band * .25;"
    + " gl_FragColor = vec4(sqrt(clamp(g / 2., 0., 1.)), band); }";
  const MW = "void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; float asp = R.x / R.y; float a = .16 * sin(T * .0075) + .03; vec2 pv = vec2(-asp * .6, -1.2); vec2 q = uv - pv; vec2 p = pv + vec2(cos(a) * q.x - sin(a) * q.y, sin(a) * q.x + cos(a) * q.y);"
    + " vec4 tx = texture2D(S0, p / (2. * " + MW_S.toFixed(2) + ") + .5); vec3 g = tx.rgb * tx.rgb * 2.; float band = tx.a;"
    + " vec2 gq = p * R.y * .4, gp = floor(gq); float sk = h1(gp); float ms = step(1. - .02 - .2 * band * band, sk) * (.25 + .75 * h1(gp + 3.7)) * (.75 + .25 * sin(T * 2. + sk * 90.)) * smoothstep(.55, .1, length(fract(gq) - .5 - (vec2(h1(gp + 1.1), h1(gp + 2.2)) - .5) * .5)); vec3 col = vec3(.004, .006, .016) + g * .8 + stars(p, band, .55) + vec3(.92, .94, 1.) * ms * .9 + vec3(.75, .8, 1.) * fbm4(vec3(p * 60., 2.)) * band * .05;"
    + " float sid = floor(T / 6.5), sf = fract(T / 6.5); if (sf < .14 && h1(vec2(sid, 9.)) > .25) { vec2 s0 = vec2((h1(vec2(sid, 1.)) - .3) * asp, .05 + .4 * h1(vec2(sid, 2.))); vec2 dr = normalize(vec2(-.85, -.42 - .3 * h1(vec2(sid, 3.)))); vec2 sp = s0 + dr * sf * 4.; float al = dot(uv - sp, -dr), pe = abs(dot(uv - sp, vec2(-dr.y, dr.x))); col += vec3(.9, .95, 1.) * smoothstep(1.6 / R.y, 0., pe) * step(0., al) * smoothstep(.3, 0., al) * (1. - sf / .14) * 2.; }"
    + " float x = uv.x; float rg = -.36 + .1 * fbm4(vec3(x * 1.3, 0., 3.)) + .035 * fbm4(vec3(x * 6., 0., 8.)) + .012 * n3(vec3(x * 30., 1., 1.)); if (asp < 1.) rg -= .08;"
    + " float hy = uv.y - rg; col += (vec3(.1, .3, .16) * exp(-max(hy, 0.) * 7.) * .45 + vec3(.45, .2, .08) * exp(-max(hy, 0.) * 18.) * .35) * step(0., hy);"
    + " col = mix(col, vec3(.006, .008, .014) + vec3(.02, .03, .05) * smoothstep(-.12, 0., hy), smoothstep(1.5 / R.y, -1.5 / R.y, hy));"
    + ""
    + " col = 1. - exp(-col * 1.35); gl_FragColor = vec4(col, 1.); }";
  /* cenas desenhadas em canvas (texto e vetores de verdade) e finalizadas na placa de vídeo (brilho, CRT, granulação) */
  const CVS = (() => {
    const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0], mono = '"JetBrains Mono", "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace', sans = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';
    const BOOT = ["Started Journal Service.", "Started Load Kernel Modules.", "Mounted Kernel Configuration File System.", "Started Remount Root and Kernel File Systems.", "Reached target Local File Systems (Pre).", "Starting Create Static Device Nodes in /dev...", "Started Create Static Device Nodes in /dev.", "Starting Rule-based Manager for Device Events...", "Started Rule-based Manager for Device Events.", "Found device NVMe SSD 1TB root.", "Mounting /boot/efi...", "Mounted /boot/efi.", "Reached target Local File Systems.", "Starting Load AppArmor profiles...", "Started Load AppArmor profiles.", "Starting Network Time Synchronization...", "Started Network Time Synchronization.", "Reached target System Time Set.", "Started Daily apt download activities.", "Started Daily rotation of log files.", "Reached target Timer Units.", "Listening on D-Bus System Message Bus Socket.", "Reached target Socket Units.", "Reached target Basic System.", "Starting Network Manager...", "Started Network Manager.", "Reached target Network.", "Starting OpenSSH server daemon...", "Started OpenSSH server daemon.", "Starting Docker Application Container Engine...", "Started Docker Application Container Engine.", "Starting PostgreSQL database server...", "Started PostgreSQL database server.", "Started Orbita Kanban sync worker.", "Starting Bluetooth service...", "Started Bluetooth service.", "Starting Power Profiles daemon...", "Started Power Profiles daemon.", "Reached target Multi-User System.", "Starting GNOME Display Manager...", "Started GNOME Display Manager.", "Reached target Graphical Interface."];
    const KMSG = ["Linux version 6.11.0-orbita (gcc 14.2) #1 SMP PREEMPT_DYNAMIC", "Command line: BOOT_IMAGE=/vmlinuz root=UUID=4f1c-9a2e ro quiet splash", "BIOS-provided physical RAM map:", "x86/fpu: Supporting XSAVE feature 0x001: 'x87 floating point registers'", "ACPI: RSDP 0x00000000000F05B0 000024 (v02 ALASKA)", "smpboot: CPU0: 13th Gen Intel(R) Core(TM) i7 (family: 0x6)", "Memory: 32649148K/33454520K available", "PCI: Using configuration type 1 for base access", "nvme nvme0: 16/0/0 default/read/poll queues", "EXT4-fs (nvme0n1p2): mounted filesystem with ordered data mode", "usb 1-4: new high-speed USB device number 3 using xhci_hcd", "e1000e 0000:00:1f.6 eth0: Link is Up 1000 Mbps Full Duplex", "random: crng init done", "audit: type=1400 apparmor=\"STATUS\" operation=\"profile_load\""];
    const CODE = `// orbita/sync.js — sincroniza o quadro com o Gist
import { lerQuadro, salvarQuadro } from "./store.js";

const INTERVALO = 30_000; // 30 segundos
let pendente = false;

export async function sincronizar(token, gistId) {
  if (!navigator.onLine) return { ok: false, motivo: "offline" };
  const local = lerQuadro();
  const resp = await fetch(\`https://api.github.com/gists/\${gistId}\`, {
    headers: { Authorization: \`Bearer \${token}\` },
  });
  if (!resp.ok) throw new Error(\`Gist respondeu \${resp.status}\`);
  const remoto = JSON.parse((await resp.json()).files["orbita.json"].content);

  // vence quem foi editado por último
  const final = mesclar(local, remoto);
  salvarQuadro(final);
  await enviar(token, gistId, final);
  return { ok: true, tarefas: final.tarefas.length };
}

function mesclar(a, b) {
  const porId = new Map();
  for (const t of [...a.tarefas, ...b.tarefas]) {
    const atual = porId.get(t.id);
    if (!atual || t.editadoEm > atual.editadoEm) porId.set(t.id, t);
  }
  return { ...a, tarefas: [...porId.values()] };
}

async function enviar(token, gistId, quadro) {
  const corpo = { files: { "orbita.json": { content: JSON.stringify(quadro) } } };
  await fetch(\`https://api.github.com/gists/\${gistId}\`, {
    method: "PATCH",
    headers: { Authorization: \`Bearer \${token}\`, "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
}

export function agendar(token, gistId) {
  setInterval(async () => {
    if (pendente) return;
    pendente = true;
    try {
      const r = await sincronizar(token, gistId);
      console.log("sync ok:", r.tarefas, "tarefas");
    } catch (erro) {
      console.warn("falhou, tento de novo", erro);
    } finally {
      pendente = false;
    }
  }, INTERVALO);
}`.split("\n");
    const KW = /^(import|from|export|const|let|var|async|await|function|return|if|else|for|of|new|throw|try|catch|finally|true|false|null)$/;
    const tok = line => { const out = []; const re = /(\/\/.*$)|(`(?:[^`\\]|\\.)*`|"(?:[^"\\]|\\.)*")|(\b\d[\d_]*\b)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g; let m; while ((m = re.exec(line))) { const t = m[0]; let c = "#d6d9e6"; if (m[1]) c = "#6b7394"; else if (m[2]) c = "#9fe08f"; else if (m[3]) c = "#ffb26b"; else if (m[4]) { if (KW.test(t)) c = "#c792ff"; else if (line[re.lastIndex] === "(") c = "#7cc4ff"; else if (/^[A-Z]/.test(t)) c = "#ffd479"; } else if (m[6] && /[{}()[\]]/.test(t)) c = "#9aa3c7"; out.push([t, c]); } return out; };
    const scenes = {
      boot: { init: s => { s.lines = []; s.next = 0; s.n = 0; s.phase = 0; s.t0 = 0; for (let k = 0; k < 34; k++) s.lines.push(k < 14 ? { k: "msg", ts: (k * .137 + Math.random() * .1).toFixed(6), m: KMSG[k] } : { k: BOOT[k - 14].startsWith("Start") && !BOOT[k - 14].startsWith("Started") ? "start" : "ok", m: BOOT[k - 14] }); s.n = 34; },
        draw: (x, w, h, t, s) => { const fs = Math.max(12, Math.round(h / 44)), lh = fs * 1.38; x.fillStyle = "#020304"; x.fillRect(0, 0, w, h);
          if (s.phase === 0 && t > s.next) { const k = s.n; let L; if (k < 14) L = { k: "msg", ts: (k * .137 + Math.random() * .1).toFixed(6), m: KMSG[k] }; else { const m = BOOT[(k - 14) % BOOT.length]; const r = Math.random(); L = { k: m.startsWith("Starting") || m.startsWith("Mounting") ? "start" : r < .06 ? "warn" : "ok", m }; } s.lines.push(L); s.n++; s.next = t + (k < 14 ? R(.03, .12) : L.k === "start" ? R(.05, .25) : R(.1, .45)); if (s.n >= 14 + BOOT.length) { s.phase = 1; s.t0 = t; } }
          if (s.phase === 1 && t - s.t0 > 7) { s.lines = []; s.n = 0; s.phase = 0; s.next = t + .8; }
          x.font = `500 ${fs}px ${mono}`; x.textBaseline = "top"; const max = Math.floor((h - lh * 2) / lh), vis = s.lines.slice(-max), x0 = fs * 1.2; let y = fs;
          for (const L of vis) { if (L.k === "msg") { x.fillStyle = "#5bd06a"; x.fillText(`[${L.ts.padStart(12)}]`, x0, y); x.fillStyle = "#c9ced6"; x.fillText(L.m, x0 + fs * 9.4, y); }
            else if (L.k === "start") { x.fillStyle = "#c9ced6"; x.fillText("         " + L.m, x0, y); }
            else { const ok = L.k === "ok"; x.fillStyle = "#c9ced6"; x.fillText("[", x0, y); x.fillStyle = ok ? "#43e05c" : "#ffcf3d"; x.font = `700 ${fs}px ${mono}`; x.fillText(ok ? "  OK  " : " WARN ", x0 + fs * .62, y); x.font = `500 ${fs}px ${mono}`; x.fillStyle = "#c9ced6"; x.fillText("] " + L.m, x0 + fs * 4.35, y); }
            y += lh; }
          if (s.phase === 1) { y += lh; x.fillStyle = "#e6e9ee"; x.fillText("Orbita GNU/Linux 6.11 orbita tty1", x0, y); y += lh * 2; const p = "orbita login: ", typed = "devnaut".slice(0, Math.max(0, Math.floor((t - s.t0 - 1.5) * 5))); x.fillText(p + typed, x0, y); if (Math.floor(t * 2) % 2) { x.fillRect(x0 + x.measureText(p + typed).width, y + fs * .05, fs * .62, fs * 1.1); } }
          else if (Math.floor(t * 3) % 2) { x.fillStyle = "#c9ced6"; x.fillRect(x0, y + fs * .9, fs * .62, fs * .15); } } }
    };
    return scenes;
  })();
  /* segunda leva de cenas em canvas: Matrix, Metrópole, Netrunner, Braindance, Cyberpunk Claro, Cerejeira */
  Object.assign(CVS, (() => {
    const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0], mono = '"JetBrains Mono", "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace', cond = '"Rajdhani", "Oswald", "Arial Narrow", "Segoe UI", sans-serif';
    const KANA = Array.from({ length: 56 }, (_, i) => String.fromCharCode(0xFF66 + i)).concat("0123456789Z:.=*+-<>|".split(""));
    const rain = (light, rgb) => ({ warm: 160, init: s => { s.W = 0; },
      draw: (x, w, h, t, s) => {
        if (s.W !== w || s.H !== h) { s.W = w; s.H = h; s.tc = document.createElement("canvas"); s.tc.width = w; s.tc.height = h; s.tx = s.tc.getContext("2d"); s.tx.fillStyle = light ? "#f4f6f3" : "#000"; s.tx.fillRect(0, 0, w, h); const base = Math.max(14, Math.round(h / 40));
          s.L = [[.55, light ? .35 : .5], [.78, light ? .6 : .8], [1, 1]].map(([k, a]) => { const fs = Math.round(base * k), n = Math.ceil(w / fs); return { fs, a, cols: Array.from({ length: n }, (_, i) => ({ x: i * fs, y: R(-h, h), sp: R(.18, .55) * fs * (.6 + k * .5), last: -1, g: PICK(KANA) })) }; }); }
        const X = s.tx; X.fillStyle = light ? "rgba(244,246,243,.07)" : "rgba(0,0,0,.05)"; X.fillRect(0, 0, w, h); X.textBaseline = "top"; X.textAlign = "center";
        for (const L of s.L) { X.font = `500 ${L.fs}px ${mono}`; X.globalAlpha = L.a;
          for (const c of L.cols) { c.y += c.sp; const cell = Math.floor(c.y / L.fs), hu = rgb ? ((c.x / w * 320 + t * 35 + L.fs * 3) % 360 + 360) % 360 : 0;
            if (cell !== c.last) { if (c.last >= 0) { X.fillStyle = light ? "#f4f6f3" : "#000"; X.fillRect(c.x, c.last * L.fs, L.fs, L.fs); X.fillStyle = rgb ? `hsl(${hu},100%,58%)` : light ? "#1d8a45" : "#2bff6a"; X.fillText(c.g, c.x + L.fs / 2, c.last * L.fs); }
              c.g = PICK(KANA); X.fillStyle = rgb ? `hsl(${hu},100%,93%)` : light ? "#062a14" : "#e2ffe9"; X.fillText(c.g, c.x + L.fs / 2, cell * L.fs); c.last = cell; }
            if (Math.random() < .04) { const ry = (cell - 2 - ((Math.random() * 14) | 0)) * L.fs; if (ry > 0) { X.fillStyle = light ? "#f4f6f3" : "#000"; X.fillRect(c.x, ry, L.fs, L.fs); X.fillStyle = rgb ? `hsl(${(hu + 25) % 360},100%,52%)` : light ? "#2a9a52" : "#0fd94c"; X.fillText(PICK(KANA), c.x + L.fs / 2, ry); } }
            if (c.y > h + R(0, h * .6)) { c.y = R(-h * .4, 0); c.last = -1; c.sp = R(.18, .55) * L.fs; } } }
        X.globalAlpha = 1; X.textAlign = "left";
        x.drawImage(s.tc, 0, 0);
        if (light) { const g = x.createLinearGradient(0, h * .62, 0, h); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(.5, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(225,230,226,.85)"); x.fillStyle = g; x.fillRect(0, h * .62, w, h * .38); const v = x.createRadialGradient(w / 2, h * .45, h * .2, w / 2, h * .5, Math.max(w, h) * .8); v.addColorStop(0, "rgba(255,255,255,0)"); v.addColorStop(1, "rgba(200,210,203,.45)"); x.fillStyle = v; x.fillRect(0, 0, w, h); }
        else { const v = x.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.6)"); x.fillStyle = v; x.fillRect(0, 0, w, h); } } });
    const braindance = { warm: 20, init: s => { s.pts = []; for (let i = 0; i < 900; i++) { const k = Math.random(); if (k < .45) { const a = R(0, 6.28), b = Math.acos(R(-1, 1)); const rr = .55 + R(-.02, .02); s.pts.push([Math.sin(b) * Math.cos(a) * rr * .7, Math.cos(b) * rr - .05, Math.sin(b) * Math.sin(a) * rr * .7]); } else if (k < .8) s.pts.push([R(-1.4, 1.4), .62, R(-1.4, 1.4)]); else { const a = R(0, 6.28); s.pts.push([Math.cos(a) * 1.1, R(-.6, .62), Math.sin(a) * 1.1]); } } },
      draw: (x, w, h, t, s) => { const U = Math.min(w, h) / 100; x.fillStyle = "#eef1f6"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(30,60,120,.06)"; x.lineWidth = 1; x.beginPath(); for (let gx = 0; gx < w; gx += U * 3) { x.moveTo(gx, 0); x.lineTo(gx, h); } for (let gy = 0; gy < h; gy += U * 3) { x.moveTo(0, gy); x.lineTo(w, gy); } x.stroke();
        const cx = w * .56, cy = h * .42, sc = Math.min(w, h) * .32, ay = t * .25, scan = ((t * .35) % 1.6) - .8; const cY = Math.cos(ay), sY = Math.sin(ay);
        for (const [dx, col] of [[-U * .35, "rgba(255,40,80,.8)"], [U * .35, "rgba(0,170,210,.8)"]]) { x.fillStyle = col; for (const p of s.pts) { const X = p[0] * cY + p[2] * sY, Z = -p[0] * sY + p[2] * cY, k = 3 / (3 + Z + .5), px = cx + X * sc * k + dx, py = cy + (p[1] * .9 + Z * .18) * sc * k; const near = Math.abs(X - scan) < .05 ? 2.2 : 1; x.fillRect(px, py, 2.6 * k * near, 2.6 * k * near); } }
        x.strokeStyle = "rgba(255,40,80,.6)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + scan * sc, cy - sc * .9); x.lineTo(cx + scan * sc, cy + sc * .9); x.stroke();
        x.font = `700 ${U * 2.2}px ${mono}`; x.textBaseline = "middle"; if (Math.floor(t * 1.5) % 2) { x.fillStyle = "#ff2850"; x.beginPath(); x.arc(w - U * 30, U * 5, U * .9, 0, 7); x.fill(); } x.fillStyle = "#1b2233"; const tc = t + 754; x.fillText(`REC  ${String(Math.floor(tc / 3600) % 24).padStart(2, "0")}:${String(Math.floor(tc / 60) % 60).padStart(2, "0")}:${String(Math.floor(tc) % 60).padStart(2, "0")}:${String(Math.floor(tc * 30) % 30).padStart(2, "0")}`, w - U * 28, U * 5);
        const tracks = [["VISUAL", "#ff2850"], ["TÉRMICO", "#00b4d8"], ["ÁUDIO", "#f0b400"]], ty = h * .74, th = U * 4.5, lx = w * .08, rx = w * .96, ph = w * .5;
        tracks.forEach(([nm, c], i) => { const y = ty + i * th * 1.35; x.fillStyle = "rgba(255,255,255,.75)"; x.fillRect(lx, y, rx - lx, th); x.fillStyle = "#4a5470"; x.font = `600 ${U * 1.5}px ${mono}`; x.fillText(nm, lx - U * 7.5, y + th / 2);
          x.save(); x.beginPath(); x.rect(lx, y, rx - lx, th); x.clip(); x.fillStyle = c; const step = U * .55; for (let k = 0; lx + k * step < rx; k++) { const gx = lx + k * step, u = (gx + t * U * 6) / step; const a = Math.abs(Math.sin(u * .37 + i) * Math.sin(u * .113 + i * 2)) * .9 + .08; if (i === 2) { x.fillRect(gx, y + th / 2 - a * th * .45, step * .6, a * th * .9); } else { const blk = Math.sin(u * .05 + i * 3) > .1; if (blk) { x.globalAlpha = .35 + .5 * a; x.fillRect(gx, y + th * .18, step + .5, th * .64); x.globalAlpha = 1; } } } x.restore(); });
        x.fillStyle = "#ff2850"; x.fillRect(ph - 1, ty - U * 2, 2, th * 4.2); x.beginPath(); x.moveTo(ph - U, ty - U * 2.5); x.lineTo(ph + U, ty - U * 2.5); x.lineTo(ph, ty - U * 1.2); x.fill();
        if (Math.random() < .06) { x.fillStyle = PICK(["rgba(255,40,80,.25)", "rgba(0,190,220,.25)", "rgba(240,180,0,.25)"]); x.fillRect(R(0, w), R(0, h), R(U * 4, U * 30), R(2, U)); } } };
    return { matrix: rain(false), matrixrgb: rain(false, true), braindance,  };
  })());
  /* tema Commit: grafo do git ao vivo + terminal rodando testes, build e deploy */
  /* Fichário Vivo: páginas de caderno flutuando, guias coloridas e tinta roxa escrevendo sozinha */
  const FV = dk => {
    const R = (a, b) => a + Math.random() * (b - a), TAB = ["#7719aa", "#0078d4", "#ca5010", "#498205", "#c239b3", "#008272", "#d13438"];
    const mkP = (s, w, h, y) => ({ x: R(-.05, 1.05) * w, y: y != null ? y : R(0, 1) * h, z: R(.55, 1.15), r: R(-.18, .18), vr: R(-.02, .02), c: TAB[(Math.random() * TAB.length) | 0], ln: 3 + ((Math.random() * 4) | 0), ph: R(0, 6.28) });
    const ink = (w, h) => { const pts = [], x0 = R(.12, .62) * w, y0 = R(.18, .82) * h, L = R(.18, .32) * w, n = 70; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([x0 + u * L + Math.sin(u * 38) * w * .006, y0 + Math.sin(u * 19 + 1) * h * .012 + Math.cos(u * 7) * h * .006]); } return { pts, t0: 0, dur: R(2.2, 3.2), c: Math.random() < .7 ? (dk ? "#c79bff" : "#7719aa") : (dk ? "#5cb8ff" : "#0078d4") }; };
    return { warm: 60,
      init: s => { s.P = null; s.I = []; s.nextInk = 0; },
      draw: (x, w, h, t, s) => {
        if (!s.P) { s.P = []; for (let i = 0; i < 11; i++) s.P.push(mkP(s, w, h)); s.P.sort((a, b) => a.z - b.z); }
        const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, dk ? "#16121c" : "#f6f0fb"); g.addColorStop(.55, dk ? "#1b1524" : "#efe7f7"); g.addColorStop(1, dk ? "#120f1a" : "#e7e3f6"); x.fillStyle = g; x.fillRect(0, 0, w, h);
        const U = Math.max(14, Math.min(w, h) / 34); x.fillStyle = dk ? "rgba(200,160,255,.07)" : "rgba(119,25,170,.07)"; for (let yy = U; yy < h; yy += U * 1.6) for (let xx = U; xx < w; xx += U * 1.6) x.fillRect(xx, yy, 1.6, 1.6);
        for (let k = 0; k < 3; k++) { const ox = w * (.2 + .3 * k) + Math.sin(t * .07 + k * 2) * w * .08, oy = h * (.3 + .25 * Math.sin(t * .05 + k)), rr = Math.max(w, h) * .32, gg = x.createRadialGradient(ox, oy, 0, ox, oy, rr); gg.addColorStop(0, (dk ? ["rgba(150,70,220,.18)", "rgba(40,120,230,.13)", "rgba(210,80,200,.12)"] : ["rgba(119,25,170,.10)", "rgba(0,120,212,.08)", "rgba(194,57,179,.08)"])[k]); gg.addColorStop(1, dk ? "rgba(0,0,0,0)" : "rgba(255,255,255,0)"); x.fillStyle = gg; x.fillRect(0, 0, w, h); }
        const S = Math.min(w, h) / 9;
        for (const p of s.P) {
          p.y -= p.z * h * .00045; p.x += Math.sin(t * .3 + p.ph) * .15 * p.z; p.r += Math.sin(t * .2 + p.ph) * .0006;
          const pw = S * 1.5 * p.z, ph = S * 1.9 * p.z; if (p.y < -ph * 1.2) Object.assign(p, mkP(s, w, h, h + ph));
          x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = .35 + p.z * .45;
          x.shadowColor = dk ? "rgba(0,0,0,.55)" : "rgba(60,20,90,.18)"; x.shadowBlur = 18 * p.z; x.shadowOffsetY = 8 * p.z;
          x.fillStyle = p.c; x.beginPath(); x.roundRect(-pw / 2 + pw * .08, -ph / 2 - ph * .07, pw * .34, ph * .12, 4 * p.z); x.fill();
          x.fillStyle = dk ? "#2a2433" : "#ffffff"; x.beginPath(); x.roundRect(-pw / 2, -ph / 2, pw, ph, 6 * p.z); x.fill(); x.shadowColor = "transparent";
          x.fillStyle = p.c; x.globalAlpha *= .9; x.fillRect(-pw / 2, -ph / 2, pw, ph * .025);
          x.fillStyle = dk ? "rgba(240,230,255,.6)" : "rgba(37,36,35,.55)"; x.fillRect(-pw * .38, -ph * .34, pw * .55, ph * .045);
          x.fillStyle = dk ? "rgba(200,190,220,.28)" : "rgba(121,119,117,.35)"; for (let i = 0; i < p.ln; i++) x.fillRect(-pw * .38, -ph * .2 + i * ph * .1, pw * (.76 - ((i * 37) % 30) / 100), ph * .022);
          x.restore();
        }
        if (t > s.nextInk) { const k = ink(w, h); k.t0 = t; s.I.push(k); s.nextInk = t + R(2.4, 4.2); if (s.I.length > 3) s.I.shift(); }
        x.lineCap = "round"; x.lineJoin = "round";
        for (const k of s.I) { const e = t - k.t0, pr = Math.min(1, e / k.dur), fade = e > k.dur + 2.2 ? Math.max(0, 1 - (e - k.dur - 2.2) / 1.2) : 1; if (fade <= 0) continue;
          const n = Math.max(2, Math.floor(k.pts.length * pr)); x.globalAlpha = (dk ? .8 : .55) * fade; x.strokeStyle = k.c; if (dk) { x.shadowColor = k.c; x.shadowBlur = 10; } x.lineWidth = Math.max(2, Math.min(w, h) * .0045); x.beginPath(); x.moveTo(k.pts[0][0], k.pts[0][1]); for (let i = 1; i < n; i++) x.lineTo(k.pts[i][0], k.pts[i][1]); x.stroke();
          x.shadowBlur = 0; if (pr < 1) { const [px, py] = k.pts[n - 1]; x.globalAlpha = .9 * fade; x.fillStyle = k.c; x.beginPath(); x.arc(px, py, x.lineWidth * 1.4, 0, 7); x.fill(); } }
        x.globalAlpha = 1;
      } };
  };
  CVS.fichariovivo = FV(false); CVS.fichariovivoesc = FV(true);
  CVS.commit = (() => {
    const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0], mono = '"JetBrains Mono", "Cascadia Code", Consolas, "DejaVu Sans Mono", monospace';
    const LC = ["#7aa2ff", "#ff7ab6", "#6dffb0", "#ffcf5c", "#c792ff"];
    const BR = ["feat/agenda", "fix/sync-gist", "feat/temas", "refactor/store", "feat/modo-cena", "fix/arrastar", "feat/notas", "perf/webgl"];
    const MSG = ["feat: arrastar cartões entre colunas", "fix: sincronização perdia a última edição", "feat: tema Matrix Arco-Íris", "refactor: separa leitura e gravação do quadro", "perf: fundo WebGL a 30 fps", "feat: lembrete antes do prazo", "fix: botão de layout no celular", "docs: atualiza o manual", "test: casos de mescla do Gist", "feat: modo descanso com dois toques", "style: ajusta espaçamento dos cartões", "fix: contador da coluna após apagar", "feat: exportar tarefa em .md", "chore: atualiza versão", "feat: checklist com progresso", "fix: atalho Alt+S no Firefox", "perf: menos redesenho ao rolar", "feat: relatório semanal", "fix: foco volta ao campo de busca", "test: cobre o bloqueio por senha"];
    const TERM = [["$ ", "git push origin main", 1], ["", "Enumerando objetos: 42, pronto.", 0], ["", "Comprimindo objetos: 100% (18/18), pronto.", 0], ["", "To github.com:devnaut/orbita.git   9f3c2a1..b84e07d  main -> main", 0], ["$ ", "npm test", 1], ["ok", "sync › mescla pelo editado mais recente (12 ms)", 0], ["ok", "quadro › move cartão entre colunas (4 ms)", 0], ["ok", "quadro › conta tarefas por coluna (2 ms)", 0], ["ok", "lembrete › dispara 15 min antes (6 ms)", 0], ["ok", "bloqueio › confere a senha com hash (31 ms)", 0], ["ok", "temas › aplica as cores do tema (3 ms)", 0], ["ok", "notas › salva em markdown (5 ms)", 0], ["sum", "Testes: 24 passaram, 24 no total  ·  Tempo: 1.84 s", 0], ["$ ", "npm run build", 1], ["bar", "compilando", 0], ["ok", "build concluído em 3.4 s  ·  index.html 412 kB", 0], ["$ ", "./deploy.sh", 1], ["bar", "publicando", 0], ["ok", "publicado: versão 2026.11.22  🚀", 0]];
    const hex = () => ((Math.random() * 0xfffffff) | 0).toString(16).padStart(7, "0").slice(0, 7);
    const step = s => { const A = s.act.slice(); let row; const free = [1, 2, 3, 4].filter(k => !A.includes(k)), side = A.filter(k => k);
      if (free.length && side.length < 3 && Math.random() < .22) { const k = PICK(free); s.act = A.concat(k); row = { slot: k, type: "br", other: 0, A, tag: PICK(BR) }; s.names[k] = row.tag; }
      else if (side.length && Math.random() < .28) { const k = PICK(side); s.act = A.filter(x => x !== k); row = { slot: 0, type: "mg", other: k, A, msg: "merge: " + (s.names[k] || "branch") + " em main" }; }
      else row = { slot: PICK(A), type: "c", A };
      row.hash = hex(); row.msg = row.msg || PICK(MSG); row.age = 0; s.rows.unshift(row); if (s.rows.length > 80) s.rows.pop(); };
    return { warm: 150, init: s => { s.act = [0]; s.rows = []; s.names = {}; for (let i = 0; i < 40; i++) step(s); s.off = 0; s.next = 0; s.ti = 0; s.tc = 0; s.tnext = 0; s.lines = []; s.tdone = 0; },
      draw: (x, w, h, t, s) => { const port = h > w * 1.1, U = Math.min(w, h) / 100, fs = Math.max(12, Math.round(Math.min(h / 46, w / 34))), rh = Math.round(fs * 2.1);
        const g = x.createRadialGradient(w * .35, h * .3, 0, w * .4, h * .4, Math.max(w, h)); g.addColorStop(0, "#111726"); g.addColorStop(1, "#06080d"); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.fillStyle = "rgba(122,162,255,.07)"; for (let yy = U * 2; yy < h; yy += U * 3) for (let xx = U * 2; xx < w; xx += U * 3) x.fillRect(xx, yy, 1.2, 1.2);
        if (t > s.next) { s.next = t + R(1.1, 2.2); step(s); s.off -= 1; } s.off += (0 - s.off) * .08;
        const tx = port ? 0 : w * .6, tw = port ? w : w * .4, gw = port ? w : w * .6, x0 = Math.max(fs * 2, gw * .06), lw = fs * 1.5, top = fs * 3;
        const X = k => x0 + k * lw, Y = i => top + (i - s.off) * rh;
        x.lineCap = "round"; x.lineWidth = Math.max(2, fs * .16);
        for (let i = 0; i < s.rows.length - 1; i++) { const r = s.rows[i], y1 = Y(i), y2 = Y(i + 1); if (y1 > h + rh) break;
          for (const k of r.A) { if (r.type === "mg" && k === r.other) continue; x.strokeStyle = LC[k]; x.globalAlpha = .7; x.beginPath(); x.moveTo(X(k), y1); x.lineTo(X(k), y2); x.stroke(); }
          if (r.type !== "c") { const a = r.type === "br" ? [X(r.slot), y1, X(0), y2] : [X(0), y1, X(r.other), y2]; x.strokeStyle = LC[r.type === "br" ? r.slot : r.other]; x.beginPath(); x.moveTo(a[0], a[1]); x.bezierCurveTo(a[0], (a[1] + a[3]) / 2 + rh * .15, a[2], (a[1] + a[3]) / 2 - rh * .15, a[2], a[3]); x.stroke(); } }
        x.globalAlpha = 1; x.textBaseline = "middle";
        for (let i = 0; i < s.rows.length; i++) { const r = s.rows[i], y = Y(i); if (y > h + rh) break; if (y < -rh) continue; r.age += 1 / 30; const fade = Math.min(1, r.age * 2) * Math.max(.25, 1 - Math.max(0, y - h * .55) / (h * .6)) * (port ? Math.max(0, Math.min(1, (h * .6 - y) / (rh * 3))) : 1);
          const cx = X(r.slot), c = LC[r.slot]; x.globalAlpha = fade; const gl = x.createRadialGradient(cx, y, 0, cx, y, fs * 1.4); gl.addColorStop(0, c + "aa"); gl.addColorStop(1, c + "00"); x.fillStyle = gl; x.beginPath(); x.arc(cx, y, fs * 1.4, 0, 7); x.fill();
          if (r.type === "mg") { x.fillStyle = "#0a0d14"; x.strokeStyle = c; x.lineWidth = fs * .2; x.beginPath(); x.arc(cx, y, fs * .5, 0, 7); x.fill(); x.stroke(); } else { x.fillStyle = c; x.beginPath(); x.arc(cx, y, fs * .38, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(cx, y, fs * .15, 0, 7); x.fill(); }
          let tx2 = x0 + lw * 4.6; x.font = `600 ${fs}px ${mono}`; x.fillStyle = "#ffb86b"; x.fillText(r.hash, tx2, y); tx2 += x.measureText(r.hash + " ").width;
          const tag = i === 0 ? "HEAD → main" : r.type === "br" ? r.tag : null; if (tag) { x.font = `700 ${fs * .82}px ${mono}`; const tw2 = x.measureText(tag).width + fs; x.fillStyle = i === 0 ? "rgba(109,255,176,.16)" : c + "26"; x.strokeStyle = i === 0 ? "#6dffb0" : c; x.lineWidth = 1; x.beginPath(); x.roundRect(tx2, y - fs * .72, tw2, fs * 1.44, fs * .35); x.fill(); x.stroke(); x.fillStyle = i === 0 ? "#6dffb0" : c; x.fillText(tag, tx2 + fs * .5, y + 1); tx2 += tw2 + fs * .6; }
          x.font = `400 ${fs}px ${mono}`; x.fillStyle = "#d7dcf0"; const room = gw - tx2 - fs; let m = r.msg; while (m.length > 4 && x.measureText(m).width > room) m = m.slice(0, -2); if (m !== r.msg) m += "…"; x.fillText(m, tx2, y);
          if (!port && room > fs * 30) { x.fillStyle = "#5b6585"; x.font = `400 ${fs * .85}px ${mono}`; x.fillText(`devnaut · ${i < 1 ? "agora" : i * 3 + " min"}`, tx2 + x.measureText(m).width + fs * 1.2 + 0, y); } }
        x.globalAlpha = 1;
        const tH = port ? h * .36 : h * .56, tY = port ? h - tH - U * 3 : h * .2, tX = port ? U * 3 : tx + U * 2, tW = port ? w - U * 6 : tw - U * 5, tf = Math.max(10, Math.round(Math.min(fs * .9, tW / 36))), tl = tf * 1.5;
        x.fillStyle = "rgba(8,10,16,.95)"; x.strokeStyle = "rgba(122,162,255,.25)"; x.lineWidth = 1; x.beginPath(); x.roundRect(tX, tY, tW, tH, tf * .7); x.fill(); x.stroke(); x.fillStyle = "rgba(255,255,255,.04)"; x.beginPath(); x.roundRect(tX, tY, tW, tl * 1.4, [tf * .7, tf * .7, 0, 0]); x.fill();
        ["#ff5f57", "#febc2e", "#28c840"].forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(tX + tf * (1.2 + k * 1.2), tY + tl * .7, tf * .35, 0, 7); x.fill(); }); x.fillStyle = "#7c86a8"; x.font = `500 ${tf * .85}px ${mono}`; x.textAlign = "center"; x.fillText("devnaut@orbita: ~/orbita-kanban", tX + tW / 2, tY + tl * .72); x.textAlign = "left";
        if (t > s.tnext) { const L = TERM[s.ti]; if (!L) { s.lines = []; s.ti = 0; s.tc = 0; s.tnext = t + 1; } else if (L[2]) { if (s.tc === 0) s.lines.push({ L, n: 0, p: 0 }); const cur = s.lines[s.lines.length - 1]; cur.n = ++s.tc; if (s.tc >= L[1].length) { s.ti++; s.tc = 0; s.tnext = t + .5; } else s.tnext = t + R(.04, .11); } else if (L[0] === "bar") { if (s.tc === 0) s.lines.push({ L, n: 0, p: 0 }); const cur = s.lines[s.lines.length - 1]; cur.p = Math.min(1, cur.p + R(.02, .07)); s.tc = 1; if (cur.p >= 1) { s.ti++; s.tc = 0; s.tnext = t + .25; } else s.tnext = t + .05; } else { s.lines.push({ L, n: L[1].length }); s.ti++; s.tnext = t + (L[0] === "ok" ? R(.12, .35) : R(.15, .4)); } }
        const maxL = Math.floor((tH - tl * 2) / tl), vis = s.lines.slice(-maxL); let ly = tY + tl * 2.1; x.font = `400 ${tf}px ${mono}`;
        for (const it of vis) { const [k, txt] = it.L; let xx = tX + tf;
          if (k === "$ ") { x.fillStyle = "#6dffb0"; x.fillText("❯ ", xx, ly); xx += x.measureText("❯ ").width; x.fillStyle = "#e6e9f5"; const part = txt.slice(0, it.n); x.fillText(part, xx, ly); if (it === s.lines[s.lines.length - 1] && Math.floor(t * 2.4) % 2) { x.fillRect(xx + x.measureText(part).width + 2, ly - tf * .55, tf * .55, tf * 1.1); } }
          else if (k === "ok") { x.fillStyle = "#6dffb0"; x.fillText("✓ ", xx, ly); xx += x.measureText("✓ ").width; x.fillStyle = "#aeb6d4"; x.fillText(txt, xx, ly); }
          else if (k === "sum") { x.fillStyle = "#6dffb0"; x.font = `700 ${tf}px ${mono}`; x.fillText(txt, xx, ly); x.font = `400 ${tf}px ${mono}`; }
          else if (k === "bar") { const bw = Math.min(tW - tf * 12, tf * 22), n = 24, on = Math.round(it.p * n); x.fillStyle = "#7c86a8"; x.fillText(txt, xx, ly); xx += x.measureText(txt + " ").width; for (let j = 0; j < n; j++) { x.fillStyle = j < on ? "#7aa2ff" : "rgba(122,162,255,.15)"; x.fillRect(xx + j * bw / n, ly - tf * .35, bw / n - 2, tf * .7); } x.fillStyle = "#aeb6d4"; x.fillText(Math.round(it.p * 100) + "%", xx + bw + tf * .6, ly); }
          else { x.fillStyle = "#7c86a8"; x.fillText(txt, xx, ly); }
          ly += tl; }
        const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .8); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.55)"); x.fillStyle = v; x.fillRect(0, 0, w, h); } };
  })();
  /* temas GitHub (gráfico de contribuições + atividade) e Linux (área de trabalho em mosaico com htop, neofetch, journal e cava) */
    /* temas Windows: Clássico 95, Luna XP e Fluent 11 */
  Object.assign(CVS, (() => {
    const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0], clampN = (v, a, b) => Math.max(a, Math.min(b, v));
    const W95 = 'Tahoma, "MS Sans Serif", Verdana, "DejaVu Sans", sans-serif', XPF = 'Tahoma, Verdana, "DejaVu Sans", sans-serif', XPT = '"Trebuchet MS", Tahoma, "DejaVu Sans", sans-serif', SEG = '"Segoe UI Variable Display", "Segoe UI", Inter, system-ui, sans-serif';
    const hm = () => new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }), dm = () => new Date().toLocaleDateString("pt-BR");
    const orbit = (x, cx, cy, r, c1, c2) => { x.save(); x.strokeStyle = c1; x.lineWidth = Math.max(1.5, r * .22); x.beginPath(); x.ellipse(cx, cy, r, r * .42, -.5, 0, 7); x.stroke(); x.fillStyle = c2; x.beginPath(); x.arc(cx, cy, r * .42, 0, 7); x.fill(); x.restore(); };
    /* ===== Clássico 95 ===== */
    const bev = (x, X, Y, W, H, up = true, fill = "#c0c0c0", s = 1) => { x.fillStyle = fill; x.fillRect(X, Y, W, H); const a = up ? "#ffffff" : "#808080", b = up ? "#0a0a0a" : "#ffffff", c = up ? "#dfdfdf" : "#0a0a0a", d = up ? "#808080" : "#dfdfdf";
      x.fillStyle = a; x.fillRect(X, Y, W, s); x.fillRect(X, Y, s, H); x.fillStyle = b; x.fillRect(X, Y + H - s, W, s); x.fillRect(X + W - s, Y, s, H);
      x.fillStyle = c; x.fillRect(X + s, Y + s, W - 2 * s, s); x.fillRect(X + s, Y + s, s, H - 2 * s); x.fillStyle = d; x.fillRect(X + s, Y + H - 2 * s, W - 2 * s, s); x.fillRect(X + W - 2 * s, Y + s, s, H - 2 * s); };
    const win95 = (x, X, Y, W, H, title, act, fs, s) => { bev(x, X, Y, W, H, true, "#c0c0c0", s); const th = Math.round(fs * 1.55), g = x.createLinearGradient(X, 0, X + W, 0); g.addColorStop(0, act ? "#000080" : "#808080"); g.addColorStop(1, act ? "#1084d0" : "#b5b5b5"); x.fillStyle = g; x.fillRect(X + 3 * s, Y + 3 * s, W - 6 * s, th);
      x.fillStyle = act ? "#fff" : "#d4d0c8"; x.font = `700 ${fs}px ${W95}`; x.textBaseline = "middle"; let tt = title; while (tt.length > 3 && x.measureText(tt).width > W - th * 4.5) tt = tt.slice(0, -2); x.fillText(tt === title ? tt : tt + "…", X + 3 * s + fs * .5, Y + 3 * s + th / 2);
      const bw = th - 4 * s, by = Y + 3 * s + 2 * s; ["_", "□", "✕"].forEach((c, i) => { const bx = X + W - 5 * s - (3 - i) * (bw + (i === 2 ? 2 * s : 0)) - (i === 2 ? 0 : 2 * s); bev(x, bx, by, bw, bw - s, true, "#c0c0c0", s); x.fillStyle = "#000"; x.font = `700 ${Math.round(bw * .62)}px ${W95}`; x.textAlign = "center"; x.fillText(c, bx + bw / 2, by + bw / 2); x.textAlign = "left"; });
      return { cx: X + 4 * s, cy: Y + 3 * s + th + 2 * s, cw: W - 8 * s, ch: H - th - 9 * s }; };
    const NOTE = ["Tarefas de hoje — devnaut", "", "[x] Formatar notebook do financeiro", "[x] Instalar certificado digital", "[ ] Liberar rede de visitantes", "[ ] Trocar toner da impressora 2º andar", "[ ] Responder chamado CH-48213", "[ ] Atualizar inventário das salas", "", "Lembrete: salvar antes de desligar :)"];
    const ICONS95 = ["Meu computador", "Lixeira", "Meus documentos", "Internet", "Quadro Órbita", "Rede"];
    const ico95 = (x, k, cx, cy, z) => { const p = (a, b, c, d, col) => { x.fillStyle = col; x.fillRect(cx + a * z, cy + b * z, c * z, d * z); };
      if (k === 0) { p(-7, -8, 14, 10, "#c0c0c0"); p(-6, -7, 12, 8, "#000080"); p(-5, -6, 10, 6, "#1084d0"); p(-3, 2, 6, 2, "#808080"); p(-8, 4, 16, 3, "#c0c0c0"); p(-8, 6, 16, 1, "#404040"); }
      else if (k === 1) { p(-5, -6, 10, 1, "#808080"); p(-6, -5, 12, 2, "#c0c0c0"); p(-5, -3, 10, 10, "#dfdfdf"); for (let i = 0; i < 3; i++) p(-3 + i * 3, -2, 1, 8, "#808080"); }
      else if (k === 2) { p(-7, -5, 6, 2, "#c8a400"); p(-7, -3, 14, 10, "#ffd94a"); p(-7, -3, 14, 1, "#fff2a8"); p(-4, -7, 8, 6, "#fff"); }
      else if (k === 3) { x.fillStyle = "#1084d0"; x.beginPath(); x.arc(cx, cy, 7 * z, 0, 7); x.fill(); p(-3, -5, 5, 3, "#00a000"); p(-6, -1, 5, 4, "#00a000"); p(2, 1, 4, 4, "#00a000"); }
      else if (k === 4) { orbit(x, cx, cy, 7 * z, "#ffd94a", "#c0c0c0"); }
      else { p(-8, 1, 6, 5, "#c0c0c0"); p(2, 1, 6, 5, "#c0c0c0"); p(-7, 2, 4, 3, "#1084d0"); p(3, 2, 4, 3, "#1084d0"); p(-6, -6, 12, 5, "#c0c0c0"); p(-5, -5, 10, 3, "#1084d0"); p(-1, -1, 2, 3, "#404040"); } };
    const classico = { warm: 30, init: s => { s.sel = 0; },
      draw: (x, w, h, t, s) => { t += 1000; const port = h > w * 1.1, sc = Math.max(1, Math.round(Math.min(w, h) / 520)), fs = Math.max(11, Math.round(port ? w / 34 : Math.min(h / 52, w / 100))), tb = Math.round(fs * 2.4);
        x.fillStyle = "#008080"; x.fillRect(0, 0, w, h);
        const ig = fs * 6.2, z = Math.max(2, Math.round(fs / 5)); s.sel = Math.floor(t / 4) % ICONS95.length;
        ICONS95.forEach((nm, i) => { const col = port ? i % 3 : Math.floor(i / 6), row = port ? Math.floor(i / 3) : i % 6, cx = fs * 4.6 + col * ig * (port ? 1.15 : 1), cy = fs * 3 + row * ig * .82; ico95(x, i, cx, cy, z);
          x.font = `400 ${Math.round(fs * .92)}px ${W95}`; x.textAlign = "center"; x.textBaseline = "middle"; const tw = x.measureText(nm).width + 6; if (i === s.sel) { x.fillStyle = "#000080"; x.fillRect(cx - tw / 2, cy + 9 * z, tw, fs * 1.3); } x.fillStyle = "#fff"; x.fillText(nm, cx, cy + 9 * z + fs * .65); x.textAlign = "left"; });
        const act = Math.floor(t / 6) % 2, H0 = h - tb;
        /* Bloco de notas */
        let nx, ny, nw, nh; if (port) { nx = fs; ny = fs * 3 + ig * 1.75; nw = w - fs * 2; nh = H0 * .36; } else { nx = w * .3; ny = H0 * .1; nw = Math.min(w * .42, fs * 40); nh = H0 * .55; }
        const c = win95(x, nx, ny, nw, nh, "tarefas.txt - Bloco de notas", act === 0, fs, sc);
        x.font = `400 ${fs}px ${W95}`; x.fillStyle = "#000"; let mx = c.cx; ["Arquivo", "Editar", "Pesquisar", "Ajuda"].forEach(m => { x.fillText(m, mx + fs * .4, c.cy + fs * .7); mx += x.measureText(m).width + fs; });
        const ty = c.cy + fs * 1.5; bev(x, c.cx, ty, c.cw, c.ch - fs * 1.5, false, "#ffffff", sc);
        const lh = fs * 1.35, maxL = Math.floor((c.ch - fs * 2.2) / lh), full = NOTE.join("\n"), n = Math.floor((t * 9) % (full.length + 60)), shown = full.slice(0, Math.min(n, full.length)).split("\n").slice(-maxL);
        x.font = `400 ${fs}px "Fixedsys", "Lucida Console", Consolas, monospace`; shown.forEach((l, i) => { x.fillStyle = "#000"; let ll = l; while (ll.length > 2 && x.measureText(ll).width > c.cw - fs * 1.6) ll = ll.slice(0, -1); x.fillText(ll, c.cx + fs * .5, ty + fs * .9 + i * lh); if (i === shown.length - 1 && Math.floor(t * 2) % 2 === 0) x.fillRect(c.cx + fs * .5 + x.measureText(ll).width + 1, ty + fs * .9 + i * lh - fs * .55, Math.max(1, sc), fs * 1.1); });
        /* Copiando... */
        let qx, qy, qw, qh; if (port) { qw = w - fs * 6; qh = fs * 12.6; qx = fs * 3; qy = ny + nh + fs * 1.4; } else { qw = Math.min(fs * 28, w * .32); qh = fs * 12.6; qx = Math.min(w - qw - fs * 2, nx + nw * .62); qy = ny + nh * .62; }
        if (qy + qh < H0 - fs) { const cc = win95(x, qx, qy, qw, qh, "Copiando...", act === 1, fs, sc), cyc = 11, ph = (t % cyc) / cyc, fx = cc.cx + fs * 2.2, tx2 = cc.cx + cc.cw - fs * 2.2, iy = cc.cy + fs * 2;
          ico95(x, 2, fx, iy, z * .9); ico95(x, 2, tx2, iy, z * .9);
          for (let k = 0; k < 3; k++) { const p = (ph * 5 + k / 3) % 1, px = fx + (tx2 - fx) * p, py = iy - Math.sin(p * Math.PI) * fs * 1.8; x.fillStyle = "#fff"; x.fillRect(px - fs * .4, py - fs * .5, fs * .8, fs); x.fillStyle = "#000"; x.fillRect(px - fs * .4, py - fs * .5, fs * .8, sc); x.fillRect(px - fs * .4, py + fs * .5 - sc, fs * .8, sc); x.fillRect(px - fs * .4, py - fs * .5, sc, fs); x.fillRect(px + fs * .4 - sc, py - fs * .5, sc, fs); }
          x.fillStyle = "#000"; x.font = `400 ${fs}px ${W95}`; const file = ["relatorio_chamados.xls", "backup_quadro.json", "drivers_impressora.zip", "certificado.pfx"][Math.floor(t / cyc) % 4]; x.fillText(file, cc.cx + fs * .6, iy + fs * 2.4); x.fillText("De 'C:\\Órbita' para 'D:\\Backup'", cc.cx + fs * .6, iy + fs * 3.7);
          const bx = cc.cx + fs * .6, bw = cc.cw - fs * 1.2, by = iy + fs * 4.6; bev(x, bx, by, bw, fs * 1.4, false, "#ffffff", sc); const blk = fs * .9, nb = Math.floor((bw - 4 * sc) / (blk + sc)), on = Math.floor(nb * Math.min(1, ph * 1.1)); x.fillStyle = "#000080"; for (let k = 0; k < on; k++) x.fillRect(bx + 2 * sc + k * (blk + sc), by + 3 * sc, blk, fs * 1.4 - 6 * sc);
          x.fillStyle = "#000"; x.fillText(`Faltam ${Math.max(1, Math.round((1 - ph) * 14))} segundos`, bx, by + fs * 2.4); }
        /* campo minado */
        if (!port && w > fs * 70) { const n = 9, cs = Math.round(fs * 1.45), gw = n * cs, mw = gw + fs * 1.6, mh = gw + fs * 6.2, mx = w - mw - fs * 2.2, my = H0 - mh - fs * 2.5;
          if (!s.mine) { s.mine = []; for (let i = 0; i < n * n; i++) s.mine.push(Math.random() < .14 ? -1 : 0); for (let i = 0; i < n * n; i++) if (s.mine[i] >= 0) { let c = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const X = i % n + dx, Y = Math.floor(i / n) + dy; if (X >= 0 && Y >= 0 && X < n && Y < n && s.mine[Y * n + X] < 0) c++; } s.mine[i] = c; } s.ord = s.mine.map((v, i) => i).filter(i => s.mine[i] >= 0).sort(() => Math.random() - .5); }
          const cm = win95(x, mx, my, mw, mh, "Campo minado", false, fs, sc), cyc = 30, ph = (t % cyc) / cyc, opn = Math.floor(s.ord.length * Math.min(1, ph * 1.25)), open = new Set(s.ord.slice(0, opn)), done = ph > .8;
          bev(x, cm.cx + fs * .3, cm.cy + fs * .3, cm.cw - fs * .6, fs * 2.6, false, "#c0c0c0", sc); x.fillStyle = "#000"; x.fillRect(cm.cx + fs * .7, cm.cy + fs * .7, fs * 2.6, fs * 1.8); x.fillRect(cm.cx + cm.cw - fs * 3.3, cm.cy + fs * .7, fs * 2.6, fs * 1.8); x.fillStyle = "#ff1a1a"; x.font = `700 ${fs * 1.3}px "Lucida Console", Consolas, monospace`; x.textBaseline = "middle"; x.fillText(String(s.mine.filter(v => v < 0).length).padStart(3, "0"), cm.cx + fs * .85, cm.cy + fs * 1.65); x.fillText(String(Math.floor(ph * cyc * 3)).padStart(3, "0"), cm.cx + cm.cw - fs * 3.15, cm.cy + fs * 1.65);
          const fx2 = cm.cx + cm.cw / 2, fy2 = cm.cy + fs * 1.6; bev(x, fx2 - fs * .9, fy2 - fs * .9, fs * 1.8, fs * 1.8, true, "#c0c0c0", sc); x.fillStyle = "#ffff00"; x.beginPath(); x.arc(fx2, fy2, fs * .62, 0, 7); x.fill(); x.strokeStyle = "#000"; x.lineWidth = Math.max(1, sc); x.stroke(); x.fillStyle = "#000"; if (done) { x.fillRect(fx2 - fs * .42, fy2 - fs * .22, fs * .84, fs * .18); } else { x.fillRect(fx2 - fs * .25, fy2 - fs * .2, fs * .12, fs * .12); x.fillRect(fx2 + fs * .13, fy2 - fs * .2, fs * .12, fs * .12); } x.beginPath(); x.arc(fx2, fy2 + fs * .05, fs * .32, .3, Math.PI - .3); x.stroke();
          const gx = cm.cx + (cm.cw - gw) / 2, gy = cm.cy + fs * 3.4, NC = ["", "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000", "#808080"];
          for (let i = 0; i < n * n; i++) { const X = gx + (i % n) * cs, Y = gy + Math.floor(i / n) * cs, v = s.mine[i];
            if (open.has(i)) { x.fillStyle = "#c0c0c0"; x.fillRect(X, Y, cs, cs); x.fillStyle = "#808080"; x.fillRect(X, Y, cs, Math.max(1, sc)); x.fillRect(X, Y, Math.max(1, sc), cs); if (v > 0) { x.fillStyle = NC[v]; x.font = `700 ${cs * .7}px ${W95}`; x.textAlign = "center"; x.fillText(String(v), X + cs / 2, Y + cs / 2 + 1); x.textAlign = "left"; } }
            else { bev(x, X, Y, cs, cs, true, "#c0c0c0", Math.max(1, Math.round(sc * 1.5))); if (v < 0 && done) { x.fillStyle = "#ff0000"; x.beginPath(); x.moveTo(X + cs * .42, Y + cs * .2); x.lineTo(X + cs * .42, Y + cs * .55); x.lineTo(X + cs * .72, Y + cs * .37); x.fill(); x.fillStyle = "#000"; x.fillRect(X + cs * .4, Y + cs * .2, Math.max(1, sc), cs * .55); x.fillRect(X + cs * .28, Y + cs * .72, cs * .44, Math.max(1, sc) * 2); } } }
          if (ph > .97) s.mine = null; }
        /* aviso divertido */
        const ep = t % 24; if (!port && ep > 15 && ep < 21) { const ew = fs * 24, eh = fs * 8, ex = w * .62, ey = H0 * .16, ce = win95(x, ex, ey, ew, eh, "Órbita", true, fs, sc); x.fillStyle = "#ffd94a"; x.beginPath(); x.moveTo(ce.cx + fs * 2, ce.cy + fs * .8); x.lineTo(ce.cx + fs * 3.4, ce.cy + fs * 3.2); x.lineTo(ce.cx + fs * .6, ce.cy + fs * 3.2); x.closePath(); x.fill(); x.fillStyle = "#000"; x.font = `700 ${fs * 1.3}px ${W95}`; x.fillText("!", ce.cx + fs * 1.75, ce.cy + fs * 2.4);
          x.font = `400 ${fs}px ${W95}`; x.fillText("Tarefa concluída com sucesso.", ce.cx + fs * 4.4, ce.cy + fs * 1.4); x.fillText("Deseja comemorar agora?", ce.cx + fs * 4.4, ce.cy + fs * 2.8); const ow = fs * 5.6; bev(x, ce.cx + ce.cw / 2 - ow / 2, ce.cy + fs * 4.1, ow, fs * 1.7, true, "#c0c0c0", sc); x.strokeStyle = "#000"; x.lineWidth = sc; x.strokeRect(ce.cx + ce.cw / 2 - ow / 2 - sc, ce.cy + fs * 4.1 - sc, ow + 2 * sc, fs * 1.7 + 2 * sc); x.textAlign = "center"; x.fillText("OK", ce.cx + ce.cw / 2, ce.cy + fs * 4.95); x.textAlign = "left"; }
        /* barra de tarefas */
        bev(x, 0, H0, w, tb, true, "#c0c0c0", sc); const sb = fs * 6.4; bev(x, 3 * sc, H0 + 3 * sc, sb, tb - 6 * sc, Math.floor(t / 9) % 3 !== 0, "#c0c0c0", sc); orbit(x, 3 * sc + fs * 1.3, H0 + tb / 2, fs * .62, "#000080", "#ff2d2d");
        x.fillStyle = "#000"; x.font = `700 ${fs}px ${W95}`; x.textBaseline = "middle"; x.fillText("Iniciar", 3 * sc + fs * 2.4, H0 + tb / 2);
        const tw2 = Math.min(fs * 14, (w - sb - fs * 12) / 2); ["tarefas.txt - Bloco...", "Copiando..."].forEach((nm, i) => { if (port && i) return; const bx = sb + fs * .8 + i * (tw2 + fs * .4); bev(x, bx, H0 + 3 * sc, tw2, tb - 6 * sc, act !== i, act === i ? "#dfdfdf" : "#c0c0c0", sc); x.fillStyle = "#000"; x.font = `${act === i ? 700 : 400} ${fs}px ${W95}`; let l = nm; while (l.length > 3 && x.measureText(l).width > tw2 - fs) l = l.slice(0, -2); x.fillText(l, bx + fs * .5, H0 + tb / 2); });
        const cw = fs * 5.6; bev(x, w - cw - 3 * sc, H0 + 3 * sc, cw, tb - 6 * sc, false, "#c0c0c0", sc); x.fillStyle = "#000"; x.font = `400 ${fs}px ${W95}`; x.textAlign = "right"; x.fillText(hm(), w - 3 * sc - fs * .6, H0 + tb / 2); x.textAlign = "left";
        /* cursor */
        const P = [[w * .5, H0 * .4], [qx + qw * .3, qy + qh * .3], [w * .2, H0 * .7], [nx + nw * .4, ny + nh * .3]], k = Math.floor(t / 3) % P.length, f = Math.min(1, (t % 3) / 1.2), e2 = f * f * (3 - 2 * f), [ax, ay] = P[k], [bx2, by2] = P[(k + 1) % P.length], mx2 = ax + (bx2 - ax) * e2, my2 = ay + (by2 - ay) * e2, cz = Math.max(1.4, fs / 9);
        x.fillStyle = "#fff"; x.strokeStyle = "#000"; x.lineWidth = Math.max(1, sc); x.beginPath(); x.moveTo(mx2, my2); x.lineTo(mx2, my2 + 16 * cz); x.lineTo(mx2 + 4 * cz, my2 + 12 * cz); x.lineTo(mx2 + 7 * cz, my2 + 18 * cz); x.lineTo(mx2 + 9 * cz, my2 + 17 * cz); x.lineTo(mx2 + 6 * cz, my2 + 11 * cz); x.lineTo(mx2 + 11 * cz, my2 + 11 * cz); x.closePath(); x.fill(); x.stroke(); } };
    /* ===== Luna XP ===== */
    const BAL = [["Atualizações disponíveis", "Clique aqui para instalar as atualizações do Órbita."], ["Lembrete", "O chamado CH-48213 vence hoje às 17:00."], ["Backup concluído", "Seu quadro foi salvo com segurança."], ["Novo dispositivo encontrado", "Impressora do 2º andar pronta para uso."], ["Tarefa concluída", "Instalar certificado digital ✔"]];
    const rr = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); };
    const luna = { warm: 20, init: s => { s.cl = Array.from({ length: 9 }, () => ({ x: Math.random(), y: R(.04, .42), s: R(.6, 1.5), v: R(.004, .012) })); },
      draw: (x, w, h, t, s) => { t += 1000; const port = h > w * 1.1, fs = Math.max(11, Math.round(port ? w / 32 : Math.min(h / 50, w / 96))), tb = Math.round(fs * 2.6), H0 = h - tb;
        const sky = x.createLinearGradient(0, 0, 0, H0 * .75); sky.addColorStop(0, "#1b5fd8"); sky.addColorStop(.55, "#4f95ea"); sky.addColorStop(1, "#b7dcf8"); x.fillStyle = sky; x.fillRect(0, 0, w, h);
        s.cl.forEach(c => { c.x += c.v / 30; if (c.x > 1.3) c.x = -.3; const cx = c.x * w, cy = c.y * H0, r = Math.min(w, h) * .12 * c.s; for (let k = 0; k < 5; k++) { const ox = (k - 2) * r * .55, oy = Math.sin(k * 1.7) * r * .18, g = x.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r * .7); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(cx + ox - r, cy + oy - r, r * 2, r * 2); } });
        const hy = H0 * (port ? .62 : .58), sway = Math.sin(t * .15) * w * .01;
        const hill = (y0, amp, c1, c2, ph) => { const g = x.createLinearGradient(0, y0 - amp, 0, H0); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.beginPath(); x.moveTo(0, y0 + amp * .3); x.bezierCurveTo(w * .25 + sway * ph, y0 - amp, w * .6 + sway * ph, y0 - amp * .4, w, y0 + amp * .5); x.lineTo(w, H0); x.lineTo(0, H0); x.closePath(); x.fill(); };
        hill(hy + H0 * .05, H0 * .12, "#7cc24a", "#3f8f27", -1); hill(hy, H0 * .2, "#92d24f", "#2f7a1d", 1);
        const lg = x.createRadialGradient(w * .35, hy - H0 * .08, 0, w * .35, hy - H0 * .08, w * .5); lg.addColorStop(0, "rgba(230,255,170,.28)"); lg.addColorStop(1, "rgba(230,255,170,0)"); x.fillStyle = lg; x.fillRect(0, 0, w, H0);
        x.strokeStyle = "rgba(40,110,20,.25)"; x.lineWidth = Math.max(1, fs / 12); for (let i = 0; i < 70; i++) { const gx = ((i * 97.3) % 1) * w, gy = hy + H0 * .08 + ((i * 53.7) % 1) * (H0 - hy - H0 * .1), b = Math.sin(t * 1.4 + i) * fs * .25; x.beginPath(); x.moveTo(gx, gy); x.quadraticCurveTo(gx + b * .5, gy - fs * .5, gx + b, gy - fs); x.stroke(); }
        /* ícones */
        [["Lixeira", 1], ["Meu computador", 0], ["Quadro Órbita", 4]].forEach(([nm, k], i) => { const cx = fs * 4.6, cy = fs * 3 + i * fs * 6; x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = fs * .4; ico95(x, k, cx, cy, Math.max(2, fs / 4.5)); x.font = `400 ${fs}px ${XPF}`; x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowOffsetX = 1; x.shadowOffsetY = 1; x.shadowBlur = 2; x.fillText(nm, cx, cy + fs * 2.6); x.restore(); });
        /* janela */
        if (!port || w > fs * 30) { const ww = port ? w - fs * 4 : Math.min(w * .4, fs * 38), wh = port ? H0 * .28 : H0 * .46, wx = port ? fs * 2 : w * .42, wy = port ? fs * 21 : H0 * .1, th = fs * 2.2;
          x.save(); x.shadowColor = "rgba(0,0,40,.4)"; x.shadowBlur = fs * 1.4; x.shadowOffsetY = fs * .4; rr(x, wx, wy, ww, wh, [fs * .6, fs * .6, 0, 0]); x.fillStyle = "#0831d9"; x.fill(); x.restore();
          const tg = x.createLinearGradient(0, wy, 0, wy + th); tg.addColorStop(0, "#3d95ff"); tg.addColorStop(.15, "#0a5fe6"); tg.addColorStop(.7, "#0058e6"); tg.addColorStop(1, "#0042c8"); rr(x, wx, wy, ww, th, [fs * .6, fs * .6, 0, 0]); x.fillStyle = tg; x.fill();
          x.fillStyle = "#fff"; x.font = `700 ${fs * 1.05}px ${XPT}`; x.textBaseline = "middle"; x.save(); x.shadowColor = "rgba(0,0,0,.5)"; x.shadowOffsetX = 1; x.shadowOffsetY = 1; x.fillText("Meu quadro - Órbita", wx + fs * 2.2, wy + th / 2); x.restore(); orbit(x, wx + fs * 1.1, wy + th / 2, fs * .5, "#ffd94a", "#fff");
          const bw = th * .7; [["#3a7cf6", "_"], ["#3a7cf6", "□"], ["#e2452c", "✕"]].forEach(([c, g2], i) => { const bx = wx + ww - fs * .4 - (3 - i) * (bw + fs * .15), by = wy + (th - bw) / 2; rr(x, bx, by, bw, bw, fs * .25); x.fillStyle = c; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 1; x.stroke(); x.fillStyle = "#fff"; x.font = `700 ${bw * .6}px ${XPF}`; x.textAlign = "center"; x.fillText(g2, bx + bw / 2, by + bw / 2 + 1); x.textAlign = "left"; });
          const ix = wx + fs * .3, iy = wy + th, iw = ww - fs * .6, ih = wh - th - fs * .3; x.fillStyle = "#ece9d8"; x.fillRect(ix, iy, iw, ih); const pw = Math.min(iw * .36, fs * 13), pg2 = x.createLinearGradient(ix, 0, ix + pw, 0); pg2.addColorStop(0, "#7ba2e7"); pg2.addColorStop(1, "#6375d6"); x.fillStyle = pg2; x.fillRect(ix, iy, pw, ih);
          x.fillStyle = "#fff"; rr(x, ix + fs * .6, iy + fs * .7, pw - fs * 1.2, fs * 1.8, [fs * .4, fs * .4, 0, 0]); x.fill(); x.fillStyle = "#215dc6"; x.font = `700 ${fs * .9}px ${XPF}`; x.fillText("Tarefas do quadro", ix + fs, iy + fs * 1.6); x.fillStyle = "#d6dff7"; x.fillRect(ix + fs * .6, iy + fs * 2.5, pw - fs * 1.2, fs * 6); x.fillStyle = "#215dc6"; x.font = `400 ${fs * .88}px ${XPF}`; ["Nova tarefa", "Mover para Feito", "Enviar relatório"].forEach((l, i) => x.fillText("› " + l, ix + fs, iy + fs * 3.5 + i * fs * 1.5));
          const items = ["Formatar notebook", "Certificado digital", "Rede de visitantes", "Toner 2º andar", "CH-48213"], cx2 = ix + pw + fs, cw2 = iw - pw - fs * 2, k2 = Math.floor(t / 2) % items.length;
          items.forEach((l, i) => { const yy = iy + fs * 1.4 + i * fs * 1.9; if (yy > iy + ih - fs) return; if (i === k2) { x.fillStyle = "#316ac5"; x.fillRect(cx2 - fs * .3, yy - fs * .8, cw2, fs * 1.6); } ico95(x, 2, cx2 + fs * .6, yy, Math.max(1.4, fs / 8)); x.fillStyle = i === k2 ? "#fff" : "#000"; x.font = `400 ${fs * .92}px ${XPF}`; x.fillText(l, cx2 + fs * 1.8, yy); }); }
        /* barra de tarefas */
        const bg = x.createLinearGradient(0, H0, 0, h); bg.addColorStop(0, "#3168d5"); bg.addColorStop(.08, "#4993e6"); bg.addColorStop(.2, "#2157d7"); bg.addColorStop(.9, "#2663e0"); bg.addColorStop(1, "#1941a5"); x.fillStyle = bg; x.fillRect(0, H0, w, tb);
        const sw = fs * 7, sg = x.createLinearGradient(0, H0, 0, h); sg.addColorStop(0, "#5eac56"); sg.addColorStop(.15, "#3c9a3c"); sg.addColorStop(.85, "#308f2f"); sg.addColorStop(1, "#1f7a1f"); rr(x, 0, H0, sw, tb, [0, tb * .7, tb * .7, 0]); x.fillStyle = sg; x.fill();
        orbit(x, fs * 1.4, H0 + tb / 2, fs * .62, "#ffd94a", "#fff"); x.save(); x.fillStyle = "#fff"; x.font = `italic 700 ${fs * 1.3}px ${XPT}`; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowOffsetX = 1; x.shadowOffsetY = 1; x.textBaseline = "middle"; x.fillText("iniciar", fs * 2.5, H0 + tb / 2); x.restore();
        if (!port) { const bx = sw + fs, bw2 = fs * 13; rr(x, bx, H0 + tb * .14, bw2, tb * .72, fs * .3); x.fillStyle = "#1e52b7"; x.fill(); x.strokeStyle = "rgba(0,0,0,.3)"; x.stroke(); x.fillStyle = "#fff"; x.font = `400 ${fs}px ${XPF}`; x.fillText("Meu quadro - Órbita", bx + fs * 2.2, H0 + tb / 2); orbit(x, bx + fs * 1.1, H0 + tb / 2, fs * .45, "#ffd94a", "#fff"); }
        const trw = fs * (port ? 5.2 : 8.5), tg2 = x.createLinearGradient(0, H0, 0, h); tg2.addColorStop(0, "#1290e8"); tg2.addColorStop(.1, "#19b9f3"); tg2.addColorStop(.25, "#0c97e9"); tg2.addColorStop(1, "#0b77d1"); x.fillStyle = tg2; x.fillRect(w - trw, H0, trw, tb); x.fillStyle = "#0b4ea8"; x.fillRect(w - trw, H0, 1, tb);
        x.fillStyle = "#fff"; x.font = `400 ${fs}px ${XPF}`; x.textAlign = "right"; x.fillText(hm(), w - fs * .7, H0 + tb / 2); x.textAlign = "left"; if (!port) { x.fillStyle = "#ffd94a"; x.beginPath(); x.arc(w - trw + fs * 1.1, H0 + tb / 2, fs * .4, 0, 7); x.fill(); x.fillStyle = "#e2452c"; x.beginPath(); x.arc(w - trw + fs * 2.3, H0 + tb / 2, fs * .4, 0, 7); x.fill(); }
        /* balão */
        const cyc = 9, p = t % cyc, k = Math.floor(t / cyc) % BAL.length; if (p > 1 && p < 7.5) { const a = Math.min(1, (p - 1) * 3, (7.5 - p) * 3), bw3 = Math.min(w - fs * 2, fs * 25), bh = fs * 4.6, bx3 = w - bw3 - fs * .6, by3 = H0 - bh - fs * 1.4; x.globalAlpha = a;
          x.save(); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowBlur = fs; x.shadowOffsetY = fs * .3; x.fillStyle = "#ffffe1"; x.beginPath(); x.roundRect(bx3, by3, bw3, bh, fs * .7); x.moveTo(w - trw + fs * 1.6, by3 + bh - 1); x.lineTo(w - trw + fs * 2.4, H0 - fs * .2); x.lineTo(w - trw + fs * 3.4, by3 + bh - 1); x.fill(); x.restore(); x.strokeStyle = "#555"; x.lineWidth = 1; x.beginPath(); x.roundRect(bx3, by3, bw3, bh, fs * .7); x.stroke();
          x.fillStyle = "#1e6be6"; x.beginPath(); x.arc(bx3 + fs * 1.3, by3 + fs * 1.3, fs * .6, 0, 7); x.fill(); x.fillStyle = "#fff"; x.font = `700 ${fs * .8}px ${XPF}`; x.textAlign = "center"; x.fillText("i", bx3 + fs * 1.3, by3 + fs * 1.35); x.textAlign = "left";
          x.fillStyle = "#000"; x.font = `700 ${fs}px ${XPF}`; x.fillText(BAL[k][0], bx3 + fs * 2.4, by3 + fs * 1.3); x.font = `400 ${fs * .92}px ${XPF}`; let m = BAL[k][1]; while (m.length > 4 && x.measureText(m).width > bw3 - fs * 3) m = m.slice(0, -2); x.fillText(m === BAL[k][1] ? m : m + "…", bx3 + fs * 1, by3 + fs * 3.1); x.globalAlpha = 1; } } };
    /* ===== Fluent 11 ===== */
    const TOAST = [["Órbita", "Lembrete de prazo", "CH-48213 vence hoje às 17:00"], ["Órbita", "Tarefa concluída", "Instalar certificado digital"], ["Segurança", "Verificação concluída", "Nenhuma ameaça encontrada"], ["Órbita", "Sincronizado", "Seu quadro está salvo na nuvem"], ["Agenda", "Reunião em 10 min", "Preventivo das salas de reunião"]];
    const fluent = { warm: 20, init: s => {},
      draw: (x, w, h, t, s) => { t += 1000; const port = h > w * 1.1, fs = Math.max(11, Math.round(port ? w / 32 : Math.min(h / 52, w / 100))), tb = Math.round(fs * 3.4), H0 = h - tb;
        const bg = x.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#040814"); bg.addColorStop(.6, "#08142e"); bg.addColorStop(1, "#050a18"); x.fillStyle = bg; x.fillRect(0, 0, w, h);
        const cx = w * (port ? .5 : .55), cy = H0 * .52, R0 = Math.min(w, h) * (port ? .42 : .48), rot = t * .035;
        x.save(); x.globalCompositeOperation = "lighter";
        [[R0, 0, .34, [20, 70, 220], [90, 190, 255]], [R0 * .74, Math.PI / 7, .26, [60, 130, 255], [170, 225, 255]], [R0 * .46, 0, .16, [120, 190, 255], [200, 235, 255]]].forEach(([RR, off, al, c1, c2], L) => {
          for (let i = 0; i < 7; i++) { const a = rot * (L === 1 ? -1 : 1) + off + i * Math.PI * 2 / 7, br = Math.sin(t * .4 + i + L) * .05 + 1; x.save(); x.translate(cx, cy); x.rotate(a); x.scale(1, .86);
            const g = x.createLinearGradient(0, 0, RR * br, 0); g.addColorStop(0, `rgba(${c2},${al})`); g.addColorStop(.45, `rgba(${c1},${al * .9})`); g.addColorStop(1, `rgba(${c1},${al * .15})`); x.fillStyle = g;
            x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(RR * .3 * br, -RR * .44, RR * .92 * br, -RR * .3, RR * br, 0); x.bezierCurveTo(RR * .9 * br, RR * .24, RR * .35 * br, RR * .3, 0, 0); x.fill();
            x.strokeStyle = `rgba(${c2},${.18 + .07 * Math.sin(t + i)})`; x.lineWidth = Math.max(1, fs / 12); x.stroke(); x.restore(); } });
        const core = x.createRadialGradient(cx, cy, 0, cx, cy, R0 * .45); core.addColorStop(0, "rgba(190,230,255,.26)"); core.addColorStop(1, "rgba(30,80,200,0)"); x.fillStyle = core; x.fillRect(cx - R0, cy - R0, R0 * 2, R0 * 2); x.restore();
        const glass = (X, Y, W, H, r, a = .72) => { x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = fs * 1.6; x.shadowOffsetY = fs * .5; rr(x, X, Y, W, H, r); x.fillStyle = `rgba(32,34,44,${a})`; x.fill(); x.restore(); rr(x, X + .5, Y + .5, W - 1, H - 1, r); x.strokeStyle = "rgba(255,255,255,.09)"; x.lineWidth = 1; x.stroke(); };
        /* widgets */
        if (!port) { const ww = Math.min(fs * 19, w * .22), wx = fs * 1.6, wy = fs * 1.6; glass(wx, wy, ww, fs * 11.5, fs * .7); x.fillStyle = "#fff"; x.textBaseline = "alphabetic"; x.font = `600 ${fs * 3.4}px ${SEG}`; x.fillText(hm(), wx + fs * 1.2, wy + fs * 4.4); x.font = `400 ${fs}px ${SEG}`; x.fillStyle = "rgba(255,255,255,.7)"; x.fillText(new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }), wx + fs * 1.2, wy + fs * 6);
          x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(wx + fs * 1.2, wy + fs * 7.2, ww - fs * 2.4, 1); const sx = wx + fs * 2.2, sy = wy + fs * 9.2; x.fillStyle = "#ffcf4a"; x.beginPath(); x.arc(sx, sy, fs * .8, 0, 7); x.fill(); x.fillStyle = "rgba(230,240,255,.9)"; x.beginPath(); x.arc(sx + fs * .7, sy + fs * .35, fs * .6, 0, 7); x.arc(sx + fs * 1.4, sy + fs * .45, fs * .5, 0, 7); x.fill(); x.fillStyle = "#fff"; x.font = `600 ${fs * 1.5}px ${SEG}`; x.fillText(`${26 + Math.round(Math.sin(t / 60) * 2)}°`, sx + fs * 2.6, sy + fs * .5); x.font = `400 ${fs * .9}px ${SEG}`; x.fillStyle = "rgba(255,255,255,.7)"; x.fillText("Parcialmente nublado", sx + fs * 5.4, sy + fs * .45);
          const ty = wy + fs * 13; glass(wx, ty, ww, fs * 10, fs * .7); x.fillStyle = "#fff"; x.font = `600 ${fs}px ${SEG}`; x.fillText("Tarefas de hoje", wx + fs * 1.2, ty + fs * 1.9); ["Formatar notebook", "Certificado digital", "Rede de visitantes", "Toner 2º andar"].forEach((l, i) => { const yy = ty + fs * 3.8 + i * fs * 1.6, dn = (i + Math.floor(t / 5)) % 4 === 0; x.strokeStyle = dn ? "#60cdff" : "rgba(255,255,255,.5)"; x.lineWidth = 1.5; x.beginPath(); x.arc(wx + fs * 1.7, yy - fs * .3, fs * .5, 0, 7); x.stroke(); if (dn) { x.fillStyle = "#60cdff"; x.fill(); } x.fillStyle = dn ? "rgba(255,255,255,.5)" : "#fff"; x.font = `400 ${fs * .92}px ${SEG}`; x.fillText(l, wx + fs * 2.8, yy); }); }
        /* barra de tarefas central */
        x.save(); x.fillStyle = "rgba(28,30,40,.78)"; x.fillRect(0, H0, w, tb); x.fillStyle = "rgba(255,255,255,.08)"; x.fillRect(0, H0, w, 1); x.restore();
        const isz = fs * 2.3, gap = fs * .7, apps = port ? 5 : 7, tw = apps * (isz + gap) + (port ? 0 : fs * 11), tx = (w - tw) / 2, ty2 = H0 + (tb - isz) / 2, actI = Math.floor(t / 4) % apps;
        let px = tx; for (let i = 0; i < apps; i++) { if (i === 1 && !port) { rr(x, px, ty2 + isz * .12, fs * 10.5, isz * .76, isz * .38); x.fillStyle = "rgba(255,255,255,.08)"; x.fill(); x.strokeStyle = "rgba(255,255,255,.12)"; x.stroke(); x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 1.6; x.beginPath(); x.arc(px + fs * 1.2, ty2 + isz / 2, fs * .42, 0, 7); x.moveTo(px + fs * 1.5, ty2 + isz / 2 + fs * .3); x.lineTo(px + fs * 1.85, ty2 + isz / 2 + fs * .65); x.stroke(); x.fillStyle = "rgba(255,255,255,.55)"; x.font = `400 ${fs * .9}px ${SEG}`; x.textBaseline = "middle"; x.fillText("Pesquisar", px + fs * 2.3, ty2 + isz / 2); px += fs * 11; }
          if (i === actI) { rr(x, px, ty2, isz, isz, fs * .4); x.fillStyle = "rgba(255,255,255,.08)"; x.fill(); }
          const c2 = px + isz / 2, cy2 = ty2 + isz / 2, q = isz * .3;
          if (i === 0) orbit(x, c2, cy2, q * 1.1, "#60cdff", "#ffffff");
          else if (i === 1) { x.fillStyle = "#f5c542"; rr(x, c2 - q, cy2 - q * .6, q * 2, q * 1.5, q * .2); x.fill(); x.fillStyle = "#ffd86b"; rr(x, c2 - q, cy2 - q * .85, q * .9, q * .4, q * .15); x.fill(); }
          else if (i === 2) { const g2 = x.createLinearGradient(c2 - q, cy2 - q, c2 + q, cy2 + q); g2.addColorStop(0, "#36c3ff"); g2.addColorStop(1, "#1a7ae8"); x.fillStyle = g2; x.beginPath(); x.arc(c2, cy2, q, 0, 7); x.fill(); x.strokeStyle = "rgba(255,255,255,.8)"; x.lineWidth = 1.4; x.beginPath(); x.ellipse(c2, cy2, q * .45, q, 0, 0, 7); x.moveTo(c2 - q, cy2); x.lineTo(c2 + q, cy2); x.stroke(); }
          else if (i === 3) { rr(x, c2 - q, cy2 - q * .8, q * 2, q * 1.6, q * .25); x.fillStyle = "#1e1e1e"; x.fill(); x.strokeStyle = "rgba(255,255,255,.3)"; x.stroke(); x.fillStyle = "#cfcfcf"; x.font = `700 ${q * .8}px Consolas, monospace`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(">_", c2, cy2); x.textAlign = "left"; }
          else if (i === 4) { rr(x, c2 - q * .8, cy2 - q, q * 1.6, q * 2, q * .2); x.fillStyle = "#7d6bff"; x.fill(); x.fillStyle = "rgba(255,255,255,.85)"; for (let k = 0; k < 3; k++) x.fillRect(c2 - q * .45, cy2 - q * .45 + k * q * .42, q * .9, q * .12); }
          else if (i === 5) { rr(x, c2 - q, cy2 - q * .7, q * 2, q * 1.6, q * .25); x.fillStyle = "#e9eef7"; x.fill(); x.fillStyle = "#e84a4a"; x.fillRect(c2 - q, cy2 - q * .7, q * 2, q * .45); x.fillStyle = "#444"; x.font = `700 ${q * .8}px ${SEG}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(new Date().getDate()), c2, cy2 + q * .3); x.textAlign = "left"; }
          else { x.fillStyle = "#cfd6e4"; x.beginPath(); x.arc(c2, cy2, q * .9, 0, 7); x.fill(); x.fillStyle = "#4b5568"; x.beginPath(); x.arc(c2, cy2, q * .38, 0, 7); x.fill(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * .2; x.fillStyle = "#cfd6e4"; x.fillRect(c2 + Math.cos(a) * q * .95 - q * .15, cy2 + Math.sin(a) * q * .95 - q * .15, q * .3, q * .3); } }
          if (i < 4) { x.fillStyle = i === actI ? "#60cdff" : "rgba(255,255,255,.45)"; const lw = i === actI ? isz * .35 : isz * .12; rr(x, c2 - lw / 2, ty2 + isz + fs * .15, lw, fs * .2, fs * .1); x.fill(); }
          px += isz + gap; }
        x.fillStyle = "#fff"; x.font = `400 ${fs * .88}px ${SEG}`; x.textAlign = "right"; x.textBaseline = "middle"; x.fillText(hm(), w - fs * 1, H0 + tb * .36); x.fillText(dm(), w - fs * 1, H0 + tb * .7); x.textAlign = "left";
        if (!port) { x.strokeStyle = "rgba(255,255,255,.85)"; x.lineWidth = 1.4; const wx2 = w - fs * 9.5, wy2 = H0 + tb / 2; for (let k = 1; k <= 3; k++) { x.beginPath(); x.arc(wx2, wy2 + fs * .5, fs * .32 * k, -2.4, -.75); x.stroke(); } x.strokeRect(wx2 + fs * 1.3, wy2 - fs * .3, fs * 1.2, fs * .6); x.fillStyle = "rgba(255,255,255,.85)"; x.fillRect(wx2 + fs * 1.4, wy2 - fs * .2, fs * .8, fs * .4); }
        /* notificação */
        const cyc = 10, p = t % cyc, k = Math.floor(t / cyc) % TOAST.length; if (p > 1.5 && p < 8) { const e = Math.min(1, (p - 1.5) * 2.5), e2 = Math.min(1, (8 - p) * 2.5), sl = (1 - e * e2) * fs * 3, nw = Math.min(w - fs * 2, fs * 24), nh = fs * 6.2, nx = w - nw - fs * .9 + (port ? 0 : sl), ny = H0 - nh - fs * .9 + (port ? sl : 0);
          x.globalAlpha = e * e2; glass(nx, ny, nw, nh, fs * .6, .88); const [ap, tl, bd] = TOAST[k]; orbit(x, nx + fs * 1.3, ny + fs * 1.3, fs * .42, "#60cdff", "#fff"); x.fillStyle = "rgba(255,255,255,.7)"; x.font = `400 ${fs * .82}px ${SEG}`; x.textBaseline = "middle"; x.fillText(ap, nx + fs * 2.2, ny + fs * 1.3); x.fillText("agora", nx + nw - fs * 3.6, ny + fs * 1.3);
          x.fillStyle = "#fff"; x.font = `600 ${fs}px ${SEG}`; x.fillText(tl, nx + fs * 1.1, ny + fs * 3); x.fillStyle = "rgba(255,255,255,.78)"; x.font = `400 ${fs * .92}px ${SEG}`; let m = bd; while (m.length > 4 && x.measureText(m).width > nw - fs * 2.2) m = m.slice(0, -2); x.fillText(m === bd ? m : m + "…", nx + fs * 1.1, ny + fs * 4.6); x.globalAlpha = 1; } } };
    return { classico, luna, fluent };
  })());
  /* temas hacker (Invadido, Varredura, Decifrando) e Teclado Mecânico */
  Object.assign(CVS, (() => {
    const R = (a, b) => a + Math.random() * (b - a), PICK = a => a[(Math.random() * a.length) | 0], mono = '"JetBrains Mono", "Fira Code", Consolas, "DejaVu Sans Mono", monospace', sans = '"Space Grotesk", "Segoe UI", system-ui, sans-serif';
    const HEX = "0123456789ABCDEF", rhex = n => Array.from({ length: n }, () => HEX[(Math.random() * 16) | 0]).join(""), ip = () => `10.0.${(Math.random() * 8) | 0}.${2 + ((Math.random() * 250) | 0)}`;
    /* ---------- Invadido: tela tomada, com falhas de imagem e alerta vermelho ---------- */
    const invadido = { warm: 1, init: s => { s.W = 0; s.log = []; s.next = 0; },
      build: (w, h, s) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), U = Math.min(w, h) / 100, fs = Math.max(10, U * 1.5);
        x.fillStyle = "#070103"; x.fillRect(0, 0, w, h); x.strokeStyle = "rgba(255,40,60,.06)"; x.lineWidth = 1; for (let gx = 0; gx < w; gx += U * 4) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); } for (let gy = 0; gy < h; gy += U * 4) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
        for (let k = 0; k < 7; k++) { const ww = R(w * .18, w * .38), hh = R(h * .14, h * .3), px = R(0, w - ww), py = R(0, h - hh); x.fillStyle = "rgba(20,6,10,.92)"; x.fillRect(px, py, ww, hh); x.strokeStyle = "rgba(255,60,80,.35)"; x.strokeRect(px + .5, py + .5, ww, hh); x.fillStyle = "rgba(255,60,80,.2)"; x.fillRect(px, py, ww, fs * 1.6); x.fillStyle = "#ff5c6c"; x.font = `600 ${fs * .85}px ${mono}`; x.textBaseline = "middle"; x.fillText(PICK(["/var/log/auth.log", "conexoes_ativas", "firewall.cfg", "processos", "rede: eth0", "memoria.dump", "chaves_ssh"]), px + fs * .6, py + fs * .8);
          x.font = `400 ${fs * .78}px ${mono}`; for (let y = py + fs * 2.6; y < py + hh - fs * .5; y += fs * 1.25) { x.fillStyle = Math.random() < .15 ? "rgba(255,90,100,.85)" : "rgba(200,150,160,.45)"; x.fillText(PICK([`${ip()}:${PICK([22, 80, 443, 3389, 445])} ESTABELECIDA`, `0x${rhex(8)}  ${rhex(2)} ${rhex(2)} ${rhex(2)} ${rhex(2)} ${rhex(2)} ${rhex(2)}`, `pid ${1000 + ((Math.random() * 8000) | 0)}  ${PICK(["svc_update", "kworker", "orbita-sync", "netcat?", "shell"])}`, `[NEGADO] tentativa de login de ${ip()}`, `checksum inválido: ${rhex(16)}`]).slice(0, Math.floor(ww / (fs * .48))), px + fs * .6, y); } }
        s.bg = c; s.U = U; s.fs = fs; },
      draw: (x, w, h, t, s) => { if (s.W !== w * 1e5 + h) { s.W = w * 1e5 + h; invadido.build(w, h, s); } const U = s.U, fs = s.fs; x.drawImage(s.bg, 0, 0);
        const port = h > w * 1.1, bw = port ? w * .88 : Math.min(w * .5, U * 90), bh = fs * 15, bx = (w - bw) / 2, by = port ? h * .52 : h * .5 - bh / 2, blink = Math.floor(t * 2.2) % 2;
        x.fillStyle = "rgba(10,0,2,.94)"; x.fillRect(bx, by, bw, bh); x.strokeStyle = blink ? "#ff2a3c" : "#8a0f1a"; x.lineWidth = U * .4; x.strokeRect(bx, by, bw, bh);
        x.save(); x.beginPath(); x.rect(bx, by, bw, fs * 2.4); x.clip(); x.fillStyle = "#ff2a3c"; x.fillRect(bx, by, bw, fs * 2.4); x.fillStyle = "rgba(0,0,0,.35)"; for (let k = -20; k < 60; k++) { const o = bx + k * fs * 1.6 + (t * fs * 3) % (fs * 3.2); x.beginPath(); x.moveTo(o, by); x.lineTo(o + fs * .8, by); x.lineTo(o + fs * .8 - fs * 2.4, by + fs * 2.4); x.lineTo(o - fs * 2.4, by + fs * 2.4); x.fill(); } x.restore();
        x.fillStyle = "#fff"; x.font = `800 ${fs * 1.25}px ${sans}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("⚠  ACESSO NÃO AUTORIZADO  ⚠", bx + bw / 2, by + fs * 1.25);
        x.fillStyle = "#ff8a94"; x.font = `600 ${fs * 1.02}px ${mono}`; const lines = ["Firewall desativado · 3 portas abertas", `Origem rastreada: ${["185", "203", "91"][Math.floor(t / 4) % 3]}.${Math.floor(t * 7) % 255}.${Math.floor(t * 3) % 255}.${Math.floor(t * 11) % 255}`, "Isolando a rede da Órbita…"]; lines.forEach((l, i) => x.fillText(l, bx + bw / 2, by + fs * (4.2 + i * 1.7)));
        const cd = 60 - Math.floor(t % 60); x.font = `800 ${fs * 2.6}px ${mono}`; x.fillStyle = blink ? "#ff2a3c" : "#ff6b78"; x.fillText(`00:${String(cd).padStart(2, "0")}`, bx + bw / 2, by + fs * 10.2);
        const p = (t % 60) / 60; x.fillStyle = "rgba(255,42,60,.18)"; x.fillRect(bx + fs, by + bh - fs * 2.2, bw - fs * 2, fs * .9); x.fillStyle = "#ff2a3c"; x.fillRect(bx + fs, by + bh - fs * 2.2, (bw - fs * 2) * p, fs * .9); x.textAlign = "left";
        if (t > s.next) { s.next = t + R(.15, .5); s.log.push(PICK([`[!] ${ip()} → porta ${PICK([22, 445, 3389])}`, `[!] hash alterado: ${rhex(12)}`, "[!] serviço de backup parado", `[!] usuário root logado de ${ip()}`, "[!] tabela de rotas modificada", "[!] tentativa de escalonamento de privilégio"])); if (s.log.length > 14) s.log.shift(); }
        x.font = `600 ${fs * .9}px ${mono}`; const lx = port ? fs : fs * 1.2, ly = port ? h * .2 : h * .55; s.log.forEach((l, i) => { x.fillStyle = `rgba(255,${80 + i * 8},${90 + i * 8},${.25 + i / 18})`; x.fillText(l, lx, ly + i * fs * 1.3); });
        const g = Math.random(); const n = g < .07 ? 14 : g < .25 ? 4 : 1; for (let k = 0; k < n; k++) { const yy = R(0, h), hh = R(2, n > 4 ? U * 6 : U * 2), dx = R(-U * 6, U * 6) * (n > 4 ? 2 : 1); x.drawImage(x.canvas, 0, yy, w, hh, dx, yy, w, hh); }
        if (g < .1) { x.globalCompositeOperation = "lighter"; x.globalAlpha = .35; x.drawImage(x.canvas, U * .6, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = "rgba(0,255,255,.08)"; x.fillRect(0, R(0, h), w, R(U, U * 8)); }
        if (Math.random() < .3) for (let k = 0; k < 6; k++) { x.fillStyle = PICK(["#ff2a3c", "#00f0ff", "#ffffff", "#000"]); x.globalAlpha = R(.2, .7); x.fillRect(R(0, w), R(0, h), R(U, U * 12), R(2, U * 1.5)); } x.globalAlpha = 1;
        const v = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.max(w, h) * .75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(60,0,8,${.55 + .15 * blink})`); x.fillStyle = v; x.fillRect(0, 0, w, h); } };
    /* ---------- Varredura: radar de rede com alvos e saída de varredura de portas ---------- */
    const SVC = [[22, "ssh"], [80, "http"], [443, "https"], [3306, "mysql"], [5432, "postgresql"], [8080, "http-proxy"], [445, "microsoft-ds"], [3389, "rdp"], [53, "domain"], [6379, "redis"]];
    /* ---------- Decifrando: hashes rolando e frases sendo quebradas letra por letra ---------- */
    const SETS = [["ALVO: SRV-ORBITA-01", "HASH: 5F4DCC3B5AA765D6", "SENHA: ••••••••"], ["DESCRIPTOGRAFANDO…", "CHAVE AES-256 OK", "ACESSO CONCEDIDO"], ["QUEBRANDO FIREWALL", "CAMADA 3 DE 3", "TÚNEL ESTABELECIDO"], ["BYPASS NO 2FA", "TOKEN INTERCEPTADO", "BEM-VINDO, DEVNAUT"]];
    const GL = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@*+=<>?/\\|";
    return { invadido };
  })());
  const POST = (bloom, crt, light) => "uniform sampler2D S3;\n"
    + "void main(){ vec2 uv = gl_FragCoord.xy / R; vec2 q = uv; " + (crt ? "vec2 cc = uv - .5; q = .5 + cc * (1. + .045 * dot(cc, cc) * 4.); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) { gl_FragColor = vec4(0., 0., 0., 1.); return; } " : "")
    + "vec2 fq = vec2(q.x, 1. - q.y); vec3 c = texture2D(S3, fq).rgb; " + (crt ? "c.r = texture2D(S3, fq + vec2(.0009, 0.)).r; c.b = texture2D(S3, fq - vec2(.0009, 0.)).b; " : "")
    + "vec3 b = vec3(0.); float tot = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) / 4.; vec2 o = vec2(cos(a), sin(a)) * r * vec2(R.y / R.x, 1.) * " + (light ? ".012" : ".03") + "; vec3 s = texture2D(S3, fq + o).rgb; b += max(s - " + (light ? ".75" : ".35") + ", 0.); tot += 1.; } b /= tot;"
    + " c += b * " + bloom.toFixed(2) + "; " + (crt ? "c *= .88 + .12 * sin(gl_FragCoord.y * 3.14159 * .5); c *= 1. - .25 * smoothstep(.35, .75, length(uv - .5)); " : "c *= 1. - " + (light ? ".08" : ".28") + " * smoothstep(.3, .9, length(uv - .5)); ")
    + "c += (h1(gl_FragCoord.xy + fract(T) * 91.) - .5) * " + (light ? ".012" : ".025") + "; gl_FragColor = vec4(c, 1.); }";
  const GL_SYNTH = "float mtn(float x){ return .02 + .13 * pow(abs(n1(x * 2.2 + 7.) * n1(x * 4.7 + 3.)), .9) * smoothstep(.04, .5, abs(x)); }\n"
    + "void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; float hz = -.12; vec3 col; float px = 1.5 / R.y;\n"
    + " if (uv.y > hz) { float k = uv.y - hz; col = mix(vec3(1., .42, .5), vec3(.36, .05, .45), smoothstep(0., .28, k)); col = mix(col, vec3(.04, .01, .12), smoothstep(.22, .62, k));\n"
    + "  vec2 sg = floor(uv * 260.); float st = step(.993, h1(sg)) * smoothstep(.08, .35, k); col += st * (.45 + .45 * sin(T * 2.5 + h1(sg + 3.) * 40.));\n"
    + "  vec2 sp = uv - vec2(0., .1); float r = length(sp); col += vec3(1., .3, .6) * exp(-r * 5.) * .45;\n"
    + "  vec3 sc = mix(vec3(1., .2, .55), vec3(1., .9, .35), smoothstep(-.2, .22, sp.y)); float sun = smoothstep(.235, .232, r); float yy = -sp.y; float cut = yy > -.01 ? step(fract(yy * 26. + T * .35), clamp((yy + .02) * 2.4, 0., .55)) : 0.; col = mix(col, sc, sun * (1. - cut));\n"
    + "  float m1 = hz + mtn(uv.x * .9 + 11.) * 1.25, m2 = hz + mtn(uv.x * 1.4 + 3.) * .8;\n"
    + "  if (uv.y < m1) { col = mix(vec3(.12, .02, .2), vec3(.05, .0, .1), smoothstep(m1, hz, uv.y)); float wl = abs(fract((uv.x * 1.4 + uv.y * 2.) * 14.) - .5); col += vec3(.9, .2, .9) * smoothstep(.05, .0, wl) * .12; col += vec3(1., .3, .9) * smoothstep(px * 2., 0., abs(uv.y - m1)) * .9; }\n"
    + "  if (uv.y < m2) { col = mix(vec3(.06, .0, .14), vec3(.02, .0, .06), smoothstep(m2, hz, uv.y)); col += vec3(.2, .95, 1.) * smoothstep(px * 2., 0., abs(uv.y - m2)); }\n"
    + "  col += vec3(1., .35, .7) * exp(-k * 40.) * .5;\n"
    + " } else { float d = hz - uv.y; float z = .35 / d; float wx = uv.x * z, wz = z + T * 2.2; float lw = z * px * 1.2;\n"
    + "  float gx = abs(fract(wx * 1.5) - .5) / 1.5, gz = abs(fract(wz * .5) - .5) / .5; float lx = smoothstep(lw * 1.6 + .002 * z, 0., gx), lz = smoothstep(z * z / .35 * px * 1.6, 0., gz);\n"
    + "  float fade = exp(-z * .045); col = vec3(.03, .0, .08) + vec3(.5, .05, .4) * exp(-d * 6.) * .5; col += mix(vec3(1., .2, .85), vec3(.2, .9, 1.), smoothstep(.0, .5, d)) * max(lx, lz) * fade * 1.1;\n"
    + "  col += vec3(1., .5, .6) * exp(-d * 30.) * .6 * smoothstep(.4, 0., abs(uv.x)); }\n"
    + " col *= .9 + .1 * sin(gl_FragCoord.y * 1.6); col *= 1. - .3 * smoothstep(.5, 1.2, length(uv)); col += (h1(gl_FragCoord.xy + fract(T) * 77.) - .5) * .03; gl_FragColor = vec4(col, 1.); }";
  const GL_ABISSAL = "float jel(vec2 p, vec2 c, float s, float t, out float glow){ vec2 q = (p - c) / s; float pul = 1. + .12 * sin(t * 2.); float bell = length(q * vec2(1., 1.5 * pul)); float b = smoothstep(.36, .3, bell) * step(-.02, q.y); float rim = smoothstep(.05, .0, abs(bell - .33)) * step(-.02, q.y); float ten = 0.; for (int i = 0; i < 6; i++) { float fi = float(i); float tx = (fi / 5. - .5) * .5 + sin(q.y * 9. + t * 2. + fi) * .04 * (-q.y); ten += smoothstep(.018, .0, abs(q.x - tx)) * step(q.y, 0.) * smoothstep(-1.1, -.0, q.y); } glow = exp(-bell * 3.5); return b * .35 + rim + ten * .5; }\n"
    + "void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; float y = gl_FragCoord.y / R.y; vec3 col = mix(vec3(.0, .01, .03), vec3(.0, .1, .17), pow(y, 1.6));\n"
    + " float ray = 0.; for (int i = 0; i < 3; i++) { float fi = float(i) + 1.; ray += pow(n1((uv.x + (1. - y) * .35) * 6. * fi + T * .12 * fi + fi * 9.), 5.) / fi; } col += vec3(.2, .6, .75) * ray * pow(y, 2.2) * .55;\n"
    + " float ca = n3(vec3(uv * 9., T * .4)); col += vec3(.3, .8, .9) * pow(ca, 6.) * smoothstep(.75, 1., y) * .6;\n"
    + " for (int L = 0; L < 4; L++) { float fl = float(L); float sc = 16. - fl * 3.2; vec2 p = uv * sc + vec2(fl * 7.3, T * (.08 + fl * .05)); vec2 id = floor(p), f = fract(p) - .5; float r = h1(id + fl * 13.); vec2 o = vec2(r - .5, h1(id * 1.7) - .5) * .7 + vec2(sin(T * .5 + r * 9.), cos(T * .4 + r * 7.)) * .08; float d = length(f - o); float sz = .03 + fl * .02; float tw = .5 + .5 * sin(T * (1. + r * 2.) + r * 30.); vec3 pc = mix(vec3(.3, 1., .95), vec3(.7, .45, 1.), step(.7, r)); col += pc * smoothstep(sz + .03, sz * .3, d) * step(.55, r) * tw * (.35 + fl * .2); col += pc * exp(-d * 18.) * step(.55, r) * tw * .12; }\n"
    + " float g1, g2; vec2 c1 = vec2(-.45 + .1 * sin(T * .07), -.1 + mod(T * .02, 1.6) - .5), c2 = vec2(.55 + .08 * cos(T * .05), .2 + .1 * sin(T * .1)); float j1 = jel(uv, c1, .22, T, g1), j2 = jel(uv, c2, .14, T + 3., g2);\n"
    + " col += vec3(.45, .55, 1.) * j1 * .7 + vec3(.5, .4, 1.) * g1 * .18 + vec3(.3, 1., .85) * j2 * .7 + vec3(.3, .9, .8) * g2 * .15;\n"
    + " col *= 1. - .45 * smoothstep(.4, 1.1, length(uv)); col += (h1(gl_FragCoord.xy + fract(T) * 61.) - .5) * .02; gl_FragColor = vec4(col, 1.); }";
  const GL_AURORA = "float rdg(float x){ return .02 + .17 * pow(n1(x * 1.6 + 8.), 1.6) + .05 * n1(x * 5. + 2.) + .015 * n1(x * 17.); }\n"
    + "vec3 sky(vec2 uv){ vec3 col = mix(vec3(.02, .05, .1), vec3(.005, .01, .03), smoothstep(-.1, .5, uv.y)); vec2 sg = floor(uv * 300.); col += step(.994, h1(sg)) * (.4 + .4 * sin(T * 2. + h1(sg) * 50.)) * smoothstep(-.1, .2, uv.y);\n"
    + " vec3 au = vec3(0.); for (int i = 0; i < 4; i++) { float fi = float(i); float base = .02 + fi * .07 + .12 * (fbm(vec3(uv.x * .8 + fi * 3.1, T * .03, fi)) - .5) * 2.; float dy = uv.y - base; float curtain = smoothstep(0., .02, dy) * exp(-max(dy, 0.) * (5. - fi * .6)); float rays = .55 + .45 * n3(vec3(uv.x * 55. + fi * 20., T * .35, fi)); vec3 c = mix(vec3(.15, 1., .55), vec3(.85, .3, 1.), smoothstep(.0, .35, dy) * .8 + fi * .08); au += c * curtain * rays * (.5 - fi * .07); }\n"
    + " col += au * .9; return col; }\n"
    + "void main(){ vec2 uv = (gl_FragCoord.xy - .5 * R) / R.y; float hz = -.22; vec3 col;\n"
    + " if (uv.y > hz) { col = sky(uv); float m = hz + rdg(uv.x + 4.) * 1.4 + .02; if (uv.y < m) { col = mix(vec3(.02, .03, .05), vec3(.07, .09, .13), smoothstep(m - .08, m, uv.y)); col += vec3(.25, .55, .4) * smoothstep(m - .012, m, uv.y) * .35; } }\n"
    + " else { vec2 r = vec2(uv.x + .004 * sin(uv.y * 120. + T * 2.), 2. * hz - uv.y); col = sky(r) * .55; float m = hz - (rdg(uv.x + 4.) * 1.4 + .02); if (uv.y > m) col = vec3(.015, .02, .035); col = mix(col, vec3(.01, .015, .03), smoothstep(hz, hz - .4, uv.y) * .6); }\n"
    + " col *= 1. - .35 * smoothstep(.5, 1.2, length(uv)); col += (h1(gl_FragCoord.xy + fract(T) * 53.) - .5) * .02; gl_FragColor = vec4(col, 1.); }";
  const SCN = { terra: { bake: [[EARTH_A, 2048, 1024], [EARTH_B, 2048, 1024]], main: EARTH }, vialactea: { bake: [[MW_A, 2048, 2048]], main: MW }, braindance: { bake: [], cvs: "braindance", main: POST(.15, 0, 1) }, boot: { bake: [], cvs: "boot", main: POST(1.0, 1, 0) }, matrix: { bake: [], cvs: "matrix", main: POST(1.3, 0, 0) }, matrixrgb: { bake: [], cvs: "matrixrgb", main: POST(1.6, 0, 0) }, commit: { bake: [], cvs: "commit", main: POST(.8, 0, 0) }, invadido: { bake: [], cvs: "invadido", main: POST(1.1, 1, 0) }, classico: { bake: [], cvs: "classico", main: POST(.08, 0, 0) }, luna: { bake: [], cvs: "luna", main: POST(.22, 0, 0) }, fluent: { bake: [], cvs: "fluent", main: POST(.55, 0, 0) }, fichariovivo: { bake: [], cvs: "fichariovivo", main: POST(.05, 0, 1) }, fichariovivoesc: { bake: [], cvs: "fichariovivoesc", main: POST(.3, 0, 0) }, fliperama: { bake: [], main: GL_SYNTH }, abissal: { bake: [], main: GL_ABISSAL }, aurora: { bake: [], main: GL_AURORA } };
  let cv = null, gl = null, raf = 0, on = "";
  const stop = () => { cancelAnimationFrame(raf); raf = 0; if (cv) { try { const x = gl && gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); } catch {} cv.remove(); cv = null; gl = null; } on = ""; };
  const prog = src => { const mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }")); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, HEAD + src)); gl.bindAttribLocation(p, 0, "a"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const start = id => {
    stop(); on = id; const S = SCN[id]; cv = document.createElement("canvas"); cv.id = "gl-bg"; cv.setAttribute("aria-hidden", "true"); document.body.prepend(cv);
    gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "default" });
    if (!gl) { cv.classList.add("nogl"); return; }
    try {
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), texs = S.bake.map(([src, w, h]) => {
        const k = Math.min(1, max / Math.max(w, h)), tw = w * k, th = h * k, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        const p = prog(k < 1 ? src.split(w.toFixed(0) + ".").join(tw.toFixed(0) + ".").split(h.toFixed(0) + ".").join(th.toFixed(0) + ".") : src); gl.useProgram(p); gl.viewport(0, 0, tw, th); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteProgram(p); return t; });
      const P = prog(S.main); gl.useProgram(P); const uR = gl.getUniformLocation(P, "R"), uT = gl.getUniformLocation(P, "T");
      let c2 = null, x2 = null, ctex = null, cst = {}; if (S.cvs) { c2 = document.createElement("canvas"); x2 = c2.getContext("2d"); ctex = gl.createTexture(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ctex); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); gl.uniform1i(gl.getUniformLocation(P, "S3"), 3); CVS[S.cvs].init(cst); }
      texs.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(gl.getUniformLocation(P, "S" + i), i); });
      const motion = fxOn(), t0 = performance.now() - 40000; let lt = 0;
      let q = 1, fq = 0, fs = 0; const lite = () => document.documentElement.dataset.perf === "lite"; const size = () => { const big = innerWidth * innerHeight > 1.6e6, sc = Math.min(devicePixelRatio || 1, 1) * (big ? .6 : .75) * (lite() ? .8 : 1) * q; cv.width = Math.max(160, Math.round(innerWidth * sc)); cv.height = Math.max(120, Math.round(innerHeight * sc)); gl.viewport(0, 0, cv.width, cv.height); };
      const draw = now => { const tt = (now - t0) / 1000; if (c2) { if (c2.width !== cv.width || c2.height !== cv.height) { c2.width = cv.width; c2.height = cv.height; cst._w = 0; } if (!cst._w) { cst._w = 1; const N = CVS[S.cvs].warm || 0, b = motion ? tt - 40 : 30; for (let k = N; k > 0; k--) CVS[S.cvs].draw(x2, c2.width, c2.height, b - k / 30, cst); } CVS[S.cvs].draw(x2, c2.width, c2.height, motion ? tt - 40 : 30, cst); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ctex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c2); } gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, tt); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      size(); cv._size = () => { size(); draw(performance.now()); };
      const loop = now => { if (!cv) return; raf = requestAnimationFrame(loop); const tg = lite() ? 42 : 33; if (document.hidden || now - lt < tg) return; const gap = lt ? now - lt : tg; lt = now; const a = performance.now(); draw(now); fs += Math.max(performance.now() - a, gap - tg); if (++fq === 45) { if (fs / 45 > 16 && q > .5) { q *= .8; size(); } fq = 0; fs = 0; } };
      if (motion) raf = requestAnimationFrame(loop); else draw(performance.now());
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); const k = on; stop(); setTimeout(() => { if (document.documentElement.getAttribute("data-skin") === k) start(k); }, 500); });
    } catch (e) { console.warn("fundo WebGL", e); cv.classList.add("nogl"); }
  };
  const sync = () => { const sk = document.documentElement.getAttribute("data-skin"); if (!SCN[sk]) return stop(); const key = sk + (fxOn() ? 1 : 0); if (key !== on || !cv) { start(sk); on = key; } };
  new MutationObserver(() => setTimeout(sync, 0)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-skin", "data-calm"] });
  let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { if (cv && cv._size) cv._size(); }, 150); });
  sync();
})();
window.addEventListener("resize", () => { if (ui.view === "orbita" || ui.view === "relatorios") renderView(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { pull(); checkDue(); } });
setInterval(() => { $$("[data-timer]").forEach(el => { const t = task(el.dataset.timer); if (t) el.textContent = fmtClock(spent(t)); }); }, 1000);
setInterval(() => checkDue(), 60000);
iniciarSalvamento();

/* ===== Reordenar os campos "Dados do chamado" arrastando para cima/baixo (mouse e toque) ===== */
(function () {
  let d = null;
  document.addEventListener("pointerdown", e => {
    const g = e.target.closest && e.target.closest(".info-row .grip, .chk-row .grip"); if (!g) return;
    const row = g.closest(".info-row, .chk-wrap") || g.closest(".chk-row"), list = row.parentElement; e.preventDefault();
    d = { row, list, id: e.pointerId, y0: e.clientY, grip: g }; row.classList.add("dragging");
    try { g.setPointerCapture(e.pointerId); } catch {}
  });
  document.addEventListener("pointermove", e => {
    if (!d || e.pointerId !== d.id) return;
    const { row, list } = d; row.style.transform = `translateY(${e.clientY - d.y0}px) scale(1.02)`;
    const others = [...list.children].filter(x => x !== row);
    for (const o of others) {
      const r = o.getBoundingClientRect(), mid = r.top + r.height / 2, me = row.getBoundingClientRect(), my = me.top + me.height / 2;
      const below = o.compareDocumentPosition(row) & Node.DOCUMENT_POSITION_FOLLOWING;   // o vem antes de row
      if (below && my < mid) { const h0 = row.getBoundingClientRect().top; list.insertBefore(row, o); d.y0 += row.getBoundingClientRect().top - h0; row.style.transform = `translateY(${e.clientY - d.y0}px) scale(1.02)`; break; }
      if (!below && my > mid) { const h0 = row.getBoundingClientRect().top; list.insertBefore(row, o.nextSibling); d.y0 += row.getBoundingClientRect().top - h0; row.style.transform = `translateY(${e.clientY - d.y0}px) scale(1.02)`; break; }
    }
    const lr = list.getBoundingClientRect(); const sc = list.closest(".d-body"); if (sc) { const b = sc.getBoundingClientRect(); if (e.clientY > b.bottom - 40) sc.scrollTop += 8; else if (e.clientY < b.top + 40) sc.scrollTop -= 8; }
  });
  const end = e => {
    if (!d || (e && e.pointerId !== d.id)) return;
    const { row, list } = d; d = null; row.classList.remove("dragging"); row.style.transform = "";
    if (row.classList.contains("chk-wrap")) { const t = cur(), by = Object.fromEntries(t.check.map(c => [c.id, c])); t.check = [...list.children].map(x => by[x.dataset.ck]).filter(Boolean); }
    else { const m = modelOf(cur()), by = Object.fromEntries(m.fields.map(f => [f.id, f])), nv = [...list.children].map(x => by[x.dataset.k]).filter(Boolean), shown = new Set(nv.map(f => f.id)); let k = 0; m.fields = m.fields.map(f => shown.has(f.id) ? nv[k++] : f); } save(); render(); renderDrawer();
  };
  document.addEventListener("mousedown", e => { if (e.target.closest && e.target.closest(".info-row .grip, .chk-row .grip")) e.preventDefault(); });
  document.addEventListener("selectstart", e => { if (d) e.preventDefault(); });
  document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
})();

/* ===== Ciclar entre quadros: roda do mouse (desktop) e deslizar o dedo (celular) sobre o seletor ===== */
(() => {
  const zone = document.querySelector(".top .brand"); if (!zone) return;
  const cycle = dir => { const L = state.boards; if (L.length < 2) return; const i = L.findIndex(b => b.id === board().id), nx = L[(i + dir + L.length) % L.length];
    ui.armed = null; transit(dir > 0 ? "turn" : "turn", () => { setBoard(nx.id); render(); }); haptic && haptic(); };
  let lock = 0, acc = 0;
  zone.addEventListener("wheel", e => {
    if (state.boards.length < 2 || $("#board-menu").open || document.activeElement === $("#board-name") || e.ctrlKey) return;
    e.preventDefault(); acc += e.deltaY || e.deltaX; const now = Date.now(); if (now < lock || Math.abs(acc) < 30) return;
    cycle(acc > 0 ? 1 : -1); acc = 0; lock = now + 320;
  }, { passive: false });
  let sx = 0, sy = 0, st = 0, on = false;
  zone.addEventListener("touchstart", e => { if (e.touches.length !== 1) { on = false; return; } const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); on = true; }, { passive: true });
  zone.addEventListener("touchend", e => { if (!on) return; on = false; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (state.boards.length < 2 || $("#board-menu").open || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || Date.now() - st > 900) return;
    e.preventDefault(); cycle(dx < 0 ? 1 : -1); }, { passive: false });
})();
/* Reordenar as abas do topo: com o mouse, clique e arraste; no celular, segure o dedo ~0,35 s e arraste. */
(function () { const bar = $("#tabs"); if (!bar) return;
  let st = null, blockClick = false;
  const reset = () => { if (!st) return; clearTimeout(st.timer); if (st.a) st.a.classList.remove("tab-drag"); bar.classList.remove("tabs-sorting"); st = null; setTimeout(() => { window.__tabDrag = false; }, 0); };
  const begin = () => { st.on = true; window.__tabDrag = true; st.a.classList.add("tab-drag"); bar.classList.add("tabs-sorting"); haptic && haptic(12); try { st.a.setPointerCapture(st.id); } catch {} };
  bar.addEventListener("pointerdown", e => { const a = e.target.closest("a[data-k]"); if (!a || e.button !== 0) return;
    st = { a, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, touch: e.pointerType !== "mouse" };
    if (st.touch) st.timer = setTimeout(() => { if (st && !st.on) begin(); }, 350); });
  bar.addEventListener("pointermove", e => { if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y, d = Math.hypot(dx, dy);
    if (!st.on) { if (st.touch) { if (d > 10) { clearTimeout(st.timer); st = null; } return; } if (d < 6) return; begin(); }
    e.preventDefault();
    const over = document.elementFromPoint(e.clientX, e.clientY), b = over && over.closest && over.closest("#tabs a[data-k]");
    if (!b || b === st.a) return; const r = b.getBoundingClientRect(), horiz = bar.scrollWidth > bar.clientWidth || r.width > r.height * .8;
    const after = horiz ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2;
    bar.insertBefore(st.a, after ? b.nextSibling : b); });
  const finish = e => { if (!st) return; if (st.on) { blockClick = true; setTimeout(() => { blockClick = false; }, 60);
      const order = [...bar.querySelectorAll("a[data-k]")].map(a => a.dataset.k); state.settings.tabOrder = order; save(); tabOrderApply(); toast("Ordem das abas salva"); }
    reset(); };
  bar.addEventListener("pointerup", finish); bar.addEventListener("pointercancel", reset);
  bar.addEventListener("click", e => { if (blockClick) { e.preventDefault(); e.stopPropagation(); } }, true);
  bar.addEventListener("contextmenu", e => { if (st) e.preventDefault(); });
  bar.addEventListener("touchmove", e => { if (st && st.on) e.preventDefault(); }, { passive: false });
})();
