// Sunnyvale from photographs: clock tower and brick garage, white barrel canopy over the ticket hall, large brown pavers, shoebox lamps.
window.Landmark = window.Landmark || {}; Landmark.sunnyvale = (function () {
  const A = -2.7477, K = () => Landmark.mountain_view.kit;
  function lamp(b, f, south, S) { // square tan pole, flat shoebox head on a short arm over the platform edge
    const { lin, pool, name } = K(), c = lin('#6b5d4e'), s = south ? 1 : -1, H = 5.4, v = s * .75; b.box('paint', f, -.15, .15, 0, .06, -.15, .15, c); b.box('paint', f, -.06, .06, 0, H, -.06, .06, c); b.box('paint', f, -.04, .04, H - .1, H - .02, Math.min(0, v), Math.max(0, v), c); b.box('paint', f, -.17, .17, H - .15, H + .03, v - .33, v + .33, lin('#8d8574')); b.box('lamp', f, -.13, .13, H - .18, H - .15, v - .27, v + .27); pool(b, f, S, H - .2, v); name(b, f, 2.75, s);
  }
  function depot(b, poly, y, S) {
    const k = K(), { lin } = k, p0 = k.P(A, 0, 0), f = b.fr(p0[0], y, p0[1], A), white = lin('#c9cbc6'), steel = lin('#a9adab'), block = lin('#b5aa94'), under = lin('#8f938f');
    // ticket hall in pale block
    const a0 = -89.5, a1 = -74, v0 = -30, v1 = -19; b.box('matte', f, a0, a1, -.5, 3.7, v0, v1, block); b.box('paint', f, a0 - .15, a1 + .15, 3.7, 3.95, v0 - .15, v1 + .15, lin('#9b917e'));
    for (let u = a0 + 1.7; u < a1 - 1; u += 3.1) { b.box('paint', f, u - 1.3, u + 1.3, .1, 2.75, v1, v1 + .05, lin('#3f4446')); k.q2(b, 'win', [f(u - 1.2, .15, v1 + .06), f(u + 1.2, .15, v1 + .06), f(u + 1.2, 2.65, v1 + .06), f(u - 1.2, 2.65, v1 + .06)], b.cell(3)); } b.box('paint', f, a0 + .6, a1 - .6, 2.95, 3.35, v1, v1 + .08, lin('#4f5250'));
    // barrel canopy: twin ribs reach the ground, the metal roof covers the middle of the arch
    const C = -80, R = 13.2, H = 7, N = 20, q = i => { const t = -1 + 2 * i / N; return [C + t * R, H * (1 - t * t)]; }, rib = (v, w) => { for (let i = 0; i < N; i++) { const [u0, h0] = q(i), [u1, h1] = q(i + 1), t = .42; for (const e of [v - w, v + w]) k.q2(b, 'paint', [f(u0, h0 - t, e), f(u1, h1 - t, e), f(u1, h1, e), f(u0, h0, e)], null, white); k.q2(b, 'paint', [f(u0, h0, v - w), f(u1, h1, v - w), f(u1, h1, v + w), f(u0, h0, v + w)], null, white); k.q2(b, 'paint', [f(u0, h0 - t, v - w), f(u1, h1 - t, v - w), f(u1, h1 - t, v + w), f(u0, h0 - t, v + w)], null, white); } };
    for (const v of [-13.6, -15, -21.5, -28, -29.4]) rib(v, .16);
    for (let i = 4; i < N - 4; i++) { const [u0, h0] = q(i), [u1, h1] = q(i + 1); k.slab(b, 'paint', [f(u0, h0 + .16, -30), f(u1, h1 + .16, -30), f(u1, h1 + .16, -13), f(u0, h0 + .16, -13)], .1, white, steel); k.q2(b, 'paint', [f(u0, h0 + .05, -30), f(u1, h1 + .05, -30), f(u1, h1 + .05, -13), f(u0, h0 + .05, -13)], null, under); for (let v = -29.5; v < -13; v += 1.5) b.quad('paint', f(u0, h0 + .2, v - .02), f(u0, h0 + .2, v + .02), f(u1, h1 + .2, v + .02), f(u1, h1 + .2, v - .02), null, steel); }
    for (const u of [-85.5, -80, -74.5]) { b.lathe('matte', f, u, -16.6, [[.34, 0], [.34, 4.2]], 16, block); b.box('lamp', f, u - .5, u + .5, 4.2, 4.27, -17, -16.2); const p = (a, v) => f(u + a, .03, v); b.quad('pool', p(-3.5, -12), p(3.5, -12), p(3.5, -20), p(-3.5, -20)); }
  }
  function extra(b, Y) {
    const k = K(), { lin } = k; k.edge(b, Y, 'sunnyvale', [[2.32, 3.35, lin('#7f7f7a'), .005], [2.95, 3.1, lin('#c98a35'), .01]]);
    k.ramp(b, k.at(b, Y, A, 58, 5.4)); k.ramp(b, k.at(b, Y, A, 60, -7.55, Math.PI));
    const f = k.at(b, Y, A, -97, -20), tan = lin('#b8ab95'), pale = lin('#c9c3b4'), deep = lin('#2b2a28'), gm = lin('#8d9291');
    // stair tower: main shaft with clock panels and a finned metal crown, lower shaft beside it
    b.box('stone', f, -2.6, 2.6, -1, 0, -2.6, 2.6); b.box('matte', f, -2.6, 2.6, 0, 22.4, -2.6, 2.6, tan); b.box('matte', f, -2.3, 2.3, 0, 17.4, 2.6, 5.8, pale); b.box('paint', f, -2.4, 2.4, 17.4, 17.7, 2.5, 5.9, tan);
    for (let h = 1; h < 22.4; h += .8) b.box('paint', f, -2.615, 2.615, h, h + .035, -2.615, 2.615, lin('#8f836f')); b.box('paint', f, -2.8, 2.8, 16.6, 16.85, -2.8, 2.8, pale);
    b.box('paint', f, -2.4, 2.4, 22.4, 24, -2.4, 2.4, lin('#6d7473')); for (let i = 0; i <= 11; i++) { const t = -2.55 + i * 5.1 / 11; for (const s of [-1, 1]) { b.box('paint', f, t - .07, t + .07, 22.4, 24.4, s * 2.45 - .12, s * 2.45 + .12, gm); b.box('paint', f, s * 2.45 - .12, s * 2.45 + .12, 22.4, 24.4, t - .07, t + .07, gm); } }
    const dial = (g, c) => { const o = lin('#d8cfae'), n = lin('#4b4638'); b.box('paint', g, c - 1.05, c + 1.05, 18.6, 21.4, 0, .06, o); b.box('paint', g, c - .05, c + .05, 20, 21, .06, .09, n); k.bar(b, g(c, 20, .09), g(c + .55, 19.6, .09), .04, n); };
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const p = k.P(A, -97, -20), g0 = b.fr(p[0], Y(p), p[1], A + a), g = (u, h, v) => g0(u, h, v + 2.61); dial(g, 0); for (let h = 3; h < 16; h += 3.6) { b.box('paint', g, .5, 1.3, h, h + 1.5, 0, .03, deep); } }
    for (let h = 3; h < 16; h += 3.6) for (const u of [2.31, -2.33]) b.box('paint', f, u, u + .02, h, h + 1.5, 3.6, 4.5, deep);
    // brick garage behind it, with open stair landings
    const g = k.at(b, Y, A, -99.7, -16.5), L = 61.4, W = 36.3, GH = 12.4; b.box('brick', g, -L, 0, -1, GH, -W, 0, null, .55); b.box('paint', g, -L - .1, .1, GH, GH + .25, -W - .1, .1, lin('#8f6a55')); b.box('matte', g, -L + .4, -.4, GH + .2, GH + .27, -W + .4, -.4, lin('#8d8c87')); for (let j = 0; j < 4; j++) for (let u = -L + 3; u < -4; u += 6) for (const [v, s] of [[0, 1], [-W, -1]]) b.box('paint', g, u, u + 4.6, 1.2 + j * 3, 2.5 + j * 3, v - .02, v + .03 * s + .01, deep);
    for (let j = 0; j < 4; j++) for (let v = -W + 3; v < -10; v += 6) b.box('paint', g, -.02, .03, 1.2 + j * 3, 2.5 + j * 3, v, v + 4.6, deep);
    for (let h = 3; h < 13; h += 3) { b.box('matte', g, -6, 0, h, h + .22, 0, 2.2, lin('#7d5a48')); for (const e of [.4, .75, 1.1]) b.box('paint', g, -6, 0, h + e, h + e + .05, 2.12, 2.18, lin('#4a3f3a')); }
    // green screened fence well behind the northbound platform
    const gr = lin('#1d3a30'); for (let u = -90; u < 92; u += 6) { const c = k.at(b, Y, A, u, 16); b.box('paint', c, 0, 6, -.6, 1.35, -.02, .02, gr); b.box('paint', c, -.03, .03, -.6, 1.45, -.05, .05, lin('#8a8f8c')); }
  }
  return { A, skip: ['sign'], floor: 'brown', materials() { const k = K(); for (const p of Stations.info('sunnyvale').plats) p.fence.length = 0; // these platforms are open to the plaza and the planting
    return { plate: k.plate('Sunnyvale'), brown: k.pavers('brown', ['#7d6a61', '#85705f', '#76625a', '#8a766a'], '#544740') }; }, lamp, depot, extra, CLEAR: [[88, 76, 8]] };
})();
