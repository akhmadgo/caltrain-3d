// Menlo Park from photographs: orange clapboard depot, acorn lamps, brick red pavers, tall oaks behind the northbound platform.
window.Landmark = window.Landmark || {}; Landmark.menlo_park = (function () {
  const A = -2.4657, K = () => Landmark.mountain_view.kit;
  function lamp(b, f, south, S) { // plain post with one acorn globe
    const { lin, pool, name } = K(), c = lin('#8d8878'), H = 3.75; b.lathe('paint', f, 0, 0, [[.17, 0], [.17, .1], [.12, .2], [.1, .75], [.065, .85], [.055, H - .2], [.1, H - .12], [.11, H]], 12, c); b.lathe('lamp', f, 0, 0, [[.1, H], [.19, H + .16], [.21, H + .3], [.15, H + .46], [.09, H + .52]], 14); b.lathe('paint', f, 0, 0, [[.11, H + .5], [.08, H + .58], [.03, H + .62], [0, H + .72]], 10, c); pool(b, f, S, H + .3, 0); name(b, f, 2.35, south ? 1 : -1);
  }
  function depot(b, poly, y, S, B) {
    if (B.kind !== 'victorian') return false; const k = K(), { lin } = k, P = k.P(A, 0, 0), f = b.fr(P[0], y, P[1], A), wood = lin('#b8804e'), trim = lin('#a34e2b'), dark = lin('#3f2a20'), roof = lin('#6f6862'), pale = lin('#d9a066');
    // blocks: u0, u1, v0, v1 (v1 faces the track). Long hall and the lower wing to the north
    const H = 3.5, body = (u0, u1, v0, v1, R) => { b.box('siding', f, u0, u1, -.4, H, v0, v1, wood, .5); b.box('paint', f, u0 - .04, u1 + .04, -.4, .35, v0 - .04, v1 + .04, trim); for (const u of [u0, u1]) for (const v of [v0, v1]) b.box('paint', f, u - .09, u + .09, 0, H, v - .09, v + .09, pale); b.box('paint', f, u0 - .05, u1 + .05, H - .32, H - .05, v0 - .06, v1 + .06, pale); const c = (v0 + v1) / 2, w = (v1 - v0) / 2; for (const u of [u0, u1]) k.end(b, f, u, c, w, H - .02, R - .35, 'siding', wood); k.gable(b, f, u0 - .75, u1 + .75, c, w + 1.05, H - .28, R, 'shingle', roof, trim, dark); };
    body(5.9, 24.7, -20.5, -8.6, 6.9); body(24.7, 36.3, -17.1, -9.8, 5.7);
    // cross gable towards the platform at the south end, with a flat bay below it
    const g0 = 7.4, g1 = 13.4, gm = 10.4, V = -8.6; b.box('siding', f, g0, g1, -.4, H, V, V + .55, wood, .5); { const z = V + .56, q = [f(g0, H, z), f(g1, H, z), f(gm, 5.35, z)]; b.tri('siding', q[1], q[0], q[2], [0, 0], [3, 0], [1.5, 1], wood); b.tri('siding', q[0], q[1], q[2], [0, 0], [3, 0], [1.5, 1], wood); for (const s of [-1, 1]) k.slab(b, 'shingle', [f(gm + s * 3.8, H - .3, z + .75), f(gm + s * 3.8, H - .3, V - 3.4), f(gm, 5.75, V - 3.4), f(gm, 5.75, z + .75)], .13, roof, dark, [0, 0, 2, 2]); }
    const win = (u, w, v, h0 = .95, h1 = 2.85, c = 0) => { b.box('paint', f, u - w / 2 - .12, u + w / 2 + .12, h0 - .12, h1 + .14, v, v + .06, dark); b.quad('win', f(u + w / 2, h0, v + .07), f(u - w / 2, h0, v + .07), f(u - w / 2, h1, v + .07), f(u + w / 2, h1, v + .07), b.cell(c)); k.q2(b, 'win', [f(u - w / 2, h0, v + .075), f(u + w / 2, h0, v + .075), f(u + w / 2, h1, v + .075), f(u - w / 2, h1, v + .075)], b.cell(c)); };
    win(8.9, 1.5, V + .55, .8, 2.9, 3); win(11.9, 1.5, V + .55, .8, 2.9, 3); win(15.6, 1.4, V); win(18, 1.2, V, .05, 2.5, 2); win(20.4, 1.4, V); win(23, 1.4, V); for (const u of [26.8, 30.2, 33.8]) win(u, 1.4, -9.8); win(28.5, 1.1, -9.8, .05, 2.5, 2);
    for (let u = 7; u < 36; u += 3.2) { const v = u < 24.7 ? V : -9.8; k.bar(b, f(u, 2.55, v + .04), f(u, H - .2, v + .95), .05, dark); }
    for (const u of [16.6, 25.4]) { b.box('lamp', f, u - .3, u + .3, 3.02, 3.1, V + .2, V + .45); const p = (a, v) => f(u + a, .03, v); b.quad('pool', p(-3, V + 3), p(3, V + 3), p(3, V), p(-3, V)); }
  }
  function extra(b, Y) {
    const k = K(), { lin } = k; k.edge(b, Y, 'menlo_park', [[2.32, 3.35, lin('#7d7a72'), .005], [2.72, 2.88, lin('#c98a35'), .01]]);
    for (const t of Stations.info('menlo_park').trees) { const o = Stations.info('menlo_park').o, x = t[0] - o[0], z = t[1] - o[2], u = x * Math.cos(A) + z * Math.sin(A), v = -x * Math.sin(A) + z * Math.cos(A); if (v > 0 && u > 8) { t[2] = 1.75 + (Math.abs(u * 7) % 10) / 22; if (v < 14) { t[0] += -Math.sin(A) * 1.8; t[1] += Math.cos(A) * 1.8; } } } // mature oaks
  }
  return { A, skip: ['sign'], floor: 'red', materials() { const k = K(); return { link: k.pickets(), plate: k.plate('Menlo Park'), red: k.pavers('red', ['#80584f', '#885f55', '#7a534b', '#8c665b'], '#4d3a35') }; }, lamp, depot, extra };
})();
