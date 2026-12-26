// Caltrain's 7-car Stadler KISS electric set, modelled in metres from side and front photos.
// Each car is a lofted shell with a painted side texture. Car origin: rail height, middle of the car, +z towards its front.
(function () {
  const T = THREE, LEN = 24.6, PITCH = 25.4, NOSE = 3.9, BOT = .42, TOP = 4.83;
  const half = [[1.40, BOT], [1.50, .75], [1.50, 1.5], [1.50, 2.3], [1.50, 3.1], [1.49, 3.7], [1.43, 4.12], [1.28, 4.45], [1.02, 4.66], [.62, 4.78], [0, TOP]];
  const arc = [0]; for (let i = 1; i < half.length; i++) arc.push(arc[i - 1] + Math.hypot(half[i][0] - half[i - 1][0], half[i][1] - half[i - 1][1]));
  const ARC = arc[arc.length - 1];
  // Point on the shell: k = profile index 0..20 (left skirt, roof, right skirt), n = 0..1 along the nose
  function shell(k, n, out) {
    const m = k <= 10 ? k : 20 - k, s = k <= 10 ? 1 : -1; let [x, y] = half[m];
    if (n > 0) {
      const top = TOP - 2.55 * Math.pow(n, 2.1), wide = Math.sqrt(1 - .34 * Math.pow(n, 4));
      y = BOT + (y - BOT) * (top - BOT) / (TOP - BOT); x *= wide;
    }
    return out ? out.set(x * s, y, 0) : [x * s, y];
  }

  // ---- paint. Two rows, left side above right side; each row runs skirt (bottom) to roof centre (top).
  const PX = 2048 / LEN, ROW = 512, PY = ROW / ARC, RED = '#d3222b', WHITE = '#eceeee', GREY = '#566068', DARK = '#14181c';
  function paint(kind, number, glow) {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d');
    for (let row = 0; row < 2; row++) {
      g.save(); g.beginPath(); g.rect(0, row * ROW, 2048, ROW); g.clip();
      // x in metres from this side's left end, y in metres above the rail
      const Y = y => row * ROW + ROW - (y - BOT) * PY, box = (x, y, w, h, col, r) => { g.fillStyle = col; const a = [x * PX, Y(y + h), w * PX, h * PY]; if (r) { g.beginPath(); g.roundRect(...a, r * PX); g.fill(); } else g.fillRect(...a); };
      const noseLeft = row === 1, flip = kind === 'cab' && !noseLeft, X = (x, w) => flip ? LEN - x - w : x; // cab layout is measured from the nose
      const lamp = glow ? '#ffe2a8' : null;
      if (glow) { g.fillStyle = '#000'; g.fillRect(0, row * ROW, 2048, ROW); }
      else {
        box(0, 0, LEN, 7, WHITE); box(0, 4.42, LEN, 3, RED); box(0, 5.35, LEN, 3, '#8d959a');
        box(0, 0, LEN, 1.02, GREY); box(0, 1.02, LEN, .1, RED);
        g.fillStyle = '#0002'; for (const x of [.02, LEN - .04]) g.fillRect(x * PX, row * ROW, 2, ROW);
      }
      const win = (x, y, w, h) => { const a = X(x, w); if (glow) { box(a + .04, y + .04, w - .08, h - .08, lamp, .08); return; } box(a, y, w, h, '#26323b', .09); g.save(); g.globalAlpha = .35; box(a + .05, y + h * .55, w - .1, h * .4, '#7f9aab', .06); g.restore(); };
      const band = (x, y, w, h, n) => { if (!glow) box(X(x, w), y, w, h, DARK, .12); const p = w / n; for (let i = 0; i < n; i++) win(x + i * p + .1, y + .09, p - .2, h - .18); };
      const door = x => { const w = 1.4, a = X(x, w); if (!glow) { box(a - .05, .62, w + .1, 2.3, '#9aa3a8'); box(a, .66, w, 2.22, '#dfe3e4'); box(a + w / 2 - .015, .66, .03, 2.22, '#555'); box(a, .66, w, .1, '#e8c22a'); } win(x + .14, 1.35, .42, 1.25); win(x + w - .56, 1.35, .42, 1.25); };
      const hatch = (x, w) => { if (!glow) { const a = X(x, w); g.strokeStyle = '#9aa1a5'; g.lineWidth = 2; g.strokeRect(a * PX, Y(3.62), w * PX, 1.95 * PY); } win(x + w / 2 - .32, 2.35, .64, .85); };
      const logo = x => { if (glow) return; const w = 1.5, a = X(x, w); g.fillStyle = '#e03a22'; g.beginPath(); g.arc((a + 1.02) * PX, Y(2.98), .42 * PX, 0, 7); g.fill(); g.font = `800 ${.36 * PX}px "Archivo Variable",Arial`; g.textAlign = 'left'; g.fillStyle = '#1b1f22'; g.fillText('Cal', (a - .02) * PX, Y(2.85)); g.fillStyle = '#fff'; g.fillText('train', (a + .64) * PX, Y(2.85)); };
      if (kind === 'cab') {
        if (!glow) { // red cab sweeping back to white, white lower face
          const P = (x, y) => g.lineTo((flip ? LEN - x : x) * PX, Y(y)); g.fillStyle = RED; g.beginPath(); P(0, 7); P(9.2, 7); P(9.2, 4.42); P(7.6, 4.3); P(6.7, 3.9); P(4.3, 1.55); P(3.6, 1.25); P(0, 1.25); g.fill();
          g.fillStyle = WHITE; g.beginPath(); P(0, 1.35); P(3.7, 1.35); P(4.3, 1.12); P(4.3, .3); P(0, .3); g.fill();
          g.font = `700 ${.5 * PX}px "Archivo Variable",Arial`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(number, (flip ? LEN - 3.35 : 3.35) * PX, Y(1.65));
          g.fillStyle = DARK; g.beginPath(); P(1.75, 2.35); P(3.4, 2.3); P(3.4, 3.35); P(2.7, 3.35); g.fill();
        }
        win(3.65, 2.3, .95, 1.0); hatch(5.6, 1.35); logo(7.5); door(8.9); band(8.6, 3.42, 11.4, .82, 9); band(11, 1.28, 6.9, .8, 6); door(18.6); win(21.6, 2.2, .7, .9);
      } else {
        hatch(2.6, 1.3); win(1, 2.2, .75, .9); logo(4.35); door(6); band(5.6, 3.42, 12.9, .82, 10); band(8, 1.28, 7.6, .8, 6); door(16.6); hatch(19.4, 1.3); win(22, 2.2, .75, .9);
        if (!glow) { g.font = `600 ${.26 * PX}px "Archivo Variable",Arial`; g.fillStyle = '#fff'; g.fillText(number, 23 * PX, Y(.75)); }
      }
      g.restore();
    }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }

  function loft(kind) { // rings along the car; the cab's front end is the nose
    const zs = [-LEN / 2, -LEN / 4, 0, LEN / 4], cab = kind === 'cab'; if (cab) for (let i = 0; i <= 18; i++) zs.push(LEN / 2 - NOSE + NOSE * i / 18); else zs.push(LEN / 2);
    const P = [], U = [], I = [], tmp = new T.Vector3();
    for (const side of [0, 1]) for (const z of zs) { const base = P.length / 3; for (let m = 0; m <= 10; m++) { const n = cab ? Math.max(0, (z - LEN / 2 + NOSE) / NOSE) : 0; shell(side ? 20 - m : m, n, tmp); P.push(tmp.x, tmp.y, z);
      const along = z / LEN + .5, u = side ? along : 1 - along, v = arc[m] / ARC; U.push(u, side ? .5 + v / 2 : v / 2); }
      if (z !== zs[0]) for (let m = 0; m < 10; m++) { const a = base - 11 + m, b = base + m; side ? I.push(a, b, a + 1, b, b + 1, a + 1) : I.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    return g;
  }
  function patch(k0, k1, n0, n1, lift, nk, nn) { // a piece of the nose surface, raised slightly: glass, lights, white mask
    const P = [], I = [], a = new T.Vector3(), b = new T.Vector3(); nk = nk || 10; nn = nn || 12;
    for (let j = 0; j <= nn; j++) for (let i = 0; i <= nk; i++) {
      const f = j / nn, n = n0 + (n1 - n0) * f, lo = typeof k0 === 'function' ? k0(f) : k0, hi = typeof k1 === 'function' ? k1(f) : k1, k = lo + (hi - lo) * i / nk, q = Math.min(19, Math.floor(k)); shell(q, n, a); shell(q + 1, n, b); a.lerp(b, k - q);
      P.push(a.x * (1 + lift * .3), a.y + lift, LEN / 2 - NOSE + NOSE * n + lift * .8); if (i && j) { const c = j * (nk + 1) + i, w = nk + 1; I.push(c - w - 1, c - 1, c - w, c - w, c - 1, c); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function merge(list) { // [geometry, x, y, z, sx, sy, sz, rotX, rotZ] into one
    const P = [], N = [], m = new T.Matrix4(), e = new T.Euler(), q = new T.Quaternion();
    for (const [g0, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0] of list) { const g = (g0.index ? g0.toNonIndexed() : g0.clone()); m.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(rx, 0, rz)), new T.Vector3(sx, sy, sz)); g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
  }
  const B = new T.BoxGeometry(1, 1, 1), W = new T.CylinderGeometry(.46, .46, .13, 20).rotateZ(Math.PI / 2), A = new T.CylinderGeometry(.08, .08, 1.5, 8).rotateZ(Math.PI / 2);
  function under(cab) {
    const L = []; for (const z of [-8.6, 8.2]) { for (const d of [-1.25, 1.25]) { L.push([A, 0, .46, z + d]); for (const x of [-.75, .75]) L.push([W, x, .46, z + d]); } for (const x of [-1, 1]) { L.push([B, x, .6, z, .16, .26, 3.5]); L.push([B, x * 1.08, .5, z, .2, .5, .7]); } L.push([B, 0, .62, z, 1.9, .25, .8]); }
    L.push([B, 0, .55, 0, 2.6, .5, 11.5]); for (const s of cab === null ? [] : cab ? [-1] : [-1, 1]) L.push([B, 0, 2.35, s * (LEN / 2 + .2), 2.3, 3.5, .5]);
    if (cab) L.push([B, 0, .85, LEN / 2 + .1, .35, .35, .7], [B, 0, .5, LEN / 2 - .5, 2.1, .3, .5]); return merge(L);
  }
  const roof = () => merge([[B, 0, 4.88, -9.2, 1.7, .32, 3.4], [B, 0, 4.88, 9, 1.7, .32, 3.4], [B, 0, 4.92, -9.2, 1.1, .34, 1.2], [B, .6, 4.86, 0, .12, .1, 14]]);
  const panto = () => merge([[B, 0, 5, 0, 1.5, .1, 2], [B, 0, 5.4, .55, .1, .1, 1.7, -.55], [B, -.3, 5.95, .5, .05, .05, 1.9, .5], [B, .3, 5.95, .5, .05, .05, 1.9, .5], [B, 0, 6.42, -.35, 1.7, .05, .3], [B, .5, 5.05, -.8, .12, .35, .12], [B, -.5, 5.05, -.8, .12, .35, .12]]);

  const std = o => { const m = new T.MeshStandardMaterial(o); m.color.convertSRGBToLinear(); return m; }, glow = [];
  const parts = {};
  function setup() {
    const body = (kind, num) => { const m = std({ map: paint(kind, num), emissiveMap: paint(kind, num, true), emissive: 0xffffff, emissiveIntensity: 0, roughness: .32, metalness: .15 }); glow.push(m); return m; };
    parts.cabG = loft('cab'); parts.midG = loft('mid'); parts.cabM = body('cab', '321'); parts.midM = body('mid', '3211');
    parts.under = under(false); parts.underCab = under(true); parts.dark = std({ color: 0x23272b, roughness: .85 }); parts.roof = roof(); parts.roofM = std({ color: 0x7d858a, roughness: .7 }); parts.panto = panto();
    parts.mask = patch(6.2, 13.8, .02, 1, .035, 14, 20); parts.maskM = std({ color: 0xf0f1f1, roughness: .3, side: T.DoubleSide });
    parts.glass = patch(f => 7.2 - f * .5, f => 12.8 + f * .5, .34, .9, .06, 14, 12); parts.glassM = std({ color: 0x0c1115, roughness: .08, metalness: .6, side: T.DoubleSide });
    // flat front below the windshield: white bumper, dark grilles, coupler pocket
    const tip = []; for (let k = 0; k <= 20; k++) tip.push(new T.Vector2(...shell(k, 1))); parts.tip = new T.ShapeGeometry(new T.Shape(tip)).translate(0, 0, LEN / 2 + .035); parts.tipM = std({ color: 0xf0f1f1, roughness: .35, side: T.DoubleSide });
    const z = LEN / 2 + .06; parts.grille = merge([[B, 0, .72, z, .8, .5, .06], [B, -.78, .75, z, .42, .4, .06], [B, .78, .75, z, .42, .4, .06], [B, -.78, 1.42, z, .62, .22, .05, 0, -.16], [B, .78, 1.42, z, .62, .22, .05, 0, .16]]);
    parts.lamps = merge([[B, -.82, 1.44, z + .03, .34, .1, .05, 0, -.16], [B, .82, 1.44, z + .03, .34, .1, .05, 0, .16], [B, 0, 4.62, LEN / 2 - NOSE + 1.25, .5, .1, .12]]);
    parts.head = new T.MeshBasicMaterial({ color: 0xfffbe8 }); parts.tail = new T.MeshBasicMaterial({ color: 0xff1a1a });
    // South County diesel: gallery cars and an F40-style locomotive, simpler shapes
    parts.gal = std({ color: 0xb9bfc3, roughness: .35, metalness: .6 }); parts.red = std({ color: 0xc8202c, roughness: .5 }); parts.win = std({ color: 0x1b2329, emissive: 0xffdca0, emissiveIntensity: 0, roughness: .2 }); glow.push(parts.win);
    parts.galBody = merge([[B, 0, 2.75, 0, 3, 4.1, 25.4], [B, 0, 4.85, 0, 2.4, .2, 25.2]]); parts.galWin = merge([[B, 0, 2.2, 0, 3.03, .62, 17], [B, 0, 3.75, 0, 3.03, .5, 19]]); parts.galRed = merge([[B, 0, 1.35, 0, 3.02, .3, 25.42]]);
    parts.loco = merge([[B, 0, 2.7, -1.2, 2.9, 3.5, 14.6], [B, 0, 2.55, 6.6, 3, 3.6, 1.8], [B, 0, 1.75, 7.8, 2.8, 2, 1.2], [B, 0, 4.55, -3, 1.6, .3, 7]]); parts.locoRed = merge([[B, 0, 1.75, 8.42, 2.82, .9, .04], [B, 0, 1.15, -1.2, 2.93, .35, 14.62], [B, 0, 1.15, 7.2, 3.02, .35, 2.5]]); parts.bogies = under(null); parts.locoWin = merge([[B, 0, 3.55, 7.0, 2.6, .8, 1.06], [B, 0, 3.5, 6.6, 3.04, .7, 1.1]]);
  }
  let ready = false;
  const add = (c, g, m) => { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; c.add(o); return o; };
  // forward = +z. A set is a list of cars; the rear cab car is turned round.
  window.Train = {
    PITCH, glow, setup, count: d => d ? 5 : 7,
    build(diesel) {
      if (!ready) { setup(); ready = true; } const cars = [];
      for (let i = 0; i < (diesel ? 5 : 7); i++) {
        const c = new T.Group(), p = parts;
        if (diesel) { if (!i) { add(c, p.loco, p.gal); add(c, p.locoWin, p.win); add(c, p.bogies, p.dark); add(c, p.locoRed, p.red); const l = add(c, p.lamps, p.head); l.position.z = -3.9; } else { add(c, p.galBody, p.gal); add(c, p.galWin, p.win); add(c, p.galRed, p.red); add(c, p.under, p.dark); } }
        else { const cab = i === 0 || i === 6, r = new T.Group(); c.add(r); if (i === 6) r.rotation.y = Math.PI;
          add(r, cab ? p.cabG : p.midG, cab ? p.cabM : p.midM); add(r, cab ? p.underCab : p.under, p.dark); if (!cab) add(r, p.roof, p.roofM); if (i === 2 || i === 5) add(r, p.panto, p.dark);
          if (cab) { add(r, p.mask, p.maskM); add(r, p.glass, p.glassM); add(r, p.tip, p.tipM); add(r, p.grille, p.dark); add(r, p.lamps, i ? p.tail : p.head); } }
        cars.push(c);
      }
      return cars;
    }
  };
})();
