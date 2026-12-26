// Morgan Hill modelled from photographs (2012): plain platform, dome lamps, and the craftsman style depot across the track.
window.Landmark = window.Landmark || {}; Landmark['morgan_hill'] = (function () {
  const K = () => Landmark.san_martin.kit; let YY, drawn;
  const A = -2.2581, uv = (u, v) => [u * Math.cos(A) - v * Math.sin(A), u * Math.sin(A) + v * Math.cos(A)], DEPOT = uv(-51.5, -16.5);
  function depot(b, Y) { // u north west, v towards the track. Gabled block, clock tower, open arcade
    const k = K(), lin = k.lin, f = b.fr(DEPOT[0], Y(DEPOT) - .75, DEPOT[1], A), pink = lin('#b48f80'), base = lin('#6d6258'), wood = lin('#463a34'), tan = lin('#8f8168'), sh = lin('#5d564f'), both = k.both;
    const gable = (u0, u1, v0, v1, e, r, ov) => { const m = (v0 + v1) / 2, s = (r - e) / ((v1 - v0) / 2), lo = e - s * ov; for (const q of [-1, 1]) { const V = q < 0 ? v0 - ov : v1 + ov, L = Math.hypot(V - m, r - lo); const P = [f(u0, lo, V), f(u1, lo, V), f(u1, r, m), f(u0, r, m)]; both(b, 'shingle', ...P, [0, 0, (u1 - u0) * .5, L * .5], sh); const D = P.map(p => [p[0], p[1] - .16, p[2]]); both(b, 'paint', ...D, null, wood); for (const u of [u0, u1]) both(b, 'paint', f(u, lo - .22, V), f(u, r - .22, m), f(u, r + .03, m), f(u, lo + .03, V), null, wood); both(b, 'paint', f(u0, lo - .22, V), f(u1, lo - .22, V), f(u1, lo + .02, V), f(u0, lo + .02, V), null, wood); } b.box('paint', f, u0, u1, r - .02, r + .06, m - .08, m + .08, wood); };
    const tri = (u, v0, v1, e, r, c) => { const m = (v0 + v1) / 2, P = [f(u, e, v0), f(u, e, v1), f(u, r, m)]; b.tri('matte', ...P, [0, 0], [2, 0], [1, 1], c); b.tri('matte', P[1], P[0], P[2], [0, 0], [2, 0], [1, 1], c); };
    const post = (u, v) => { b.box('siding', f, u - .24, u + .24, .8, 2.75, v - .24, v + .24, pink); b.box('matte', f, u - .28, u + .28, -.6, .8, v - .28, v + .28, base); b.box('paint', f, u - .32, u + .32, 2.66, 2.78, v - .32, v + .32, pink); };
    // main block with the porch on its north west end
    b.box('siding', f, -5, 1.6, .8, 3, -.4, 5, pink); b.box('matte', f, -5.05, 1.65, -.6, .8, -.45, 5.05, base); gable(-5.7, 5.6, -.4, 5, 3.05, 4.5, .75); tri(-5, -.4, 5, 3, 4.45, tan); tri(1.6, -.4, 5, 3, 4.45, tan); for (const v of [0, 4.6]) post(4.8, v); b.box('paint', f, 4.7, 4.95, 2.78, 3.1, -.6, 5.2, wood); b.box('paint', f, 4.75, 4.9, 3.4, 3.55, .9, 3.7, wood); b.box('paint', f, 4.75, 4.9, 3.1, 4.35, 2.22, 2.38, wood); for (const v of [-.3, 4.9]) b.box('paint', f, 1.6, 4.9, 2.8, 3.05, v - .1, v + .1, wood);
    { const g = k.turn(f, 1.6, 2.3); k.face(b, 'win', g, -1.2, 1.2, 1.05, 2.15, .04, 1, b.cell(3)); k.face(b, 'grill', g, -1.5, 1.5, 2.15, 2.75, .3, 1); b.box('paint', g, -1.4, 1.4, .92, 1.02, 0, .35, wood); }
    k.face(b, 'win', f, -3.6, -2.4, 1.9, 2.4, 5.03, 1, b.cell(3)); k.face(b, 'win', f, -.6, .4, 1.2, 2.3, 5.03, 1, b.cell(3)); { const g = k.turn(f, -5.02, 2.3), h = (a, y, v) => g(-a, y, -v); k.face(b, 'win', h, -1.6, -.6, 1.9, 2.35, .03, 1, b.cell(3)); }
    // clock tower
    b.box('matte', f, -1.5, 1.7, -.6, 4.9, -2.9, -.4, tan); gable(-2.1, 2.3, -2.9, -.4, 4.9, 5.5, .6); for (const u of [-1.5, 1.7]) tri(u, -2.9, -.4, 4.9, 5.45, tan); k.face(b, 'win', k.turn(f, 1.72, -1.65), -.4, .4, 3.75, 4.55, .02, 1, b.cell(7)); b.lathe('paint', f, 0, -1.65, [[.06, 5.5], [.09, 5.8], [.04, 6], [0, 6.35]], 8, wood);
    // open arcade with benches
    for (const u of [-2, 1.9]) { for (const v of [-9.3, -3.4]) post(u, v); b.box('paint', f, u - .12, u + .12, 2.78, 3.35, -9.8, -2.9, wood); } for (const v of [-9.3, -6.3, -3.4]) b.box('paint', f, -2, 1.9, 2.8, 3, v - .1, v + .1, wood); gable(-2.7, 2.6, -9.9, -2.9, 3.4, 3.4, 0); { const e = 3.35, r = 4.15; for (const q of [-1, 1]) both(b, 'shingle', f(q < 0 ? -2.8 : 2.7, e, -10), f(q < 0 ? -2.8 : 2.7, e, -2.9), f(0, r, -2.9), f(0, r, -10), [0, 0, 3.5, 1.5], sh); b.box('paint', f, -.05, .05, r + .22, r + .28, -9.8, -3, wood); for (let v = -9.7; v < -3; v += .6) b.box('paint', f, -.04, .04, r, r + .24, v, v + .08, wood); }
    for (const v of [-8, -5]) { b.box('paint', f, -.3, .2, .02, .08, v - 1, v + 1, wood); b.box('paint', f, -.35, -.3, .1, .5, v - 1, v + 1, wood); }
    b.box('matte', f, -6, 6.2, -1.2, -.42, -10.4, 6, lin('#a58f7c'));
  }
  function extra(b, Y) {
    YY = Y; drawn = false; const k = K(), lin = k.lin, f = u => k.at(b, Y, u, A);
    depot(b, Y); k.vault(b, k.at2(b, Y, -8, .95, A), -1, 'tvm', 5.6, 1.7); k.vault(b, k.at2(b, Y, -17, .95, A), -1, 'seat', 5.6, 1.7); k.blueBench(b, f(-26), 0, 1.3, -1); k.aid(b, f(-26), 0, .42, -1); k.cage(b, f(-22.8), 0, 1.15);
    for (const u of [-80, 80]) k.nameBoard(b, f(u), 0, 1.95); k.ways(b, f(12), 0, -7, 1);
    { const g = k.at2(b, Y, -66, -7.6, A), c = lin('#9aa0a0'); b.box('paint', g, -.9, .9, -.8, 1.5, -.7, .7, c); b.box('paint', g, -.95, .95, 1.5, 1.6, -.75, .75, lin('#b4b8b6')); } // signal cabinet
    for (const [u, r, h] of [[108, 2.7, 12], [114, 2.7, 12], [121, 2.3, 10.5]]) { const g = k.at2(b, Y, u, -21, A); b.lathe('matte', g, 0, 0, [[r, -1], [r, h], [r * .3, h + 1.5], [0, h + 1.6]], 22, lin('#a39f94')); } // grain silos up the line
  }
  let grill; const materials = () => { const k = K(); grill = grill || k.std({ map: k.paint(512, 128, (g, w, h) => { g.fillStyle = '#5b2a22'; g.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? '#b53a34' : '#e6ded4'; g.fillRect(i * 16, 80 + j * 16, 16, 16); } }) }); return Object.assign({ grill }, k.mats('Morgan Hill', '#8e2226')); };
  const CEDARS = [[-6, 8.4, .85], [-14, 9.4, .95], [-22, 8.6, .8], [-31, 9.6, .75]].map(([u, v, s]) => [...uv(u, v), s]);
  return { noFence: true, A, extra, CEDARS, CLEAR: [[...DEPOT, 9]], shelter: (b, s, y, S) => { if (!drawn) { drawn = true; K().lines(b, S, YY, [[2.72, .15, K().YEL]]); } }, noTrees: true, skip: ['sign', 'bench', 'tvm'], materials, lamp: (b, f, two, S) => K().dome(b, f, -1, false, S) };
})();
