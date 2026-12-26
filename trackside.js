// Track, overhead line, bridges, tunnels and signals, one 3.88 km square at a time. Children are metres round userData.origin.
(function () {
  const T = THREE, GAUGE = 1.435, RAIL = .186, FAR = 1200, MID = 2200, TIES = 110, WEB = 450, BIN = 100, base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  const lin = h => new T.Color(h).convertSRGBToLinear(); let S = null, night = 0;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const canvas = (w, h, paint) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); return c; };
  function tex(w, h, paint, col = true) { const t = new T.CanvasTexture(canvas(w, h, paint)); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (col) t.encoding = T.sRGBEncoding; return t; }
  // Broken granite: angular stones, each with a lit and a shaded side. Wraps at the edges.
  function stones(g, w, h, n, size, cols, bump) {
    for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, r = size * (.55 + rnd() * .75), k = 5 + (rnd() * 3 | 0), a0 = rnd() * 6.3, P = []; for (let j = 0; j < k; j++) { const a = a0 + j / k * 6.28, q = r * (.72 + rnd() * .4); P.push([Math.cos(a) * q, Math.sin(a) * q * .85]); }
      const c = cols[rnd() * cols.length | 0], m = 110 + rnd() * 120 | 0;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const X = x + ox, Y = y + oy; if (X < -r * 2 || X > w + r * 2 || Y < -r * 2 || Y > h + r * 2) continue;
        const shape = (dx, dy, s) => { g.beginPath(); P.forEach(([a, b], j) => g[j ? 'lineTo' : 'moveTo'](X + a * s + dx, Y + b * s + dy)); g.closePath(); g.fill(); };
        if (bump) { g.fillStyle = '#222'; shape(0, 0, 1.12); g.fillStyle = `rgb(${m},${m},${m})`; shape(0, 0, .92); }
        else { g.fillStyle = 'rgba(34,32,31,.6)'; shape(r * .2, r * .24, .98); g.fillStyle = c; shape(0, 0, 1); g.fillStyle = 'rgba(255,255,255,.16)'; shape(-r * .16, -r * .2, .6); } } } }
  const STONE = ['#8e8f90', '#7b7d80', '#a3a3a1', '#6d6f73', '#98948c', '#85837f', '#b2b1ae', '#77716a', '#908a80'], LAMP = [0x2bff7a, 0xffb52b, 0xff3527];
  function shared() {
    if (S) return S; S = {}; const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: .9, metalness: 0 }, o)), s0 = seed;
    const gravel = tex(512, 512, (g, w, h) => { g.fillStyle = '#656361'; g.fillRect(0, 0, w, h); stones(g, w, h, 7500, 6.4, STONE); }); seed = s0;
    const bump = tex(512, 512, (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); stones(g, w, h, 7500, 6.4, STONE, true); }, false);
    // Three gravel scales mixed so the repeat does not read from the air
    S.bed = std({ map: gravel, bumpMap: bump, bumpScale: .012, vertexColors: true, roughness: 1, side: T.DoubleSide });
    S.bed.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 ga=mapTexelToLinear(texture2D(map,vUv)),gb=mapTexelToLinear(texture2D(map,vUv*.137+.31)),gc=mapTexelToLinear(texture2D(map,vUv*.021));diffuseColor.rgb*=ga.rgb*(.55+gb.rgb*1.05+gc.rgb*.75);'); };
    // Tie strip for the middle distance: 16 ties, 2.8 m across. Left half timber, right half concrete. Clear pixels keep a tie colour so far mip levels do not go black
    const sc = canvas(512, 1024, (g, w, h) => { const p = h / 16;
      for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const x = k * 256 + 11, y = i * p + p * .5, d = k ? 28 : 25, v = rnd(); g.fillStyle = 'rgba(30,26,24,.5)'; g.fillRect(x - 2, y - d / 2 - 3, 238, d + 7);
        g.fillStyle = k ? `hsl(35,${6 + v * 4}%,${45 + v * 7}%)` : `hsl(${22 + v * 8},${10 + v * 8}%,${19 + v * 12}%)`; g.fillRect(x, y - d / 2, 234, d);
        g.fillStyle = k ? '#7a6859' : '#6e5140'; for (const s of [-1, 1]) g.fillRect(k * 256 + 128 + s * 66.5 - 16, y - 9, 32, 18); } });
    const px = sc.getContext('2d').getImageData(0, 0, 512, 1024).data; for (let i = 0; i < px.length; i += 4) if (px[i + 3] < 20) { const k = i / 4 % 512 > 255; px[i] = k ? 122 : 66; px[i + 1] = k ? 116 : 56; px[i + 2] = k ? 108 : 49; }
    const strip = new T.DataTexture(new Uint8Array(px.buffer), 512, 1024, T.RGBAFormat); strip.wrapT = T.RepeatWrapping; strip.magFilter = T.LinearFilter; strip.minFilter = T.LinearMipmapLinearFilter; strip.generateMipmaps = true; strip.anisotropy = 8; strip.encoding = T.sRGBEncoding; strip.needsUpdate = true;
    S.strip = std({ map: strip, transparent: true, depthWrite: false, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    S.railTop = std({ color: lin(0xd3d6da), roughness: .28, metalness: .5, emissive: lin(0x8d949c), emissiveIntensity: .22 });
    S.railSide = std({ color: lin(0x5e463a), roughness: .85, metalness: .1 });
    const wood = tex(256, 256, (g, w, h) => { g.fillStyle = '#5b4a40'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = rnd() > .5 ? `rgba(150,128,110,${rnd() * .22})` : `rgba(18,13,10,${rnd() * .4})`; g.fillRect(rnd() * w - 40, rnd() * h, 40 + rnd() * 180, 1 + rnd() * 2); } });
    const conc = tex(256, 256, (g, w, h) => { g.fillStyle = '#8f8a81'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,250,240,.06)' : 'rgba(56,44,36,.09)'; const r = 1 + rnd() * 5; g.fillRect(rnd() * w, rnd() * h, r, r * 9); } for (const x of [.22, .78]) { const q = g.createLinearGradient((x - .12) * w, 0, (x + .12) * w, 0); q.addColorStop(0, 'rgba(92,58,40,0)'); q.addColorStop(.5, 'rgba(92,58,40,.5)'); q.addColorStop(1, 'rgba(92,58,40,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); } });
    S.wood = std({ map: wood, roughness: .95 }); S.conc = std({ map: conc }); S.plate = std({ color: lin(0x6e4c3a), roughness: .8, metalness: .15 });
    S.steel = std({ color: lin(0x4a4442), roughness: .7, metalness: .2 }); S.insul = std({ color: lin(0x5b3b34), roughness: .35 });
    // Girders and concrete share one material: the texture is plain concrete, darkened by vertex colour for steel
    S.wall = std({ map: tex(512, 512, (g, w, h) => { g.fillStyle = '#b4ada1'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() > .5 ? 'rgba(255,250,240,.05)' : 'rgba(50,45,38,.06)'; const r = 2 + rnd() * 14; g.fillRect(rnd() * w, rnd() * h, r, r); }
      for (let i = 0; i < 30; i++) { const x = rnd() * w, y = rnd() * h, q = g.createLinearGradient(0, y, 0, y + 200); q.addColorStop(0, 'rgba(40,34,28,.2)'); q.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + rnd() * 12, 200); }
      g.fillStyle = 'rgba(40,36,30,.3)'; for (const y of [0, 170, 341]) g.fillRect(0, y, w, 2); }), side: T.DoubleSide, vertexColors: true });
    S.tube = S.wall.clone(); S.tube.side = T.FrontSide; // seen only from inside
    S.dark = std({ color: lin(0x17181a), roughness: .8 });
    S.lamps = LAMP.map(h => std({ color: lin(h).multiplyScalar(.4), emissive: lin(h), emissiveIntensity: .8 }));
    const gl = tex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.25, 'rgba(255,255,255,.3)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    S.glow = LAMP.map(h => new T.SpriteMaterial({ map: gl, color: lin(h), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    // Wires: strips that face the camera, never thinner than about two soft pixels. Below that they fade instead, so they do not crawl
    S.wire = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { px: { value: new T.Vector2(1400, 900) }, col: { value: lin(0x232224) } },
      vertexShader: `attribute vec3 other;attribute vec3 k;uniform vec2 px;varying float a;varying float e;
#include <common>
#include <logdepthbuf_pars_vertex>
void main(){mat4 m=projectionMatrix*modelViewMatrix;vec4 p=m*vec4(position,1.),q=m*vec4(other,1.);float n0=2e-4;
 if(p.w<n0&&q.w>n0)p=mix(p,q,(n0-p.w)/(q.w-p.w));else if(q.w<n0&&p.w>n0)q=mix(q,p,(n0-q.w)/(p.w-q.w));
 vec2 d=(q.xy/q.w-p.xy/p.w)*px*k.z;float L=length(d);d=L>1e-5?d/L:vec2(1.,0.);
 float r=k.y*length(modelMatrix[0].xyz)*projectionMatrix[1][1]*px.y*.5/max(p.w,1e-6),w=max(r,1.1);
 a=max(min(1.,r/w*2.6),.2*smoothstep(.004,.05,r));e=k.x;gl_Position=p;gl_Position.xy+=vec2(-d.y,d.x)*k.x*w*2./px*p.w;
#include <logdepthbuf_vertex>
}`,
      fragmentShader: `uniform vec3 col;varying float a;varying float e;
#include <common>
#include <logdepthbuf_pars_fragment>
void main(){
#include <logdepthbuf_fragment>
 gl_FragColor=vec4(col,a*smoothstep(1.,.3,abs(e)));
#include <encodings_fragment>
}` });
    S.tieW = new T.BoxGeometry(2.6, .18, .23); S.tieC = new T.BoxGeometry(2.55, .2, .27); const pl = new T.BoxGeometry(.36, .022, .2);
    for (const g of [S.tieW, S.tieC, pl]) { const n = Array.from(g.index.array); n.splice(18, 6); g.setIndex(n); g.clearGroups(); } // no undersides
    { const a = pl.attributes, P = [], N = [], I = []; for (const s of [-1, 1]) { const o = P.length / 3; for (let i = 0; i < a.position.count; i++) { P.push(a.position.getX(i) + s * (GAUGE / 2 + .036), a.position.getY(i), a.position.getZ(i)); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); } for (const i of pl.index.array) I.push(i + o); }
      const g = S.plateG = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setIndex(I); }
    api._m = S; api.setNight(night); return S;
  }
  // Triangle collector. Everything is tagged with a slice of the square so only the slices near the camera are drawn
  const UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  class Bag {
    constructor(uv, col) { this.b = new Map(); this.uv = uv; this.col = col; }
    // n = outward normal (one, or one per corner); the winding is fixed to agree with it
    quad(k, a, b, c, d, n, uv = UV, col) { let q = this.b.get(k); if (!q) this.b.set(k, q = { p: [], n: [], u: [], c: [] });
      const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2], many = Array.isArray(n[0]), m = many ? n[0] : n, V = [a, b, c, d], shade = Array.isArray(col && col[0]);
      const I = (uy * vz - uz * vy) * m[0] + (uz * vx - ux * vz) * m[1] + (ux * vy - uy * vx) * m[2] >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const i of I) { const v = V[i], w = many ? n[i] : n; q.p.push(v[0], v[1], v[2]); q.n.push(w[0], w[1], w[2]); if (this.uv) q.u.push(uv[i][0], uv[i][1]); if (this.col) { const s = shade ? col[i] : col; q.c.push(s[0], s[1], s[2]); } } }
    bar(k, a, b, w, h = w, uv, col) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, z = d.map(v => v / L), up = Math.abs(z[1]) > .9 ? (this.ax || [1, 0, 0]) : [0, 1, 0]; let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const l = Math.hypot(...x); x = x.map(v => v / l); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      const c = (o, s, t) => [0, 1, 2].map(i => o[i] + x[i] * s * w / 2 + y[i] * t * h / 2), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const p = R[i], q = R[(i + 1) % 4], s = (p[0] + q[0]) / 2, t = (p[1] + q[1]) / 2; this.quad(k, c(a, ...p), c(a, ...q), c(b, ...q), c(b, ...p), [0, 1, 2].map(j => x[j] * s + y[j] * t), uv, col); }
      if (w > .09) this.quad(k, c(b, -1, -1), c(b, 1, -1), c(b, 1, 1), c(b, -1, 1), z, uv, col); }
    build() { const K = [...this.b.keys()].sort((a, b) => a - b); let n = 0; for (const k of K) n += this.b.get(k).p.length / 3; if (!n) return null;
      const A = { position: [new Float32Array(n * 3), 'p', 3], normal: [new Float32Array(n * 3), 'n', 3] }; if (this.uv) A.uv = [new Float32Array(n * 2), 'u', 2]; if (this.col) A.color = [new Float32Array(n * 3), 'c', 3];
      const R = []; let o = 0; for (const k of K) { const q = this.b.get(k), m = q.p.length / 3; for (const a in A) A[a][0].set(q[A[a][1]], o * A[a][2]); R.push([k, o, m]); o += m; }
      const g = new T.BufferGeometry(); for (const a in A) g.setAttribute(a, new T.BufferAttribute(A[a][0], A[a][2])); g.userData.R = R; g.computeBoundingSphere(); this.b.clear(); return g; }
  }

  function build(d) {
    const s = shared(), G = new T.Group(), O = d.o, own = [], webs = [], near = [], near2 = [], mid = [];
    const tr = d.t.map(([f, ph, r]) => { const v = []; let x = 0, y = 0, z = 0, len = ph / 100; for (let i = 0; i < r.length; i += 7) { const px = x, pz = z; x += r[i] / 100; z += r[i + 1] / 100; y += r[i + 2] / 100; if (i) len += Math.hypot(x - px, z - pz); v.push({ x, y, z, s: len, l: [r[i + 3] / 10, r[i + 4] / 100], r: [r[i + 5] / 10, r[i + 6] / 100] }); }
      for (let i = 0; i < v.length; i++) { const a = v[Math.max(0, i - 1)], b = v[Math.min(v.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1; v[i].tx = (b.x - a.x) / L; v[i].tz = (b.z - a.z) / L; } return { v, bridge: f & 1, tunnel: f & 2, timber: f & 4, main: f & 8, gl: f & 16, gr: f & 32 }; });
    // slices run along the longer way the line crosses this square
    let cxx = 0, czz = 0, cxz = 0, mx = 0, mz = 0, n = 0; for (const t of tr) for (const p of t.v) { mx += p.x; mz += p.z; n++; } mx /= n || 1; mz /= n || 1; for (const t of tr) for (const p of t.v) { cxx += (p.x - mx) ** 2; czz += (p.z - mz) ** 2; cxz += (p.x - mx) * (p.z - mz); }
    const an = .5 * Math.atan2(2 * cxz, cxx - czz), ax = Math.cos(an), az = Math.sin(an), slice = (x, z) => Math.floor((x * ax + z * az) / BIN);
    const add = (bag, mat, list, x) => { const g = bag.build(); if (!g) return; own.push(g); const m = new T.Mesh(g, mat); Object.assign(m, x); G.add(m); if (list) { m.visible = false; list.push(m); } return m; };
    const bed = new Bag(1, 1), strip = new Bag(1), top = new Bag, web = new Bag, wall = new Bag(1, 1), tube = new Bag(1, 1), steel = new Bag, ins = new Bag, tie = [];
    const at = (p, o, y) => [p.x - p.tz * o, p.y + y, p.z + p.tx * o];
    const side = (h, br) => { // half bed profile, middle outwards: [offset, height, shade]
      const w = h[0]; if (w) { const W = Math.max(.6, w), m = Math.min(1.35, W * .8); return [[m, -.215, .96], [W * .95, -.27 + h[1], 1.02], [W + .1, -.3 + h[1], 1], [W + .16, -.5 + h[1], .9]]; }
      return br ? [[1.35, -.215, .96], [1.9, -.25, 1.02], [2.35, -.4, 1], [2.36, -.6, .8]] : [[1.35, -.215, .96], [1.75, -.24, 1.03], [2.5, -.52, 1], [4.1, -1.35, .92]]; };
    const wx = O[0] % 2100, wz = O[2] % 2100; // the gravel repeats every 2.1 m in world metres, so squares match
    tr.forEach((t, ti) => { const v = t.v, br = t.bridge || t.tunnel, C = v.map(p => { const l = side(p.l, br).reverse().map(q => [-q[0], q[1], q[2]]); return [...l, [-.45, -.225, .78], [.45, -.225, .78], ...side(p.r, br)]; });
      for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i]; if (b.s - a.s < 1e-3) continue; const k = slice((a.x + b.x) / 2, (a.z + b.z) / 2), A = C[i - 1], B = C[i]; tie.push(a, b, t);
        for (let j = 1; j < A.length; j++) { const p = A[j - 1], q = A[j], P = [at(a, p[0], p[1]), at(a, q[0], q[1]), at(b, B[j][0], B[j][1]), at(b, B[j - 1][0], B[j - 1][1])], D = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, oa = -(q[1] - p[1]) / D;
          bed.quad(k, ...P, [-a.tz * oa, Math.sqrt(Math.max(.05, 1 - oa * oa)), a.tx * oa], P.map(p => [(p[0] + wx) / 2.1, (p[2] + wz) / 2.1]), [p[2], q[2], B[j][2], B[j - 1][2]].map(v => t.main ? [v, v * .985, v * .96] : [v * .9, v * .86, v * .8])); }
        { const u0 = t.timber ? .004 : .504, u1 = u0 + .492, y = -.2 + (ti % 4) * .002, w = 1.38; strip.quad(k, at(a, -w, y), at(b, -w, y), at(b, w, y), at(a, w, y), [0, 1, 0], [[u0, a.s / 9.6], [u0, b.s / 9.6], [u1, b.s / 9.6], [u1, a.s / 9.6]]); }
        for (const q of [-1, 1]) { const c = q * (GAUGE / 2 + .036), h = .0365, Q = (bag, x0, y0, x1, y1, o, y) => { const l = Math.hypot(o, y), na = [-a.tz * o / l, y / l, a.tx * o / l], nb = [-b.tz * o / l, y / l, b.tx * o / l]; bag.quad(k, at(a, c + x0, y0), at(b, c + x0, y0), at(b, c + x1, y1), at(a, c + x1, y1), [na, nb, nb, na]); };
          Q(top, -h + .006, 0, h - .006, 0, 0, 1); Q(top, -h * q, -.026, -h * q + .006 * q, 0, -q, .5); // wheel flanges polish the inner face
          for (const e of [-1, 1]) for (const [x0, y0, x1, y1, nx, ny] of [[h - .006, 0, h, -.042, 1, .1], [h, -.042, .009, -.056, .3, -1], [.009, -.056, .009, -.158, 1, 0], [.009, -.158, .07, -.175, .25, 1], [.07, -.175, .07, -RAIL, 1, 0]]) Q(web, e * x0, y0, e * x1, y1, e * nx, ny); }
      } });
    // bridges: plate girders with stiffeners, a deck underneath, abutments
    const GC = [.155, .16, .15], GL = [.19, .195, .182], CC = [.7, .68, .64], C1 = [.95, .93, .9];
    for (const t of tr) if (t.bridge) { const v = t.v; for (let i = 1; i < v.length; i++) { const a = v[i - 1], b = v[i], k = slice((a.x + b.x) / 2, (a.z + b.z) / 2), L = b.s - a.s; if (L < 1e-3) continue; const uv = [[a.s / 5, 0], [b.s / 5, 0], [b.s / 5, .5], [a.s / 5, .5]], out = o => [-a.tz * o, 0, a.tx * o];
        const l = a.l[0] ? Math.min(2.45, a.l[0]) : 2.45, r = a.r[0] ? Math.min(2.45, a.r[0]) : 2.45;
        wall.quad(k, at(a, -l, -1.5), at(b, -l, -1.5), at(b, r, -1.5), at(a, r, -1.5), [0, -1, 0], uv, CC); for (const o of [-l, r]) wall.quad(k, at(a, o, -1.5), at(b, o, -1.5), at(b, o, -.55), at(a, o, -.55), out(Math.sign(o)), uv, CC);
        for (const [on, q] of [[t.gl, -1], [t.gr, 1]]) if (on) { const uv = [[.31, .05], [.32, .05], [.32, .06], [.31, .06]], o = q * 2.6, H = .85, B0 = -1.75; for (const e of [-1, 1]) wall.quad(k, at(a, o + e * .012, B0), at(b, o + e * .012, B0), at(b, o + e * .012, H), at(a, o + e * .012, H), out(e), uv, GC);
          for (const y of [H, B0]) { wall.quad(k, at(a, o - .2, y), at(b, o - .2, y), at(b, o + .2, y), at(a, o + .2, y), [0, 1, 0], uv, GL); for (const e of [-1, 1]) wall.quad(k, at(a, o + e * .2, y - .04), at(b, o + e * .2, y - .04), at(b, o + e * .2, y), at(a, o + e * .2, y), out(e), uv, GL); }
          const N = Math.max(1, Math.round(L / 1.8)); for (let j = 0; j < N; j++) { const f = (j + .5) / N, p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f, tx: a.tx, tz: a.tz }; for (const e of [-1, 1]) wall.bar(k, at(p, o + e * .09, B0), at(p, o + e * .09, H - .04), .15, .15, uv, GL); } } }
      for (const [p, q] of [[v[0], -1], [v[v.length - 1], 1]]) { const k = slice(p.x, p.z), w = 2.95, e = { ...p, x: p.x + p.tx * q * 1.1, z: p.z + p.tz * q * 1.1 }, w0 = p.l[0] ? Math.min(w, p.l[0]) : w, w1 = p.r[0] ? Math.min(w, p.r[0]) : w;
        wall.quad(k, at(p, -w0, -4.5), at(p, w1, -4.5), at(p, w1, -.55), at(p, -w0, -.55), [-p.tx * q, 0, -p.tz * q], UV, CC); wall.quad(k, at(p, -w0, -.55), at(p, w1, -.55), at(e, w1, -.55), at(e, -w0, -.55), [0, 1, 0], UV, CC); for (const o of [-w0, w1]) wall.quad(k, at(p, o, -4.5), at(e, o, -4.5), at(e, o, -.55), at(p, o, -.55), [-p.tz * Math.sign(o), 0, p.tx * Math.sign(o)], UV, CC); } }
    // tunnels: horseshoe lining and concrete portals
    const arch = w => { const P = [[-w, -.7], [-w, 3.6]]; for (let i = 1; i < 12; i++) { const a = Math.PI * (1 - i / 12); P.push([Math.cos(a) * w, 3.6 + Math.sin(a) * 3.3]); } P.push([w, 3.6], [w, -.7]); return P; };
    for (const [x0, z0, y0, x1, z1, y1, w0, e] of d.u) { const w = w0 / 100, dx = (x1 - x0) / 100, dz = (z1 - z0) / 100, L = Math.hypot(dx, dz), A = { x: x0 / 100, y: y0 / 100, z: z0 / 100, tx: dx / L, tz: dz / L }, B = { ...A, x: x1 / 100, y: y1 / 100, z: z1 / 100 }, P = arch(w), k = slice(A.x, A.z), C = [.42, .4, .37]; let u = 0;
      for (let j = 1; j < P.length; j++) { const p = P[j - 1], q = P[j], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(p[0] + q[0]), ny = j > 1 && j < P.length - 1 ? -(p[1] + q[1] - 7.2) : 0, m = Math.hypot(nx, ny) || 1; tube.quad(k, at(A, ...p), at(B, ...p), at(B, ...q), at(A, ...q), [-A.tz * nx / m, ny / m, A.tx * nx / m], [[0, u / 5], [L / 5, u / 5], [L / 5, (u + l) / 5], [0, (u + l) / 5]], C); u += l; }
      tube.quad(k, at(A, -w, -.6), at(B, -w, -.6), at(B, w, -.6), at(A, w, -.6), [0, 1, 0], [[0, 0], [L / 5, 0], [L / 5, 2], [0, 2]], [.25, .24, .22]);
      for (const [bit, M, q] of [[1, A, -1], [2, B, 1]]) if (e & bit) { const mv = (R, o, y = 0) => ({ ...R, x: R.x + M.tx * q * o, y: R.y + y, z: R.z + M.tz * q * o }), F = mv(M, .6), no = [M.tx * q, 0, M.tz * q], W = w + 2.6, H = 9.3, face = (R, a, b, c, f, col = C1) => wall.quad(k, at(R, ...a), at(R, ...b), at(R, ...c), at(R, ...f), no, [a, b, c, f].map(p => [p[0] / 5, p[1] / 5]), col);
        for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j]; if (j > 1 && j < P.length - 1) { face(F, a, b, [b[0], H], [a[0], H]); const o = p => [p[0] * 1.09, 3.6 + (p[1] - 3.6) * 1.13], R = mv(F, .16); face(R, a, b, o(b), o(a), [1.06, 1.04, 1]); wall.quad(k, at(R, ...o(a)), at(R, ...o(b)), at(F, ...o(b)), at(F, ...o(a)), [0, 1, 0], UV, C1); }
          wall.quad(k, at(M, ...a), at(M, ...b), at(F, ...b), at(F, ...a), [M.tz * (a[0] + b[0]), -.1 - (a[1] + b[1] > 7.3 ? a[1] + b[1] - 7.2 : 0), -M.tx * (a[0] + b[0])], [[0, 0], [.5, 0], [.5, .1], [0, .1]], [.6, .58, .55]); } // reveal
        for (const g of [-1, 1]) { face(F, [g * W, -1.7], [g * w, -1.7], [g * w, H], [g * W, H]); // piers and splayed wing walls
          const E = mv(F, 16), o = g * W, o2 = g * (W + 5), I = [M.tz * g + no[0] * .3, 0, -M.tx * g + no[2] * .3], wu = [[0, 0], [3, 0], [3, .6], [0, 2]], Zt = p => { const q = [...p]; q[0] += -M.tz * g * .4; q[2] += M.tx * g * .4; return q; }, a = at(F, o, H - .4), b = at(E, o2, 1.4); wall.quad(k, at(F, o, -1.6), at(E, o2, -1.6), b, a, I, wu, C1); wall.quad(k, a, b, Zt(b), Zt(a), [0, 1, 0], [[0, 0], [3, 0], [3, .1], [0, .1]], [1.06, 1.04, 1]);
          const Z = mv(F, -2.4); wall.quad(k, at(F, o, -1.6), at(Z, o, -1.6), at(Z, o, H + .7), at(F, o, H + .7), [-M.tz * g, 0, M.tx * g], [[0, 0], [.6, 0], [.6, 2], [0, 2]], C1); }
        const K = mv(F, .3), Z = mv(F, -2.4), X = W + .3; face(K, [-X, H], [X, H], [X, H + .7], [-X, H + .7], [1.06, 1.04, 1]); wall.quad(k, at(K, -X, H + .7), at(K, X, H + .7), at(Z, X, H + .7), at(Z, -X, H + .7), [0, 1, 0], [[0, 0], [3, 0], [3, .5], [0, .5]], C1); wall.quad(k, at(K, -X, H), at(K, X, H), at(F, X, H), at(F, -X, H), [0, -1, 0], UV, C1); } }
    // poles: wide-flange steel post, hinged cantilever with insulators, feeder bracket on top
    for (const [px, pz, py, pt, pa, A] of d.p) { const x = px / 100, z = pz / 100, y = py / 100, t = Math.min(pt / 100, y + (window.Stations && Stations.poleCap ? Stations.poleCap(O[0] + x, O[2] + z) : 99)), k = slice(x, z), tx = Math.cos(pa / 1000), tz = Math.sin(pa / 1000), V = (u, h, l = 0) => [x - tz * u + tx * l, h, z + tx * u + tz * l];
      steel.ax = [-tz, 0, tx]; steel.bar(k, V(0, y - .45), V(0, t), .035, .24); for (const q of [-1, 1]) steel.bar(k, V(q * .125, y - .45), V(q * .125, t), .24, .025);
      wall.bar(k, V(0, y - 2.2), V(0, y - .32), .8, .8, [[0, 0], [.16, 0], [.16, .3], [0, .3]], C1);
      steel.bar(k, V(-.55, t - .35), V(.55, t - .35), .07, .09); for (const q of [-.5, .5]) ins.bar(k, V(q, t - .3), V(q, t - .02), .1); ins.bar(k, V(0, t), V(0, t + .35), .1);
      for (let i = 0; i < A.length; i += 3) { const u = -(A[i] / 100 - x) * tz + (A[i + 1] / 100 - z) * tx, h = A[i + 2] / 100, g = Math.sign(u), W = Math.abs(u), ld = i / 3 * .3, e = .6 / W, Q = (l, hh) => V(u * l + g * .14 * (1 - l), hh, ld * (1 - l)), y1 = h + 1.18, y0 = h - .3, tu = f => y0 + (y1 - .04 - y0) * f; // l runs 0 at the pole to 1 over the track
        steel.bar(k, Q(e, y1), Q(1.03, y1), .06); steel.bar(k, Q(e, tu(e)), Q(.985, tu(.985)), .065); // top tube and diagonal
        const l0 = 1 - 1.5 / W, l1 = Math.min(1.06, 1 + .35 / W); steel.bar(k, Q(l0, tu(l0)), Q(l1, h + .36), .045); steel.bar(k, Q(l1, h + .36), Q(1 - .75 / W, h + .22), .02); steel.bar(k, Q(1 - .75 / W, h + .22), Q(1, h + .015), .028); // steady arm
        ins.bar(k, Q(0, y1), Q(e, y1), .12); ins.bar(k, Q(0, y0), Q(e, tu(e)), .12); for (const v of [y1, y0]) steel.bar(k, Q(0, v - .13), Q(0, v + .13), .13); } }
    steel.ax = null;
    for (const [x0, z0, x1, z1, yy, A] of d.b) { const a = [x0 / 100, yy / 100, z0 / 100], b = [x1 / 100, yy / 100, z1 / 100], L = Math.hypot(b[0] - a[0], b[2] - a[2]), k = slice((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), P = (f, h) => [a[0] + (b[0] - a[0]) * f, a[1] + h, a[2] + (b[2] - a[2]) * f]; for (const h of [0, .75]) steel.bar(k, P(0, h), P(1, h), .14); const N = Math.max(2, Math.round(L / 1.6)); for (let i = 0; i < N; i++) steel.bar(k, P(i / N, i % 2 ? .75 : 0), P((i + 1) / N, i % 2 ? 0 : .75), .06);
      for (let i = 0; i < A.length; i += 3) { const c = h => [A[i] / 100, h, A[i + 1] / 100], h = A[i + 2] / 100; steel.bar(k, c(yy / 100), c(h + 1.6), .08); ins.bar(k, c(h + 1.6), c(h + 1.2), .12); steel.bar(k, c(h + 1.2), c(h), .025); } }
    // wires
    const wb = new Map(), W = (k, a, b, r) => { let q = wb.get(k); if (!q) wb.set(k, q = { p: [], o: [], k: [] }); for (const [p, o, e, f] of [[a, b, 1, 1], [a, b, -1, 1], [b, a, 1, -1], [a, b, -1, 1], [b, a, -1, -1], [b, a, 1, -1]]) { q.p.push(...p); q.o.push(...o); q.k.push(e, r, f); } };
    for (const [x0, z0, y0, x1, z1, y1, ty] of d.w) { const a = [x0 / 100, y0 / 100, z0 / 100], b = [x1 / 100, y1 / 100, z1 / 100], L = Math.hypot(b[0] - a[0], b[2] - a[2]), k = slice((a[0] + b[0]) / 2, (a[2] + b[2]) / 2), P = (f, h) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + h, a[2] + (b[2] - a[2]) * f];
      const top = ty === 2 ? .5 : 1.2, sag = ty === 1 ? L * L / 3600 : Math.min(top - .22, L * L / 3400), M = f => (ty === 1 ? 0 : top) - 4 * sag * f * (1 - f); for (let i = 0; i < 8; i++) W(k, P(i / 8, M(i / 8)), P((i + 1) / 8, M((i + 1) / 8)), .009); if (ty === 1) continue;
      W(k, P(0, 0), P(1, 0), .0085); const N = Math.max(2, Math.round(L / 8)); for (let i = 0; i < N; i++) { const f = (i + .5) / N; W(k, P(f, 0), P(f, M(f)), .003); } }
    if (wb.size) { const P = [], Q = [], E = [], R = []; for (const k of [...wb.keys()].sort((a, b) => a - b)) { const q = wb.get(k); R.push([k, P.length / 3, q.p.length / 3]); for (const v of q.p) P.push(v); for (const v of q.o) Q.push(v); for (const v of q.k) E.push(v); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('other', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('k', new T.Float32BufferAttribute(E, 3)); g.userData.R = R; g.computeBoundingSphere(); own.push(g); const m = new T.Mesh(g, s.wire); m.renderOrder = 3; m.visible = false; m.onBeforeRender = r => { r.getDrawingBufferSize(s.wire.uniforms.px.value); }; G.add(m); near.push(m); }
    // signals: black hooded heads on a mast
    const dark = new Bag, lamp = [new Bag, new Bag, new Bag], glows = [];
    for (const [px, pz, py, a, c] of d.s) { const x = px / 100, y = py / 100, z = pz / 100, k = slice(x, z), fx = Math.cos(a / 1000), fz = Math.sin(a / 1000), V = (u, h, f = 0) => [x - fz * u + fx * f, y + h, z + fx * u + fz * f]; steel.bar(k, V(0, -.6), V(0, 5.6), .13); wall.bar(k, V(0, -1.6), V(0, -.25), .7, .7, [[0, 0], [.2, 0], [.2, .2], [0, .2]], C1);
      dark.ax = [-fz, 0, fx]; dark.bar(k, V(0, 4, .11), V(0, 5.5, .11), .1, .62); dark.bar(k, V(.1, -.5, -.7), V(.1, 1.1, -.7), .5, .6); dark.ax = null;
      for (let j = 0; j < 3; j++) { const h = 5.2 - j * .45; dark.bar(k, V(0, h + .15, .1), V(0, h + .15, .42), .32, .02); for (const q of [-1, 1]) dark.bar(k, V(q * .15, h + .04, .1), V(q * .15, h + .04, .36), .02, .2); if (j !== c) continue; const r = .11, C = i => V(Math.cos(i * Math.PI / 4) * r, h + Math.sin(i * Math.PI / 4) * r, .175); for (let i = 0; i < 8; i += 2) lamp[c].quad(k, V(0, h, .175), C(i), C(i + 1), C(i + 2), [fx, 0, fz]);
        const g = new T.Sprite(s.glow[c]); g.position.set(...V(0, h, .5)); g.scale.setScalar(2.2); g.visible = false; G.add(g); glows.push({ g, fx, fz }); } }
    const bm = add(bed, s.bed, null, { receiveShadow: true });
    add(strip, s.strip, near, { receiveShadow: true, renderOrder: 1 }); add(top, s.railTop, near); add(web, s.railSide, webs, { receiveShadow: true }); add(wall, s.wall, mid, { castShadow: true, receiveShadow: true }); add(tube, s.tube, mid, { receiveShadow: true }); add(steel, s.steel, near, { castShadow: true }); add(ins, s.insul, near2); add(dark, s.dark, near2); lamp.forEach((l, i) => add(l, s.lamps[i], near));
    // full 3D ties only round the camera: a small pool refilled as it moves
    const pool = (g, m, n) => { const o = new T.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.receiveShadow = true; o.visible = false; G.add(o); return o; };
    const tw = pool(s.tieW, s.wood, 2600), tc = pool(s.tieC, s.conc, 2600), tp = pool(s.plateG, s.plate, 2000), m4 = new T.Matrix4(); let lx = 1e9, lz = 1e9, ly = 1e9;
    function ties(x, y, z) { let a = 0, b = 0, c = 0; const R = Math.sqrt(Math.max(0, TIES * TIES - y * y)); if (R > 8) for (let i = 0; i < tie.length; i += 3) { const p = tie[i], q = tie[i + 1], t = tie[i + 2], dx = q.x - p.x, dz = q.z - p.z, L = q.s - p.s, f = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (L * L))); if (Math.hypot(p.x + dx * f - x, p.z + dz * f - z) > R) continue; const o = t.timber ? tw : tc, ux = -dz / L, uz = dx / L;
          for (let n = Math.ceil(p.s / .6 - .5); (n + .5) * .6 < q.s; n++) { if ((t.timber ? a : b) >= 2600) break; const g = ((n + .5) * .6 - p.s) / L, X = p.x + dx * g, Z = p.z + dz * g, Y = p.y + (q.y - p.y) * g, D = Math.hypot(X - x, Z - z); if (D > R) continue; const h = Math.abs(Math.sin(n * 12.9898 + i) * 43758.5) % 1, e = t.timber ? (h - .5) * .06 : 0;
            m4.set(ux, 0, -dx / L, X + ux * e, 0, 1, 0, Y - RAIL - (t.timber ? .096 - h * .006 : .104) + (i / 3 % 4) * .001, uz, 0, -dz / L, Z + uz * e, 0, 0, 0, 1); o.setMatrixAt(t.timber ? a++ : b++, m4); if (D < 35 && c < 2000) { m4.elements[12] = X; m4.elements[13] = Y - RAIL + .003; m4.elements[14] = Z; tp.setMatrixAt(c++, m4); } } }
      for (const [o, n] of [[tw, a], [tc, b], [tp, c]]) { o.count = n; o.visible = n > 0; if (n) { o.instanceMatrix.updateRange.count = n * 16; o.instanceMatrix.needsUpdate = true; } } }
    const clip = (list, x, y, z, far) => { const a = x * ax + z * az, h = Math.hypot(Math.max(0, Math.abs((x - mx) * -az + (z - mz) * ax) - 1200), y), r = far * far - h * h, w = r > 0 ? Math.sqrt(r) : -1, k0 = Math.floor((a - w) / BIN), k1 = Math.floor((a + w) / BIN); for (const m of list) { let s0 = -1, e0 = 0; if (w > 0) for (const [k, o, n] of m.geometry.userData.R) if (k >= k0 && k <= k1) { if (s0 < 0) s0 = o; e0 = o + n; } m.visible = s0 >= 0; if (m.visible) m.geometry.setDrawRange(s0, e0 - s0); } };
    G.position.set(O[0] / 1000, O[1] / 1000, O[2] / 1000); G.scale.setScalar(.001);
    G.userData = { origin: O, tracks: tr, counts: { poles: d.p.length, wires: d.w.length, signals: d.s.length },
      detail(c) { const x = c.x - O[0], y = c.y - O[1], z = c.z - O[2]; if (Math.hypot(x - lx, y - ly, z - lz) > 12) { lx = x; ly = y; lz = z; ties(x, y, z); clip(near, x, y, z, FAR); clip(near2, x, y, z, 260); clip(webs, x, y, z, WEB); clip(mid, x, y, z, MID); }
        for (const { g, fx, fz } of glows) { const ux = x - g.position.x, uz = z - g.position.z, L = Math.hypot(ux, uz, y) || 1; g.visible = night > .05 && L < FAR && (ux * fx + uz * fz) / L > .15; } },
      dispose() { for (const g of own) g.dispose(); for (const o of [tw, tc, tp]) o.dispose(); G.clear(); } };
    return G;
  }
  const api = { async load(cx, cy) { const r = await (window.squareFile || fetch)(`${base}trackside/${cx}-${cy}.json`); if (!r.ok) throw new Error(`trackside ${cx}-${cy}: ${r.status}`); return build(await r.json()); },
    setNight(f) { night = f; if (!S) return; S.lamps.forEach(m => { m.emissiveIntensity = .8 + f * 2.4; }); S.glow.forEach(m => { m.opacity = f * .8; }); S.railTop.emissiveIntensity = .22 * (1 - f); S.wire.uniforms.col.value.copy(lin(0x232224)).multiplyScalar(1 - f * .7); } };
  window.Trackside = api;
})();
