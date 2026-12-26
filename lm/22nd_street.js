// 22nd Street modelled from photographs (2017 to 2026): the platforms lie in a cut under the Interstate 280 viaduct, with a concrete wall on the east and a grass bank on the west.
// Frame: u runs north along the tracks, v runs east, h is up from the platform.
window.Landmark = window.Landmark || {}; Landmark['22nd_street'] = (function () {
  const K = Landmark.kit, lin = K.lin, id = '22nd_street', BROWN = '#3a221c';
  function materials() {
    K.drop(id, 'fence'); // the wall and the bank close the platforms, there is no back fence
    return K.once(id, () => ({
      asph: K.grey2('#6d6b67'), tact: K.grey2('#aaa69c'), // plain concrete edge: this station has a painted line and no yellow domes
      strip: K.grey2('#aaa69c'), dirt: K.grey2('#857b68'), grass: K.std({ roughness: 1, vertexColors: true, map: K.paint(256, 256, (g, w, h) => { const r = K.rnd(8); g.fillStyle = '#8f9c6a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.strokeStyle = `hsl(${68 + r() * 34},${28 + r() * 22}%,${38 + r() * 30}%)`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 6 - 3, y - 4 - r() * 6); g.stroke(); } }, true) }),
      conc22: K.std({ vertexColors: true, roughness: .95, map: K.paint(512, 512, (g, w, h) => { const r = K.rnd(17); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); K.speck(g, w, h, 9000, .1); for (let i = 0; i < 34; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 90, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, 'rgba(50,44,34,.2)'); k.addColorStop(1, 'rgba(50,44,34,0)'); g.fillStyle = k; g.fillRect(x - q, y - q, 2 * q, 2 * q); } g.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 2); }, true) }),
      link: K.std({ transparent: true, side: THREE.DoubleSide, depthWrite: false, map: K.paint(128, 128, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#9a9d9c'; g.lineWidth = 5; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64 + 128, 128); g.moveTo(i * 64 + 128, 0); g.lineTo(i * 64, 128); g.stroke(); } }, true) }),
      tickets: K.text('Tickets', { px: 92, w: 512 }), caution: K.std({ roughness: .5, map: K.paint(512, 320, (g, w, h) => { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#c23a30'; g.font = '800 56px Helvetica,Arial'; g.fillText('CAUTION!', w / 2, 66); g.fillText('EXPRESS TRAINS', w / 2, 128, 490); g.fillStyle = '#222'; g.font = '700 42px Helvetica,Arial'; g.fillText('STAY BEHIND YELLOW LINE', w / 2, 196, 490); g.font = '700 26px Helvetica,Arial'; g.fillText('NO TRESPASSING - STAY OFF TRACKS', w / 2, 262, 480); }) }),
    }));
  }
  function lamp(b, f, two, S) { // dark post at the back of the platform with one arm
    const c = lin('#33302d'); b.lathe('paint', f, 0, 0, [[.14, 0], [.14, .15], [.08, .2], [.06, 4.9]], 10, c); const s = two ? 1 : -1; b.box('paint', f, -.03, .03, 4.8, 4.86, Math.min(0, s * .8), Math.max(0, s * .8), c); b.box('paint', f, -.13, .13, 4.78, 4.9, Math.min(s * .6, s * 1.15), Math.max(s * .6, s * 1.15), c); b.box('lamp', f, -.1, .1, 4.74, 4.78, Math.min(s * .65, s * 1.1), Math.max(s * .65, s * 1.1)); S.halo.push(...f(0, 4.7, s * .9)); K.pool(b, f, s * .9);
  }
  function extra(b, Y) {
    const k = K.at(id, b, Y), pale = lin('#a9a79f'), dark = lin('#77756f'), slab = lin('#6b665d'), O = b.fr(0, k.W(0, 0, 0)[1], 0, k.A), e0 = u => k.edge(0, u, -1), e1 = u => k.edge(1, u, 1), clampU = (g, u) => { const m = Math.max(-88, Math.min(88, u)); return g(m) + (m < 0 ? 1 : -1) * 0; };
    // ground out to the wall and the foot of the bank, concrete strip and painted line along the edge
    const u0 = -108, u1 = 108; k.run('asph', -89, 89, u => k.edge(0, u, 1) - .05, () => 13.6, -.01, null, .33); k.run('dirt', -89, 89, () => -13, u => k.edge(1, u, -1) + .05, -.01, null, .33); for (const s of [[0, -1], [1, 1]]) { k.run('strip', -88, 88, u => k.edge(s[0], u, s[1]) - s[1] * .5, u => k.edge(s[0], u, s[1]) - s[1] * 1.5, .012, null, .33); k.line(s[0], s[1], -88, 88, 1.28, .13, '#cc8f1c'); }
    // west: grass bank up to the street behind
    const gc = lin('#7c8a55'), bank = [[-12.2, -.05], [-15.5, 1.5], [-21, 5.3], [-24, 5.7], [-29, -1.2]]; for (let u = u0; u < u1; u += 9) for (let i = 0; i + 1 < bank.length; i++) { const [a, c] = [bank[i], bank[i + 1]], w = (x, p) => { const q = Math.sin(x * .21 + p[0]) * .5; return O(x, p[1] + (p[1] > 1 ? q * .6 : 0) + Y(k.P(Math.max(-90, Math.min(90, x)), 0)) - Y([0, 0]), p[0]); }; b.quad('grass', w(u, a), w(u + 9, a), w(u + 9, c), w(u, c), [u * .3, 0, u * .3 + 2.7, 1.8], gc); }
    // east: retaining wall with the street behind it, wire fence and pipe on top
    b.box('conc22', O, u0, u1, -1.5, 5.3, 13.5, 14.2, lin('#8f897d'), .12); b.box('matte', O, u0, u1, -1.5, 5, 14.2, 31, lin('#74726d')); b.box('paint', O, u0, u1, 2.45, 2.53, 13.4, 13.48, lin('#4b4843')); K.rail(b, k, [[-105, 13.8], [105, 13.8]], { col: '#6d7070', H: 1.6, bars: [1.58], gap: 4, base: 5.2, fill: 'link' });
    // viaduct: slab, drop at the long joint, round columns
    const col = (u, v, h0, r = .92) => { const f = b.fr(...O(u, 0, v), k.A); b.lathe('conc22', f, 0, 0, [[r, h0], [r, h0 + 2.1]], 20, dark); b.lathe('conc22', f, 0, 0, [[r, h0 + 2.1], [r, 12.5]], 20, pale); };
    b.box('conc22', O, -150, 125, 12.4, 14.1, -13, 30, slab, .1); b.box('conc22', O, -150, 125, 12.05, 12.4, 2.4, 3.1, lin('#4a463f'), .1); b.box('conc22', O, -150, 125, 11.95, 12.4, 3.9, 4.7, slab, .1); for (const v of [-13, 29.75]) b.box('matte', O, -150, 125, 14.1, 15, v, v + .25, pale);
    for (let u = -134; u < 125; u += 26) { const m = Math.max(-88, Math.min(88, u)), n = Math.abs(u) > 92; col(u, e0(m) + (n ? 3.6 : 3.45), -.4); col(u, e1(m) - (n ? 5 : 3.45), -.4); col(u, -14.6, -.6, .72); col(u, 21, 0, .85); }
    // 22nd Street crosses the cut
    b.box('conc22', O, 38, 51, 7.35, 8.2, -31, 31, lin('#7d786d'), .15); for (const u of [38, 50.75]) { b.box('conc22', O, u, u + .25, 8.2, 9, -31, 31, lin('#97928a'), .15); } K.rail(b, { W: (u, h, v) => O(u, h, v) }, [[38.1, -31], [38.1, 31]], { col: '#3b3f40', H: 1.1, bars: [.55, 1.08], base: 9, gap: 3 }); for (const u of [40, 44.5, 49]) b.box('conc22', O, u - .3, u + .3, 6.95, 7.36, -14, 14, lin('#6a655b'), .15);
    // stairs from the street to each platform
    for (const [v, w, c] of [[11.2, 2, '#26292b'], [-11.2, 2, '#26292b']]) { const cl = lin(c), n = 24, a0 = 37.8, a1 = 24.6; for (let i = 0; i < n; i++) { const u = a1 + (a0 - a1) * i / n; b.box('matte', O, u, u + .62, (i + 1) * 8.1 / n - .16, (i + 1) * 8.1 / n, v - w / 2, v + w / 2, lin('#75726b')); } for (const s of [-1, 1]) { const x = v + s * w / 2; for (const h of [.1, .55, 1.05]) K.bar(b, O(a1, h, x), O(a0, 8.1 + h, x), h === .1 ? .11 : .035, cl); for (let i = 0; i <= 6; i++) { const u = a1 + (a0 - a1) * i / 6, h = 8.1 * i / 6; K.bar(b, O(u, h, x), O(u, h + 1.05, x), .03, cl); if (i % 2 === 0 && i) K.bar(b, O(u, 0, x), O(u, h, x), .07, cl); } } }
    // silver wire fence between the tracks with caution signs
    const mid = [[-108, -2.1], [-77, -.65], [-25, .6], [26, .5], [80, -.8], [112, -2.1]]; K.rail(b, { W: (u, h, v) => k.W(u, h - .55, v) }, mid, { col: '#7f8282', H: 1.5, bars: [1.48], gap: 3, fill: 'link' });
    for (const u of [-60, -34, -8, 18, 60]) { let i = 0; while (mid[i + 1][0] < u) i++; const t = (u - mid[i][0]) / (mid[i + 1][0] - mid[i][0]), f = k.F(u, mid[i][1] + (mid[i + 1][1] - mid[i][1]) * t); for (const s of [1, -1]) b.quad('caution', f(-.6 * s, .1, .06 * s), f(.6 * s, .1, .06 * s), f(.6 * s, .85, .06 * s), f(-.6 * s, .85, .06 * s)); }
  }
  // brown shelters with the Tickets hood; the ones on the photos stand clear of the columns
  const shelter = (b, s, y) => { const [x, z, a] = s, u = -x * .0381 - z * .9993, d = u > 0 ? 9 : 0, q = [x + Math.cos(-1.6089) * -d, z + Math.sin(-1.6089) * -d]; K.hipShelter(b, [q[0], q[1], x > 0 ? a : a, 5.2, 1.9], y, { c: BROWN, r: '#4a3029', word: 'tickets', ww: 1.5, ar: 4, rise: .45, n: 3 }); };
  const cs = Math.cos(-1.6089), sn = Math.sin(-1.6089), pine = (u, v, s) => [u * cs - v * sn, u * sn + v * cs, s];
  return { A: -1.6089, floor: 'asph', materials, lamp, extra, shelter, CEDARS: [pine(-24, -24, 1.05), pine(-31, -26, .9), pine(68, -25, 1), pine(12, -25, .8)] };
})();
