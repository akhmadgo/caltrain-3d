// Caltrain's 7-car Stadler KISS electric set, in metres. Every window, door, stripe and roof step was measured from a
// line-scan side view of set 321-322 (Daniel Lu, Wikimedia Commons), scaled to Stadler's published length, width and height.
// No photo is used: the shape is computed and the livery is painted here.
// Car origin: rail height, middle of the car, +z towards its front. "s" is the distance back from the car's front end.
(function () {
  const T = THREE, U = 100.9, V = 98.2, RAIL = 527; // scan units per metre along and up, and the scan row of the rail top
  const Y = v => (RAIL - v) / V, small = Math.min(screen.width, screen.height) < 700, GAP = .84;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, f) => a + (b - a) * f, ease = f => { f = clamp(f, 0, 1); return f * f * (3 - 2 * f); };
  const table = t => v => { if (v <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (v <= t[i][0]) return mix(t[i - 1][1], t[i][1], (v - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
  const range = (n, f) => Array.from({ length: n }, (_, i) => f(i));

  // ---- the three kinds of car, in scan units from the car's front end
  const five = a => range(5, i => a + 168 * i), KIND = {
    cab: { L: 2682, band: [846, 2070], tiny: [898, 1951], up: five(1065), low: five(1064), door: [857, 1910], hatch: [531, 2237], vent: [793, 2093], call: [768, 2137], logo: [794, 2602], end: [], bogie: [515, 2390] },
    std: { L: 2440, band: [600, 1840], tiny: [652, 1710], up: five(820), low: five(820), door: [612, 1668], hatch: [285, 1995], vent: [548, 1850], call: [523, 1894], logo: [124], end: [], blank: 2188, bogie: [287, 2153] },
    bike: { L: 2541, band: [567, 1974], tiny: [620, 1842], up: range(6, i => 786 + 168 * i), low: range(6, i => 786 + 168 * i), door: [579, 1801], hatch: [252, 2128], vent: [514, 1984], call: [489, 2028], logo: [515], end: [82, 2367], bike: true, bogie: [281, 2260] } };
  for (const k in KIND) { KIND[k].name = k; KIND[k].len = KIND[k].L / U; }
  const CAB = KIND.cab, JOIN = 3.32, CABTOP = 4.755, HIGH = 4.78, LOW = 4.51;

  // ---- shape
  const profile = table([[.17, 1.22], [.3, 1.3], [.6, 1.42], [.95, 1.485], [1.3, 1.5], [3.18, 1.5], [3.6, 1.478], [4.15, 1.42], [4.38, 1.36], [4.56, 1.255], [4.69, 1.11], [4.78, .94]]);
  const half = (y, top) => profile(y > 4.15 ? 4.15 + (y - 4.15) * .63 / (top - 4.15) : y); // half width at a height, for a roof of that height
  const topAt = (k, s) => { const e = k.len - s; if (k === CAB && s < 10) return s < JOIN ? CABTOP : s < 3.66 ? mix(CABTOP, LOW, (s - JOIN) / .34) : mix(LOW, HIGH, ease((s - 6.05) / .62)); return mix(LOW, HIGH, ease((Math.min(k === CAB ? 99 : s, e) - 3.55) / .78)); };
  const arch = (s, a, b) => Math.min(ease((s - a) / .4), ease((b - s) / .4)); // 1 inside a wheel opening
  const bottomAt = (k, s) => { const [a, b] = k.bogie.map(v => v / U); const f = Math.max(arch(s, k === CAB ? 2.55 : -1, a + 2.15), arch(s, b - 2.15, 99)); return mix(k === CAB && s < 4 ? .6 : .3, .8, f); };
  const front = table([[.6, .34], [.66, .16], [.76, .05], [.92, 0], [1.4, 0], [1.46, .055], [1.85, .07], [2.1, .1], [2.31, .16], [2.55, .25], [2.77, .36], [2.98, .475], [3.18, .6], [3.43, .82], [3.71, 1.12], [4.04, 1.5], [4.22, 1.72], [4.37, 1.93], [4.5, 2.14], [4.6, 2.35], [4.68, 2.56], [4.73, 2.75], [4.755, 2.94]]);
  const frontAt = y => (front(y - .035) + front(y) * 2 + front(y + .035)) / 4, ROUND = 4.5;
  const cornerAt = y => Math.min(JOIN, frontAt(y) + 1.3), wide = y => half(y, CABTOP);
  const noseS = (x, y) => { const c = frontAt(y), q = Math.min(1, Math.abs(x) / wide(y)); return c + (cornerAt(y) - c) * (1 - Math.sqrt(1 - Math.pow(q, ROUND))); };
  const noseX = (s, y) => { const c = frontAt(y), e = cornerAt(y); return s >= e ? wide(y) : wide(y) * Math.pow(Math.max(0, 1 - ((e - s) / (e - c)) ** 2), 1 / ROUND); };
  const field = (x, y, s) => { const c = frontAt(y), e = cornerAt(y); return (s < e ? ((e - s) / (e - c)) ** 2 : 0) + Math.pow(Math.abs(x) / wide(y), ROUND); };
  const noseN = (x, y, s) => { const h = .012, n = new T.Vector3(field(x + h, y, s) - field(x - h, y, s), field(x, y + h, s) - field(x, y - h, s), field(x, y, s - h) - field(x, y, s + h)); return n.lengthSq() < 1e-12 ? n.set(0, 0, 1) : n.normalize(); };
  const sideX = (k, s, y) => k === CAB && s < JOIN ? noseX(s, y) : half(Math.min(y, topAt(k, s)), topAt(k, s));

  function grid(rows, cols, at, flip) { // at(j, i) gives [x, y, z, u, v] and, optionally, a normal
    const P = [], N = [], W = [], I = []; let own = false;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const q = at(j, i); P.push(q[0], q[1], q[2]); W.push(q[3] || 0, q[4] || 0); if (q[5]) { own = true; N.push(q[5].x, q[5].y, q[5].z); }
      if (i && j) { const d = j * (cols + 1) + i, w = cols + 1; flip ? I.push(d - w - 1, d - 1, d - w, d - w, d - 1, d) : I.push(d - w - 1, d - w, d - 1, d - w, d, d - 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); g.setIndex(I);
    if (own) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g;
  }
  function join(list) { // several geometries with the same attributes into one
    const g = new T.BufferGeometry(), I = []; let base = 0; const A = { position: [], normal: [], uv: [] };
    for (const q of list) { for (const k in A) for (const v of q.attributes[k].array) A[k].push(v); for (const v of q.index.array) I.push(v + base); base += q.attributes.position.count; }
    for (const k in A) g.setAttribute(k, new T.Float32BufferAttribute(A[k], k === 'uv' ? 2 : 3)); g.setIndex(I); return g;
  }
  // Paint is projected straight onto the side, exactly like the side view it was measured from
  const VT = 40, VB = 510, vOf = y => 1 - (RAIL - y * V - VT) / (VB - VT);
  function uvSide(k, s, y, sg) { const u = sg > 0 ? s / k.len : 1 - s / k.len, v = vOf(y); return k === CAB ? [u, sg > 0 ? .5 + v / 2 : v / 2] : [u, v]; }
  function shell(k) {
    const S = new Set([k === CAB ? JOIN : 0, k.len]), put = (a, b, n) => { for (let i = 0; i <= n; i++) S.add(mix(a, b, i / n)); };
    const [a, b] = k.bogie.map(v => v / U); put(a + 1.75, a + 2.15, 5); put(b - 2.15, b - 1.75, 5); put(k.len - 4.33, k.len - 3.55, 5); if (k === CAB) { put(JOIN, 3.66, 2); put(6.05, 6.67, 5); } else put(3.55, 4.33, 5); put(8, k.len - 8, 3);
    const s = [...S].sort((p, q) => p - q).filter((v, i, l) => !i || v - l[i - 1] > 1e-3), ys = [0, .3, .45, .6, .78, .95, 1.12, 1.3, 2.2, 3.18, 3.4, 3.6, 3.9, 4.15, 4.27, 4.38, 4.47, 4.56, 4.63, 4.69, 4.74, 4.78], out = [];
    for (const sg of [1, -1]) out.push(grid(s.length - 1, ys.length - 1, (j, i) => { const t = topAt(k, s[j]); let y = ys[i]; if (y > 4.15) y = 4.15 + (y - 4.15) * (t - 4.15) / .63; y = Math.max(y, bottomAt(k, s[j])); return [sg * half(y, t), y, k.len / 2 - s[j], ...uvSide(k, s[j], y, sg)]; }, sg > 0));
    if (k === CAB) for (const sg of [1, -1]) out.push(grid(44, 16, (j, i) => { const y = level(j / 44), a = noseS(.9 * wide(y), y), q = i / 16, d = q < .7 ? mix(a, cornerAt(y), 1 - (1 - q / .7) ** 1.6) : mix(cornerAt(y), JOIN, (q - .7) / .3), x = i ? noseX(d, y) : .9 * wide(y); return [sg * x, y, k.len / 2 - d, ...uvSide(k, d, y, sg), noseN(sg * x, y, d)]; }, sg < 0));
    return join(out);
  }
  const level = f => mix(.6, CABTOP, f < .12 ? f * .7 : f > .8 ? 1 - (1 - f) * (1 - (1 - (1 - f) / .2) * .5) : mix(.084, .8, (f - .12) / .68));
  const FW = 1.5, FB = .5, FT = 4.8; // what the front painting covers
  const face = () => grid(56, 32, (j, i) => { const y = level(j / 56), x = (i / 16 - 1) * .9 * wide(y), s = noseS(x, y); return [x, y, CAB.len / 2 - s, x / FW / 2 + .5, (y - FB) / (FT - FB), noseN(x, y, s)]; }, false);
  function roof(k) { // the grey deck between the red edges
    const S = []; for (let s = k === CAB ? JOIN : 0; s < k.len; s += .195) S.push(s); S.push(k.len); const h = .94;
    const list = [grid(S.length - 1, 6, (j, i) => { const x = (i / 3 - 1) * h; return [x, topAt(k, S[j]) + .035 * (1 - (x / h) ** 2), k.len / 2 - S[j]]; }, false)];
    if (k === CAB) list.push(grid(4, 24, (j, i) => { const x = (i / 12 - 1) * h * .999, a = noseS(x, CABTOP); return [x, CABTOP + .035 * (1 - (x / h) ** 2) * j / 4, k.len / 2 - mix(a, JOIN, j / 4)]; }, false));
    return join(list);
  }

  // ---- paint
  const RED = '#d01f2a', WHITE = '#e6e9ea', GREY = '#56626a', INK = '#0c0f12', LAMP = '#ffe6bd', STEEL = '#6d777d';
  const rm = (r, m) => `rgb(0,${Math.round(r * 255)},${Math.round(m * 255)})`, PAINT = rm(.26, 0), GLASS = rm(.05, .55), MATT = rm(.7, 0), GLOSS = rm(.09, .1);
  const FONT = (w, px) => `${w} ${px}px "Archivo Variable",Arial,Helvetica,sans-serif`;
  function logo(g, x, y, r) { // circle centre and radius; "Cal" sits outside it, "train" across it
    g.fillStyle = '#dc2b26'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.save(); g.translate(x - r * .98, y); g.transform(1, 0, -.18, 1, 0, 0); g.font = FONT(900, r * .92); g.textBaseline = 'middle';
    g.textAlign = 'right'; g.fillStyle = '#33383c'; g.fillText('Cal', r * .02, r * .04, r * 1.45); g.textAlign = 'left'; g.fillStyle = '#fff'; g.fillText('train', r * .04, r * .04, r * 1.98); g.restore();
  }
  // mode 0 is colour, 1 is what glows at night, 2 is roughness and metalness
  function side(g, k, mode, mirror) {
    const pick = (...c) => c[mode], box = (x, y, w, h, r, c) => { if (!c) return; g.fillStyle = c; g.beginPath(); r ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };
    const line = (x, y, w, h, r, c, t = 2) => { if (mode) return; g.strokeStyle = c; g.lineWidth = t; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); };
    const text = (x, y, draw) => { if (mode) return; g.save(); g.translate(x, y); if (mirror) g.scale(-1, 1); draw(); g.restore(); };
    const window_ = (x, y, w, h, lit = 1) => { // rubber seal, glass, and a hint of blinds and seats behind it
      box(x - 3, y - 3, w + 6, h + 6, 15, pick('#07090a', '#000', MATT)); g.save(); g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 12); g.clip();
      if (mode === 2) { g.fillStyle = GLASS; g.fillRect(x, y, w, h); } else {
        const c = g.createLinearGradient(0, y, 0, y + h); if (mode) { c.addColorStop(0, '#fff1d6'); c.addColorStop(.35, LAMP); c.addColorStop(1, '#8a6c45'); } else { c.addColorStop(0, '#3a464d'); c.addColorStop(.5, '#252e33'); c.addColorStop(1, '#1a2024'); }
        g.globalAlpha = lit; g.fillStyle = c; g.fillRect(x, y, w, h); g.globalAlpha = 1;
        if (w > 60) { g.fillStyle = mode ? '#a58a63' : '#161c1f'; for (const f of [.17, .5, .83]) { g.beginPath(); g.roundRect(x + w * f - w * .14, y + h * .7, w * .28, h, 6); g.fill(); } }
        if (!mode) { g.fillStyle = '#ffffff10'; g.fillRect(x, y + 3, w, h * .16); } }
      g.restore(); };
    const sticker = (x, y, w = 32) => { if (mode) return; box(x, y, w, 9, 0, '#c8222b'); box(x, y + 9, w, 9, 0, '#d9d9d6'); g.fillStyle = '#fff'; g.fillRect(x + 3, y + 2, w - 6, 1.6); g.fillRect(x + 6, y + 5, w - 12, 1.6); g.fillStyle = '#b8484c'; for (let i = 0; i < 3; i++) g.fillRect(x + 3 + i * (w - 6) / 3, y + 12, (w - 6) / 3 - 2, 4); };
    // body colours
    g.fillStyle = pick(WHITE, '#000', PAINT); g.fillRect(0, 0, k.L, 560);
    if (!mode) {
      const cab = k === CAB; box(0, 0, k.L, 136, 0, RED); const lower = () => { g.beginPath(); if (cab) { g.moveTo(692, 465); g.lineTo(700, 450); g.bezierCurveTo(732, 420, 745, 383, 800, 383); } else g.moveTo(0, 383); g.lineTo(k.L, 383); g.lineTo(k.L, 560); g.lineTo(cab ? 640 : 0, 560); };
      lower(); g.fillStyle = RED; g.fill(); g.save(); g.translate(cab ? 16 : 0, 15); lower(); g.fillStyle = GREY; g.fill(); g.restore();
      if (cab) { g.fillStyle = RED; g.beginPath(); g.moveTo(-5, 0); g.lineTo(600, 0); g.lineTo(600, 136); g.bezierCurveTo(560, 136, 540, 142, 520, 162); g.lineTo(352, 328); g.bezierCurveTo(312, 368, 285, 382, 200, 383); g.lineTo(-5, 387); g.fill(); }
      // seams in the panels, shade under the crease and road dirt low down
      g.fillStyle = '#0000000d'; g.fillRect(cab ? 470 : 0, 214, k.L, 5); g.fillStyle = '#ffffff30'; g.fillRect(cab ? 470 : 0, 219, k.L, 3); g.fillStyle = '#00000018'; g.fillRect(cab ? 500 : 0, 200, k.L, 1.2);
      const d = g.createLinearGradient(0, 400, 0, 500); d.addColorStop(0, '#2a241c00'); d.addColorStop(.5, '#2a241c1c'); d.addColorStop(1, '#1b17128c'); g.fillStyle = d; g.fillRect(0, 400, k.L, 160);
      for (let x = 230; x < k.L; x += 188) { g.fillStyle = '#0000001c'; g.fillRect(x, 56, 1.5, 24); }
    }
    // upper deck windows in one black band, lower deck windows in another
    const [b0, b1] = k.band; box(b0, 95, b1 - b0, 82, 15, pick(INK, '#000', GLOSS)); for (const x of k.tiny) window_(x, 98, 79, 75); for (const x of k.up) window_(x, 98, 128, 75);
    const l0 = k.low[0], l1 = k.low[k.low.length - 1] + 128; box(l0 - 3, 307, l1 - l0 + 6, 81, 15, pick(INK, '#000', GLOSS)); for (const x of k.low) window_(x, 310, 128, 75);
    if (!mode) { box(b0 + 5, 118, 9, 36, 4, '#1d2225'); for (const y of [125, 136, 147]) { g.fillStyle = '#7b2424'; g.beginPath(); g.arc(b0 + 9.5, y, 3, 0, 7); g.fill(); } }
    for (const i of [1, k.up.length - 1]) sticker(k.up[i] + 48, 180);
    for (const e of [-1, 1]) { const x = e < 0 ? l0 - 26 : l1 - 7; sticker(x, 402); if (!mode) { box(x + (e < 0 ? 45 : -50), 402, 37, 13, 2, '#c33a1c'); box(x + (e < 0 ? 49 : -46), 405, 29, 7, 1, '#7d2413'); } }
    // plug doors
    for (const x of k.door) {
      box(x - 2, 238, 165, 238, 9, pick('#1a1d1f', '#000', MATT)); for (const q of [x + 2, x + 83]) { box(q, 242, 76, 227, 6, pick('#dfe2e3', '#000', PAINT)); if (!mode) { const d = g.createLinearGradient(0, 390, 0, 469); d.addColorStop(0, '#00000000'); d.addColorStop(1, '#6b563033'); g.fillStyle = d; g.fillRect(q, 390, 76, 79); } }
      for (const q of [x + 16, x + 97]) window_(q, 272, 47, 116, .9); box(x + 1, 470, 159, 5, 0, pick('#0b0c0d', '#000', MATT)); box(x + 20, 468, 121, 2.5, 0, pick('#b9a24a', '#000', MATT));
      if (!mode) for (const y of [274, 292]) { g.fillStyle = '#22282b'; g.beginPath(); g.arc(x + 91, y, 4.6, 0, 7); g.fill(); g.fillStyle = y > 280 ? '#7e3030' : '#8b9396'; g.beginPath(); g.arc(x + 91, y, 2, 0, 7); g.fill(); }
      if (k.bike) for (const q of [x + 39.5, x + 120.5]) if (!mode) { g.strokeStyle = g.fillStyle = '#eef1f2'; g.lineWidth = 3; for (const e of [-12, 12]) { g.beginPath(); g.arc(q + e, 351, 8, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(q - 12, 351); g.lineTo(q - 5, 339); g.lineTo(q + 8, 339); g.lineTo(q + 12, 351); g.moveTo(q - 5, 339); g.lineTo(q + 1, 350); g.lineTo(q + 8, 339); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(q + 9, 336); g.lineTo(q + 3, 327); g.lineTo(q - 8, 332); g.lineTo(q + 1, 341); g.lineTo(q, 350); g.stroke(); g.beginPath(); g.arc(q + 9, 321, 4.5, 0, 7); g.fill(); }
    }
    // high-level door blanks, with a window each
    for (const x of k.hatch) { line(x, 170, 160, 221, 8, '#23282b', 2.4); if (!mode) { box(x + 5, 389, 150, 3.5, 0, '#b59a63'); box(x + 2, 392.5, 156, 2, 0, '#0004'); } window_(x + 36, 224, 88, 77); sticker(x + 64, 307); }
    for (const x of k.end) { window_(x + 2, 234, 88, 78); sticker(x + 30, 317); }
    if (k.blank) line(k.blank, 232, 80, 104, 14, '#9aa1a4', 2);
    // small fittings
    if (!mode) {
      for (const x of k.vent) { box(x, 324, 43, 42, 3, '#c9cdce'); line(x, 324, 43, 42, 3, '#8d9598', 1.4); for (let i = 0; i < 9; i++) box(x + 6, 329 + i * 3.7, 31, 1.7, 0, '#7f878a'); }
      for (const x of k.call) { box(x, 353, 24, 27, 5, '#dfe2e3'); line(x, 353, 24, 27, 5, '#6b7377', 1.6); for (const e of [5, 13]) box(x + e, 361, 6.5, 8, 1, '#2f7d62'); line(x + 7, 340, 10, 9, 4, '#8d9598', 1.4); }
      for (const x of k.logo) text(x, 256, () => logo(g, 0, 0, 32)); g.fillStyle = '#8a9195';
      for (const x of k.door) { g.fillRect(x - 86, 222.6, 330, 1.8); for (let i = 0; i < 8; i++) g.fillRect(x - 86 + i * 47, 221, 2, 5); } for (const x of k.hatch) { g.fillRect(x - 84, 153, 330, 1.8); line(x < k.L / 2 ? x - 102 : x + 224, 361, 38, 13, 1, '#8a9195', 1.4); }
    }
    if (k === CAB) {
      // driver's side windows, the joint between nose and body, and the maker's name
      const q = [[96, 280], [147, 212], [156, 207], [340, 207], [340, 287], [102, 287]], path = () => { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
      path(); g.fillStyle = g.strokeStyle = pick('#090b0d', '#000', GLOSS); g.lineWidth = 7; g.lineJoin = 'round'; g.fill(); g.stroke();
      if (mode !== 1) { g.fillStyle = pick('#20292e', '', GLASS); g.beginPath(); g.moveTo(107, 278); g.lineTo(155, 214); g.lineTo(200, 214); g.lineTo(182, 281); g.closePath(); g.fill(); } window_(252, 210, 86, 74, .25);
      if (!mode) { g.strokeStyle = '#1b1416'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(284, 56); g.lineTo(224, 205); g.quadraticCurveTo(192, 270, 192, 300); g.lineTo(192, 472); g.stroke(); line(246, 306, 9, 14, 2, '#7d1119', 2); line(280, 332, 14, 10, 3, '#8d151d', 2);
        g.fillStyle = '#51585c'; for (const x of [54, 114, 184]) for (const y of [396, 450]) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); } text(227, 449, () => { g.fillStyle = '#1d3f8f'; g.font = FONT(800, 10.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STADLER', 0, 0, 60); }); line(372, 134, 24, 20, 2, '#a5141d', 1.4); }
    }
  }
  function faceArt(g, mode) { // metres: x across, y up
    const pick = (...c) => c[mode], poly = (p, c, sym) => { if (!c) return; if (sym) p = p.concat(p.slice().reverse().filter(q => q[0]).map(([x, y]) => [-x, y])); g.fillStyle = g.strokeStyle = c; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); return p; };
    g.fillStyle = pick(RED, '#000', PAINT); g.fillRect(-2, 0, 4, 6); if (!mode) { g.fillStyle = WHITE; g.fillRect(-2, 0, 4, 1.43); g.fillStyle = '#0003'; g.fillRect(-2, 1.42, 4, .012);
      poly([[0, 1.64], [.44, 1.81], [1.15, 2.05], [1.165, 2.6], [1.2, 3.2], [1.225, 3.8], [1.21, 4.2], [1.16, 4.45], [1.07, 4.63], [.94, 4.8], [0, 4.8]], WHITE, true); poly([[0, 3.9], [1.02, 3.9], [.98, 4.3], [.9, 4.55], [.76, 4.8], [0, 4.8]], '#5b666c', true); }
    // windscreen: black glass with a printed border, coming to a point at the bottom
    poly([[0, 2.2], [.98, 2.5], [1.055, 2.58], [1.075, 2.95], [1.045, 3.55], [1.0, 3.98], [0, 4.0]], pick('#080a0c', '#000', GLASS), true);
    if (!mode) { g.save(); poly([[0, 2.56], [.6, 2.6], [.95, 2.68], [1.0, 2.95], [.965, 3.6], [0, 3.6]], '#1b2327', true); g.clip(); g.fillStyle = '#0c1012'; g.beginPath(); g.ellipse(0, 2.4, 1.15, .42, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff0c'; g.fillRect(-1, 3.42, 2, .02); g.restore(); }
    g.fillStyle = pick('#050607', '#000', GLASS); g.fillRect(-.86, 3.65, 1.72, .22);
    // housing for the two top lamps
    poly([[0, 3.99], [.53, 3.99], [.27, 4.47], [0, 4.47]], pick('#14191c', '#000', GLOSS), true); if (!mode) for (const e of [-1, 1]) { g.fillStyle = '#8f989c'; g.beginPath(); g.arc(e * .125, 4.29, .085, 0, 7); g.fill(); g.fillStyle = '#2a3034'; g.beginPath(); g.arc(e * .125, 4.29, .066, 0, 7); g.fill(); }
    for (const e of [-1, 1]) { // headlamp units
      const p = q => q.map(([x, y]) => [x * e, y]); poly(p([[1.155, 2.03], [.5, 1.815], [.4, 1.575], [1.11, 1.59]]), pick('#0a0b0d', '#000', GLOSS)); if (mode) continue; poly(p([[1.1, 1.965], [.55, 1.785], [.47, 1.625], [1.065, 1.64]]), '#23282c');
      for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { g.fillStyle = '#5d2428'; g.beginPath(); g.arc(e * (.53 + i * .034 + j * .008), 1.655 + j * .033, .011, 0, 7); g.fill(); }
      for (const [x, y] of [[.93, 1.73], [1.0, 1.85]]) { g.fillStyle = '#9ba3a7'; g.beginPath(); g.arc(e * x, y, .062, 0, 7); g.fill(); g.fillStyle = '#3a4246'; g.beginPath(); g.arc(e * x, y, .046, 0, 7); g.fill(); }
    }
    // opening for the coupler, and the recesses behind the two buffers
    g.fillStyle = pick('#0a0b0c', '#000', MATT); g.beginPath(); g.moveTo(-.68, .4); g.lineTo(-.62, 1.3); g.quadraticCurveTo(-.6, 1.34, -.55, 1.34); g.lineTo(.55, 1.34); g.quadraticCurveTo(.6, 1.34, .62, 1.3); g.lineTo(.68, .4); g.fill(); for (const e of [-1, 1]) { g.beginPath(); g.roundRect(e * .95 - .215, .8, .43, .54, .05); g.fill(); }
    if (!mode) { g.save(); g.translate(.13, 1.965); g.scale(1, -1); logo(g, 0, 0, .185); g.restore(); g.fillStyle = '#00000022'; g.fillRect(-.004, 1.34, .008, .09); }
  }
  function tex(w, h, draw, colour) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); if (colour) t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; }
  const glow = [], q = small ? .5 : 1;
  function painted(draw, w, h) { // the same drawing three times: colour, night glow, gloss
    const at = (mode, f) => tex(w * f, h * f, g => { g.scale(f, f); draw(g, mode); }, mode < 2), r = at(2, .5);
    const m = new T.MeshStandardMaterial({ map: at(0, 1), emissiveMap: at(1, .5), emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: r, metalnessMap: r, roughness: 1, metalness: 1, envMapIntensity: 1 }); glow.push(m); return m;
  }
  const sideM = (k, low) => { const rows = k === CAB ? 2 : 1, w = 4096 * q, h = 1024 * q, kk = low ? { ...k, low } : k; return painted((g, mode) => { for (let r = 0; r < rows; r++) { g.save(); g.beginPath(); g.rect(0, r * h, w, h); g.clip(); g.translate(r ? w : 0, r * h); g.scale((r ? -1 : 1) * w / k.L, h / (VB - VT)); g.translate(0, -VT); side(g, k === CAB ? CAB : kk, mode, !!r); g.restore(); } }, w, h * rows); };

  // ---- solid parts, merged per car, with a colour per vertex
  const M = new T.Matrix4(), E = new T.Euler(), QT = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const B = new T.BoxGeometry(1, 1, 1), C = new T.CylinderGeometry(1, 1, 1, 12), C6 = new T.CylinderGeometry(1, 1, 1, 6, 1, true);
  const WHEEL = new T.LatheGeometry([[0, -.07], [.13, -.07], [.15, -.03], [.34, -.02], [.37, -.065], [.46, -.065], [.465, .05], [.5, .055], [.5, .08], [.36, .08], [.33, .03], [0, .03]].map(p => new T.Vector2(...p)), 24);
  function solid() {
    const P = [], N = [], K = [], col = new T.Color(); const push = (g0, c) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(M); for (const v of g.attributes.position.array) P.push(v); for (const v of g.attributes.normal.array) N.push(v); col.set(c).convertSRGBToLinear(); for (let i = 0; i < g.attributes.position.count; i++) K.push(col.r, col.g, col.b); };
    const o = { box(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) { M.compose(new T.Vector3(x, y, z), QT.setFromEuler(E.set(rx, ry, rz)), new T.Vector3(w, h, d)); push(B, c); return o; },
      rod(c, a, b, r, geo = C6) { const p = new T.Vector3(...a), d = new T.Vector3(...b).sub(p), l = d.length(); M.compose(p.addScaledVector(d, .5), QT.setFromUnitVectors(up, d.normalize()), new T.Vector3(r, l, r)); push(geo, c); return o; },
      wheel(c, x, z, sg) { M.compose(new T.Vector3(x, .5, z), QT.setFromEuler(E.set(0, 0, sg * Math.PI / 2)), new T.Vector3(1, 1, 1)); push(WHEEL, c); return o; },
      done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); return g; } }; return o;
  }
  function bogie(o, z) {
    for (const e of [-1.3, 1.3]) { o.rod('#4a4744', [-.7, .46, z + e], [.7, .46, z + e], .085, C); for (const x of [-1, 1]) { o.wheel('#77726c', x * .8, z + e, -x); o.box('#2e2c2a', x * 1.06, .47, z + e, .2, .27, .34); o.rod('#8a6f35', [x * 1.13, .47, z + e], [x * 1.19, .47, z + e], .09, C); for (const d of [-.3, .3]) { for (let i = 0; i < 6; i++) o.rod(i % 2 ? '#1b1a19' : '#45423e', [x * 1.06, .52 + i * .06, z + e + d], [x * 1.06, .58 + i * .06, z + e + d], i % 2 ? .08 : .105); } } }
    for (const x of [-1, 1]) { o.box('#312f2d', x * 1.06, .62, z, .17, .2, 1.5).box('#312f2d', x * 1.06, .76, z - 1.15, .17, .16, .95, .28).box('#312f2d', x * 1.06, .76, z + 1.15, .17, .16, .95, -.28); o.rod('#1a1a1a', [x * .98, .7, z], [x * .98, .98, z], .27, C); o.rod('#5a5856', [x * 1.2, .52, z - .2], [x * 1.2, .84, z + .95], .042).rod('#8b8a88', [x * 1.2, .67, z + .35], [x * 1.2, .84, z + .95], .026); o.box('#4c4335', x * 1.17, .5, z - .55, .07, .2, .4).box('#24262a', x * 1.13, .4, z + .28, .1, .16, .55); }
    o.box('#23211f', 0, .62, z, 1.95, .26, .62).box('#1e1d1c', 0, .5, z - .72, 1.0, .42, .55).box('#1e1d1c', 0, .5, z + .72, 1.0, .42, .55);
  }
  function fittings(k, i) {
    const o = solid(), h = k.len / 2, cab = k === CAB, z = s => h - s, [a, b] = k.bogie.map(v => v / U); bogie(o, z(a)); bogie(o, z(b));
    // floor and equipment under it, closed off behind the skirts; then the gangway ends
    o.box('#121314', 0, .62, z((a + b) / 2), 2.62, .6, b - a - 4.1).box('#0e0f10', 0, 1.0, cab ? -.5 : 0, 2.75, .1, k.len - (cab ? 1.4 : .05));
    for (const e of cab ? [-1] : [1, -1]) { const w = e * h; o.box('#59646a', 0, 2.52, w - e * .02, 2.8, 3.3, .05).box('#59646a', 0, 4.28, w - e * .02, 2.44, .3, .05).box('#6d787e', 0, 4.1, w + e * .06, 2.3, .07, .12); for (const x of [-1, 1]) o.box('#6d787e', x * 1.18, 2.5, w + e * .07, .1, 3.2, .14); for (let r = 0; r < 5; r++) o.box(r % 2 ? '#1b1c1d' : '#27292a', 0, 2.2, w + e * (.05 + r * .085), r % 2 ? 1.72 : 1.84, 2.75, .085); o.box('#1a1b1c', 0, .75, w + e * .21, .3, .3, .42); for (const x of [-.55, .55]) o.rod('#111', [x, .95, w], [x * .9, .62, w + e * .42], .035); }
    // roof: the low decks at the ends carry the machinery
    const T0 = LOW + .01, grille = (s, w, l, t, c = '#4b555b') => { o.box(c, 0, T0 + t / 2, z(s), w, t, l); for (let x = -1; x <= 1; x += 2) { o.box('#23292d', x * (w / 2 + .004), T0 + t / 2, z(s), .012, t * .7, l * .9); for (let j = 0; j < 5; j++) o.box('#6f7a80', x * (w / 2 + .012), T0 + t * (.2 + j * .15), z(s), .012, t * .05, l * .9); } for (let j = 0; j < 7; j++) o.box('#333b40', 0, T0 + t + .006, z(s) + l * (j / 7 - .43), w * .86, .014, l * .07); };
    const tail = k.len; grille(cab ? 5.85 : 3.3, 1.9, .9, .26); grille(tail - 3.55, 1.9, .95, .26);
    if (k.bike) { panto(o, z(i === 5 ? tail : 0), i === 5 ? -1 : 1, i !== 5); for (const s of i === 5 ? [2.1, 1.2] : [tail - 1.9, tail - 1.1]) { o.box('#30363a', 0, T0 + .07, z(s), 1.3, .1, .75); for (const x of [-.4, 0, .4]) for (let j = 0; j < 4; j++) o.rod(j % 2 ? '#6b4a3e' : '#80594b', [x, T0 + .12 + j * .035, z(s)], [x, T0 + .15 + j * .035, z(s)], j % 2 ? .05 : .075); } }
    else { grille(tail - 1.95, 2.05, 1.4, .3, '#7d878b'); if (!cab) { o.box('#39434a', 0, T0 + .05, z(1.4), 1.2, .08, .95); o.rod('#8d9599', [0, T0 + .05, z(1.4)], [0, T0 + .2, z(1.4)], .11, C); } }
    for (const x of [-.75, .75]) o.box('#3f484d', x, HIGH + .012, 0, .05, .035, k.len - (cab ? 13 : 9.4));
    if (cab) {
      // coupler with its electrical head, buffers, plough, wipers
      o.box('#0b0c0d', 0, 1.0, z(.16), 1.2, .62, .12); const f = z(0); o.rod('#6b6f72', [0, .93, f - .3], [0, .93, f + .3], .13, C).box('#8c9295', 0, .93, f + .36, .46, .42, .22).box('#3a3e41', 0, .93, f + .475, .34, .3, .03).rod('#a9aeb0', [-.09, .94, f + .47], [-.09, .94, f + .56], .075, C).rod('#1b1d1e', [.1, .93, f + .47], [.1, .93, f + .5], .085, C).box('#999fa2', 0, 1.22, f + .3, .62, .17, .34).box('#2a2d2f', 0, 1.22, f + .474, .54, .1, .02);
      for (const x of [-.16, .16]) o.box('#d8b52a', x, 1.225, f + .487, .06, .05, .01); o.rod('#a9aeb0', [-.2, .75, f + .4], [-.27, .56, f + .56], .024).rod('#262829', [.3, 1.1, f - .1], [.42, .72, f + .12], .045).rod('#7a2b22', [.36, 1.12, f - .1], [.5, .78, f + .1], .035).rod('#262829', [-.3, 1.1, f - .1], [-.42, .72, f + .12], .045);
      for (const x of [-.95, .95]) { const s = noseS(x, 1.07); o.box('#23292d', x, 1.07, z(s) + .02, .39, .5, .2, 0, x * .1); for (let j = 0; j < 5; j++) o.box('#48545a', x, .87 + j * .1, z(s) + .13, .39, .062, .07, .25, x * .1); }
      o.box('#1c1f21', 0, .4, z(.62), 2.5, .34, .05, -.35).box('#5b3a2c', 0, .235, z(.55), 2.52, .035, .06).rod('#2a2c2e', [-.9, .55, z(.8)], [-.9, .9, z(1.1)], .05).rod('#2a2c2e', [.9, .55, z(.8)], [.9, .9, z(1.1)], .05);
      const on = (x, y, l) => [x, y, z(noseS(x, y)) + l]; for (const [d, c] of [[0, '#0d0f10'], [.05, '#1b1e20']]) o.rod(c, on(-.79 + d, 3.12, .05), on(-.42 + d, 2.58, .05), .011); o.rod('#090a0b', on(-.84, 3.3, .035), on(-.38, 2.52, .035), .014).box('#15181a', ...on(-.8, 3.14, .04), .09, .06, .05);
    }
    return o.done();
  }
  function panto(o, z0, dir, raised) { // z0 is the end of the car, dir points from it towards the outside
    const at = s => z0 - dir * s, base = LOW + .12, knee = [raised ? .06 : .3, raised ? 5.44 : 4.84], head = [2.35, raised ? 6.36 : 4.9], c = '#4d565b'; for (const s of [1.5, 2.5]) o.box('#353c40', 0, base, at(s), 1.2, .08, .1); for (const x of [-.55, .55]) { o.box('#353c40', x, base, at(2), .08, .08, 1.1); for (const s of [1.5, 2.5]) o.rod('#7b5548', [x, LOW, at(s)], [x, base, at(s)], .06); }
    o.rod(c, [0, base + .05, at(1.9)], [0, knee[1], at(knee[0])], .045).rod('#7b8488', [.12, base + .02, at(1.2)], [.05, knee[1] - .1, at(knee[0] - .08)], .016); for (const x of [-1, 1]) o.rod(c, [x * .05, knee[1], at(knee[0])], [x * .42, head[1] - .08, at(head[0])], .026);
    for (const e of [-.19, .19]) { o.box('#2a2c2d', 0, head[1], at(head[0] + e), 1.1, .035, .05); for (const x of [-1, 1]) o.rod('#8a9296', [x * .55, head[1], at(head[0] + e)], [x * .8, head[1] - .17, at(head[0] + e)], .015); } for (const x of [-.42, .42]) o.box(c, x, head[1] - .06, at(head[0]), .035, .035, .4);
  }

  // ---- lettering that differs from car to car, laid on the surface
  const WORDS = ['321', '322', '3211', '3212', '3213', '3215', '3216', '321d', '322d']; let words;
  const wordTex = () => tex(1024, 512, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; WORDS.forEach((w, i) => { g.fillStyle = w.endsWith('d') ? '#3a0a0d' : '#f3f4f4'; g.font = FONT(500, 118); g.fillText(w.replace('d', ''), 256 * (i % 4) + 128, 128 * (i >> 2) + 68, 246); }); }, true);
  function word(w, hgt, at) { const i = WORDS.indexOf(w), W = hgt * 2 / .7, H = hgt / .7; return grid(3, 8, (b, a) => { const p = at((a / 8 - .5) * W, (b / 3 - .5) * H); return [p.x, p.y, p.z, (i % 4 + a / 8) / 4, 1 - ((i >> 2) + 1 - b / 3) / 4]; }, false); }
  function lettering(k, num) {
    const list = [], on = (s, v, h, w) => { for (const sg of [1, -1]) list.push(word(w, h, (dx, dy) => { const d = s / U + sg * dx, y = Y(v) + dy; return new T.Vector3(sg * (sideX(k, d, y) + .008), y, k.len / 2 - d); })); };
    // on the +x side the front of the car is to the left, on the other side to the right
    if (k === CAB) { on(160, 310, .27, num); on(2608, 423, .24, num); list.push(word(num + 'd', .13, (dx, dy) => new T.Vector3(dx, 1.545 + dy, k.len / 2 - noseS(dx, 1.545 + dy) + .008))); } else on(k.bike ? 2467 : 2359, 423, .24, num);
    return join(list);
  }
  function lamp(x, y, r, l = .02) { const g = new T.CircleGeometry(r, 14), n = noseN(x, y, noseS(x, y)); n.lerp(new T.Vector3(0, 0, 1), .6).normalize(); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n))); g.translate(x + n.x * l, y + n.y * l, CAB.len / 2 - noseS(x, y) + n.z * l); return g; }
  function signTex(id, to) { return tex(1024, 128, g => { g.fillStyle = '#050607'; g.fillRect(0, 0, 1024, 128); g.fillStyle = '#ffb43a'; g.font = FONT(600, 88); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(id, 40, 68, 190); g.textAlign = 'center'; g.fillText(to.toUpperCase(), 630, 68, 700); g.fillStyle = '#050607'; for (let x = 0; x < 1024; x += 8) g.fillRect(x, 0, 2, 128); for (let y = 0; y < 128; y += 8) g.fillRect(0, y, 1024, 2); }, true); }

  const std = o => { const m = new T.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; };
  const parts = {}, SET = ['cab', 'std', 'bike', 'std', 'std', 'bike', 'cab'], NUM = ['321', '3211', '3212', '3213', '3215', '3216', '322'];
  // South County diesel: gallery cars and an F40-style locomotive, simpler shapes
  function merge(list) { const P = [], N = [], m = new T.Matrix4(); for (const [x, y, z, sx, sy, sz] of list) { const g = B.toNonIndexed(); m.compose(new T.Vector3(x, y, z), new T.Quaternion(), new T.Vector3(sx, sy, sz)); g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g; }
  function dieselSetup() {
    parts.gal = std({ color: 0xb9bfc3, roughness: .35, metalness: .6 }); parts.red = std({ color: 0xc8202c, roughness: .5 }); parts.win = std({ color: 0x1b2329, emissive: 0xffdca0, emissiveIntensity: 0, roughness: .2 }); glow.push(parts.win);
    parts.galBody = merge([[0, 2.75, 0, 3, 4.1, 25.4], [0, 4.85, 0, 2.4, .2, 25.2]]); parts.galWin = merge([[0, 2.2, 0, 3.03, .62, 17], [0, 3.75, 0, 3.03, .5, 19]]); parts.galRed = merge([[0, 1.35, 0, 3.02, .3, 25.42]]);
    parts.loco = merge([[0, 2.7, -1.2, 2.9, 3.5, 14.6], [0, 2.55, 6.6, 3, 3.6, 1.8], [0, 1.75, 7.8, 2.8, 2, 1.2], [0, 4.55, -3, 1.6, .3, 7]]); parts.locoRed = merge([[0, 1.75, 8.42, 2.82, .9, .04], [0, 1.15, -1.2, 2.93, .35, 14.62], [0, 1.15, 7.2, 3.02, .35, 2.5]]); parts.locoWin = merge([[0, 3.55, 7.0, 2.6, .8, 1.06], [0, 3.5, 6.6, 3.04, .7, 1.1]]);
    const o = solid(); bogie(o, 8.8); bogie(o, -8.8); parts.galFit = o.box('#1b1c1d', 0, .6, 0, 2.6, .5, 11.5).done(); const l = solid(); bogie(l, 5); bogie(l, -5.6); parts.locoFit = l.box('#1b1c1d', 0, .6, -.3, 2.6, .6, 5).done(); parts.locoLamp = merge([[-.8, 1.6, 8.46, .22, .14, .04], [.8, 1.6, 8.46, .22, .14, .04], [0, 4.2, 7.52, .4, .16, .04]]);
  }
  function dieselBuild(cars, mids) {
    for (let i = 0; i < 5; i++) { const c = new T.Group(), p = parts; if (!i) { add(c, p.loco, p.gal); add(c, p.locoWin, p.win); add(c, p.locoRed, p.red); add(c, p.locoFit, p.fitM); add(c, p.locoLamp, p.head, false); } else { add(c, p.galBody, p.gal); add(c, p.galWin, p.win); add(c, p.galRed, p.red); add(c, p.galFit, p.fitM); } cars.push(c); mids.push((i + .5) * 25.8); }
    cars.total = 129; cars.free = () => {};
  }
  function setup() {
    for (const n of ['cab', 'std', 'bike']) parts[n] = { g: shell(KIND[n]), roof: roof(KIND[n]), m: sideM(KIND[n]), fit: fittings(KIND[n], 2) };
    parts.fold = fittings(KIND.bike, 5); parts.three = sideM(KIND.std, KIND.std.low.slice(0, 3)); // the car behind the leading cab has only three windows downstairs
    parts.face = face(); parts.faceM = painted((g, mode) => { g.save(); const w = 1024 * q, h = 1536 * q; g.translate(w / 2, h); g.scale(w / 3, -h / (FT - FB)); g.translate(0, -FB); faceArt(g, mode); g.restore(); }, 1024 * q, 1536 * q);
    parts.roofM = std({ color: 0x59646a, roughness: .55 }); parts.fitM = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: .25 });
    parts.wordM = new T.MeshStandardMaterial({ map: words = wordTex(), transparent: true, roughness: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); parts.words = NUM.map((n, i) => lettering(KIND[SET[i]], n));
    const lights = l => join(l.map(a => lamp(...a))); parts.white = lights([[-.93, 1.73, .044], [-1.0, 1.85, .044], [.93, 1.73, .044], [1.0, 1.85, .044], [-.125, 4.29, .064], [.125, 4.29, .064]]);
    const red = []; for (const e of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) red.push([e * (.53 + i * .034 + j * .008), 1.655 + j * .033, .0125, .012]); parts.tails = lights(red);
    parts.head = new T.MeshBasicMaterial({ color: 0xfffaf0, toneMapped: false }); parts.tail = new T.MeshBasicMaterial({ color: 0xff2418, toneMapped: false });
    parts.sign = grid(3, 12, (j, i) => { const x = (i / 6 - 1) * .84, y = 3.665 + j / 3 * .19; return [x, y, CAB.len / 2 - noseS(x, y) + .008, i / 12, j / 3]; }, false);
    dieselSetup();
  }
  let ready = false;
  const add = (c, g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; c.add(o); return o; };
  // forward = +z. A set is a list of cars; the rear cab car is turned round. mids[i] is how far car i's middle is behind the front of the train.
  window.Train = {
    glow, setup, count: d => d ? 5 : 7,
    build(diesel, id = '', to = '') {
      if (!ready) { setup(); ready = true; } const cars = [], mids = [], fine = []; let at = 0;
      if (diesel) dieselBuild(cars, mids); else {
        const sign = new T.MeshBasicMaterial({ map: signTex(id, to), toneMapped: false });
        SET.forEach((n, i) => {
          const c = new T.Group(), r = new T.Group(), k = KIND[n], p = parts[n]; c.add(r); if (i === 6) r.rotation.y = Math.PI; mids.push(at + k.len / 2); at += k.len + GAP;
          add(r, p.g, i === 1 ? parts.three : p.m); add(r, p.roof, parts.roofM, false); fine.push(add(r, i === 5 ? parts.fold : p.fit, parts.fitM), add(r, parts.words[i], parts.wordM, false));
          if (k === CAB) { add(r, parts.face, parts.faceM); add(r, i ? parts.tails : parts.white, i ? parts.tail : parts.head, false); add(r, parts.sign, sign, false); }
          cars.push(c);
        });
        cars.total = at - GAP; cars.free = () => { sign.map.dispose(); sign.dispose(); };
      }
      cars.mids = mids; cars.fine = fine; return cars; // fine: small parts, not worth drawing from far away
    }
  };
})();
