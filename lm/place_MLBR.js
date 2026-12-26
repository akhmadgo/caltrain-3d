// Millbrae modelled from January 2026 photographs: concrete deck over the tracks, white vaulted roofs on cream steel, white escalator hoods, sage green panels.
// Frame: u runs north along the tracks, v runs east (BART side), h is up from the platform.
window.Landmark = window.Landmark || {}; Landmark.place_MLBR = (function () {
  const K = Landmark.kit, lin = K.lin, id = 'place_MLBR', CREAM = '#b3a878', SAGE = '#7f9a8f', CONC = '#8f8b82', DK = 7.3, FL = 8.1;
  const materials = () => K.once(id, () => ({
    hood: K.std({ vertexColors: true, roughness: .55, map: K.paint(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); K.speck(g, w, h, 1500, .05); g.fillStyle = '#c9ccca'; for (const a of [0, 128]) { g.fillRect(a, 0, 3, h); g.fillRect(0, a, w, 3); } }, true) }),
    vault: K.std({ vertexColors: true, map: K.paint(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = '#d0d0c8'; g.fillRect(i * 16, 0, 4, h); } }, true) }),
    bart: K.text(['BART      Fare Gates      No Smoking / Food / Drink'], { bg: '#14181a', px: 46, w: 1024, h: 72 }),
  }));
  function lamp(b, f, two, S) { // white post, cross arm, two white domes
    const c = lin('#c9ccd0'), H = 4.1; b.lathe('paint', f, 0, 0, [[.14, 0], [.14, .2], [.08, .3], [.07, H + .25]], 10, c); b.box('paint', f, -.03, .03, H, H + .07, -.62, .62, c);
    for (const v of [-.62, .62]) { b.lathe('paint', f, 0, v, [[.36, H - .02], [.34, H + .1], [.25, H + .24], [.12, H + .32], [0, H + .34]], 16, lin('#dcdedd')); b.lathe('lamp', f, 0, v, [[0, H - .1], [.3, H - .02]], 14); S.halo.push(...f(0, H - .06, v)); } K.pool(b, f);
  }
  // white hood over an escalator from the deck (uTop) down to the platform; d = -1 runs south, +1 north
  function hood(b, f, uTop, v, d, w) {
    const L = 15.5, n = 8, sg = lin(SAGE), cr = lin(CREAM), wh = lin('#c2c9ce'), un = lin('#b9b8a6'), h = t => FL * (1 - t), P = (t, s) => { const a = Math.PI * s / n; return [uTop + d * (t * L), h(t) + 2.75 + Math.sin(a) * 1.75, v - Math.cos(a) * (w / 2 + .3)]; };
    const q = (key, a, e, m, z, uv, c) => K.both(b, key, f(...a), f(...e), f(...m), f(...z), uv, c), T0 = -.05, T1 = 1.12;
    for (let s = 0; s < n; s++) { const o = [P(T0, s), P(T1, s), P(T1, s + 1), P(T0, s + 1)], uv = [0, s * .5, 6, s * .5 + .5], r = d > 0 ? o : o.slice().reverse(); b.quad('hood', ...r.map(p => f(...p)), d > 0 ? uv : [6, uv[3], 0, uv[1]], wh); b.quad('paint', ...o.map(p => f(p[0], p[1] - .07, p[2])).slice()[d > 0 ? 'reverse' : 'slice'](), null, un); }
    for (const t of [T0, .3, .6, .9, T1]) for (let s = 0; s < n; s++) { const a = P(t, s), e = P(t, s + 1); K.bar(b, f(a[0], a[1] - .1, a[2]), f(e[0], e[1] - .1, e[2]), .06, cr); } for (const s of [0, n]) { const a = P(T0, s), e = P(T1, s); K.bar(b, f(...a), f(...e), .08, cr); for (const t of [.12, .4, .68, .96]) { const m = P(t, s); K.bar(b, f(m[0], h(t) + .9, m[2]), f(...m), .05, cr); } }
    for (const s of [-1, 1]) { const x = v + s * w / 2, u0 = uTop, u1 = uTop + d * L; q('paint', [u0, FL - 1.2, x], [u1, 0, x], [u1, 1.05, x], [u0, FL + 1.05, x], null, sg); q('paint', [uTop + d * L * .45, 0, x], [u1, 0, x], [u1, 0, x], [uTop + d * L * .45, FL * .55 - .4, x], null, sg); }
    q('paint', [uTop, FL, v - w / 2], [uTop + d * L, .03, v - w / 2], [uTop + d * L, .03, v + w / 2], [uTop, FL, v + w / 2], null, lin('#6d7071')); for (const s of [-.25, .25]) q('paint', [uTop, FL + .95, v + s * w], [uTop + d * L, .95, v + s * w], [uTop + d * L, .1, v + s * w], [uTop, FL + .1, v + s * w], null, lin('#4b5355'));
    for (let t = .1; t < 1.1; t += .3) { const m = P(t, n / 2); b.box('lamp', f, m[0] - .3, m[0] + .3, m[1] - .32, m[1] - .24, v - .1, v + .1); }
  }
  // low curved canopy along the platform with a sage wall behind it
  function low(b, f, u0, u1, v0, v1) {
    const cr = lin(CREAM), sg = lin(SAGE), pr = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pr.push([v0 + t * (v1 - v0), 3.75 + Math.sin(t * 2.2) * .75]); } K.sheet(b, 'hood', f, pr, u0, u1, .1, lin('#c2c9ce'), lin('#b9b8a6'));
    for (let u = u0 + 2; u < u1; u += 6) { const c = v1 - 1.6; b.lathe('paint', f, u, c, [[.13, 0], [.13, 3.9]], 10, cr); K.bar(b, f(u, 2.4, c), f(u, 3.72, v0 + .4), .07, cr); K.bar(b, f(u, 2.6, c), f(u, 4.2, v0 + 3.4), .05, cr); K.bar(b, f(u, 2.8, c), f(u, 4.1, v1 - .3), .05, cr); b.box('lamp', f, u + 2.4, u + 3.6, 3.9, 3.98, v0 + 2.2, v0 + 2.45); K.pool(b, b.fr(...f(u + 3, 0, v0 + 2), A), 0); } b.box('paint', f, u0, u1, 3.66, 3.82, v0 - .06, v0 + .06, cr);
    b.box('paint', f, u0, u1, 0, 1.15, v1 - .7, v1 - .55, sg); b.box('paint', f, u0, u1, 2.35, 3, v1 - .7, v1 - .55, sg); K.both(b, 'glass', f(u0, 1.15, v1 - .62), f(u1, 1.15, v1 - .62), f(u1, 2.35, v1 - .62), f(u0, 2.35, v1 - .62)); for (let u = u0; u <= u1; u += 2) b.box('paint', f, u - .04, u + .04, 0, 3, v1 - .72, v1 - .53, lin('#61796f'));
  }
  const A = -2.24868, box = (u0, u1, v0, v1) => ({ u0, u1, v0, v1 }), DECK = [box(22, 66, -20.4, 57.4), box(-1.8, 22, -.9, 43.6), box(66, 91, -2, 42.4), box(66, 80, -10.2, -2)];
  function depot(b, poly, y, S, B) {
    if (B.kind !== 'millbrae') return false; const f = b.fr(0, y, 0, A), con = lin(CONC), sg = lin(SAGE), cr = lin(CREAM), tr = S.tracks.map(l => l.map(([x, z]) => [x * Math.cos(A) + z * Math.sin(A), -x * Math.sin(A) + z * Math.cos(A)]));
    const near = (u, v) => { let m = 1e9; for (const l of tr) for (let i = 0; i + 1 < l.length; i++) { const [a, c] = [l[i], l[i + 1]], dx = c[0] - a[0], dz = c[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * dx + (v - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(a[0] + dx * t - u, a[1] + dz * t - v)); } return m; };
    for (const r of DECK) { b.box('matte', f, r.u0, r.u1, DK, FL, r.v0, r.v1, con); for (let u = r.u0 + 4.5; u < r.u1; u += 9) for (const v of [-18.6, -11.6, 8.8, 15.6, 22, 30, 38, 46, 54]) if (v > r.v0 + .6 && v < r.v1 - .6 && near(u, v) > 3.4) { b.lathe('matte', f, u, v, [[.56, -.9], [.56, DK]], 14, lin('#a19d93')); if (v < 16) b.box('lamp', f, u + 3.6, u + 5.2, DK - .09, DK - .01, v - .14, v + .14); if (v < 16) K.pool(b, b.fr(...f(u + 4.4, 0, v), A), 0, 4); } }
    // sage guard rail with glass round the open edges of the deck
    const edge = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.2)), a = Math.atan2(q[1] - p[1], q[0] - p[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1]), w = (t, h, d) => f(p[0] + Math.cos(a) * t - Math.sin(a) * d, h, p[1] + Math.sin(a) * t + Math.cos(a) * d); b.box('paint', w, 0, L, DK - .05, FL + .12, -.06, .06, lin('#a8a59a')); b.box('paint', w, 0, L, FL + 1.15, FL + 1.25, -.07, .07, sg); b.box('paint', w, 0, L, FL + .2, FL + .28, -.04, .04, sg); for (let i = 0; i <= n; i++) b.box('paint', w, i * L / n - .05, i * L / n + .05, FL, FL + 1.2, -.05, .05, sg); b.quad('glass', w(0, FL + .28, 0), w(L, FL + .28, 0), w(L, FL + 1.15, 0), w(0, FL + 1.15, 0)); };
    edge([22, -20.4], [66, -20.4]); edge([22, -9.6], [22, -.9]); edge([-1.8, -.9], [22, -.9]); edge([-1.8, -.9], [-1.8, 8]); edge([-1.8, 15], [-1.8, 25.4]); edge([66, -20.4], [66, -17]); edge([80, -10.2], [80, -2]); edge([80, -2], [91, -2]); edge([91, -2], [91, 5]); edge([91, 12.2], [91, 23.4]); edge([66, -10.2], [80, -10.2]);
    // glazed hall on the deck
    b.box('paint', f, 24, 64, FL, FL + .9, 6, 6.15, sg); b.quad('glass', f(24, FL + .9, 6), f(64, FL + .9, 6), f(64, FL + 3.6, 6), f(24, FL + 3.6, 6)); b.box('paint', f, 24, 64, FL + 3.6, FL + 4.3, 5.9, 6.2, sg); for (let u = 24; u <= 64; u += 2.5) b.box('paint', f, u - .06, u + .06, FL, FL + 3.6, 5.95, 6.2, lin('#61796f')); b.box('matte', f, 24, 64, FL, FL + 4.2, 14, 34, lin('#93a79d'));
    for (const v of [-9, -17]) b.box('paint', f, 34, 54, FL, FL + 2.4, v - .1, v + .1, sg);
    // vaulted roofs: a flat wing over the west platform, two arches east of it
    const flat = [[-25.5, 15.4], [-14, 15], [-3, 14.3]], arch = (v0, v1, h, r) => Array.from({ length: 11 }, (_, i) => [v0 + (v1 - v0) * i / 10, h + Math.sin(i / 10 * Math.PI) * r]);
    for (const [pr, u0, u1, post] of [[flat, 14, 82, [-18.6, -8]], [arch(-3.5, 28, 13.7, 3.6), -8, 99, [7.6, 22]], [arch(28, 58.5, 13.4, 3.2), -6, 92, [36, 51]]]) {
      K.sheet(b, 'vault', f, pr, u0, u1, .12, lin('#c4c8c6'), lin('#aca68a')); for (const p of [pr[0], pr[pr.length - 1]]) b.box('paint', f, u0, u1, p[1] - .22, p[1] + .06, p[0] - .08, p[0] + .08, cr); for (let i = 1; i < pr.length - 1; i += 2) b.box('paint', f, u0, u1, pr[i][1] - .16, pr[i][1] - .02, pr[i][0] - .05, pr[i][0] + .05, cr);
      const top = v => { for (let i = 0; i + 1 < pr.length; i++) if (v <= pr[i + 1][0]) return pr[i][1] + (pr[i + 1][1] - pr[i][1]) * (v - pr[i][0]) / (pr[i + 1][0] - pr[i][0]); return pr[pr.length - 1][1]; };
      for (let u = u0 + .3; u < u1; u += (u1 - u0 - .6) / Math.round((u1 - u0) / 9) - .001) { for (let i = 0; i + 1 < pr.length; i++) { K.bar(b, f(u, pr[i][1] - .25, pr[i][0]), f(u, pr[i + 1][1] - .25, pr[i + 1][0]), .11, cr); } if (!DECK.some(r => u > r.u0 && u < r.u1 && post[0] > r.v0 && post[0] < r.v1)) continue; for (const v of post) { b.lathe('paint', f, u, v, [[.2, FL], [.2, FL + 3.2]], 10, cr); for (const [du, dv] of [[2.6, 3.6], [2.6, -3.6], [-2.6, 3.6], [-2.6, -3.6]]) K.bar(b, f(u, FL + 3.1, v), f(u + du, top(v + dv) - .15, v + dv), .09, cr); } }
      for (let u = u0 + 6; u < u1; u += 14) b.lathe('paint', f, u, pr[pr.length >> 1][0], [[.35, pr[pr.length >> 1][1]], [.35, pr[pr.length >> 1][1] + .7], [0, pr[pr.length >> 1][1] + .75]], 8, lin('#c4c4ba'));
    }
    hood(b, f, 22, -13, -1, 6.2); hood(b, f, -1.8, 11.5, -1, 5.8); hood(b, f, -1.8, 29.2, -1, 6); hood(b, f, 66, -13.7, 1, 6); hood(b, f, 91, 8.8, 1, 6); hood(b, f, 91, 27, 1, 6); low(b, f, -55, -17.5, 8.4, 14.6); low(b, f, 107, 144, 5.6, 12);
    // BART fare gates under the deck behind the northbound platform
    b.box('paint', f, 24, 64, 2.95, 3.9, 11.4, 11.7, sg); for (const u of [32, 46, 58]) b.quad('bart', f(u + 2.6, 3.1, 11.37), f(u - 2.6, 3.1, 11.37), f(u - 2.6, 3.5, 11.37), f(u + 2.6, 3.5, 11.37)); for (let u = 34; u < 57; u += 1.1) { b.box('paint', f, u - .14, u + .14, 0, 1.15, 12, 13.8, lin('#a5aaa9')); b.box('paint', f, u + .14, u + .96, .35, 1.6, 12.8, 12.86, lin('#6d8f92')); } for (const [p, q] of [[24, 33.6], [57, 64]]) { b.box('paint', f, p, q, 0, 1, 12, 12.12, sg); b.quad('glass', f(p, 1, 12.06), f(q, 1, 12.06), f(q, 2.9, 12.06), f(p, 2.9, 12.06)); } b.box('matte', f, 24, 64, -.6, -.0, 9.4, 26, lin('#8b877e'));
    return true;
  }
  function extra(b, Y) { const k = K.at(id, b, Y); k.line(0, -1, -62, 151); k.line(1, 1, -65, 150); k.line(2, -1, -338, -64); }
  return { A, materials, lamp, depot, extra, shelter: (b, s, y) => { const u = s[0] * Math.cos(A) + s[1] * Math.sin(A); if (u > 100 || u < 30 && u > -60) return true; Landmark.palo_alto.glassShelter(b, s, y); } };
})();
