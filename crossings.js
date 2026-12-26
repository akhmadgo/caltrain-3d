// Road crossings: real places from OpenStreetMap. Lights flash and the gates come down when a train is about 25 seconds away.
// Crossings.init(scene, height, distanceAlong), .update({ camera, trains, dt, night }) with trains [{ shape, d, half, speed, stopped }]
(function () {
  const T = THREE, UP = 1.48, built = new Map(); let list = [], scene, height, along, S = null, t = 0;
  const std = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c).convertSRGBToLinear(), roughness: .8, metalness: 0, envMapIntensity: .5 }, o));
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const x = new T.CanvasTexture(c); x.encoding = T.sRGBEncoding; x.anisotropy = 8; return x; };
  function shared() {
    if (S) return S; const glow = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,90,70,1)'); q.addColorStop(.25, 'rgba(255,40,30,.5)'); q.addColorStop(1, 'rgba(255,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const words = (a) => tex(512, 64, (g, w, h) => { g.fillStyle = '#f4f4f1'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = '700 46px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(a, w / 2, h / 2 + 3, w - 30); });
    const lit = () => new T.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }), halo = () => new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    return S = { road: std('#4b4c4e', { roughness: .95, vertexColors: true, transparent: true }), panel: std('#85857f', { roughness: .9 }), paint: std('#e9e9e4'), steel: std('#aab0b3', { roughness: .45, metalness: .6 }), black: std('#141516', { roughness: .6 }), box: std('#b9bdbd'), off: std('#4a0f0c', { roughness: .3 }), red: std('#c4201f', { roughness: .5 }), white: std('#f1f1ed', { roughness: .5 }), a: lit(), b: lit(), ha: halo(), hb: halo(), one: std('#ffffff', { map: words('RAILROAD') }), two: std('#ffffff', { map: words('CROSSING') }), cube: new T.BoxGeometry(1, 1, 1), pole: new T.CylinderGeometry(1, 1, 1, 12), disc: new T.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2) };
  }
  function make(c) {
    const s = shared(), [x, z, y, ra, ta, hw, half] = c, G = new T.Group(), sk = Math.max(.5, Math.abs(Math.sin(ra - ta))), edge = half + 2.3 / sk, gate = half + 4 / sk, end = gate + 13, own = [];
    G.position.set(x / 1000, y / 1000, z / 1000); G.scale.setScalar(.001); G.rotation.y = -ra; // local x runs along the road, z across it
    const put = (p, g, m, X, Y, Z, a, b, d) => { const o = new T.Mesh(g, m); o.position.set(X, Y, Z); o.scale.set(a, b, d); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    const down = u => height((x + Math.cos(ra) * u) / 1000, (z + Math.sin(ra) * u) / 1000) * 1000 - y + .06;
    // road over the rails, then ramps down to the street
    const strip = (pts, w, m, lift) => { const P = [], I = []; pts.forEach(([u, h], i) => { P.push(u, h + lift, -w, u, h + lift, w); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } }); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (m === s.road) g.setAttribute('color', new T.Float32BufferAttribute(pts.flatMap((_, i) => { const a = i && i < pts.length - 1 ? 1 : 0; return [1, 1, 1, a, 1, 1, 1, a]; }), 4)); g.setIndex(I); g.computeVertexNormals(); own.push(g); const o = new T.Mesh(g, m); o.receiveShadow = true; G.add(o); return o; };
    const lo = u => Math.max(-1.2, Math.min(.25, down(u))), line = [[-end, lo(-end)], [-gate - 1, (lo(-end) - .1) * .35], [-edge, -.03], [edge, -.03], [gate + 1, (lo(end) - .1) * .35], [end, lo(end)]];
    strip(line, hw, s.road, 0); strip([[-edge, -.03], [edge, -.03]], hw, s.panel, .012);
    for (const q of [-1, 1]) { const h = (lo(q * end) - .1) * .35 + .03, bar = put(G, s.cube, s.paint, q * (gate + 1.6), h, -q * hw / 2, .55, .02, hw - .5); bar.castShadow = false; }
    const arms = [], A = [], B = [], sp = [];
    for (const q of [-1, 1]) { // q = -1 faces traffic heading along +x; its gate stands on that driver's right
      const g = new T.Group(); g.position.set(q * gate, -.35, -q * (hw + .9)); if (q > 0) g.rotation.y = Math.PI; G.add(g); // inside g, traffic comes from -x and the road lies toward -z
      put(g, s.pole, s.steel, 0, 2.2, 0, .07, 4.6, .07); put(g, s.cube, s.box, .1, .25, 0, .7, .5, .7); put(g, s.cube, s.box, .02, 1.25, -.05, .42, .62, .4);
      for (const [m, r] of [[s.one, .79], [s.two, -.79]]) { const o = put(g, s.cube, m, -.11 - (r > 0 ? .03 : 0), 3.85, 0, 1.45, .2, .02); o.rotation.set(0, -Math.PI / 2, r, 'YXZ'); }
      put(g, s.cube, s.steel, -.02, 2.75, 0, .06, .06, 1.5);
      for (const [k, L] of [[-1, A], [1, B]]) { const d = put(g, s.disc, s.black, -.06, 2.75, k * .52, .3, .3, .04); d.rotation.y = Math.PI / 2; const l = put(g, s.disc, s.off, -.12, 2.75, k * .52, .115, .115, .06); l.rotation.y = Math.PI / 2; l.castShadow = false; L.push(l); const h = new T.Sprite(k < 0 ? s.ha : s.hb); h.position.set(-.3, 2.75, k * .52); h.scale.setScalar(1.5); h.visible = false; g.add(h); sp.push([h, k]); }
      const arm = new T.Group(), n = Math.max(6, Math.round(hw * .96 / .8)), len = hw * .96 + .9; arm.position.set(-.28, 1.3, 0); g.add(arm); for (let i = 0; i < n; i++) put(arm, s.cube, i % 2 ? s.red : s.white, 0, 0, -(i + .5) * len / n, .05, .12, len / n); put(arm, s.cube, s.black, 0, 0, .55, .12, .34, .7);
      for (let i = 1; i <= 3; i++) { const l = put(arm, s.disc, s.off, 0, .13, -len * i / 3 + .15, .06, .06, .1); l.rotation.y = Math.PI / 2; l.castShadow = false; (i % 2 ? A : B).push(l); }
      arms.push(arm);
    }
    scene.add(G); return { c, G, arms, A, B, sp, own, f: null, on: false, wait: 0, d: {}, phase: null };
  }
  const paces = {}, pace = q => paces[q.id] = q.id in paces ? paces[q.id] + (q.speed - paces[q.id]) * .06 : q.speed; // smoothed, the raw figure jumps between frames
  const drop = (k, o) => { scene.remove(o.G); o.own.forEach(g => g.dispose()); built.delete(k); };
  window.Crossings = {
    async init(sc, h, al) { scene = sc; height = h; along = al; const r = await fetch('crossings.json'); if (r.ok) list = await r.json(); },
    get list() { return list; }, built,
    nearest: null, // metres to the closest ringing crossing, for the bell
    update({ camera, trains, dt, rate = 1 }) {
      t += dt; const p = camera.position; let near = null;
      list.forEach((c, i) => { const d = Math.hypot(c[0] / 1000 - p.x, c[1] / 1000 - p.z, p.y - c[2] / 1000), o = built.get(i); if (!o && d < 1.1) built.set(i, make(c)); else if (o && d > 1.5) drop(i, o); });
      const speeds = trains.map(q => Object.assign(q, { v: pace(q) })); const flash = Math.floor(t / .55) % 2;
      for (const o of built.values()) {
        const due = speeds.some(q => { let x = o.d[q.shape]; if (x === undefined) x = o.d[q.shape] = along(q.shape, o.c[0], o.c[1]); if (x === null) return false; const gap = x - q.d; return gap > -(q.half + 12) && gap - q.half < (q.stopped ? 60 : Math.max(120, q.v * 25)); }); o.held = due ? 0 : (o.held || 0) + dt * rate; o.on = due || (o.on && o.held < 2.5);
        if (o.f === null) { o.f = o.on ? 0 : 1; o.wait = 0; } o.wait = o.on ? o.wait + dt * rate : 0;
        o.f = Math.max(0, Math.min(1, o.f + (o.on ? (o.wait > 3 ? -1 : 0) : 1) * dt * rate / 7)); const e = o.f * o.f * (3 - 2 * o.f); for (const a of o.arms) a.rotation.x = UP * e;
        const ph = o.on || o.f < 1 ? flash : -1; if (ph !== o.phase) { o.phase = ph; o.A.forEach(l => { l.material = ph === 0 ? S.a : S.off; }); o.B.forEach(l => { l.material = ph === 1 ? S.b : S.off; }); o.sp.forEach(([h, k]) => { h.visible = ph === (k < 0 ? 0 : 1); }); }
        if (ph >= 0) { const d = o.G.position.distanceTo(p) * 1000; if (near === null || d < near) near = d; }
      }
      this.nearest = near;
    }
  };
})();
