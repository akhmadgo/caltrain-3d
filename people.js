// The traveller you stand as (helmet, green track jacket, one hand on a kick scooter), and staff in red vests walking the platforms. Characters: Microsoft Rocketbox (MIT).
// Everything loads the first time someone reaches a platform. Positions are world metres, drawn at 1/1000.
(function () {
  const T = THREE, PACE = { you: 1.4, staff1: 1.3, staff2: 1.4, staff3: 1.4 }, files = {}, clock = new T.Vector3();
  const load = n => files[n] || (files[n] = fetch('people/' + (n === 'you' ? 'rider' : n) + '.glb').then(r => { if (!r.ok) throw Error('people ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => new T.GLTFLoader().parse(b, '', ok, no))).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const m = o.material; m.envMapIntensity = .6; if (m.map) m.map.anisotropy = 4; if (/opacity/.test(m.name)) { m.transparent = false; m.alphaTest = .4; m.side = T.DoubleSide; } } }); return g; }));
  /* The map is kilometres wide, and the graphics card rounds positions 15 km out to about a millimetre, which made hands tremble up close. Working from the person's own origin keeps them still. */
  const inv = new T.Matrix4(), tmp = new T.Matrix4();
  function steady(m) { const k = m.skeleton; m.updateMatrixWorld = function (f) { T.Mesh.prototype.updateMatrixWorld.call(this, f); this.bindMatrixInverse.identity(); }; k.update = function () { inv.copy(m.matrixWorld).invert(); for (let i = 0; i < k.bones.length; i++) tmp.multiplyMatrices(inv, k.bones[i].matrixWorld).multiply(k.boneInverses[i]).toArray(k.boneMatrices, i * 16); if (k.boneTexture) k.boneTexture.needsUpdate = true; }; }
  async function make(n) {
    const g = await load(n), body = T.SkeletonUtils.clone(g.scene), root = new T.Group(); root.add(body); body.traverse(o => { if (o.isSkinnedMesh) steady(o); }); root.scale.setScalar(.001); const mix = new T.AnimationMixer(body), clip = k => { const c = g.animations.find(c => c.name.startsWith(k)); if (!c) return null; const a = mix.clipAction(c); a.play(); return a; }, walk = clip('walk'), idle = clip('idle'); idle.time = Math.random() * 5;
    const turn = ['Neck', 'Head'].map(k => { let b; body.traverse(o => { if (o.isBone && new RegExp('Bip01_?' + k + '$').test(o.name)) b = o; }); return b; }), qa = new T.Quaternion(), qb = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
    let w = 0; return { root,
      look(a) { for (const b of turn) if (b) { b.userData.q = b.quaternion.clone(); b.parent.getWorldQuaternion(qa); b.quaternion.premultiply(qb.setFromAxisAngle(up, a / 2).multiply(qa).premultiply(qa.clone().invert())); } }, /* turn the head by a, about the vertical */ pace: PACE[n], pose(dt, moving) { w += ((moving ? 1 : 0) - w) * Math.min(1, dt * 6); if (walk) walk.setEffectiveWeight(w); idle.setEffectiveWeight(walk ? 1 - w : 1); for (const b of turn) if (b && b.userData.q) b.quaternion.copy(b.userData.q); mix.update(dt); } };
  }
  let scene, at = null, crew = [], you = null, token = 0;
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), inside = (p, x, z) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
  // the clearest straight walk along the platform near where people wait
  function route(id, s) {
    const D = Stations.info(id), dx = s.look[0] - s.pos[0], dz = s.look[2] - s.pos[2], l = Math.hypot(dx, dz), t = [dx / l, dz / l], n = [-t[1], t[0]], things = [...D.items.map(i => [i[1], i[2], i[0] === 'bench' ? 1.1 : .6]), ...D.boards.map(b => [b[0], b[1], .5])]; let best = null;
    const rail = (x, z) => { let m = 1e9; for (const L of D.tracks) for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], ex = b[0] - a[0], ez = b[1] - a[1], k = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez))); m = Math.min(m, Math.hypot(a[0] + ex * k - x, a[1] + ez * k - z)); } return m; };
    const block = (x, z) => things.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2]) || D.shel.some(h => { const c = Math.cos(h[2]), q = Math.sin(h[2]), a = x - h[0], b = z - h[1]; return Math.abs(a * c + b * q) < h[3] / 2 + .5 && Math.abs(-a * q + b * c) < h[4] / 2 + .4; }) || D.blds.some(b => inside(b.poly, x, z)) || rail(x, z) < 2.7 || Math.hypot(x - s.pos[0], z - s.pos[2]) < .75;
    for (let o = -3; o <= 3; o += .25) { let run = 0, from = 0; for (let u = -45; u <= 46; u += .5) { const x = s.pos[0] + t[0] * u + n[0] * o, z = s.pos[2] + t[1] * u + n[1] * o, ok = u <= 45 && D.plats.some(p => inside(p.poly, x, z)) && !block(x, z); if (ok) { if (!run) from = u; run += .5; } else { const near = from <= 25 && from + run >= -4, score = run - Math.abs(o) * 2 - (near ? 0 : 30); if (run > 5 && (!best || score > best.score)) best = { score, a: [x - t[0] * run, z - t[1] * run], t, L: run - .5 }; run = 0; } } }
    return best;
  }
  window.People = {
    init(s) { scene = s; },
    preload: () => Promise.all(['you', 'staff1', 'staff2', 'staff3'].map(load)).then(l => l.map(g => g.scene)),
    async enter(id, s, all) {
      People.leave(); const my = ++token; at = id;
      try {
        const [p, ...c] = await Promise.all([make('you'), ...all.slice(0, 2).map((_, i) => make('staff' + (1 + (i + id.length) % 3))), make('staff' + (1 + (2 + id.length) % 3))]); if (my !== token) return;
        you = p; you.pos = [s.pos[0], s.pos[2]]; you.yaw = Math.atan2(s.look[0] - s.pos[0], s.look[2] - s.pos[2]); scene.add(p.root);
        const R = all.map(q => route(id, q)); c.forEach((m, i) => { const r = R[i % R.length]; if (!r) return; m.r = r; const nearU = Math.max(0, Math.min(r.L, (s.pos[0] - r.a[0]) * r.t[0] + (s.pos[2] - r.a[1]) * r.t[1])); m.u = i % R.length === all.indexOf(s) ? Math.min(r.L, Math.max(0, nearU + (i ? -6 : 9))) : r.L * (.25 + .4 * i % 1); const mates = c.filter((_, j) => j % R.length === i % R.length).length, slot = Math.floor(i / R.length); m.lo = r.L * slot / mates + (slot ? .8 : 0); m.hi = r.L * (slot + 1) / mates; m.u = Math.max(m.lo, Math.min(m.hi, m.u)); m.d = i % 2 ? 1 : -1; m.rest = 0; m.go = 6 + i * 5; m.yaw = Math.atan2(r.t[0] * m.d, r.t[1] * m.d); crew.push(m); scene.add(m.root); });
      } catch (e) { console.warn(e.message); }
    },
    leave() { token++; for (const m of [you, ...crew]) if (m) scene.remove(m.root); you = null; crew = []; at = null; },
    get at() { return at; }, get you() { return you; }, get crew() { return crew; },
    update(dt, face) { // face: direction the traveller watches
      if (!at) return; const put = (m, x, z) => { m.root.position.set(x / 1000, Stations.floor(at, x, z) / 1000, z / 1000); m.root.rotation.y = m.yaw; };
      if (you) { you.pose(dt, false); put(you, ...you.pos); const d = Math.max(-1.15, Math.min(1.15, wrap(face - you.yaw))); you.head = (you.head || 0) + (d - (you.head || 0)) * Math.min(1, dt * 2.5); you.look(you.head); }
      for (const m of crew) {
        const r = m.r; let mv = false; const want = Math.atan2(r.t[0] * m.d, r.t[1] * m.d), d = wrap(want - m.yaw);
        if (m.rest > 0) m.rest -= dt; else if (Math.abs(d) > .25) { m.yaw += Math.sign(d) * Math.min(Math.abs(d), dt * 2.6); mv = true; } else { m.yaw += d * Math.min(1, dt * 5); m.u += m.d * m.pace * dt; mv = true; m.go -= dt; if (m.u < m.lo || m.u > m.hi) { m.u = Math.max(m.lo, Math.min(m.hi, m.u)); m.d *= -1; m.rest = 2 + Math.random() * 5; } else if (m.go < 0) { m.go = 8 + Math.random() * 14; m.rest = 2 + Math.random() * 6; if (Math.random() < .4) m.d *= -1; } }
        m.pose(dt, mv); put(m, r.a[0] + r.t[0] * m.u, r.a[1] + r.t[1] * m.u);
      }
    }
  };
})();
