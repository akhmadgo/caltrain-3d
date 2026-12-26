// Detailed land near the line: aerial photo, ground, buildings and trees for one 3.88 km square at a time.
(function () {
  const T = THREE, SIZE = 124.2937, CH = SIZE / 32, N = 97, noise = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return s - Math.floor(s); };
  let wallTex = null, wallLit = null, night = 0; const mats = new Set();
  const lin = h => new T.Color(h).convertSRGBToLinear();
  function walls() { // one tile = 8 m wide, 6.6 m (two floors) high. Three looks side by side: house, tower glass, shop
    const S = 768, c = document.createElement('canvas'), l = document.createElement('canvas'); c.width = l.width = S; c.height = l.height = 512; const g = c.getContext('2d'), k = l.getContext('2d');
    g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, S, 512); k.fillStyle = '#000'; k.fillRect(0, 0, S, 512);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${noise(i, 1) > .5 ? '255,255,255' : '70,60,50'},.05)`; g.fillRect(noise(i, 2) * S, noise(i, 3) * 512, 3, 2); }
    const win = (x, y, w, h, frame, lit) => { g.fillStyle = frame; g.fillRect(x - 4, y - 4, w + 8, h + 8); const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#8fa9ba'); q.addColorStop(.5, '#46586a'); q.addColorStop(1, '#2d3a46'); g.fillStyle = q; g.fillRect(x, y, w, h); if (lit) { k.fillStyle = lit; k.fillRect(x, y, w, h); } };
    for (let f = 0; f < 2; f++) { const y = f * 256;
      win(30, y + 80, 56, 84, '#fbfaf6', noise(f, 5) > .5 && '#ffcf86'); win(160, y + 80, 66, 84, '#fbfaf6', noise(f, 7) > .4 && '#ffd796');
      for (let i = 0; i < 4; i++) win(256 + i * 64 + 5, y + 40, 54, 176, '#8a9298', noise(f, i + 9) > .55 && '#ffe9c0');
      for (let i = 0; i < 2; i++) win(512 + i * 128 + 16, y + 66, 96, 104, '#5b6064', noise(f, i + 20) > .5 && '#ffe2ae'); }
    const t = q => { const x = new T.CanvasTexture(q); x.wrapT = T.RepeatWrapping; x.encoding = T.sRGBEncoding; x.anisotropy = 8; return x; }; wallTex = t(c); wallLit = t(l);
  }
  // The atlas column repeats inside the shader, so walls of any length tile
  function wallMat() {
    const m = new T.MeshStandardMaterial({ map: wallTex, emissiveMap: wallLit, emissive: 0xffffff, emissiveIntensity: night, vertexColors: true, roughness: .8, side: T.DoubleSide });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float kind;varying float vKind;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvKind=kind;');
      const uvw = 'vec2 wuv=vec2((fract(vUv.x)*.97+.015+floor(vKind+.5))/3.,vUv.y);vec2 gx=dFdx(vUv)*vec2(.333,1.),gy=dFdy(vUv)*vec2(.333,1.);';
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vKind;').replace('#include <map_fragment>', uvw + 'vec4 tx=mapTexelToLinear(textureGrad(map,wuv,gx,gy));diffuseColor*=tx;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=emissiveMapTexelToLinear(textureGrad(emissiveMap,wuv,gx,gy)).rgb;'); };
    return m;
  }
  let treeG, treeM, treeD, trunkG, trunkM;
  function trees() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'); k.fillStyle = 'rgba(110,135,75,.012)'; k.fillRect(0, 0, 256, 256); // one spray of leaves
    for (let i = 0; i < 620; i++) { const a = noise(i, 1) * 6.283, r = Math.sqrt(noise(i, 2)) * 112 * (.75 + .25 * Math.sin(a * 5 + 1)), x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r, l = 165 + 60 * noise(i, 3) - r * .1; k.fillStyle = `rgb(${l * .9},${l},${l * .7})`; k.save(); k.translate(x, y); k.rotate(noise(i, 4) * 6.3); k.beginPath(); k.ellipse(0, 0, 10, 4.6, 0, 0, 7); k.fill(); k.restore(); }
    const leaf = new T.CanvasTexture(c); leaf.encoding = T.sRGBEncoding; leaf.anisotropy = 4;
    const P = [], U = [], C = [], NN = [], I = [], d = new T.Vector3(), x = new T.Vector3(), y = new T.Vector3(), o = new T.Vector3(), p = new T.Vector3(), n = 26;
    for (let q = 0; q < n; q++) { const h = 1 - 2 * (q + .5) / n, a = q * 2.39996, w = Math.sqrt(1 - h * h), rr = .5 + .22 * noise(q, 9); d.set(Math.cos(a) * w, h, Math.sin(a) * w); o.copy(d).multiplyScalar(rr); if (h < -.5) o.y *= .7;
      d.x += noise(q, 3) - .5; d.y += (noise(q, 4) - .5) * 1.2; d.z += noise(q, 5) - .5; d.normalize(); x.set(-d.z, .3 * (noise(q, 6) - .5), d.x).normalize(); y.crossVectors(d, x).normalize(); const s = .5 + .16 * noise(q, 8), b = P.length / 3;
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.copy(o).addScaledVector(x, u * s).addScaledVector(y, v * s); P.push(p.x, p.y, p.z); U.push(u / 2 + .5, v / 2 + .5); const e = .66 + .34 * (p.y * .5 + .5) + .12 * (noise(q, 11) - .5); C.push(e, e, e); p.y += .25; p.normalize(); NN.push(p.x, p.y, p.z); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    treeG = new T.BufferGeometry(); treeG.setAttribute('position', new T.Float32BufferAttribute(P, 3)); treeG.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); treeG.setAttribute('normal', new T.Float32BufferAttribute(NN, 3)); treeG.setAttribute('color', new T.Float32BufferAttribute(C, 3)); treeG.setIndex(I);
    treeM = new T.MeshStandardMaterial({ map: leaf, alphaTest: .42, vertexColors: true, roughness: 1, side: T.DoubleSide, envMapIntensity: .4 });
    treeM.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;'); }; // leaves keep the crown's rounded shading on both faces
    treeD = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: leaf, alphaTest: .42, side: T.DoubleSide }); trunkG = new T.CylinderGeometry(.05, .08, 1, 5, 1, true).translate(0, .5, 0); trunkM = new T.MeshStandardMaterial({ color: lin(0x4b3d30), roughness: 1 });
  }

  // Fine grain so ground stays believable underfoot, where the photo runs out of detail
  let grainT = null; const clamp = v => Math.max(0, Math.min(3, v));
  function grain(m) {
    if (!grainT) { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const v = 128 + (noise(i % 256, i >> 8) - .5) * 150 + (noise((i % 256) >> 2, i >> 10) - .5) * 90; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); grainT = new T.CanvasTexture(c); grainT.wrapS = grainT.wrapT = T.RepeatWrapping; grainT.anisotropy = 4; }
    m.onBeforeCompile = s => { s.uniforms.grainT = { value: grainT }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGr;').replace('#include <project_vertex>', '#include <project_vertex>\nvGr=vec3(position.xz,-mvPosition.z);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D grainT;varying vec3 vGr;').replace('#include <map_fragment>', '#include <map_fragment>\n{float n=texture2D(grainT,vGr.xy/3.1).r*.6+texture2D(grainT,vGr.yx/17.).r*.4;diffuseColor.rgb*=mix(1.,.62+.76*n,1.-smoothstep(.03,.4,vGr.z));float L=dot(diffuseColor.rgb,vec3(.3,.6,.1)),k=1.-smoothstep(.15,1.6,vGr.z);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(L*1.03,L,L*.95),diffuseColor.rgb,.55)*mix(.88,.46,smoothstep(.08,.42,L)),k);}'); };
    return m;
  }
  // Sharp photos (0.6 m a pixel) for the cells nearest the camera
  const open = new Set(), sharp = new Map(); let known = null, loading = 0;
  function sharpen(p, max, aniso) {
    if (!known) { known = new Set(); fetch('hicells.json').then(r => r.json()).then(l => l.forEach(c => known.add(c.join('-')))); return; }
    const M = CH * 1000 / 4, L = []; for (const sq of open) for (let c = 0; c < 16; c++) { const x = sq.cx * 4 + c % 4, y = sq.cy * 4 + (c >> 2), k = x + '-' + y; if (!known.has(k)) continue; const wx = (x / 16 - 330) / 8 * SIZE * 1000, wz = (y / 16 - 794) / 8 * SIZE * 1000, dx = Math.max(wx - p.x, 0, p.x - wx - M), dz = Math.max(wz - p.z, 0, p.z - wz - M), d = Math.hypot(dx, dz) + Math.hypot(wx + M / 2 - p.x, wz + M / 2 - p.z) * .1; if (d < 3000 && p.y < 3500) L.push({ k, d, sq, c }); }
    L.sort((a, b) => a.d - b.d); L.length = Math.min(L.length, max); const want = new Set(L.map(l => l.k));
    for (const [k, h] of sharp) if (!want.has(k) && h.tex) { for (const m of h.sq.cells[h.c]) m.map = h.sq.map; h.tex.dispose(); h.tex.image.close && h.tex.image.close(); sharp.delete(k); }
    for (const l of L) { if (loading >= 2) break; if (sharp.has(l.k)) continue; loading++; const h = { sq: l.sq, c: l.c }; sharp.set(l.k, h);
      squareFile('hi/' + l.k + '.jpg').then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' })).then(img => { if (!open.has(h.sq) || sharp.get(l.k) !== h) return; const t = new T.Texture(img); t.flipY = false; t.encoding = T.sRGBEncoding; t.anisotropy = aniso; t.repeat.set(4, 4); t.offset.set(-(l.c % 4), -(l.c >> 2)); t.needsUpdate = true; h.tex = t; for (const m of h.sq.cells[h.c]) m.map = t; }).catch(e => { console.warn('photo', l.k, e.message); known.delete(l.k); sharp.delete(l.k); }).finally(() => loading--); }
  }

  async function load(cx, cy, aniso) {
    const url = `sq/${cx}-${cy}`, [d, img] = await Promise.all([squareFile(url + '.json').then(r => r.json()), squareFile(url + '.jpg').then(r => r.blob()).then(b => createImageBitmap(b, { colorSpaceConversion: 'none' }))]);
    if (!wallTex) { walls(); trees(); }
    const x0 = (cx / 4 - 330) / 8 * SIZE * 1000, z0 = (cy / 4 - 794) / 8 * SIZE * 1000, M = CH * 1000, H = d.h, own = []; const G = new T.Group(); G.position.set(x0 / 1000, 0, z0 / 1000); G.scale.setScalar(.001);
    const cells = [], keep = (g, m, x) => { const o = new T.Mesh(g, m); Object.assign(o, x); own.push(g); G.add(o); return o; };
    const map = new T.Texture(img); map.flipY = false; map.encoding = T.sRGBEncoding; map.anisotropy = aniso; map.needsUpdate = true;
    // a sphere round only the points a piece uses, so pieces out of view are skipped
    const bound = e => { const p = e.attributes.position, b = new T.Box3(), v = new T.Vector3(), x = e.index; for (let i = 0, n = x ? x.count : p.count; i < n; i++) b.expandByPoint(v.fromBufferAttribute(p, x ? x.getX(i) : i)); e.boundingBox = b; e.boundingSphere = b.getBoundingSphere(new T.Sphere()); return e; };
    const h = (x, z) => { const u = Math.min(95.999, Math.max(0, x / M * 96)), v = Math.min(95.999, Math.max(0, z / M * 96)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b) / 10; };
    { // ground, with a skirt that hides the join
      const P = [], U = [], I = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { P.push(i * M / 96, H[j * N + i] / 10, j * M / 96); U.push(i / 96, j / 96); if (i && j) { const c = j * N + i; I.push(c - N - 1, c - 1, c - N, c - N, c - 1, c); } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      const m = new T.MeshStandardMaterial({ map, roughness: 1, metalness: 0 }); m.dispose(); I.length = 0; for (let c = 0; c < 16; c++) { const a = I.length, x = c % 4 * 24, z = (c >> 2) * 24; for (let j = z + 1; j <= z + 24; j++) for (let i = x + 1; i <= x + 24; i++) { const k = j * N + i; I.push(k - N - 1, k - 1, k - N, k - N, k - 1, k); } g.addGroup(a, I.length - a, c); }
      if (d.f && d.f.length) { // finer ground in tunnel cuttings replaces its coarse cells
        const skip = new Set(d.f.map(f => f[0] + ',' + f[1])), J = []; g.clearGroups();
        for (let c = 0; c < 16; c++) { const a = J.length, x = c % 4 * 24, z = (c >> 2) * 24; for (let j = z; j < z + 24; j++) for (let i = x; i < x + 24; i++) if (!skip.has(i + ',' + j)) { const k = j * N + i; J.push(k, k + N, k + 1, k + 1, k + N, k + N + 1); }
          for (const [i, j, q] of d.f) if ((i / 24 | 0) + 4 * (j / 24 | 0) === c) { const b = P.length / 3; for (let v = 0; v < 11; v++) for (let u = 0; u < 11; u++) { P.push((i + u / 10) * M / 96, q[v * 11 + u] / 10, (j + v / 10) * M / 96); U.push((i + u / 10) / 96, (j + v / 10) / 96); if (u && v) { const k = b + v * 11 + u; J.push(k - 12, k - 1, k - 11, k - 11, k - 1, k); } } }
          g.addGroup(a, J.length - a, c); }
        I.length = 0; for (const k of J) I.push(k); g.deleteAttribute('normal'); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
      }
      g.setIndex(I); for (let c = 0; c < 16; c++) { const q = grain(new T.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: .3 })); own.push(q); cells.push([q]); } for (const q of g.groups) { const e = new T.BufferGeometry(); for (const k of ['position', 'uv', 'normal']) e.setAttribute(k, g.attributes[k]); e.setIndex(I.slice(q.start, q.start + q.count)); bound(e); keep(e, cells[q.materialIndex][0], { receiveShadow: true }); }
      const S = [], V = [], J = []; const ring = []; for (let i = 0; i < 96; i++) ring.push([i, 0]); for (let j = 0; j < 96; j++) ring.push([96, j]); for (let i = 96; i > 0; i--) ring.push([i, 96]); for (let j = 96; j >= 0; j--) ring.push([0, j]);
      ring.forEach(([i, j], n) => { const y = H[j * N + i] / 10; S.push(i * M / 96, y, j * M / 96, i * M / 96, y - 90, j * M / 96); V.push(i / 96, j / 96, i / 96, j / 96); if (n) { const a = n * 2; J.push(a - 2, a, a - 1, a, a + 1, a - 1); } });
      const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(S, 3)); s.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); s.setIndex(J); const sm = new T.MeshBasicMaterial({ map, side: T.DoubleSide, color: 0x888888 }); s.computeVertexNormals(); const sl = new T.MeshStandardMaterial({ map, side: T.DoubleSide, roughness: 1 }); sm.dispose(); own.push(sl); keep(s, sl);
    }
    if (d.b.length) { // buildings: roofs use the photo itself, houses get a hipped roof
      const WQ = Array.from({ length: 16 }, () => [[], [], [], []]), RQ = Array.from({ length: 16 }, () => [[], []]), tint = [0xd9cfbe, 0xc9c4b8, 0xe4ddcf, 0xb9b3a8, 0xcbb59b, 0xa9b0b2, 0xd8d9d6, 0xbfae97].map(lin), white = lin(0xc9d2d8);
      for (const [ht, y0, kind, q] of d.b) {
        { let mx = 0, mz = 0; for (let i = 0; i < q.length; i += 2) { mx += q[i] / q.length; mz += q[i + 1] / q.length; } if (Stations.onPlatform(x0 + mx, z0 + mz)) continue; } // platform shelters are drawn by stations.js
        const n = q.length / 2; let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += q[i * 2] * q[j * 2 + 1] - q[j * 2] * q[i * 2 + 1]; }
        const pts = []; for (let i = 0; i < n; i++) { const k = area > 0 ? i : n - 1 - i; pts.push(new T.Vector2(q[k * 2] / 2, q[k * 2 + 1] / 2)); }
        const col = kind === 2 ? white : tint[Math.floor(noise(q[0], q[1]) * 8)], hip = kind === 1 && n <= 6, wall = hip ? Math.min(ht, 3.4 + (ht > 6 ? 2.6 : 0)) : ht, base = y0 - 1.5, sty = kind - 1;
        const cell = clamp(pts[0].x / M * 4 | 0) + 4 * clamp(pts[0].y / M * 4 | 0), [P, U, K, C] = WQ[cell]; let run = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], L = a.distanceTo(b), cells = Math.max(1, Math.round(L / 8 * (kind === 2 ? 1 : 1))), u1 = L < 2 ? .1 : cells * (L / 8 > .5 ? 1 : .5), vv = [-1.5 / 6.6, wall / 6.6]; run += L;
          P.push(a.x, base, a.y, b.x, y0 + wall, b.y, b.x, base, b.y, a.x, base, a.y, a.x, y0 + wall, a.y, b.x, y0 + wall, b.y); U.push(0, vv[0], u1, vv[1], u1, vv[0], 0, vv[0], 0, vv[1], u1, vv[1]); for (let k = 0; k < 6; k++) { K.push(sty); C.push(col.r, col.g, col.b); } }
        const roof = (x, y, z) => { RQ[cell][0].push(x, y, z); RQ[cell][1].push(x / M, z / M); }; const top = y0 + wall;
        if (hip) { let mx = 0, mz = 0; for (const p of pts) { mx += p.x / n; mz += p.y / n; } const rise = Math.min(2.6, Math.sqrt(Math.abs(area) / 8) * .32); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], o = 1.06; roof(mx + (a.x - mx) * o, top - .1, mz + (a.y - mz) * o); roof(mx, top + rise, mz); roof(mx + (b.x - mx) * o, top - .1, mz + (b.y - mz) * o); } }
        else { let tri; try { tri = T.ShapeUtils.triangulateShape(pts, []); } catch (e) { tri = []; } for (const t of tri) { const [a, b, c] = t.map(i => pts[i]), up = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0; for (const p of up ? [a, c, b] : [a, b, c]) roof(p.x, top, p.y); } }
      }
      const wm = wallMat(); mats.add(wm); own.push(wm);
      for (const [P, U, K, C] of WQ) { if (!P.length) continue; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('kind', new T.Float32BufferAttribute(K, 1)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); keep(bound(g), wm, { castShadow: true, receiveShadow: true }); }
      RQ.forEach(([p, u], c) => { const q = grain(new T.MeshStandardMaterial({ map, roughness: .9, side: T.DoubleSide, envMapIntensity: .4 })); own.push(q); cells[c].push(q); if (!p.length) return; const r = new T.BufferGeometry(); r.setAttribute('position', new T.Float32BufferAttribute(p, 3)); r.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); r.computeVertexNormals(); keep(bound(r), q, { castShadow: true }); });
    }
    const part = g => { const e = new T.BufferGeometry(); for (const k in g.attributes) e.setAttribute(k, g.attributes[k]); if (g.index) e.setIndex(g.index); return e; }; // same model, its own place to be looked for
    const near = []; // trees in 6 x 6 blocks so only close ones are drawn
    { const B = {}, m = new T.Matrix4(), c = new T.Color(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), up = new T.Vector3(0, 1, 0);
      for (let i = 0; i < d.t.length; i += 5) { if (Stations.noTree(x0 + d.t[i], z0 + d.t[i + 1])) continue; const k = Math.min(5, d.t[i] / M * 6 | 0) + 6 * Math.min(5, d.t[i + 1] / M * 6 | 0); (B[k] = B[k] || []).push(i); }
      for (const k in B) { const L = B[k], a = new T.InstancedMesh(part(treeG), treeM, L.length), b = new T.InstancedMesh(part(trunkG), trunkM, L.length), around = new T.Box3();
        L.forEach((i, n) => { const [x, z, y, hh, v] = d.t.slice(i, i + 5), H = hh / 10; around.expandByPoint(p.set(x - H * .6, y / 10 - 1, z - H * .6)); around.expandByPoint(p.set(x + H * .6, y / 10 + H * 1.2, z + H * .6)); const w = H * (.4 + .14 * noise(x, z)); q.setFromAxisAngle(up, noise(z, x) * 6.3); a.setMatrixAt(n, m.compose(p.set(x, y / 10 + H * .62, z), q, s.set(w, H * .42, w))); b.setMatrixAt(n, m.compose(p.set(x, y / 10 - .3, z), q, s.set(H * .5, H * .45, H * .5)));
          c.setRGB((v >> 10) * 8 / 255, (v >> 5 & 31) * 8 / 255, (v & 31) * 8 / 255).convertSRGBToLinear().multiplyScalar(2.6).lerp(new T.Color(.15, .235, .07), .8); a.setColorAt(n, c); });
        a.castShadow = true; a.customDepthMaterial = treeD; around.getBoundingSphere(a.geometry.boundingSphere = new T.Sphere()); b.geometry.boundingSphere = a.geometry.boundingSphere; a.frustumCulled = b.frustumCulled = true; /* three.js turns this off for instanced meshes */ G.add(a, b); near.push([x0 + (k % 6 + .5) * M / 6, z0 + (Math.floor(k / 6) + .5) * M / 6, a, b]); } }
    const sq = { cx, cy, cells, map }; open.add(sq); G.userData = { cx, cy, height: (x, z) => h(x - x0, z - z0),
      detail(c) { for (const [x, z, a, b] of near) { const r = Math.hypot(c.x - x, c.z - z, c.y); a.visible = r < (Math.min(innerWidth, innerHeight) < 600 ? 1100 : 2600); b.visible = r < 900; } },
      dispose() { open.delete(sq); for (const [k, h] of sharp) if (h.sq === sq) { h.tex && h.tex.dispose(); sharp.delete(k); } for (const o of own) { o.dispose(); mats.delete(o); } map.dispose(); if (img.close) img.close(); for (const [, , a, b] of near) { a.dispose(); b.dispose(); } } };
    G.updateMatrixWorld(true); G.matrixAutoUpdate = false; return G;
  }
  window.Land = { load, CH, sharpen, setNight(f) { night = f * .9; for (const m of mats) m.emissiveIntensity = night; } };
})();
