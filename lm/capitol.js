// Capitol modelled from photographs (2012). Track on the -v side; the shelters, lift cage and ramp stand where Capitol Expressway meets the platform.
window.Landmark = window.Landmark || {}; Landmark['capitol'] = (function () {
  const K = () => Landmark.san_martin.kit; let YY, drawn;
  const A = -2.2515;
  function extra(b, Y) {
    YY = Y; drawn = false; const k = K(), f = u => k.at(b, Y, u, A);
    k.vault(b, k.at2(b, Y, -6, .72, A), -1, 'tvm', 5.6, 1.7); k.vault(b, k.at2(b, Y, -18, .72, A), -1, 'seat', 5.6, 1.7); k.cage(b, f(-1.4), 0, 1.0); k.blueBench(b, f(2.2), 0, 1.15, -1); k.aid(b, f(2.6), 0, .5, -1);
    for (const u of [-80, 80]) k.nameBoard(b, f(u), 0, 1.75); for (const u of [-3, -66]) k.ways(b, f(u), 0, -10, 1);
    k.railing(b, f(12), -6, 14, 1.75); k.railing(b, f(12), -6, 14, 3.3, u => -.05 * (u + 6));
    const r = k.rnd(41); for (let u = -24; u < 125; u += 6.4) { const v = -13 - r() * 7, w = u + r() * 3, g = k.at2(b, Y, w, v, A)(0, 0, 0); k.big(b, g[0], g[1] - .7, g[2], 9.5 + r() * 5.5, 3.6 + r() * 1.3, u + 200 | 0, r() < .5 ? '#8d9a70' : '#9aa07a'); }
    for (const [u, v, h] of [[-34, 11, 8], [-49, 13, 7], [-71, 12, 8.5], [40, 10, 7.5], [62, 11, 8]]) { const g = k.at2(b, Y, u, v, A)(0, 0, 0); k.big(b, g[0], g[1] - .7, g[2], h, 3.7, u + 300, '#87955f'); }
  }
  return { noFence: true, A, extra, shelter: (b, s, y, S) => { if (!drawn) { drawn = true; K().lines(b, S, YY, [[2.72, .15, K().YEL]]); } }, noTrees: true, skip: ['sign', 'bench', 'tvm'], materials: () => K().mats('Capitol', '#8e2226'), lamp: (b, f, two, S) => K().dome(b, f, -1, false, S) };
})();
