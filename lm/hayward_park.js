// Hayward Park modelled from photographs (2012 to March 2026): red stamped paving, hooded lamps on bronze posts, black shelters,
// and Highway 92 crossing over the south end. Frame as in lm/burlingame.js.
window.Landmark = window.Landmark || {}; Landmark.hayward_park = (function () {
  const K = Landmark.burlingame.kit, lin = K.lin, A = -1.9222; let mats;
  const materials = () => { K.drop('hayward_park', null, false, p => p[0] < -88 || p[1] < 0 && Math.round(p[0]) % 2 || p[1] > 0 && p[0] < 30 && Math.round(p[0]) % 2); return mats || (mats = { red: K.pavers(['#7d4a47', '#844e4a', '#764643', '#80504c'], '#5e3a38') }); };
  function lamp(b, f, two, S) { // one hooded head on an arm toward the track
    const s = two ? 1 : -1, c = lin('#3a332c'), h = lin('#8c8371'); b.lathe('paint', f, 0, 0, [[.2, 0], [.2, .06], [.075, .08], [.07, 4.9], [0, 4.92]], 10, c); b.box('paint', f, -.03, .03, 4.5, 4.58, Math.min(0, s * .5), Math.max(0, s * .5), c); b.lathe('paint', f, 0, s * .62, [[.34, 4.42], [.33, 4.6], [.26, 4.78], [.12, 4.88], [0, 4.9]], 14, h); b.lathe('lamp', f, 0, s * .62, [[0, 4.38], [.3, 4.43]], 12); S.halo.push(...f(0, 4.4, s * .62)); const p = (u, v) => f(u, .03, v + s * .6), q = 3.2; b.quad('pool', p(-q, q), p(q, q), p(q, -q), p(-q, -q));
  }
  function extra(b, Y) {
    K.line(b, Y, 'hayward_park', '#97928a'); const y0 = Y(K.xz(A, -92, 2)) - .5, f = b.fr(0, y0, 0, A), con = lin('#8f8c84'), dk = lin('#6d6b65'), pier = lin('#8b9296');
    // highway decks: two bridges, girders below, parapets, round columns, earth ramps on both sides
    for (const [u0, u1, H] of [[-115, -104, 8.5], [-139, -121, 8.9]]) {
      b.box('matte', f, u0, u1, H, H + .5, -46, 62, con, .2); for (let u = u0 + 1; u < u1; u += 2.25) b.box('matte', f, u - .3, u + .3, H - .95, H, -46, 62, dk, .2); for (const u of [u0, u1 - .3]) b.box('matte', f, u, u + .3, H - .2, H + 1.25, -46, 62, con, .2);
      for (const v of [-24, -9.5, 15.5, 38]) { for (let u = u0 + 1.6; u < u1; u += u1 - u0 > 12 ? 7.4 : 7.6) b.lathe('matte', f, u, v, [[.62, -3], [.62, H - 1.6]], 14, pier); b.box('matte', f, u0 + .4, u1 - .4, H - 1.7, H - .95, v - .7, v + .7, con, .2); }
      for (const [v, s] of [[-46, -1], [62, 1]]) { const g = K.side(f), e = v + s * 95; K.prism(b, 'matte', g, [[v, -4], [e, -4], [e, -.3], [v, H + .5]], null, -u1, -u0, lin('#7c7a5e'), .2); K.prism(b, 'asphalt', g, [[v, H + .4], [e, -.35], [e, -.2], [v, H + .55]], null, -u1 + .3, -u0 - .3, null, .2); }
    }
    for (const [u, v, h, r] of [[-98, 24, 9, 4], [-100, 34, 10, 4.5], [-97, 45, 8, 4], [-100, -26, 9, 4.2], [-99, -38, 10, 4.6]]) K.gum(b, K.at(b, Y, A, u, v), h, r, { seed: 60 + v, n: 150, from: 1.6, col: [.45, .5, .36] }); // dark oaks at the foot of the ramps
    K.gum(b, K.at(b, Y, A, 118, -34), 17, 7, { seed: 77, n: 240, from: 4 });
  }
  return { A, CAP: [[-141, -102, -46, 62, 6.4]], floor: 'red', materials, lamp, extra };
})();
