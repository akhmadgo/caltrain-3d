// Blossom Hill modelled from photographs (2022, some detail from 2012). Tracks on the -v side, footbridge over both of them.
window.Landmark = window.Landmark || {}; Landmark['blossom_hill'] = (function () {
  const K = () => Landmark.san_martin.kit; let YY, drawn;
  const A = -2.497, uv = (u, v) => [u * Math.cos(A) - v * Math.sin(A), u * Math.sin(A) + v * Math.cos(A)];
  function bridge(b, Y) { // concrete deck across the tracks, pillars, a long ramp on each side and the mesh fence
    const k = K(), lin = k.lin, f = k.at(b, Y, -25, A), c = lin('#7b7974'), d = lin('#63625e'), dk = lin('#2b2f33'), H = 6.3, V0 = -19.6, V1 = 5.6, w = 1.5;
    b.box('matte', f, -w, w, H, H + .75, V0, V1, c); b.box('matte', f, -w - .08, w + .08, H + .62, H + .85, V0, V1, d);
    const mesh = (u0, u1, v0, v1, h0, h1, n) => { for (let i = 0; i <= n; i++) { const t = i / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t, h = h0 + (h1 - h0) * t; b.box('paint', f, u - .03, u + .03, h, h + 1.35, v - .03, v + .03, dk); if (i < n) { const e = 1 / n, U = u + (u1 - u0) * e, V = v + (v1 - v0) * e, G = h + (h1 - h0) * e, L = Math.hypot(U - u, V - v); b.quad('link', f(u, h + .05, v), f(U, G + .05, V), f(U, G + 1.3, V), f(u, h + 1.3, v), [0, 0, L * 4, 5]); for (const q of [.05, 1.28]) k.both(b, 'paint', f(u, h + q, v), f(U, G + q, V), f(U, G + q + .06, V), f(u, h + q + .06, v), null, dk); } } };
    for (const u of [-w, w]) mesh(u, u, V0 + 1.5, V1 - 1.5, H + .85, H + .85, 11);
    for (const [v, s] of [[V1, 1], [V0, -1]]) { for (const u of [-w, w]) b.box('matte', f, u - .35, u + .35, -1.4, H + 2.4, v - .35, v + .35, c); b.box('matte', f, -w, w, H - .9, H, v - .3, v + .3, c);
      const L = 58, y = u => (H + .75) * (1 - (u - w) / L) - .6 * (u - w) / L, n = 8; for (let i = 0; i < n; i++) { const a = w + i * L / n, e = w + (i + 1) * L / n, v0 = v - 1, v1 = v + 1, P = (u, o, q) => f(u, y(u) + o, q); b.quad('matte', P(a, 0, v1), P(e, 0, v1), P(e, 0, v0), P(a, 0, v0), null, d); b.quad('matte', P(a, -.7, v0), P(e, -.7, v0), P(e, -.7, v1), P(a, -.7, v1), null, d); b.quad('matte', P(a, -.7, v1), P(e, -.7, v1), P(e, .15, v1), P(a, .15, v1), null, c); b.quad('matte', P(e, -.7, v0), P(a, -.7, v0), P(a, .15, v0), P(e, .15, v0), null, c); if (y(e) > .9) b.box('matte', f, e - .3, e + .3, -1.4, y(e) - .6, v - .45, v + .45, c); }
      for (const q of [v - .95, v + .95]) mesh(w, w + L, q, q, H + .85, -.45, 20); }
  }
  function extra(b, Y) {
    YY = Y; drawn = false; const k = K(), f = u => k.at(b, Y, u, A);
    k.vault(b, k.at2(b, Y, -44, 1.0, A), -1, 'tvm', 5.6, 1.8); k.vault(b, k.at2(b, Y, -38, 1.0, A), -1, 'seat', 5.6, 1.8); k.cage(b, f(-31.2), 0, 1.25); k.blueBench(b, f(-21.5), 0, 1.5, -1); k.aid(b, f(-21.5), 0, .3, -1);
    for (const u of [-52, 80]) k.nameBoard(b, f(u), 0, 2.15); for (const u of [-50, 14]) k.ways(b, f(u), 0, -11.2, 1); bridge(b, Y);
    const g = f(-62.4), c = k.lin('#15191c'); for (const u of [-1.2, 1.2]) b.box('paint', g, u - .09, u + .09, -.3, 2.6, 1.75, 1.95, c); b.box('paint', g, -1.2, 1.2, .3, .42, 1.8, 1.9, c); b.box('paint', g, -1.2, 1.2, .95, 2.5, 1.82, 1.88, c); k.face(b, 'info', g, -1.1, 1.1, .98, 2.48, 1.81, -1);
    k.railing(b, f(-62), -10, 16, 3.6, () => -.3, '#d9d8d2');
    for (const [u, v, h] of [[-70, 10, 8], [30, 9.5, 7], [58, 10, 8]]) { const p = k.at2(b, Y, u, v, A)(0, 0, 0); k.big(b, p[0], p[1] - .7, p[2], h, 3.8, u + 300, '#7d8a5a'); }
  }
  let info; const materials = () => { const k = K(); info = info || k.std({ map: k.paint(768, 512, (g, w, h) => { g.fillStyle = '#e9e9e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfae78'; g.fillRect(0, 0, w, 86); g.fillStyle = '#c1272d'; g.beginPath(); g.arc(70, 43, 30, 0, 7); g.fill(); g.fillStyle = '#1c1c1c'; g.font = '600 50px Helvetica,Arial'; g.fillText('Information', 130, 62); for (let i = 0; i < 2; i++) for (let y = 0; y < 26; y++) for (let x = 0; x < 9; x++) { g.fillStyle = x % 3 === 2 ? '#c9553f' : '#8b8f91'; g.fillRect(40 + i * 350 + x * 36, 120 + y * 14, 26, 6); } }) }); return Object.assign({ info }, k.mats('Blossom Hill', '#a5292b')); };
  // the tall conifers left beside Monterey Road's far lane in 2022
  const CEDARS = [[-42, -14.5, 1.15], [-33.5, -13.5, .82], [-52, -16, .7], [12, -14, .75], [24, -14.5, .85], [46, -14, .8], [66, -15, .9], [84, -14, .75]].map(([u, v, s]) => [...uv(u, v), s]);
  return { noFence: true, A, extra, CEDARS, shelter: (b, s, y, S) => { if (!drawn) { drawn = true; const k = K(); k.lines(b, S, YY, [[2.72, .15, k.YEL], [2.6, .1, k.lin('#8f959b')]]); } }, noTrees: true, skip: ['sign', 'bench', 'tvm'], materials, lamp: (b, f, two, S) => K().dome(b, f, -1, false, S) };
})();
