// Caltrain stations built from stations.json (see code/stations.py). Metres, relative to each station's origin.
// Stations.load(url), .ids, .build(id) -> Group, .setNight(0..1), .setBoard(id, {clock, rows, nb, sb})
(function () {
  const T = THREE; let DATA = null, night = 0; const M = {}, live = {}, boards = {}, G = {};
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // ---------- painted textures
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tex(w, h, f, rep = true, srgb = true) {
    const c = canvas(w, h), g = c.getContext('2d'); f(g, w, h, rng(w * 7 + h * 3 + 11)); const t = new T.CanvasTexture(c);
    if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t;
  }
  const speck = (g, w, h, r, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * r()})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
  const stain = (g, w, h, r, n, a) => { for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = 8 + r() * 42, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(40,35,30,${a * r()})`); k.addColorStop(1, 'rgba(40,35,30,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q); } };
  const shade = (hex, k) => { const c = new T.Color(hex); c.offsetHSL(0, 0, k); return '#' + c.getHexString(); };
  function bricks(g, w, h, r, nx, ny, cols, mortar, gap) {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h); const bw = w / nx, bh = h / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i <= nx; i++) { const x = (i - (j % 2) * .5) * bw, k = ((i === nx && j % 2) ? 0 : i) + j * 57; g.fillStyle = shade(cols[(k * 31 + (k * k) % 17) % cols.length], (((k * 73) % 19) / 19 - .5) * .07); g.fillRect(x + gap / 2, j * bh + gap / 2, bw - gap, bh - gap); }
  }
  // window atlas: 4 x 2 cells. 0 sash, 1 arched, 2 glazed door, 3 storefront, 4 ribbon, 5 glass block, 6 tall arch, 7 dial
  function windows(glow) {
    return tex(1024, 512, (g, W, H) => {
      const lit = glow ? '#ffd890' : null, S = 256; g.clearRect(0, 0, W, H); if (glow) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
      const cell = (i, f) => { g.save(); g.translate((i % 4) * S, (i >> 2) * S); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(); g.restore(); };
      const pane = (x, y, w, h) => { if (glow) { const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, lit); k.addColorStop(1, '#b98a4a'); g.fillStyle = k; } else { const k = g.createLinearGradient(x, y, x + w, y + h); k.addColorStop(0, '#6f8794'); k.addColorStop(.45, '#33434d'); k.addColorStop(1, '#1f2a31'); g.fillStyle = k; } g.fillRect(x, y, w, h); };
      const frame = (c, x = 0, y = 0, w = S, h = S) => { if (glow) return; g.fillStyle = c; g.fillRect(x, y, w, h); };
      const arch = (c, m) => { g.beginPath(); g.moveTo(m, S); g.lineTo(m, S / 2); g.arc(S / 2, S / 2, S / 2 - m, Math.PI, 0); g.lineTo(S - m, S); g.closePath(); if (!glow || m) { if (c) { g.fillStyle = c; g.fill(); } } };
      cell(0, () => { frame('#efeadd'); for (const y of [16, 132]) for (const x of [18, 133]) pane(x, y, 105, 106); });
      const ar = (tall) => () => { if (!glow) arch('#e9e2d0', 0); g.save(); g.beginPath(); const m = 16; g.moveTo(m, S - 10); g.lineTo(m, S / 2); g.arc(S / 2, S / 2, S / 2 - m, Math.PI, 0); g.lineTo(S - m, S - 10); g.closePath(); g.clip(); pane(0, 0, S, S); if (!glow) g.fillStyle = tall ? '#4a4038' : '#e4dcc8'; else g.fillStyle = '#000'; const n = tall ? 4 : 2; for (let i = 1; i < n; i++) g.fillRect(i * S / n - 4, 0, 8, S); for (const y of tall ? [80, 128, 192] : [122, 190]) g.fillRect(0, y - 4, S, 8); g.restore(); };
      cell(1, ar(false)); cell(6, ar(true));
      cell(2, () => { frame('#3b3f42'); pane(16, 14, 104, 200); pane(136, 14, 104, 200); if (!glow) { g.fillStyle = '#c9ccce'; g.fillRect(112, 120, 6, 50); g.fillRect(138, 120, 6, 50); } });
      cell(3, () => { frame('#5c6367'); pane(6, 6, 118, 60); pane(132, 6, 118, 60); pane(6, 74, 118, 160); pane(132, 74, 118, 160); });
      cell(4, () => { frame('#dcdfe0'); for (let i = 0; i < 4; i++) for (const y of [14, 92, 170]) pane(6 + i * 62, y, 56, 70); });
      cell(5, () => { frame('#b9c6c6'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (glow) { g.fillStyle = '#e8c98c'; g.fillRect(i * 42 + 5, j * 42 + 5, 36, 36); } else { g.fillStyle = (i + j) % 2 ? '#8fa8aa' : '#9fb7b8'; g.fillRect(i * 42 + 4, j * 42 + 4, 37, 37); g.fillStyle = '#d5e2e166'; g.fillRect(i * 42 + 8, j * 42 + 8, 14, 10); } } });
      cell(7, () => { g.beginPath(); g.arc(S / 2, S / 2, 122, 0, 7); g.fillStyle = glow ? '#ffe9bd' : '#f4efe0'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#1d1d1d'; g.stroke(); g.fillStyle = '#1d1d1d'; for (let i = 0; i < 12; i++) { g.save(); g.translate(S / 2, S / 2); g.rotate(i * Math.PI / 6); g.fillRect(-4, -108, 8, i % 3 ? 14 : 26); g.restore(); } });
    }, false);
  }
  function mats() {
    if (M.paint) return; const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: 0 }, o));
    const floor = (key, map, o) => { M[key] = std(Object.assign({ map, emissive: lin('#ffd9a0'), emissiveMap: map, emissiveIntensity: 0 }, o)); };
    floor('concrete', tex(512, 512, (g, w, h, r) => { g.fillStyle = '#a19b90'; g.fillRect(0, 0, w, h); stain(g, w, h, r, 40, .08); speck(g, w, h, r, 9000, .12); g.fillStyle = '#00000048'; for (const a of [0, 256]) { g.fillRect(a, 0, 3, h); g.fillRect(0, a, w, 3); } g.fillStyle = '#ffffff30'; for (const a of [3, 259]) { g.fillRect(a, 0, 2, h); g.fillRect(0, a, w, 2); } }), { roughness: .92 });
    floor('paver', tex(512, 512, (g, w, h, r) => { bricks(g, w, h, r, 8, 16, ['#9f7f75', '#98776c', '#a68a7f', '#93716a', '#a2857c'], '#7d716a', 2.4); stain(g, w, h, r, 26, .12); speck(g, w, h, r, 6000, .1); }), { roughness: .9 });
    floor('asphalt', tex(256, 256, (g, w, h, r) => { g.fillStyle = '#77756f'; g.fillRect(0, 0, w, h); speck(g, w, h, r, 9000, .22); }), { roughness: .96 });
    const dome = (g, w, h, base, hi, lo) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const n = 9, p = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) * p, y = (j + .5) * p, k = g.createRadialGradient(x - p * .08, y - p * .1, p * .04, x, y, p * .33); k.addColorStop(0, hi); k.addColorStop(.62, hi === '#fff' ? '#999' : base); k.addColorStop(.98, lo); k.addColorStop(1, base); g.fillStyle = k; g.beginPath(); g.arc(x, y, p * .33, 0, 7); g.fill(); } };
    const yel = tex(256, 256, (g, w, h, r) => { dome(g, w, h, '#e3a914', '#ffd65a', '#a87608'); g.fillStyle = '#7a5a1055'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); speck(g, w, h, r, 900, .1); });
    floor('tact', yel, { roughness: .75, bumpMap: tex(256, 256, (g, w, h) => dome(g, w, h, '#000', '#fff', '#222'), true, false), bumpScale: .012 });
    M.paint = std({ vertexColors: true, roughness: .6, metalness: .1 }); M.matte = std({ vertexColors: true, roughness: .93, map: tex(256, 256, (g, w, h, r) => { g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w, h); stain(g, w, h, r, 18, .07); speck(g, w, h, r, 5000, .07); }) });
    M.brick = std({ map: tex(512, 512, (g, w, h, r) => { bricks(g, w, h, r, 8, 24, ['#93523f', '#8a4a39', '#a05c46', '#7f4535', '#985843'], '#a89a8a', 2.4); stain(g, w, h, r, 14, .15); }) });
    M.siding = std({ vertexColors: true, map: tex(64, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const k = g.createLinearGradient(0, i * 32, 0, i * 32 + 32); k.addColorStop(0, '#9a9a9a'); k.addColorStop(.12, '#ececec'); k.addColorStop(1, '#ffffff'); g.fillStyle = k; g.fillRect(0, i * 32, w, 32); } }) });
    M.stone = std({ map: tex(512, 512, (g, w, h, r) => { g.fillStyle = '#8d8068'; g.fillRect(0, 0, w, h); for (let j = 0; j < 10; j++) { let x = 0; while (x < w) { const q = Math.min(w - x, 40 + r() * 70); g.fillStyle = shade('#b7a17c', (r() - .5) * .12); g.fillRect(x + 2, j * 51.2 + 2, q - 4, 47); g.fillStyle = '#ffffff22'; g.fillRect(x + 2, j * 51.2 + 2, q - 4, 5); g.fillStyle = '#00000026'; g.fillRect(x + 2, j * 51.2 + 43, q - 4, 6); x += q; } } speck(g, w, h, r, 9000, .14); }) });
    M.tile = std({ side: T.DoubleSide, map: tex(256, 256, (g, w, h, r) => { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const k = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0), c = shade('#b0573a', (r() - .5) * .09); k.addColorStop(0, '#5d2a1c'); k.addColorStop(.35, c); k.addColorStop(.6, shade(c, .05)); k.addColorStop(1, '#5d2a1c'); g.fillStyle = k; g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = '#0003'; g.fillRect(i * 32, j * 32 + 28, 32, 4); } }) });
    M.shingle = std({ side: T.DoubleSide, vertexColors: true, map: tex(256, 256, (g, w, h, r) => { bricks(g, w, h, r, 10, 12, ['#dedede', '#cfcfcf', '#e8e8e8', '#c4c4c4'], '#8a8a8a', 1.5); }) });
    M.win = std({ map: windows(false), emissive: new T.Color(1, 1, 1), emissiveMap: windows(true), emissiveIntensity: 0, alphaTest: .5, roughness: .25, metalness: .15 });
    M.glass = std({ color: lin('#9fc0c8'), transparent: true, opacity: .26, roughness: .08, metalness: .3, side: T.DoubleSide, depthWrite: false });
    M.lamp = std({ color: lin('#f3ead6'), emissive: lin('#ffdca0'), emissiveIntensity: .05, roughness: .4 });
    M.link = std({ transparent: true, side: T.DoubleSide, depthWrite: false, map: tex(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#26282a'; g.lineWidth = 5; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 128, 128); g.moveTo(i * 64 + 128, 0); g.lineTo(i * 64, 128); g.stroke(); } }) });
    const leaf = tex(512, 512, (g, w, h, r) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 230; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 212, x = 256 + Math.cos(a) * q, y = 256 + Math.sin(a) * q; g.save(); g.translate(x, y); g.rotate(r() * 6.28); const L = .24 + r() * .2; g.fillStyle = `hsl(${74 + r() * 28},${34 + r() * 20}%,${L * 100}%)`; g.beginPath(); g.ellipse(0, 0, 11 + r() * 5, 25 + r() * 10, 0, 0, 7); g.fill(); g.fillStyle = '#ffffff1c'; g.fillRect(-1, -24, 2, 48); g.restore(); } }, false);
    M.leaf = std({ map: leaf, alphaTest: .45, side: T.DoubleSide, vertexColors: true, roughness: .75 });
    const rad = tex(64, 64, (g, w) => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.35, '#777'); k.addColorStop(1, '#000'); g.fillStyle = k; g.fillRect(0, 0, w, w); }, false);
    M.pool = new T.MeshBasicMaterial({ map: rad, color: lin('#ffca80'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    M.halo = new T.PointsMaterial({ map: rad, color: lin('#ffd596'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, size: 1.7 });
    applyNight();
  }
  function applyNight() {
    if (!M.paint) return; const f = night;
    for (const k of ['concrete', 'paver', 'asphalt']) M[k].emissiveIntensity = .2 * f; M.tact.emissiveIntensity = .3 * f;
    M.lamp.emissiveIntensity = .05 + 1.6 * f; M.win.emissiveIntensity = .85 * f; M.pool.opacity = .85 * f; M.halo.opacity = .75 * f; M.pool.visible = M.halo.visible = f > .01;
    for (const id in live) for (const s of live[id]) s.sign.emissiveIntensity = .7 * f;
  }
  // ---------- merged geometry
  class Build {
    fr(...a) { return fr(...a); } ccw(p) { return ccw(p); } offset(p, d) { return offset(p, d); } cell(i) { return cellUV(i); }
    constructor() { this.m = {}; }
    k(key) { return this.m[key] || (this.m[key] = { p: [], n: [], u: [], c: [] }); }
    tri(key, a, b, c, ua, ub, uc, col, n) {
      const g = this.k(key); if (!n) { const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; n = [y1 * z2 - z1 * y2, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); }
      g.p.push(...a, ...b, ...c); g.n.push(...n, ...n, ...n); g.u.push(...ua, ...ub, ...uc); const q = col || WHITE; g.c.push(q.r, q.g, q.b, q.r, q.g, q.b, q.r, q.g, q.b);
    }
    quad(key, a, b, c, d, uv, col) { const [u0, v0, u1, v1] = uv || [0, 0, 1, 1]; this.tri(key, a, b, c, [u0, v0], [u1, v0], [u1, v1], col); this.tri(key, a, c, d, [u0, v0], [u1, v1], [u0, v1], col); }
    box(key, f, u0, u1, h0, h1, v0, v1, col, s = .5) {
      const q = (a, b, c, d, w, h) => this.quad(key, f(...a), f(...b), f(...c), f(...d), [0, 0, w * s, h * s], col), U = u1 - u0, H = h1 - h0, V = v1 - v0;
      q([u0, h0, v1], [u1, h0, v1], [u1, h1, v1], [u0, h1, v1], U, H); q([u1, h0, v0], [u0, h0, v0], [u0, h1, v0], [u1, h1, v0], U, H);
      q([u1, h0, v1], [u1, h0, v0], [u1, h1, v0], [u1, h1, v1], V, H); q([u0, h0, v0], [u0, h0, v1], [u0, h1, v1], [u0, h1, v0], V, H);
      q([u0, h1, v1], [u1, h1, v1], [u1, h1, v0], [u0, h1, v0], U, V); q([u0, h0, v0], [u1, h0, v0], [u1, h0, v1], [u0, h0, v1], U, V);
    }
    // surface of revolution: [[radius, height], ...] from bottom to top
    lathe(key, f, u, v, prof, n, col) { for (let i = 0; i < n; i++) { const a = i / n * 6.28318, b = (i + 1) / n * 6.28318; for (let j = 0; j + 1 < prof.length; j++) { const [r0, h0] = prof[j], [r1, h1] = prof[j + 1], P = (r, h, t) => f(u + r * Math.cos(t), h, v + r * Math.sin(t)); const A = P(r0, h0, b), B = P(r0, h0, a), C = P(r1, h1, a), D = P(r1, h1, b); if (r0 > 1e-4) this.tri(key, A, B, C, [i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], col); if (r1 > 1e-4) this.tri(key, A, C, D, [i / n, 0], [(i + 1) / n, 1], [i / n, 1], col); } } }
    // horizontal polygon with a height function
    flat(key, poly, y, uv, col, down) {
      for (const t of T.ShapeUtils.triangulateShape(poly.map(p => new T.Vector2(p[0], p[1])), [])) {
        let [a, b, c] = t.map(i => poly[i]); const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if ((s > 0) !== !!down) [b, c] = [c, b];
        this.tri(key, [a[0], y(a), a[1]], [b[0], y(b), b[1]], [c[0], y(c), c[1]], uv(a), uv(b), uv(c), col, [0, down ? -1 : 1, 0]);
      }
    }
    wall(key, poly, y0, y1, col, s = .5) { // outward facing, poly must be counter-clockwise seen from above (see ccw)
      let d = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const ya = y0(a), yb = y0(b), ta = y1(a), tb = y1(b); this.tri(key, [a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], tb, b[1]], [d * s, 0], [(d + L) * s, 0], [(d + L) * s, (tb - yb) * s], col); this.tri(key, [a[0], ya, a[1]], [b[0], tb, b[1]], [a[0], ta, a[1]], [d * s, 0], [(d + L) * s, (tb - yb) * s], [d * s, (ta - ya) * s], col); d += L; }
    }
    meshes(group, extra) {
      for (const key in this.m) { const g = this.m[key], b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(g.p, 3)); const nn = new Int8Array(g.n.length); for (let i = 0; i < nn.length; i++) nn[i] = Math.round(g.n[i] * 127); b.setAttribute('normal', new T.BufferAttribute(nn, 3, true)); b.setAttribute('uv', new T.Float32BufferAttribute(g.u, 2)); const mat = extra[key] || M[key]; if (mat.vertexColors) { const cc = new Uint8Array(g.c.length); for (let i = 0; i < cc.length; i++) cc[i] = Math.round(Math.sqrt(g.c[i]) * 255); b.setAttribute('color', new T.Float32BufferAttribute(g.c, 3)); } const m = new T.Mesh(b, mat); m.name = key; const see = ['glass', 'link', 'pool'].includes(key) || key.startsWith('board'); m.castShadow = !see; m.receiveShadow = !see; if (see) m.renderOrder = key === 'pool' ? 1 : 2; group.add(m); }
    }
  }
  const WHITE = new T.Color(1, 1, 1);
  const fr = (x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return (u, h, v) => [x + u * c - v * s, y + h, z + u * s + v * c]; };
  const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  const ccw = p => area(p) < 0 ? p : p.slice().reverse(); // seen from above with z pointing south
  const offset = (p, d) => p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length], n = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]) || 1; return [-(r[1] - q[1]) / l, (r[0] - q[0]) / l]; }, m = n(a, b), k = n(b, c), x = m[0] + k[0], z = m[1] + k[1], q = Math.max(.35, (x * x + z * z) / 2); return [b[0] + x / q * d, b[1] + z / q * d]; });
  const inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  const lineDist = (ls, x, z) => { let m = 1e9; for (const l of ls) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)); } return m; };
  // ---------- shared repeats
  function picket() { // 2.4 m panel, 1.25 m high, ring frieze like the fence at Caltrain platforms
    if (G.picket) return G.picket; const b = new Build(), f = fr(0, 0, 0, 0), c = lin('#17191b'), s = (u, w, h0, h1, d) => { const q = (a, e) => b.quad('x', f(a, h0, e), f(a + (e > 0 ? w : -w) * 1, h0, e), f(a + (e > 0 ? w : -w), h1, e), f(a, h1, e), null, c); q(u - w / 2, d / 2); q(u + w / 2, -d / 2); b.quad('x', f(u + w / 2, h0, d / 2), f(u + w / 2, h0, -d / 2), f(u + w / 2, h1, -d / 2), f(u + w / 2, h1, d / 2), null, c); b.quad('x', f(u - w / 2, h0, -d / 2), f(u - w / 2, h0, d / 2), f(u - w / 2, h1, d / 2), f(u - w / 2, h1, -d / 2), null, c); };
    b.box('x', f, -.035, .035, 0, 1.36, -.035, .035, c); for (const h of [.14, 1.02, 1.2]) b.box('x', f, 0, 2.4, h - .02, h + .02, -.018, .018, c);
    for (let i = 1; i < 20; i++) s(i * .12, .02, .06, 1.02, .02);
    for (let i = 0; i < 11; i++) { const x = .2 + i * .2; for (let j = 0; j < 7; j++) { const a = j * .8976, e = a + .8976, P = (r, t) => [x + Math.cos(t) * r, 1.11 + Math.sin(t) * r]; const [p, q, r, u] = [P(.064, a), P(.084, a), P(.084, e), P(.064, e)]; b.quad('x', f(...p, 0), f(...q, 0), f(...r, 0), f(...u, 0), null, c); b.quad('x', f(...u, 0), f(...r, 0), f(...q, 0), f(...p, 0), null, c); } }
    const g = new T.Group(); b.meshes(g, { x: M.paint }); return G.picket = g.children[0].geometry;
  }
  function tree(k) { // about 6 m tall
    if (G['t' + k]) return G['t' + k]; const r = rng(91 + k * 37), wood = new Build(), f = fr(0, 0, 0, 0), bark = lin('#6d5f50'), H = 6 + k * .6, cy = H * .64, ry = H * .34, rx = 1.75 + k * .25;
    wood.lathe('w', f, 0, 0, [[.13, -.4], [.1, .6], [.085, 2.2], [.05, cy + .8]], 7, bark);
    for (let i = 0; i < 6; i++) { const a = r() * 6.28, h = 1.7 + r() * 1.6, l = 1 + r() * .6, x = Math.cos(a) * l, z = Math.sin(a) * l, w = .03; wood.quad('w', [-w, h, 0], [w, h, 0], [x + w, h + 1.5, z], [x - w, h + 1.5, z], null, bark); wood.quad('w', [x - w, h + 1.5, z], [x + w, h + 1.5, z], [w, h, 0], [-w, h, 0], null, bark); }
    const p = [], n = [], u = [], c = [];
    for (let i = 0; i < 150; i++) {
      const a = r() * 6.28, e = Math.acos(1 - 2 * r()), q = .45 + .55 * Math.pow(r(), .5), lump = .82 + .24 * Math.sin(a * 3 + k) * Math.sin(e * 2 + k); const d = [Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)], o = [d[0] * rx * q * lump, cy + d[1] * ry * q * lump, d[2] * rx * q * lump], s = .42 + r() * .3;
      const N = new T.Vector3(d[0] + r() - .5, d[1] + .35 + r() - .5, d[2] + r() - .5).normalize(), X = new T.Vector3(r() - .5, r() - .5, r() - .5).cross(N).normalize().multiplyScalar(s), Y = new T.Vector3().crossVectors(N, X.clone().normalize()).multiplyScalar(s);
      const V = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [o[0] + X.x * i + Y.x * j, o[1] + X.y * i + Y.y * j, o[2] + X.z * i + Y.z * j]), sh = (.45 + .55 * q) * (.72 + .28 * d[1]) * (.85 + r() * .3), nn = [d[0], d[1] * .8 + .45, d[2]], l = Math.hypot(...nn);
      for (const [t, uv] of [[0, [0, 0]], [1, [1, 0]], [2, [1, 1]], [0, [0, 0]], [2, [1, 1]], [3, [0, 1]]]) { p.push(...V[t]); n.push(nn[0] / l, nn[1] / l, nn[2] / l); u.push(...uv); c.push(sh * 1.08, sh, sh * .9); }
    }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); lg.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); lg.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    const g = new T.Group(); wood.meshes(g, { w: M.paint }); return G['t' + k] = [g.children[0].geometry, lg];
  }
  // ---------- per-station sign atlas
  const REG = { name: [0, 0, 1024, 196], tvm: [0, 200, 200, 512], clip: [210, 200, 290, 320], warn: [300, 200, 560, 400], tix: [570, 200, 1024, 290] };
  const uvr = k => { const [x0, y0, x1, y1] = REG[k]; return [(x0 + 1) / 1024, 1 - (y1 - 1) / 512, (x1 - 1) / 1024, 1 - (y0 + 1) / 512]; };
  function signs(name) {
    const t = tex(1024, 512, g => {
      g.fillStyle = '#20262b'; g.fillRect(0, 0, 1024, 512); g.fillStyle = '#c62a30'; g.fillRect(0, 176, 1024, 20); g.fillStyle = '#f4f4f0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 118px Helvetica,Arial,sans-serif'; g.fillText(name, 512, 94, 960);
      g.fillStyle = '#41505c'; g.fillRect(0, 200, 200, 312); g.fillStyle = '#c62a30'; g.fillRect(0, 200, 200, 46); g.fillStyle = '#fff'; g.font = '700 34px Helvetica,Arial'; g.fillText('Tickets', 100, 224); g.fillStyle = '#cfe6f2'; g.fillRect(24, 262, 104, 78); g.fillStyle = '#5b87a3'; for (const y of [276, 296, 316]) g.fillRect(34, y, 84, 12); g.fillStyle = '#11161a'; g.fillRect(142, 266, 36, 50); g.fillStyle = '#d9dcde'; for (let i = 0; i < 9; i++) g.fillRect(146 + (i % 3) * 10, 270 + (i / 3 | 0) * 11, 7, 8); g.fillStyle = '#11161a'; g.fillRect(24, 362, 60, 10); g.fillRect(110, 356, 66, 22); g.fillRect(40, 420, 120, 46);
      g.fillStyle = '#1d5fa8'; g.fillRect(210, 200, 80, 120); g.fillStyle = '#dff1ff'; g.fillRect(220, 212, 60, 40); g.strokeStyle = '#fff'; g.lineWidth = 5; for (const r of [10, 19, 28]) { g.beginPath(); g.arc(236, 288, r, -.8, .8); g.stroke(); }
      g.fillStyle = '#f3f2ec'; g.fillRect(300, 200, 260, 200); g.fillStyle = '#d9731f'; g.fillRect(300, 200, 260, 58); g.fillStyle = '#151515'; g.font = '800 40px Helvetica,Arial'; g.fillText('CAUTION', 430, 231); g.font = '700 32px Helvetica,Arial'; g.fillText('Stay behind', 430, 300); g.fillText('the yellow line', 430, 344, 240);
      g.fillStyle = '#20262b'; g.fillRect(570, 200, 454, 90); g.fillStyle = '#f4f4f0'; g.font = '700 56px Helvetica,Arial'; g.fillText('Tickets', 797, 246);
    }, false); return new T.MeshStandardMaterial({ map: t, emissive: new T.Color(1, 1, 1), emissiveMap: t, emissiveIntensity: .7 * night, roughness: .5 });
  }
  // ---------- departure boards: LED matrix drawn small, then masked into dots
  const HEAD = { N: 'Northbound', S: 'Southbound', '': 'Departures', big: 'Departures' };
  const AMBER = '#ffb02e', PALE = '#fff3dc';
  function drawBoard(b, key, data) { // drawn at full size so the times stay sharp; the big board lists both directions
    const big = key === 'big', rows = (!data ? [] : key === 'N' ? data.nb || data.rows : key === 'S' ? data.sb || data.rows : data.rows).slice(0, big ? 5 : 3), sig = JSON.stringify([data && data.clock, rows]);
    if (sig === b.sig) return false; b.sig = sig;
    const w = b.canvas.width, h = b.canvas.height, g = b.canvas.getContext('2d'), F = (px, wt = 700) => `${wt} ${px}px "Archivo Variable","Helvetica Neue",Helvetica,Arial,sans-serif`; g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); g.textBaseline = 'alphabetic';
    const put = (t, x, y, f, col, al = 'left', mw = w) => { if (t == null || t === '') return; g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(String(t), x, y, mw); };
    const TONE = { late: '#ff7468', ok: '#74e39a', plan: '#b9c0c6' };
    if (data) {
      put(big ? 'Departures' : HEAD[key], 24, 62, F(50), '#fff', 'left', w * .6); put(data.clock, w - 24, 62, F(50), '#fff', 'right', w * .38); g.fillStyle = '#3a4046'; g.fillRect(24, 84, w - 48, 3);
      if (!rows.length) put('No more trains today', w / 2, h / 2 + 40, F(64), AMBER, 'center', w - 60);
      const step = (h - 92) / (big ? 5 : 3), k = big ? .66 : 1;
      rows.forEach((r, i) => { const y = 92 + step * i, a = y + step * .5, c = y + step * .87; put(r.time, 24, a, F(70 * k), AMBER, 'left', 330); put(big ? r.to : r.wait, w - 24, a, F(70 * k), '#fff', 'right', big ? 620 : 560);
        put('Train ' + r.train + (big ? ', ' + r.wait : ' to ' + r.to), 24, c, F(38 * k, 600), '#d4d9dd', 'left', 600); put(r.status, w - 24, c, F(42 * k), TONE[r.tone] || TONE.plan, 'right', 340); });
    }
    b.tex.needsUpdate = true; b.draws = (b.draws || 0) + 1; return true;
  }
  let bikeM = null; const bikeMat = () => { // white bicycle on green
    if (bikeM) return bikeM; const c = canvas(1024, 448), g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    g.fillStyle = '#12924c'; g.fillRect(0, 0, 1024, 448); g.strokeStyle = '#f2f4ef'; g.lineWidth = 16; g.strokeRect(20, 20, 984, 408); g.lineWidth = 20; g.lineCap = g.lineJoin = 'round'; const l = (...q) => { g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
    for (const x of [372, 652]) { g.beginPath(); g.arc(x, 282, 88, 0, 7); g.stroke(); } l([372, 282], [446, 154], [610, 154], [500, 282], [372, 282]); l([500, 282], [432, 118]); l([396, 118], [468, 118]); l([652, 282], [596, 104], [648, 96]);
    return bikeM = new T.MeshStandardMaterial({ map: t, roughness: 1, metalness: 0, envMapIntensity: .15, emissive: new T.Color(.22, .22, .22), emissiveMap: t }); };
  let elseM = null; const elsewhere = () => { // top half is read from the northbound platform, bottom half from the southbound one
    if (elseM) return elseM; const c = canvas(1024, 684), g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    [['Southbound trains', 'to San Jose'], ['Northbound trains', 'to San Francisco']].forEach(([a, d], i) => { const y = i * 342; g.fillStyle = '#f5f5f2'; g.fillRect(0, y, 1024, 342); g.fillStyle = '#c8202e'; g.fillRect(0, y + 214, 1024, 128); g.textAlign = 'center'; g.font = '700 104px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.fillStyle = '#15181b'; g.fillText(a, 512, y + 108, 980); g.font = '600 72px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.fillText(d, 512, y + 190, 980); g.font = '700 88px "Helvetica Neue",Helvetica,Arial,sans-serif'; g.fillStyle = '#fff'; g.fillText('Use other platform', 512, y + 308, 980); });
    return elseM = new T.MeshStandardMaterial({ map: t, roughness: .6, metalness: 0, envMapIntensity: .5 }); };
  function boardMat(key) { const big = key === 'big', c = canvas(1024, 512), t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; const b = { canvas: c, tex: t, sig: null, mat: new T.MeshBasicMaterial({ map: t, toneMapped: false }) }; return b; }

  // ---------- buildings
  const cellUV = i => [(i % 4) / 4 + .001, .5 - (i >> 2) * .5 + .002, (i % 4 + 1) / 4 - .001, 1 - (i >> 2) * .5 - .002];
  function pane(b, a, c, d, y0, w, h, cell, off = .05) { // centred at distance d along wall a->c
    const L = Math.hypot(c[0] - a[0], c[1] - a[1]), x = (c[0] - a[0]) / L, z = (c[1] - a[1]) / L, nx = -z * off, nz = x * off, p = (t, y) => [a[0] + x * t + nx, y, a[1] + z * t + nz]; b.quad('win', p(d - w / 2, y0), p(d + w / 2, y0), p(d + w / 2, y0 + h), p(d - w / 2, y0 + h), cellUV(cell));
  }
  function openings(b, poly, y, o) { poly.forEach((a, i) => { const c = poly[(i + 1) % poly.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < o.w + .5) return; const n = Math.max(1, Math.floor((L - .5) / o.pitch)); for (let k = 0; k < n; k++) { const door = o.door && k % o.door === 1; pane(b, a, c, L * (k + .5) / n, y + (door ? 0 : o.y0), door ? 1.9 : o.w, door ? 2.5 : o.h, door ? 2 : o.cell); } }); }
  function hip(b, r, y, o) { // o: pitch, eave, key, col, gable
    const f = fr(r[0], y, r[1], r[2]), L = r[3] / 2 + o.eave, W = r[4] / 2 + o.eave, H = W * o.pitch, R = o.gable ? L : Math.max(0, L - W), s = o.s || .6, sl = Math.hypot(W, H), t = o.trim || lin('#5b5148'), k = o.key;
    const A = f(-L, 0, W), B = f(L, 0, W), C = f(L, 0, -W), D = f(-L, 0, -W), E = f(-R, H, 0), F = f(R, H, 0);
    b.tri(k, A, B, F, [-L * s, 0], [L * s, 0], [R * s, sl * s], o.col); b.tri(k, A, F, E, [-L * s, 0], [R * s, sl * s], [-R * s, sl * s], o.col); b.tri(k, C, D, E, [-L * s, 0], [L * s, 0], [R * s, sl * s], o.col); b.tri(k, C, E, F, [-L * s, 0], [R * s, sl * s], [-R * s, sl * s], o.col);
    if (!o.gable) { b.tri(k, B, C, F, [-W * s, 0], [W * s, 0], [0, sl * s], o.col); b.tri(k, D, A, E, [-W * s, 0], [W * s, 0], [0, sl * s], o.col); }
    else { const i = r[3] / 2, w = r[4] / 2, hh = w * o.pitch, up = o.eave * o.pitch; for (const q of [1, -1]) { const p = [f(i * q, up - .2, w * q), f(i * q, up - .2, -w * q), f(i * q, up + hh, 0)]; b.tri(o.wall || 'siding', ...p, [0, 0], [w, 0], [w / 2, hh / 2], o.wcol); b.box('paint', f, i * q - .03, i * q + .03, 0, up, -w, w, o.wcol); } }
    b.quad('paint', D, C, B, A, null, t); for (const [u0, u1, v0, v1] of [[-L, L, W - .04, W + .02], [-L, L, -W - .02, -W + .04], [-L - .02, -L + .04, -W, W], [L - .04, L + .02, -W, W]]) b.box('paint', f, u0, u1, -.16, .05, v0, v1, t);
    return H;
  }
  const circle = (x, z, r, n) => ccw(Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 6.2832), z + r * Math.sin(i / n * 6.2832)]));
  const rectPoly = (r, d = 0) => { const f = fr(r[0], 0, r[1], r[2]), l = r[3] / 2 + d, w = r[4] / 2 + d; return ccw([[-l, -w], [l, -w], [l, w], [-l, w]].map(([u, v]) => { const p = f(u, 0, v); return [p[0], p[2]]; })); };
  function building(b, B, S, y) { // y = floor level
    const p = ccw(B.poly), c0 = () => y, h = B.h, top = () => y + h, UV = q => [q[0] * .5, q[1] * .5], base = () => y - 1.6, R = B.rects.slice().sort((a, b) => b[3] * b[4] - a[3] * a[4]), white = lin('#eceae2');
    const slab = (q, h0, h1, col, key = 'paint') => { b.flat(key, q, () => y + h1, UV, col); b.flat(key, q, () => y + h0, UV, col, true); b.wall(key, q, () => y + h0, () => y + h1, col); };
    const nameSign = (q, yy, w) => { // on the two longest walls
      q.map((a, i) => [Math.hypot(q[(i + 1) % q.length][0] - a[0], q[(i + 1) % q.length][1] - a[1]), a, q[(i + 1) % q.length]]).sort((a, b) => b[0] - a[0]).slice(0, 2).forEach(([L, a, c]) => { const W = Math.min(w, L - .4), x = (c[0] - a[0]) / L, z = (c[1] - a[1]) / L, H = W * .19, P = (t, k) => [a[0] + x * (L / 2 + t) - z * .12, yy + k, a[1] + z * (L / 2 + t) + x * .12]; b.quad('sign', P(-W / 2, 0), P(W / 2, 0), P(W / 2, H), P(-W / 2, H), uvr('name')); }); };
    const kind = B.kind;
    if (kind === 'sf') { b.wall('matte', p, base, top, lin('#c9c6bd')); openings(b, p, y, { pitch: 3.05, w: 2.95, h: 3.5, y0: .1, cell: 3, door: 6 }); const o = offset(p, 1.3); slab(o, h - 1.2, h, lin('#e9e8e3')); slab(offset(p, 1.36), h - .16, h + .06, lin('#8d9296')); slab(rectPoly(R[0], -9), h, h + 1.5, lin('#8f9698')); nameSign(rectPoly([R[0][0], R[0][1], R[0][2], R[0][3] + 2.8, R[0][4] + 2.8]), y + h - 1.15, 5.6); }
    else if (kind === 'diridon') {
      const hall = B.hall, H = 10.6; b.wall('brick', p, base, top, null, .625); slab(offset(p, .22), h - .55, h - .2, lin('#d8cdb6')); b.flat('matte', p, () => y + h - .1, UV, lin('#8b857b')); openings(b, p, y, { pitch: 3.6, w: 1.7, h: 2.9, y0: .75, cell: 1, door: 4 });
      const hp = rectPoly(hall, -.02); b.wall('brick', hp, () => y + h - .3, () => y + H, null, .625); b.wall('brick', rectPoly(hall, .12), base, () => y + H, null, .625); slab(rectPoly(hall, .34), H - .5, H, lin('#d8cdb6')); slab(rectPoly(hall, .24), .0, .9, lin('#cbbfa8'), 'matte');
      rectPoly(hall, .12).forEach((a, i, q) => { const c = q[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = L > 20 ? 5 : 2; for (let k = 0; k < n; k++) pane(b, a, c, L * (k + .5) / n, y + 2.9, Math.min(3, L / n - 1), 5.9, 6, .09); if (L > 20) for (let k = 0; k < n; k++) pane(b, a, c, L * (k + .5) / n, y, 2, 2.6, 2, .09); }); hip(b, hall, y + H, { pitch: .42, eave: .9, key: 'tile', trim: lin('#d8cdb6') }); nameSign(rectPoly(hall, .36), y + H - 1.62, 5);
    } else if (kind === 'moderne') {
      const w = lin('#f1eee4'); b.wall('matte', p, base, top, w); b.flat('matte', p, () => y + h - .35, UV, lin('#a9a59b')); for (const k of [.35, 3.15, 3.45, 3.75]) slab(offset(p, .07), k, k + .12, lin(k < 1 ? '#8f9a98' : '#c3ccc9')); slab(offset(p, .16), h - .1, h + .12, w); slab(offset(p, 1.55), 2.92, 3.08, w); openings(b, p, y, { pitch: 2.7, w: 2.3, h: 1.65, y0: 1.05, cell: 4, door: 5 });
      const r = R[0], t = [r[0], r[1], r[2], 11, Math.min(9, r[4] + .4)], q = (() => { const f = fr(t[0], 0, t[1], t[2]), o = []; for (let i = 0; i < 32; i++) { const a = i / 32 * 6.2832, c = Math.cos(a), s = Math.sin(a), f2 = v => Math.sign(v) * Math.pow(Math.abs(v), .35); const k = f(f2(c) * t[3] / 2, 0, f2(s) * t[4] / 2); o.push([k[0], k[2]]); } return ccw(o); })(); b.wall('matte', q, c0, () => y + 7.4, w); slab(offset(q, .12), 7.1, 7.45, w); slab(offset(q, .06), 5.2, 5.3, lin('#8f9a98')); slab(offset(q, .06), 5.55, 5.65, lin('#8f9a98'));
      const f = fr(t[0], y, t[1], t[2]); for (const s of [1, -1]) for (const u of [-2.6, 0, 2.6]) { const v = s * (t[4] / 2 + .1), a = f(u - .6 * s, 3.4, v), c = f(u + .6 * s, 3.4, v), d = f(u + .6 * s, 6.9, v), e = f(u - .6 * s, 6.9, v); b.quad('win', a, c, d, e, cellUV(5)); } nameSign(rectPoly([r[0], r[1], r[2], r[3], r[4] + 3.2]), y + 3.1, 5);
    } else if (kind === 'millbrae') {
      const y0 = 7.4; slab(p, y0, y0 + .7, lin('#b9bab6')); b.wall('glass', offset(p, -.3), () => y + y0 + .7, () => y + y0 + 4.6); slab(offset(p, .9), y0 + 4.6, y0 + 5.1, lin('#dfe1df')); p.forEach((a, i) => { const c = p[(i + 1) % p.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let d = .5; d < L; d += 4) { const f = fr(a[0] + (c[0] - a[0]) * d / L, y, a[1] + (c[1] - a[1]) * d / L, 0); b.box('paint', f, -.1, .1, y0 + .7, y0 + 4.6, -.1, .1, lin('#7e868a')); } });
      const r = R[0], f = fr(r[0], y, r[1], r[2]); for (let u = -r[3] / 2; u <= r[3] / 2; u += 9) for (let v = -r[4] / 2; v <= r[4] / 2; v += 6) { const q = f(u, 0, v); if (!inside(p, q[0], q[2]) || lineDist(S.tracks, q[0], q[2]) < 3.4) continue; const pf = S.plats.some(k => !k.plain && inside(k.poly, q[0], q[2])); b.lathe('matte', fr(q[0], y, q[2], 0), 0, 0, [[.42, pf ? 0 : -1.5], [.42, y0]], 12, lin('#c3c2bc')); b.box('lamp', fr(q[0], y, q[2], r[2]), 1.5, 3, y0 - .08, y0 - .01, -.12, .12); }
    } else if (kind === 'clock') { const c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], r = [c[0], c[1], (B.rects[0] || [0, 0, 0])[2], 1.5, 1.5], f = fr(r[0], y, r[1], r[2]); b.wall('brick', rectPoly(r), base, () => y + 1.2, null, .625); b.box('paint', f, -.5, .5, 1.2, 4, -.5, .5, lin('#3c4a43')); b.box('paint', f, -.75, .75, 4, 5.4, -.75, .75, lin('#e8e2d0')); rectPoly(r, .02).forEach((a, i, q) => pane(b, a, q[(i + 1) % 4], .77, y + 4.1, 1.2, 1.2, 7, .02)); hip(b, r, y + 5.4, { pitch: .9, eave: .2, key: 'shingle', col: lin('#4d5550'), s: .8 }); }
    else {
      const K = { mission: { k: 'matte', c: '#ead9b8', roof: 'tile', pitch: .5, eave: .9, cell: 1, w: 1.6, hh: 2.5, y0: .5, pi: 2.9 }, depot: { k: 'matte', c: '#dccaa6', roof: 'tile', pitch: .45, eave: 1.5, cell: 1, w: 1.4, hh: 2.3, y0: .8, pi: 3 }, stone: { k: 'stone', roof: 'shingle', rc: '#5a5c5e', pitch: .85, eave: .9, cell: 1, w: 1.5, hh: 2.4, y0: .7, pi: 3 }, victorian: { k: 'siding', c: '#e6d8b0', roof: 'shingle', rc: '#6a625a', pitch: .62, eave: 1.5, cell: 0, w: 1.1, hh: 2.1, y0: .8, pi: 2.6 }, wood: { k: 'siding', c: '#c8ad7d', roof: 'shingle', rc: '#6f665c', pitch: .55, eave: 1.8, cell: 0, w: 1.1, hh: 1.9, y0: 1, pi: 3, gable: 1 }, tower: { k: 'siding', c: '#c8ad7d', roof: 'shingle', rc: '#6f665c', pitch: .6, eave: .7, cell: 0, w: 1.2, hh: 1.6, y0: 4.1, pi: 1.6 }, house: { k: 'siding', c: '#e2cd8e', roof: 'shingle', rc: '#6a625a', pitch: .6, eave: 1, cell: 0, w: 1.1, hh: 1.9, y0: .9, pi: 2.7 }, modern: { k: 'brick', roof: 'shingle', rc: '#7f8b88', pitch: .38, eave: 1.3, cell: 3, w: 2.2, hh: 2.5, y0: .4, pi: 2.9 } }[kind];
      b.wall(K.k, p, base, top, K.c && lin(K.c), K.k === 'brick' ? .625 : .5); openings(b, p, y, { pitch: K.pi, w: K.w, h: K.hh, y0: K.y0, cell: K.cell, door: kind === 'tower' ? 0 : 4 }); const trim = lin(K.k === 'siding' ? '#6b4a33' : kind === 'stone' ? '#4a4540' : '#7a5a42');
      slab(offset(p, .06), .0, .35, lin('#8d877c'), 'matte'); R.forEach((r, i) => hip(b, r, y + h + (i ? -.02 * i : 0), { pitch: K.pitch, eave: K.eave, key: K.roof, col: K.rc && lin(K.rc), trim, gable: K.gable, wall: K.k, wcol: K.c && lin(K.c), s: K.roof === 'tile' ? .5 : .6 }));
      const r = R[0], f = fr(r[0], y, r[1], r[2]), W = r[4] / 2;
      if (kind === 'wood' || kind === 'victorian' || kind === 'depot') for (let u = -r[3] / 2 + .4; u < r[3] / 2; u += 2.6) for (const s of [1, -1]) { const a = f(u, h - 1.1, s * W), c = f(u, h - .1, s * (W + K.eave - .3)); for (const e of [1, -1]) b.quad('paint', [a[0], a[1], a[2]], [c[0], c[1], c[2]], [c[0], c[1] + .12, c[2]], [a[0], a[1] + .16, a[2]].map(v => v), null, trim) || b.quad('paint', [a[0], a[1] + .16, a[2]], [c[0], c[1] + .12, c[2]], [c[0], c[1], c[2]], [a[0], a[1], a[2]], null, trim); }
      if (kind === 'mission') for (const s of [1, -1]) { // curved parapet gable
        const pr = [[-3.6, 0], [3.6, 0], [3.6, 1], [3, 1.15], [2.6, 1.7], [2.3, 2.5], [1.6, 2.7], [1.2, 3.2], [.6, 3.6], [0, 3.72], [-.6, 3.6], [-1.2, 3.2], [-1.6, 2.7], [-2.3, 2.5], [-2.6, 1.7], [-3, 1.15], [-3.6, 1]], v0 = s * (W + .1), v1 = s * (W + .5), c = lin('#ead9b8'); for (const t of T.ShapeUtils.triangulateShape(pr.map(q => new T.Vector2(...q)), [])) for (const v of [v0, v1]) { const q = t.map(i => f(pr[i][0], h - .8 + pr[i][1], v)); if ((v === v1) === (s > 0)) b.tri('matte', q[0], q[1], q[2], [0, 0], [1, 0], [1, 1], c); else b.tri('matte', q[0], q[2], q[1], [0, 0], [1, 0], [1, 1], c); }
        pr.forEach((a, i) => { const e = pr[(i + 1) % pr.length], y1 = h - .8; const A = f(a[0], y1 + a[1], v1), B2 = f(a[0], y1 + a[1], v0), C = f(e[0], y1 + e[1], v0), D = f(e[0], y1 + e[1], v1); s > 0 ? b.quad('matte', A, B2, C, D, null, lin('#d9c49c')) : b.quad('matte', D, C, B2, A, null, lin('#d9c49c')); }); b.box('matte', f, -3.6, 3.6, -.5, h - .8, Math.min(v0, v1), Math.max(v0, v1), c); const wv = v1 + s * .05; for (const u of [-2.2, 0, 2.2]) b.quad('win', f(u - .85 * s, .1, wv), f(u + .85 * s, .1, wv), f(u + .85 * s, 2.9, wv), f(u - .85 * s, 2.9, wv), cellUV(1));
      }
      if (kind === 'stone') { const q = f(-r[3] / 2 + 1.2, 0, W * .6), t = circle(q[0], q[2], 2.1, 20); b.wall('stone', t, base, () => y + h + 1.7); openings(b, circle(q[0], q[2], 2.1, 6), y, { pitch: 2, w: .8, h: 1.9, y0: h - .6, cell: 1 }); b.lathe('shingle', fr(q[0], y + h + 1.6, q[2], 0), 0, 0, [[2.55, 0], [1.2, 1.9], [0, 4]], 20, lin('#5a5c5e')); }
      if (kind === 'victorian') { const u = 0, e = W + K.eave + .05, H = 2.6; for (const s of [1, -1]) { const a = f(u - 2.4 * s, h, s * e), c = f(u + 2.4 * s, h, s * e), t = f(u, h + H, s * e), k = f(u, h + H, 0), a2 = f(u - 2.4 * s, h, 0), c2 = f(u + 2.4 * s, h, 0); b.tri('siding', a, c, t, [0, 0], [2.4, 0], [1.2, 1.3], lin(K.c)); b.quad('shingle', c, c2, k, t, null, lin(K.rc)); b.quad('shingle', a2, a, t, k, null, lin(K.rc)); } }
      nameSign(kind === 'tower' || kind === 'house' ? [] : p, y + h - .75, 3.4);
    }
  }
  // ---------- platform furniture
  const DK = '#24282b', furn = {
    lamp(b, x, y, z, a, S) { const f = fr(x, y, z, a), c = lin(DK), tan = lin('#b7a98f'); b.lathe('paint', f, 0, 0, [[.17, 0], [.17, .12], [.075, .3], [.06, 4.5], [.03, 4.75]], 8, c); b.box('paint', f, -.62, .62, 4.36, 4.43, -.03, .03, c); for (const s of [-.62, .62]) { b.lathe('paint', f, s, 0, [[.3, 4.38], [.3, 4.42], [.25, 4.6], [.13, 4.71], [0, 4.74]], 12, tan); b.lathe('lamp', f, s, 0, [[0, 4.17], [.12, 4.2], [.23, 4.28], [.285, 4.385]], 12); S.halo.push(...f(s, 4.3, 0)); } const g = b, p = (u, v) => f(u, .03, v), r = 3.1; g.quad('pool', p(-r, r), p(r, r), p(r, -r), p(-r, -r)); },
    sign(b, x, y, z, a) { const f = fr(x, y, z, a), c = lin(DK); for (const v of [-1.12, 1.12]) b.box('paint', f, -.04, .04, 0, 2.62, v - .04, v + .04, c); b.box('paint', f, -.035, .035, 2.12, 2.6, -1.1, 1.1, c); const q = uvr('name'); b.quad('sign', f(.04, 2.15, 1.08), f(.04, 2.15, -1.08), f(.04, 2.57, -1.08), f(.04, 2.57, 1.08), q); b.quad('sign', f(-.04, 2.15, -1.08), f(-.04, 2.15, 1.08), f(-.04, 2.57, 1.08), f(-.04, 2.57, -1.08), q); },
    tvm(b, x, y, z, a) { const f = fr(x, y, z, a); b.box('paint', f, -.33, .3, 0, 1.92, -.46, .46, lin('#59646c')); b.box('paint', f, -.36, .42, 1.92, 2.0, -.5, .5, lin(DK)); b.quad('sign', f(.31, .42, .45), f(.31, .42, -.45), f(.31, 1.88, -.45), f(.31, 1.88, .45), uvr('tvm')); },
    clip(b, x, y, z, a) { const f = fr(x, y, z, a); b.box('paint', f, -.05, .05, 0, 1.05, -.06, .06, lin('#8d969b')); b.box('paint', f, -.11, .1, 1.02, 1.42, -.13, .13, lin('#2c3338')); b.quad('sign', f(.106, 1.05, .11), f(.106, 1.05, -.11), f(.106, 1.4, -.11), f(.106, 1.4, .11), uvr('clip')); },
    bench(b, x, y, z, a) { const f = fr(x, y, z, a), c = lin('#33373a'), w = lin('#6d5138'); for (const v of [-.78, 0, .78]) { b.box('paint', f, -.22, .22, .0, .05, v - .03, v + .03, c); b.box('paint', f, -.2, -.14, 0, .85, v - .03, v + .03, c); b.box('paint', f, .12, .18, 0, .42, v - .03, v + .03, c); b.box('paint', f, -.2, .2, .62, .66, v - .025, v + .025, c); } for (const u of [-.1, .02, .14]) b.box('paint', f, u - .05, u + .05, .43, .47, -.9, .9, w); for (const h of [.58, .74]) b.box('paint', f, -.16, -.12, h, h + .11, -.9, .9, w); },
    bin(b, x, y, z, a) { b.lathe('paint', fr(x, y, z, a), 0, 0, [[.24, 0], [.27, .08], [.27, .82], [.29, .83], [.29, .9], [.17, 1.02], [0, 1.04]], 12, lin('#2e4a44')); }
  };
  function shelter(b, s, y, S) {
    let [x, z, a, L, W] = s; const t = d => { const p = fr(x, 0, z, a)(0, 0, d); return lineDist(S.tracks, p[0], p[2]); }; if (t(-1) < t(1)) a += Math.PI; // open side (+v) towards the nearest track
    const f = fr(x, y, z, a), l = L / 2 - .05, w = W / 2 - .05, c = lin('#1d2124'), n = Math.max(1, Math.round(L / 3)), H = 2.55;
    for (let i = 0; i <= n; i++) { const u = -l + i * 2 * l / n; b.box('paint', f, u - .04, u + .04, 0, H, -w - .04, -w + .04, c); if (i % 2 === 0 || i === n) b.box('paint', f, u - .04, u + .04, 0, H, w - .04, w + .04, c); b.box('paint', f, u - .03, u + .03, H - .08, H, -w, w, c); }
    for (const v of [-w, w]) b.box('paint', f, -l, l, H - .1, H, v - .04, v + .04, c); for (const h of [.22, 1.15]) b.box('paint', f, -l, l, h, h + .04, -w - .02, -w + .02, c);
    b.quad('glass', f(-l, .24, -w), f(l, .24, -w), f(l, H - .1, -w), f(-l, H - .1, -w)); for (const u of [-l, l]) { const e = w * .75; b.quad('glass', f(u, .24, -w), f(u, .24, e), f(u, H - .1, e), f(u, H - .1, -w)); b.box('paint', f, u - .02, u + .02, .2, .24, -w, e, c); }
    // low hipped roof as in the Caltrain shelters
    const A = L / 2 + .25, B = W / 2 + .22, R = Math.max(.1, A - B), Y = H + .02, P = Y + .42, rc = lin('#2f3639'), q = [f(-A, Y, B), f(A, Y, B), f(A, Y, -B), f(-A, Y, -B), f(-R, P, 0), f(R, P, 0)]; b.quad('paint', q[0], q[1], q[5], q[4], null, rc); b.quad('paint', q[2], q[3], q[4], q[5], null, rc); b.tri('paint', q[1], q[2], q[5], [0, 0], [1, 0], [1, 1], rc); b.tri('paint', q[3], q[0], q[4], [0, 0], [1, 0], [1, 1], rc); b.quad('paint', q[3], q[2], q[1], q[0], null, lin('#4a5256')); b.box('paint', f, -A, A, Y - .07, Y + .03, B - .03, B + .02, c); b.box('paint', f, -A, A, Y - .07, Y + .03, -B - .02, -B + .03, c); b.box('paint', f, -A - .02, -A + .03, Y - .07, Y + .03, -B, B, c); b.box('paint', f, A - .03, A + .02, Y - .07, Y + .03, -B, B, c);
    for (let u = -l + l / n; u < l; u += 2 * l / n) { b.box('lamp', f, u - .45, u + .45, H - .06, H - .01, -.06, .06); }
    const bl = Math.min(1.9, l * .85); for (const v of [-w + .22, -w + .38]) b.box('paint', f, -bl, bl, .44, .48, v - .06, v + .06, lin('#5f6a70')); for (const u of [-bl + .1, bl - .1]) b.box('paint', f, u - .03, u + .03, 0, .45, -w + .14, -w + .42, c);
    const p = (u, v) => f(u, .03, v); b.quad('pool', p(-l - .8, w + 1), p(l + .8, w + 1), p(l + .8, -w - .6), p(-l - .8, -w - .6));
  }
  function canopy(b, r, y, id) {
    const [x, z, a, L, W] = r.r, f = fr(x, y, z, a), l = L / 2, w = W / 2, H = Math.max(3.6, r.h - .2), dark = lin(id === 'san_francisco' ? '#6d7579' : '#4b5052'), pale = lin(id === 'san_francisco' ? '#e6e7e4' : '#d6d2c6'), n = Math.max(1, Math.round(L / 7.5)), t = .16; if (r.shape === 'gabled' && L < 12) return;
    const sl = (v0, h0, v1, h1) => { const A = f(-l, h0, v0), B = f(l, h0, v0), C = f(l, h1, v1), D = f(-l, h1, v1), up = p => [p[0], p[1] + t, p[2]]; if (v0 < v1) { b.quad('paint', A, B, C, D, null, pale); b.quad('paint', up(D), up(C), up(B), up(A), null, pale); b.quad('paint', D, C, up(C), up(D), null, dark); b.quad('paint', B, A, up(A), up(B), null, dark); b.quad('paint', C, B, up(B), up(C), null, dark); b.quad('paint', A, D, up(D), up(A), null, dark); } };
    if (r.shape === 'butterfly') { sl(-w, H + .45, 0, H); sl(0, H, w, H + .45); } else if (r.shape === 'gabled') { sl(-w, H, 0, H + .5); sl(0, H + .5, w, H); } else if (r.shape === 'skillion') sl(-w, H, w, H + .3); else sl(-w, H, w, H);
    for (let i = 0; i < n; i++) { const u = -l + (i + .5) * L / n; if (W > 3) { b.lathe('paint', f, u, 0, [[.2, 0], [.2, .1], [.11, .2], [.11, H]], 10, dark); for (const s of [1, -1]) { const e = r.shape === 'butterfly' ? .38 : 0; const A = f(u - .05, H - .6, 0), B = f(u + .05, H - .6, 0), C = f(u + .05, H - .06 + e, s * w * .85), D = f(u - .05, H - .06 + e, s * w * .85), A1 = f(u - .05, H, 0), B1 = f(u + .05, H, 0); b.quad('paint', ...(s > 0 ? [A, B, C, D] : [D, C, B, A]), null, dark); b.quad('paint', ...(s > 0 ? [B, B1, C, C] : [C, C, B1, B]), null, dark); b.quad('paint', ...(s > 0 ? [A1, A, D, D] : [D, D, A, A1]), null, dark); } } else for (const v of [-w + .1, w - .1]) b.box('paint', f, u - .05, u + .05, 0, H, v - .05, v + .05, dark); }
    for (let u = -l + 2; u < l - 1; u += 4) { b.box('lamp', f, u - .6, u + .6, H - .09, H - .02, -.42, -.28); const p = (q, v) => f(q, .03, v); b.quad('pool', p(u - 2.4, w), p(u + 2.4, w), p(u + 2.4, -w), p(u - 2.4, -w)); }
  }
  function build(id) {
    const D = DATA[id]; if (!D) throw new Error('unknown station ' + id); mats();
    const [ox, oy, oz] = D.o, rel = a => a.map(p => [p[0] - ox, p[1] - oz]), pr = D.prof, ax = D.ax;
    const Y = p => { const s = Math.max(0, Math.min(23.9999, (p[0] * ax[0] + p[1] * ax[1] + 300) / 25)), i = s | 0; return pr[i] + (pr[i + 1] - pr[i]) * (s - i) - oy; };
    const dense = poly => { const o = []; poly.forEach((a, i) => { o.push(a); const b = poly[(i + 1) % poly.length], s0 = (a[0] * ax[0] + a[1] * ax[1]) / 25, s1 = (b[0] * ax[0] + b[1] * ax[1]) / 25, lo = Math.min(s0, s1), hi = Math.max(s0, s1), k = []; for (let q = Math.ceil(lo + .02); q < hi - .02; q++) k.push((q - s0) / (s1 - s0)); k.sort((x, y) => x - y).forEach(t => o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }); return o; };
    const S = { halo: [], tracks: D.tracks.map(rel), plats: D.plats.map(p => ({ ...p, poly: rel(p.poly) })) }, b = new Build(), TOP = p => Y(p) + .2, uvAx = k => p => [(p[0] * ax[0] + p[1] * ax[1]) * k, (-p[0] * ax[1] + p[1] * ax[0]) * k], conc = lin('#a8a296');
    const cl = lin(DK), rail = (ls, y0) => { for (const l of ls) for (let i = 0; i + 1 < l.length; i++) { const a = l[i], c = l[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < .3) continue; const n = Math.max(1, Math.round(L / 3)); for (let k = 0; k < n; k++) { const p = [a[0] + (c[0] - a[0]) * k / n, a[1] + (c[1] - a[1]) * k / n], q = [a[0] + (c[0] - a[0]) * (k + 1) / n, a[1] + (c[1] - a[1]) * (k + 1) / n], y = y0(p), e = y0(q), l = L / n; b.quad('link', [p[0], y + .05, p[1]], [q[0], e + .05, q[1]], [q[0], e + 1.5, q[1]], [p[0], y + 1.5, p[1]], [0, 0, l * 5, 7.2]); const f = fr(p[0], y, p[1], Math.atan2(q[1] - p[1], q[0] - p[0])); b.box('paint', f, -.03, .03, -.3, 1.56, -.03, .03, cl); b.box('paint', f, 0, l, 1.48, 1.52, -.02, .02, cl); } } };
    const LM = window.Landmark && Landmark[id], X = Object.assign({}, Landmark.palo_alto.materials(), LM && LM.materials && LM.materials()), FL = LM && LM.floor || 'grey';
    for (const p of S.plats) {
      const q = ccw(dense(p.poly)), k = p.surf === 'paver' ? .625 : .333;
      if (p.plain) { b.flat(FL, q, TOP, uvAx(.333)); b.wall('matte', q, a => Y(a) - 1.1, TOP, conc); continue; }
      for (const t of p.top) b.flat(p.surf === 'concrete' || LM && LM.floor ? FL : p.surf, ccw(dense(rel(t))), TOP, uvAx(k)); for (const t of p.yel) b.flat('tact', ccw(dense(rel(t))), a => TOP(a) + .008, uvAx(1.64)); b.wall('matte', q, a => Y(a) - 1.1, TOP, conc); if (!(LM && LM.noFence)) rail(p.fence.map(rel), TOP);
    }
    for (const a of D.aprons) { const q = ccw(dense(rel(a))); b.flat(FL, q, p => TOP(p) - .02, uvAx(.333)); b.wall('matte', q, p => Y(p) - 1.1, p => TOP(p) - .02, conc); }
    if (LM && LM.extra) LM.extra(b, TOP);
    for (const B of D.blds) { if (LM && LM.depot) { const p = rel(B.poly); if (LM.depot(b, p, TOP(p[0]), S, B) !== false) continue; } const p = rel(B.poly), c = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]; building(b, { ...B, poly: p, hall: B.hall && [B.hall[0] - ox, B.hall[1] - oz, ...B.hall.slice(2)], rects: B.rects.map(r => [r[0] - ox, r[1] - oz, r[2], r[3], r[4]]) }, S, B.kind === 'millbrae' ? Y(c) : TOP(c)); }
    for (const r of D.roofs) { const q = [r.r[0] - ox, r.r[1] - oz]; const R = { ...r, r: [...q, ...r.r.slice(2)] }; if (LM && LM.canopy && LM.canopy(b, R, TOP(q), S) !== false) continue; canopy(b, R, TOP(q), id); }
    for (const s of D.shel) { const q = [s[0] - ox, s[1] - oz]; if (LM && LM.shelter && LM.shelter(b, [...q, ...s.slice(2)], TOP(q), S) !== false) continue; shelter(b, [...q, ...s.slice(2)], TOP(q), S); }
    if (LM && LM.N_TRACK) { // painted line behind the tactile strip, gravel and ring fence between the tracks
      const ca = Math.cos(LM.A), sa = Math.sin(LM.A), P = (u, v) => [u * ca - v * sa, u * sa + v * ca], V = p => -p[0] * sa + p[1] * ca, off = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], c = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]), s = ((c[0] - a[0]) * ca + (c[1] - a[1]) * sa) > 0 ? 1 : -1; return [p[0] - (c[1] - a[1]) / L * d * s, p[1] + (c[0] - a[0]) / L * d * s]; });
      const step = (l, n) => { const o = []; for (let i = 0; i + 1 < l.length; i++) { const k = Math.max(1, Math.round(Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]) / n)); for (let j = 0; j < k; j++) o.push([l[i][0] + (l[i + 1][0] - l[i][0]) * j / k, l[i][1] + (l[i + 1][1] - l[i][1]) * j / k]); } o.push(l[l.length - 1]); return o; };
      const [N, So] = S.tracks.slice().sort((a, b) => V(b[1]) - V(a[1])).map(l => step((l[0][0] * ca + l[0][1] * sa) > (l[l.length - 1][0] * ca + l[l.length - 1][1] * sa) ? l.slice().reverse() : l, 3)), yel = lin('#e0a43a');
      for (const [l, s] of [[N, 1], [So, -1]]) { const a = off(l, 3.1 * s), c = off(l, 3.24 * s); for (let i = 0; i + 1 < a.length; i++) { const q = [a[i], a[i + 1], c[i + 1], c[i]]; if (!q.every(p => S.plats.some(k => !k.plain && inside(k.poly, ...p)))) continue; const W = q.map(p => [p[0], TOP(p) + .006, p[1]]); s > 0 ? b.quad('paint', W[3], W[2], W[1], W[0], null, yel) : b.quad('paint', W[0], W[1], W[2], W[3], null, yel); } }
      const near = p => So.reduce((m, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return d < m[0] ? [d, q] : m; }, [1e9])[1], a = off(N, -2.25), mid = Math.abs(LM.N_TRACK - LM.S_TRACK); for (let i = 0; i + 1 < N.length; i++) { const g = p => { const q = near(p), d = Math.hypot(p[0] - q[0], p[1] - q[1]) - 2.25; return [q[0] + (p[0] - q[0]) / (d + 2.25) * 2.25, q[1] + (p[1] - q[1]) / (d + 2.25) * 2.25]; }, c = g(a[i]), e = g(a[i + 1]), W = [c, a[i], a[i + 1], e].map(p => [p[0], Y(p) - .42, p[1]]), u = W.map(p => [p[0] / 2.4, p[2] / 2.4]); for (const t of [[0, 1, 2], [0, 2, 3], [2, 1, 0], [3, 2, 0]]) b.tri('stones', W[t[0]], W[t[1]], W[t[2]], u[t[0]], u[t[1]], u[t[2]], null, [0, 1, 0]); }
      D.fence = [off(So, 3.1).map(p => [p[0] + ox, p[1] + oz])];
    }
    for (const [k, x, z, a] of D.items) if (LM && LM.skip && LM.skip.includes(k)) continue; else if (LM && LM.lamp && k === 'lamp') { const q = [x - ox, z - oz], v = -q[0] * Math.sin(LM.A) + q[1] * Math.cos(LM.A); LM.lamp(b, fr(q[0], TOP(q), q[1], LM.A), v < 0, S, a); } else furn[k](b, x - ox, TOP([x - ox, z - oz]), z - oz, a, S);
    // green panels on the platform where the doors of the two bike cars open; the picture faces the track
    for (const [x, z, a] of D.bikes || []) { const c = Math.cos(a), s = Math.sin(a), p = (u, v) => { const q = [x - ox + c * u - s * v, z - oz + s * u + c * v]; return [q[0], TOP(q) + .022, q[1]]; }; b.quad('bike', p(-.7, -1.6), p(-.7, 1.6), p(.7, 1.6), p(.7, -1.6)); }
    // boards
    const st = boards[id] || (boards[id] = { data: null, inst: new Set() }), B = {}, face = (f, key, w, h, y0, d) => { const m = 'board' + key; B[key] = B[key] || boardMat(key); for (const s of [1, -1]) if (s > 0 || key !== 'big') b.quad(m, f(d * s, y0, w / 2 * s), f(d * s, y0, -w / 2 * s), f(d * s, y0 + h, -w / 2 * s), f(d * s, y0 + h, w / 2 * s)); }, ink = lin('#0f1113');
    for (const [x, z, a, w, d] of D.boards) { const q = [x - ox, z - oz], f = fr(q[0], TOP(q), q[1], a), h = w / 2, y0 = 2.5, m = .07; b.box('paint', f, -.13, .13, y0 - m, y0 + h + m, -w / 2 - m, w / 2 + m, ink); b.box('paint', f, -.3, .3, y0 + h + m, y0 + h + m + .035, -w / 2 - m, w / 2 + m, ink); b.lathe('paint', f, 0, 0, [[.16, 0], [.16, .06], [.065, .08], [.065, y0]], 10, ink); face(f, d, w, h, y0, .14); }
    if (D.big.length) { const [x, z, a] = D.big, q = [x - ox, z - oz], f = fr(q[0], TOP(q), q[1], a), sf = id === 'san_francisco', w = sf ? 5.2 : 4.6, h = w / 2, y0 = sf ? 2.9 : 2.35, o = sf ? 1.35 : 0; const g = (u, k, v) => f(u + o, k, v); b.box('paint', g, -.22, .1, y0 - .12, y0 + h + .12, -w / 2 - .12, w / 2 + .12, ink); b.box('paint', g, -.22, .4, y0 + h + .12, y0 + h + .17, -w / 2 - .12, w / 2 + .12, ink); if (sf) for (const v of [-w / 2 + .3, w / 2 - .3]) b.box('paint', g, -.12, .0, 0, y0, v - .06, v + .06, ink); face(g, 'big', w, h, y0, .11); }
    const sign = signs(D.name), group = new T.Group(), extra = { sign, other: elsewhere(), bike: bikeMat(), ...X }; for (const k in B) extra['board' + k] = B[k].mat;
    // on the fence, facing each platform: which trains leave from the other one
    const spot = k => { const q = D.stand.find(q => q.dir === k); return q && [q.pos[0] - ox, q.pos[2] - oz]; }, sN = spot('N'), sS = spot('S');
    const other = (p, q, f) => { if (!sN || !sS) return; const nx = p[1] - q[1], nz = q[0] - p[0], on = c => (c[0] - p[0]) * nx + (c[1] - p[1]) * nz, a = on(sN), c = on(sS); if (a * c >= 0) return; // both directions share this side
      for (const s of [1, -1]) { const north = a * s > 0, v = north ? .5 : 0, t = .06 * s; b.quad('other', f(1.2 - 1.05 * s, .52, t), f(1.2 + 1.05 * s, .52, t), f(1.2 + 1.05 * s, 1.22, t), f(1.2 - 1.05 * s, 1.22, t), [0, v, 1, v + .5]); } };
    // picket fence between the tracks, with a caution sign every so often
    const pan = []; for (const l0 of D.fence || D.pickets) { const l = rel(l0), cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const at = d => { let i = 1; while (i < l.length - 1 && cum[i] < d) i++; const t = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; }; for (let d = 0, n = 0; d + 2.4 < cum[cum.length - 1]; d += 2.4, n++) { const p = at(d), q = at(d + 2.4); pan.push([p, q]); if (n % 7 === 3) other(p, q, fr(p[0], Y(p) - .45, p[1], Math.atan2(q[1] - p[1], q[0] - p[0]))); if (n % 14 === 7) { const f = fr(p[0], Y(p) - .45, p[1], Math.atan2(q[1] - p[1], q[0] - p[0])); for (const s of [1, -1]) b.quad('sign', f(1.2 - .4 * s, .42, .03 * s), f(1.2 + .4 * s, .42, .03 * s), f(1.2 + .4 * s, 1.0, .03 * s), f(1.2 - .4 * s, 1.0, .03 * s), uvr('warn')); } } }
    b.meshes(group, extra); const inst = [], mt = new T.Matrix4(), qt = new T.Quaternion(), e = new T.Euler();
    const add = (geo, mat, list, f) => { if (!list.length) return; const m = new T.InstancedMesh(geo, mat, list.length); list.forEach((v, i) => m.setMatrixAt(i, f(v))); m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; inst.push(m); group.add(m); };
    add(picket(), M.paint, pan, ([p, q]) => { const y = Y(p), y2 = Y(q), L = Math.hypot(q[0] - p[0], q[1] - p[1]); return mt.compose(new T.Vector3(p[0], y - .45, p[1]), qt.setFromEuler(e.set(0, -Math.atan2(q[1] - p[1], q[0] - p[0]), Math.atan2(y2 - y, L), 'YXZ')), new T.Vector3(L / 2.4, 1, 1)); });
    for (const k of [0, 1]) { const l = D.trees.filter((t, i) => i % 2 === k && !(LM && (LM.noTrees || (LM.CEDARS || []).some(c => Math.hypot(t[0] - ox - c[0], t[1] - oz - c[1]) < 5)))), put = ([x, z, s]) => { const q = [x - ox, z - oz]; return mt.compose(new T.Vector3(q[0], Y(q) - .3, q[1]), qt.setFromEuler(e.set(0, (x * 7 + z * 3) % 6.28, 0)), new T.Vector3(s, s * (.92 + (Math.abs(x * 10) % 10) / 50), s)); }; if (l.length) { const [w, f] = tree(k); add(w, M.paint, l, put); add(f, M.leaf, l, put); } }
    if (LM && LM.CEDARS) { const put = ([x, z, s]) => mt.compose(new T.Vector3(x, Y([x, z]) - .4, z), qt.setFromEuler(e.set(0, x * 7 % 6.28, 0)), new T.Vector3(s, s * 1.04, s)), w = new Build(), h = new T.Group(); w.lathe('w', fr(0, 0, 0, 0), 0, 0, [[.34, -.6], [.27, 1.2], [.2, 6], [.04, 15.6]], 9, lin('#5a4c3f')); w.meshes(h, { w: M.paint }); add(h.children[0].geometry, M.paint, LM.CEDARS, put); add(Landmark.palo_alto.cedar(), X.needle, LM.CEDARS, put); }
    if (S.halo.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(S.halo, 3)); const p = new T.Points(g, M.halo); p.onBeforeRender = () => { M.halo.size = 1.9 * group.matrixWorld.getMaxScaleOnAxis(); }; p.renderOrder = 3; group.add(p); }
    const me = { sign, B }; (live[id] = live[id] || new Set()).add(me); for (const k in B) drawBoard(B[k], k, st.data);
    group.name = 'station-' + id; group.userData = { origin: D.o.slice(), stand: D.stand, osm: D.osm, dispose() { group.traverse(o => { if (o.geometry && !Object.values(G).flat().includes(o.geometry)) o.geometry.dispose(); }); inst.forEach(m => m.dispose()); sign.map.dispose(); sign.dispose(); for (const k in B) { B[k].tex.dispose(); B[k].mat.dispose(); } live[id].delete(me); if (group.parent) group.parent.remove(group); } };
    return group;
  }
  window.Stations = {
    ids: [], load: url => fetch(url || 'stations.json').then(r => { if (!r.ok) throw new Error('stations.json ' + r.status); return r.json(); }).then(d => { DATA = d; Stations.ids = Object.keys(d); return d; }),
    build, setNight(f) { night = Math.max(0, Math.min(1, f)); applyNight(); },
    setBoard(id, data) { (boards[id] = boards[id] || {}).data = data; let n = 0; for (const s of live[id] || []) for (const k in s.B) if (drawBoard(s.B[k], k, data)) n++; return n; },
    info: id => DATA && DATA[id],
    poleCap(x, z) { let m = 99; for (const id in window.Landmark || {}) { const L = Landmark[id], D = DATA && DATA[id]; if (!L.CAP || !D) continue; const c = Math.cos(L.A), s = Math.sin(L.A), dx = x - D.o[0], dz = z - D.o[2], u = dx * c + dz * s, v = -dx * s + dz * c; for (const [u0, u1, v0, v1, h] of L.CAP) if (u > u0 && u < u1 && v > v0 && v < v1) m = Math.min(m, h); } return m; }, // room under bridges
    noTree(x, z) { for (const id in DATA || {}) { const D = DATA[id]; if (Math.hypot(x - D.o[0], z - D.o[2]) < 320 && (lineDist(D.tracks, x, z) < 3.2 || D.plats.some(p => inside(p.poly, x, z)))) return true; } return false; },
    onPlatform(x, z) { for (const id in DATA || {}) { const D = DATA[id]; const L = window.Landmark && Landmark[id]; if (L && L.CLEAR && L.CLEAR.some(c => Math.hypot(x - D.o[0] - c[0], z - D.o[2] - c[1]) < c[2])) return true; if (Math.hypot(x - D.o[0], z - D.o[2]) < 300 && D.plats.some(p => !p.plain && inside(p.poly, x, z))) return true; } return false; },
    floor(id, x, z) { const D = DATA[id], q = (x - D.o[0]) * D.ax[0] + (z - D.o[2]) * D.ax[1], s = Math.max(0, Math.min(23.9999, (q + 300) / 25)), i = s | 0; return D.prof[i] + (D.prof[i + 1] - D.prof[i]) * (s - i) + .2; }
  };
})();
