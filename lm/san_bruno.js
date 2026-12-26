// San Bruno modelled from photographs of 2018 to 2026: raised grey platforms, silver shelters with milky glass and tilted roofs, silver lamps and railings on a cream parapet, two lift towers.
// Frame: u runs north along the tracks, v runs east, h is up from the platform.
window.Landmark = window.Landmark || {}; Landmark.san_bruno = (function () {
  const K = Landmark.kit, lin = K.lin, id = 'san_bruno', A = -2.00138, SILVER = '#7f868b', CREAM = '#b9a988';
  function materials() {
    const D = Stations.info(id); if (D.plats.some(p => p.fence.length)) K.prune(id, (k, u, v) => !(k === 'tvm' || Math.abs(Math.abs(u) - 50.5) < 5.6 && k !== 'lamp'));
    K.drop(id, 'fence'); K.move(id, { 0: [-36.2, 6.3, -80, 5.3], 1: [27, -6.2, 72, -5] }, { 0: [-43.2, 7.6], 3: [39, -6.6] }); // a shelter and its board ahead of the viewer
    return K.once(id, () => ({
      pale: K.std({ roughness: .92, map: K.paint(1024, 1024, (g, w, h) => { const r = K.rnd(5); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = r() < .18 ? '#8d8f90' : r() < .3 ? '#a9abac' : '#9d9fa0'; g.fillRect(x * 256, y * 256, 256, 256); } K.speck(g, w, h, 40000, .1); g.fillStyle = '#6f7172'; for (let i = 0; i < 4; i++) { g.fillRect(i * 256, 0, 4, h); g.fillRect(0, i * 256, w, 4); } }, true) }),
      boardMilk: K.std({ transparent: true, opacity: .72, color: lin('#a9b6b4'), emissive: lin('#cfe0dc'), emissiveIntensity: .06, roughness: .3, side: THREE.DoubleSide, depthWrite: false }), sbname: K.text('SAN BRUNO STATION', { fg: '#2c2b2a', px: 92, w: 1024, h: 110 }),
    }));
  }
  function lamp(b, f, two, S) { // silver post, short arm over the platform, round shade
    const c = lin(SILVER), s = two ? 1 : -1, H = 5.5; b.box('paint', f, -.2, .2, 0, .1, -.2, .2, c); b.box('paint', f, -.075, .075, .1, H, -.075, .075, c); b.box('paint', f, -.035, .035, H - .22, H - .15, Math.min(0, s * .75), Math.max(0, s * .75), c); b.lathe('paint', f, 0, s * .95, [[.34, H - .3], [.33, H - .24], [.2, H - .12], [.1, H - .04], [0, H - .03]], 14, c); b.lathe('lamp', f, 0, s * .95, [[0, H - .42], [.2, H - .38], [.3, H - .3]], 12); S.halo.push(...f(0, H - .4, s * .95)); b.box('paint', f, -.12, .12, 3.05, 3.3, s > 0 ? .08 : -.38, s > 0 ? .38 : -.08, lin('#202224')); K.pool(b, f, s * .9, 3.5);
  }
  function shelter(b, s, y) { // open side on +v (towards the track)
    const [x, z, a] = s, f = b.fr(x, y, z, a), l = 4.6, w = .95, c = lin('#8b9194'), n = 6;
    for (let i = 0; i <= n; i++) { const u = -l + i * 2 * l / n; b.box('paint', f, u - .05, u + .05, 0, 2.95, -w - .05, -w + .05, c); if (i % 2 === 0) b.box('paint', f, u - .06, u + .06, 0, 3.4, w - .06, w + .06, c); K.bar(b, f(u, 2.8, -w), f(u, 3.5, w + .75), .05, c); K.bar(b, f(u, -.2, -w - .5), f(u, 3.9, -w - .75), .055, c); }
    for (const h of [.12, .8, 1.5, 2.2, 2.85]) b.box('paint', f, -l, l, h, h + .06, -w - .03, -w + .03, c); b.quad('boardMilk', f(-l, .15, -w), f(l, .15, -w), f(l, 2.85, -w), f(-l, 2.85, -w)); for (const u of [-l, l]) { b.quad('boardMilk', f(u, .15, -w), f(u, .15, w * .75), f(u, 2.85, w * .75), f(u, 2.85, -w)); for (const h of [.12, .8, 1.5, 2.2, 2.85]) b.box('paint', f, u - .03, u + .03, h, h + .06, -w, w * .75, c); }
    K.sheet(b, 'paint', f, [[-w - .6, 2.72], [w + 1, 3.6]], -l - .55, l + .55, .13, lin('#9ea4a6'), lin('#858b89')); for (let u = -3; u <= 3; u += 3) b.box('lamp', f, u - .5, u + .5, 3.0, 3.05, -.3, -.2); b.box('paint', f, -3.4, 3.4, .42, .48, -w + .15, -w + .55, lin('#4d3a31')); b.box('paint', f, -3.4, 3.4, .55, .85, -w + .1, -w + .15, lin('#4d3a31')); for (const u of [-3, 0, 3]) b.box('paint', f, u - .03, u + .03, 0, .43, -w + .2, -w + .5, lin('#3a3d3f')); K.pool(b, f, .3, 4);
  }
  function tower(b, f, H) { // glass lift tower with white frame and flat roof; f stands at the centre
    const c = lin('#a3a8a9'), w = 1.9; for (const u of [-w, w]) for (const v of [-w, w]) b.box('paint', f, u - .12, u + .12, -1, H, v - .12, v + .12, c); for (let h = 0; h <= H; h += 1.05) for (const s of [-1, 1]) { b.box('paint', f, -w, w, h, h + .08, s * w - .05, s * w + .05, c); b.box('paint', f, s * w - .05, s * w + .05, h, h + .08, -w, w, c); } for (const s of [-1, 1]) { K.both(b, 'boardMilk', f(-w, 0, s * w), f(w, 0, s * w), f(w, H, s * w), f(-w, H, s * w)); K.both(b, 'boardMilk', f(s * w, 0, -w), f(s * w, 0, w), f(s * w, H, w), f(s * w, H, -w)); } b.box('paint', f, -w - .9, w + .9, H + .1, H + .42, -w - .9, w + .9, c); b.box('paint', f, -w - .3, w + .3, H, H + .1, -w - .3, w + .3, lin('#8f9593')); b.box('paint', f, -1.2, 1.2, 0, H - .5, -.9, .9, lin('#6b7275'));
  }
  function extra(b, Y) {
    const k = K.at(id, b, Y), cr = lin(CREAM), sv = { col: SILVER, H: .95, bars: [.18, .34, .5, .66, .8], base: .38, gap: 1.9 }; k.line(0, -1, -112, 113, 1.4, .13); k.line(1, 1, -112, 112, 1.4, .13);
    for (const [i, s, a, e, gaps] of [[0, 1, -112, 112, [[89.5, 94.5]]], [1, -1, -112, 112, [[108.6, 112]]]]) { // cream parapet with the silver railing on top
      const V = u => k.edge(i, u, s) - s * .12; let p = null; const seg = (u, m) => { K.rail(b, k, [[u, V(u)], [m, V(m)]], { ...sv }); const q = Math.atan2(V(m) - V(u), m - u), L = Math.hypot(m - u, V(m) - V(u)), f = k.F(u, V(u), q); b.box('matte', f, 0, L, -1.35, .38, -.16, .16, cr); K.bar(b, k.W(u, 1.36, V(u)), k.W(m, 1.36, V(m)), .05, lin(SILVER)); };
      for (let u = a; u < e; u += 8) { const m = Math.min(e, u + 8), g = gaps.find(g => g[0] < m && g[1] > u); if (!g) seg(u, m); else { if (g[0] - u > .4) seg(u, g[0]); if (m - g[1] > .4) seg(g[1], m); } }
      const f = k.F(69, k.edge(i, 69, s) + s * .07); b.quad('sbname', f(4.6 * s * -1, -.75, 0), f(-4.6 * s * -1, -.75, 0), f(-4.6 * s * -1, .25, 0), f(4.6 * s * -1, .25, 0)); // name on the bridge over San Bruno Avenue
    }
    tower(b, k.F(110.3, -10.6), 5.6); const f = k.F(92, 21.5), O = (u, h, v) => k.F(92, 8.6)(u, h, v); tower(b, f, 5.6); b.box('matte', O, -1.7, 1.7, -.55, 0, 0, 11, cr); for (const s of [-1.7, 1.7]) K.rail(b, { W: (u, h, v) => O(u, h, v) }, [[s, 0], [s, 11]], { ...sv, base: .02, H: 1.15 }); // footbridge to the east tower
    const c = lin('#c3c6c5'); for (const s of [-1, 1]) for (const v of [-2.3, 0, 2.3]) b.box('paint', f, s * 2.7 - .09, s * 2.7 + .09, -1, 4.9, v - .09, v + .09, c); for (let i = 0; i < 6; i++) b.box('paint', f, -3.4, 3.4, 3.9, 3.98, -3.4 + i * .18, -3.32 + i * .18, c); b.box('matte', f, -3, 3, -1.3, 0, -3, 3, cr);
  }
  return { A, floor: 'pale', materials, lamp, shelter, extra };
})();
