{
const $ = id => document.getElementById(id), T = THREE, S = Schedule;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const hm = s => { const m = Math.floor(s / 60) % 1440, h = Math.floor(m / 60); return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// Map space: 1 unit = 1 km at true scale, x east, y up, z south. The square is 8 x 8 web-mercator tiles at zoom 11.
const SIZE = 124.2937, TALL = 1 / 1000, GRID = 512, phone = Math.min(innerWidth, innerHeight) < 600;
const toXZ = (lat, lon) => [((lon + 180) / 360 * 2048 - 330) / 8 * SIZE, ((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 1024 - 794) / 8 * SIZE];
const get = async (url, as) => { const r = await fetch(url); if (!r.ok) throw Error(url + ' ' + r.status); const v = await r[as](); $('prog').value++; return v; };
const bitmap = b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });

async function start(saved) {
  const [net, trips, paths, squares, hBlob, ground, normal] = await Promise.all([get('net.json', 'json'), get('trips.json', 'json'), get('paths.json', 'json'), get('squares.json', 'json'), get('height.png', 'blob').then(bitmap), get('ground.jpg', 'blob').then(bitmap), get('normal.jpg', 'blob').then(bitmap), Stations.load('stations.json').then(() => $('prog').value++)]);

  // ---- scene
  const R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2)); R.outputEncoding = T.sRGBEncoding;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .3, 600), ctl = new T.OrbitControls(cam, $('c')), aniso = Math.min(phone ? 4 : 8, R.capabilities.getMaxAnisotropy());
  Object.assign(ctl, { enableDamping: true, maxPolarAngle: 1.53, minDistance: .03, maxDistance: 330, zoomSpeed: 1.4 });
  Atmosphere.init(scene, R);

  // ---- wide land, with holes where detailed squares are loaded
  const cv = document.createElement('canvas'); cv.width = cv.height = GRID;
  const cx = cv.getContext('2d'); cx.drawImage(hBlob, 0, 0); const px = cx.getImageData(0, 0, GRID, GRID).data;
  const H = new Float32Array(GRID * GRID); for (let i = 0; i < H.length; i++) H[i] = (px[i * 4] * 256 + px[i * 4 + 1]) / 16 * TALL;
  const cell = SIZE / GRID, edge = SIZE / 2 - cell / 2, tiles = new Map();
  const wide = (x, z) => {
    const u = clamp((x + edge) / cell, 0, GRID - 1.001), v = clamp((z + edge) / cell, 0, GRID - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GRID + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + GRID] * (1 - a) + H[k + GRID + 1] * a) * b;
  };
  const sqKey = (x, z) => Math.floor((x / SIZE * 8 + 330) * 4) + '-' + Math.floor((z / SIZE * 8 + 794) * 4);
  const height = (x, z) => { const t = tiles.get(sqKey(x, z)); return t && t.land ? t.land.userData.height(x * 1000, z * 1000) / 1000 : wide(x, z); };
  const pos = new Float32Array(GRID * GRID * 3), uv = new Float32Array(GRID * GRID * 2), idx = new Uint32Array((GRID - 1) ** 2 * 6);
  for (let j = 0, k = 0, q = 0; j < GRID; j++) for (let i = 0; i < GRID; i++, k++) {
    pos.set([i * cell - edge, H[k], j * cell - edge], k * 3); uv.set([(i + .5) / GRID, (j + .5) / GRID], k * 2);
    if (i < GRID - 1 && j < GRID - 1) { idx.set([k, k + GRID, k + 1, k + 1, k + GRID, k + GRID + 1], q); q += 6; }
  }
  const tex = (b, srgb) => { const t = new T.Texture(b); t.flipY = false; if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  const holes = new Uint8Array(32 * 32 * 4), holeT = new T.DataTexture(holes, 32, 32, T.RGBAFormat); holeT.needsUpdate = true;
  const wideM = new T.MeshStandardMaterial({ map: tex(ground, true), normalMap: tex(normal), normalMapType: T.ObjectSpaceNormalMap, roughness: 1, metalness: 0, envMapIntensity: .3 });
  wideM.onBeforeCompile = s => { s.uniforms.holes = { value: holeT }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D holes;').replace('#include <map_fragment>', 'if(texture2D(holes,vUv).r>.5)discard;\n#include <map_fragment>'); };
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
  scene.add(new T.Mesh(g, wideM));

  // ---- detailed squares: load around the view, let go of distant ones
  const keepN = phone ? 4 : 7; let busy = 0;
  function stream() {
    const low = cam.position.y < 6 || view, a = ctl.target, b = cam.position, far = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
    const want = low ? squares.map(([x, y]) => { const s = { x: ((x + .5) / 4 - 330) / 8 * SIZE, z: ((y + .5) / 4 - 794) / 8 * SIZE }; return { k: x + '-' + y, x, y, d: view ? far(s, b) : Math.min(far(s, a), far(s, b) + 1) }; }).filter(s => s.d < 7).sort((p, q) => p.d - q.d).slice(0, keepN) : [];
    const ok = new Set(want.map(w => w.k));
    for (const [k, t] of tiles) if (!ok.has(k) && t.done) { tiles.delete(k); mark(t, 0); for (const o of [t.land, t.track]) if (o) { scene.remove(o); o.userData.dispose(); } }
    for (const w of want) { if (busy >= 2) break; if (tiles.has(w.k)) continue; busy++; const t = { x: w.x, y: w.y }; tiles.set(w.k, t);
      Promise.all([Land.load(w.x, w.y, aniso), Trackside.load(w.x, w.y).catch(e => { console.warn('track', w.k, e.message); return null; })]).then(([land, track]) => { t.land = land; scene.add(land); if (track) { place(track); t.track = track; scene.add(track); } mark(t, 255); }).catch(e => console.warn('square', w.k, e.message)).finally(() => { t.done = true; busy--; }); }
  }
  const mark = (t, v) => { holes[((t.y - 790 * 4) * 32 + (t.x - 326 * 4)) * 4] = v; holeT.needsUpdate = true; };
  const place = o => { const q = o.userData.origin; o.position.set(q[0] / 1000, q[1] / 1000, q[2] / 1000); o.scale.setScalar(.001); return o; };

  // ---- the line, drawn as a ribbon for wide views only
  const at = (path, d, v) => { // [x,y,z,d] in metres in, km out; runs straight on past either end
    let lo = 0, hi = path.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; path[m][3] <= d ? lo = m : hi = m; }
    const a = path[lo], b = path[hi], f = (d - a[3]) / ((b[3] - a[3]) || 1), c = clamp(f, 0, 1);
    return v.set((a[0] + (b[0] - a[0]) * f) / 1000, (a[1] + (b[1] - a[1]) * c) / 1000, (a[2] + (b[2] - a[2]) * f) / 1000);
  };
  const lineU = { w: { value: .1 }, c: { value: new T.Color(0xff3b45) } }, lines = [];
  const lineMat = new T.ShaderMaterial({ uniforms: lineU, side: T.DoubleSide, vertexShader: 'attribute vec3 side;uniform float w;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+side*w,1.);}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}' });
  const end = id => paths[id][paths[id].length - 1][3], south = t => net.routes[t.r] === 'South County';
  const longest = kind => [...new Set(trips.filter(kind).map(t => t.sh))].sort((a, b) => end(b) - end(a))[0];
  for (const id of [longest(t => !south(t)), longest(south)]) {
    const p = paths[id].filter((q, i, a) => i % 4 === 0 || i === a.length - 1), P = [], N = [], I = [];
    p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, x = q[0] / 1000, z = q[2] / 1000, y = Math.max(q[1] / 1000, wide(x, z)) + .012; P.push(x, y, z, x, y, z); N.push(-dz / l, 0, dx / l, dz / l, 0, -dx / l); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(P, 3)); s.setAttribute('side', new T.Float32BufferAttribute(N, 3)); s.setIndex(I);
    const m = new T.Mesh(s, lineMat); m.frustumCulled = false; lines.push(m); scene.add(m);
  }

  // ---- stations and place names
  const tags = $('tags'), stations = {}, all = [], built = new Map();
  const major = ['san_francisco', 'sj_diridon', 'gilroy', 'palo_alto', 'place_MLBR', 'redwood_city', 'mountain_view', 'san_mateo', 'morgan_hill', 'tamien'];
  const discG = new T.CylinderGeometry(1, 1, .5, 20), discM = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (const [id, name, la, lo] of net.stations) {
    const [x, z] = toXZ(la, lo), mesh = new T.Mesh(discG, discM); mesh.position.set(x, wide(x, z) + .02, z); scene.add(mesh);
    const el = document.createElement('button'); el.className = 'stn'; el.textContent = name; el.onclick = () => pick('station', id); tags.append(el);
    const m = major.indexOf(id); all.push(stations[id] = { id, name, el, mesh, p: mesh.position, rank: m < 0 ? 40 : 10 + m, dy: -20 });
  }
  for (const [name, la, lo] of [['Pacific Ocean', 37.3, -122.55], ['San Francisco Bay', 37.67, -122.29], ['Oakland', 37.8, -122.25], ['Santa Cruz', 36.98, -122.02], ['Mount Hamilton', 37.342, -121.643]]) {
    const [x, z] = toXZ(la, lo), el = document.createElement('div'); el.className = 'place'; el.textContent = name; tags.append(el); all.push({ el, p: new T.Vector3(x, wide(x, z), z), rank: 90, dy: 0 });
  }
  function build(id) { if (!built.has(id)) { try { const o = place(Stations.build(id)); scene.add(o); built.set(id, o); boards(id); } catch (e) { console.warn('station', id, e.message); built.set(id, null); } } return built.get(id); }
  const stands = id => { const o = build(id); return o ? o.userData.stand : []; };
  function nearStations() { for (const s of Object.values(stations)) { const d = s.p.distanceTo(cam.position), on = d < 3.2 || (sel && sel.id === s.id); if (on) build(s.id); else if (d > 5 && built.has(s.id)) { const o = built.get(s.id); built.delete(s.id); if (o) { scene.remove(o); o.userData.dispose(); } } } }
  function boards(id) {
    const rows = [], nowS = sec; for (const t of dayTrips) { const i = t.st.findIndex(s => s[0] === id); if (i < 0 || i === t.st.length - 1) continue; const s = t.st[i]; if (s[2] + 20 < nowS) continue; rows.push({ s: s[1], dir: t.dir, train: t.id, to: endName(t), type: kind(t), time: hm(s[1]), status: 'Sched' }); }
    rows.sort((a, b) => a.s - b.s); const top = l => l.slice(0, 6); Stations.setBoard && Stations.setBoard(id, { clock: hm(sec), rows: top(rows), nb: top(rows.filter(r => r.dir === 0)), sb: top(rows.filter(r => r.dir !== 0)) });
  }

  const live = new Map();

  // ---- time
  let base = Date.now(), real = performance.now(), speed = 1, isNow = true, sel = null, day = '', dayTrips = [], info = {}, sec = 0;
  const simMs = () => isNow ? Date.now() : base + (performance.now() - real) * speed;
  function setTime(ms, now) { base = ms; real = performance.now(); isNow = !!now; if (now) { speed = 1; $('speed').value = '1'; } $('now').setAttribute('aria-pressed', isNow); stamp = ''; }
  let stamp = '';
  $('now').onclick = () => setTime(Date.now(), true);
  $('speed').onchange = e => { const ms = simMs(); speed = +e.target.value; setTime(ms, false); };
  $('slider').oninput = e => setTime(S.toMs(day, +e.target.value), false);
  $('date').onchange = e => { if (e.target.value) setTime(S.toMs(e.target.value, sec), false); };
  function loadDay(d) {
    day = d; info = S.services(net, d); dayTrips = trips.filter(t => info.on.has(t.s)).sort((a, b) => a.st[0][2] - b.st[0][2]); $('date').value = d;
    if (sel && sel.kind === 'train') sel = null;
  }

  // ---- panel
  const heading = t => t.dir === 0 ? 'Northbound' : 'Southbound', kind = t => net.routes[t.r].replace(/ (Weekday|Weekend)$/, ''), endName = t => stations[t.st[t.st.length - 1][0]].name;
  function pick(k, id) { sel = k ? { kind: k, id } : null; stamp = ''; $('view').scrollTop = 0; if (view) leave(); if (k) fly(k === 'train' ? .42 : .5); else { goal = null; home(); } }
  const expired = () => day.replace(/-/g, '') > net.end;
  function draw() {
    const nowS = Math.floor(sec), v = $('view'), key = [day, Math.floor(nowS / 15), sel && sel.id, live.size, sel && sel.kind === 'station' && !!built.get(sel.id)].join(); if (key === stamp) return; stamp = key;
    const n = live.size; $('status').textContent = 'Timetable positions, not live GPS';
    const top = v.scrollTop; let h = '', scrollNext = false;
    if (sel && sel.kind === 'train') {
      const t = dayTrips.find(t => t.id === sel.id), L = live.get(t.id), nx = L ? L.at.next : nowS < t.st[0][2] ? 0 : t.st.length;
      h = '<button class="back" data-back>Back to all trains</button><h2>' + esc(`Train ${t.id} to ${endName(t)}`) + '</h2><p class="sub">' + esc(`${heading(t)}, ${kind(t)}. ` + (L ? (L.at.stopped ? 'At ' : 'Next stop ') + stations[t.st[nx][0]].name : nx ? 'Trip finished' : 'Not departed yet')) + '</p>' + (L ? '<div class="acts"><button data-act="ride">Ride up front</button><button data-act="near">See it up close</button></div>' : '') +
        t.st.map((s, i) => `<button class="row stop ${i < nx ? 'past' : i === nx ? 'next' : ''}" data-station="${esc(s[0])}"><i></i><span>${esc(stations[s[0]].name)}</span><time>${hm(s[1])}</time></button>`).join('');
    } else if (sel) {
      const id = sel.id, list = []; for (const t of dayTrips) { const i = t.st.findIndex(s => s[0] === id); if (i >= 0 && i < t.st.length - 1 && t.st[i][2] >= nowS) list.push([t, t.st[i][2]]); }
      list.sort((a, b) => a[1] - b[1]);
      h = '<button class="back" data-back>Back to all trains</button><h2>' + esc(stations[id].name) + '</h2><p class="sub">' + (list.length ? 'Next departures' : 'No more departures on this service day') + '</p><div class="acts' + (stands(id).length > 2 ? ' many' : '') + '">' + stands(id).map((q, i) => `<button data-act="stand" data-i="${i}">Stand on ${/bound/.test(q.label) ? 'the ' + esc(q.label.toLowerCase()) + ' platform' : esc(q.label.charAt(0).toLowerCase() + q.label.slice(1))}</button>`).join('') + '</div>' +
        list.slice(0, 12).map(([t, s]) => `<button class="row" data-train="${esc(t.id)}"><b>${esc(t.id)}</b><span>${esc(endName(t))}<small>${esc(heading(t) + (kind(t) === 'Local' ? '' : ', ' + kind(t)))}, ${Math.max(0, Math.round((s - nowS) / 60))} min</small></span><time>${hm(s)}</time></button>`).join('');
    } else {
      const sched = info.holiday ? info.holiday + ' schedule' : [0, 6].includes(new Date(day + 'T00:00:00Z').getUTCDay()) ? 'Weekend schedule' : 'Weekday schedule';
      const later = dayTrips.find(t => t.st[0][2] > nowS);
      h = `<h2>${n === 1 ? '1 train' : (n || 'No') + ' trains'} on the line</h2><p class="sub">` + esc(!dayTrips.length ? (expired() ? 'This timetable copy ends January 31, 2027.' : 'No timetable for this date.') : sched + (n ? '' : later ? `. Next train leaves ${stations[later.st[0][0]].name} at ${hm(later.st[0][2])}` : '. Service has ended for the day')) + '</p>' +
        [...live.values()].map(({ t, at }) => `<button class="row" data-train="${esc(t.id)}"><b>${esc(t.id)}</b><span>To ${esc(endName(t))}<small>${at.stopped ? 'At' : 'Next'} ${esc(stations[t.st[at.next][0]].name)}</small></span><time>${hm(t.st[at.next][1])}</time></button>`).join('');
    }
    const f = document.activeElement, fk = v.contains(f) && [...v.querySelectorAll('button')].indexOf(f);
    v.innerHTML = h; v.scrollTop = top; if (fk !== false && fk >= 0) v.querySelectorAll('button')[fk]?.focus({ preventScroll: true });
  }
  $('view').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act) return act(b.dataset.act, +b.dataset.i); b.dataset.train ? pick('train', b.dataset.train) : b.dataset.station ? pick('station', b.dataset.station) : pick(); };


  // ---- cameras: free orbit, standing on a platform, riding up front
  let W = 0, HH = 0, goal = null, touched = false, view = null, trip = null;
  const mid = toXZ(37.46, -122.17), fit = net.stations.filter(s => s[2] > 37.25).map(s => stations[s[0]].p);
  function home() { // aim and back off until San Francisco to south San Jose fills the uncovered area
    const tall = W < 821, a = tall ? 2.3 : .6, up = tall ? 1.05 : .72, pr = $('panel').getBoundingClientRect(), bt = $('bar').getBoundingClientRect().top;
    const box = tall ? [40, HH * .34 + 30, W - 40, bt - 20] : [pr.right + 50, 70, W - 70, bt - 50], q = new T.Vector3(), side = new T.Vector3(), fwd = new T.Vector3();
    let dist = 100; ctl.target.set(mid[0], 0, mid[1]); cam.near = 1; cam.far = 900; cam.updateProjectionMatrix();
    const put = () => { cam.position.set(ctl.target.x + Math.sin(a) * Math.cos(up) * dist, Math.sin(up) * dist, ctl.target.z - Math.cos(a) * Math.cos(up) * dist); cam.lookAt(ctl.target); cam.updateMatrixWorld(); };
    for (let n = 0; n < 30; n++) {
      put(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of fit) { q.copy(p).project(cam); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * HH; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const wpp = 2 * Math.tan(cam.fov * Math.PI / 360) / HH * dist; side.setFromMatrixColumn(cam.matrixWorld, 0); fwd.set(-side.z, 0, side.x).negate();
      ctl.target.addScaledVector(side, ((x0 + x1) - (box[0] + box[2])) / 2 * wpp * .8).addScaledVector(fwd, -((y0 + y1) - (box[1] + box[3])) / 2 * wpp / Math.sin(up) * .8);
      dist = Math.min(320, dist * (1 + .8 * (Math.max((x1 - x0) / (box[2] - box[0]), (y1 - y0) / (box[3] - box[1])) - 1)));
    }
    put();
  }
  function lens() {
    cam.fov = view ? view.fov : 38; const p = $('panel').getBoundingClientRect(), b = HH - $('bar').getBoundingClientRect().top;
    if (view) cam.clearViewOffset(); else cam.setViewOffset(W, HH, W > 820 ? -p.right / 2 : 0, W > 820 ? b / 2 : (b - HH * .34) / 2, W, HH);
    cam.updateProjectionMatrix();
  }
  function size() { W = innerWidth; HH = innerHeight; R.setSize(W, HH, false); $('c').style.width = W + 'px'; $('c').style.height = HH + 'px'; cam.aspect = W / HH; $('hud').style.bottom = HH - $('bar').getBoundingClientRect().top + 14 + 'px'; lens(); if (!touched) home(); for (const o of [...all, ...live.values()]) o.w = o.h = 0; }
  addEventListener('resize', size); ctl.addEventListener('start', () => { touched = true; goal = null; });
  const fly = (d, phi) => { goal = { d, n: 110, phi: phi || 1.24 }; touched = true; };

  // Look around with a drag, zoom with wheel or pinch; pulling back past the widest view lifts off into the orbit view
  function enter(v) { view = Object.assign({ yaw: 0, pitch: 0, fov: 62, auto: true, from: cam.position.clone(), t: 0 }, v); const l = view.look(); view.yaw = Math.atan2(l.x, l.z); view.pitch = 0; goal = null; touched = true; ctl.enabled = false; document.body.classList.add('pov'); lens(); }
  function leave() { if (!view) return; const f = new T.Vector3(Math.sin(view.yaw), 0, Math.cos(view.yaw)); ctl.target.copy(cam.position).addScaledVector(f, .03); cam.position.addScaledVector(f, -.02); cam.position.y += .012; view = null; ctl.enabled = true; document.body.classList.remove('pov'); lens(); }
  function out() { // rise from the platform until the station and the next train are both in frame
    const v0 = view; if (!v0) return; const st = v0.station && stations[v0.station], L = v0.train ? live.get(v0.train) : nextTrain(v0.station, v0.side); leave();
    if (v0.train) { sel = { kind: 'train', id: v0.train }; fly(1.2, 1.15); return; }
    const gap = L ? L.p.distanceTo(st.p) : 0; if (L && gap < 45) { sel = null; goal = { d: clamp(gap * 1.7, .7, 70), n: 150, phi: 1.0, mid: () => L.p.clone().add(st.p).multiplyScalar(.5) }; $('hint').textContent = `Train ${L.t.id} is ${(gap * .6214).toFixed(1)} miles away`; hintT = performance.now() + 9000; } else { sel = { kind: 'station', id: st.id }; fly(2.5, 1.0); }
    stamp = '';
  }
  let hintT = 0;
  function nextTrain(id, side) { const dir = side === 'Northbound' ? 0 : side === 'Southbound' ? 1 : -1; let best = null, bs = 1e9; for (const L of live.values()) { if (dir >= 0 && L.t.dir !== dir) continue; const s = L.t.st.find((s, i) => s[0] === id && i >= L.at.next); if (s && s[1] - sec < bs) { bs = s[1] - sec; best = L; } } if (best) best.eta = bs; return best; }
  function act(a, i) {
    if (a === 'near') return fly(.13, 1.42);
    if (a === 'ride') { const id = sel.id; return enter({ train: id, eye: v => { const L = live.get(id); return L ? at(paths[L.t.sh], L.head + 1, v).setY(v.y + .0031) : null; }, look: () => { const L = live.get(id), p = new T.Vector3(), q = new T.Vector3(); at(paths[L.t.sh], L.head + 60, p); at(paths[L.t.sh], L.head, q); return p.sub(q); } }); }
    if (a === 'stand') { const id = sel.id, s = stands(id)[i], e = new T.Vector3(...s.pos).multiplyScalar(.001), l = new T.Vector3(...s.look).multiplyScalar(.001); enter({ station: id, side: s.label, eye: v => v.copy(e), look: () => l.clone().sub(e) }); }
  }
  { const c = $('c'), P = new Map(); let gap = 0;
    c.addEventListener('pointerdown', e => { if (view) { P.set(e.pointerId, [e.clientX, e.clientY]); c.setPointerCapture(e.pointerId); gap = 0; } });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!view || !p) return; const k = view.fov / HH * Math.PI / 180;
      if (P.size === 1) { view.yaw += (e.clientX - p[0]) * k; view.pitch = clamp(view.pitch + (e.clientY - p[1]) * k, -1.2, 1.3); view.auto = false; } P.set(e.pointerId, [e.clientX, e.clientY]);
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoom(gap / d); gap = d; } });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { P.delete(e.pointerId); gap = 0; });
    const zoom = f => { if (!view) return; const q = view.fov * f; if (q > 84) return out(); view.fov = Math.max(14, q); lens(); };
    c.addEventListener('wheel', e => { if (view) { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -80, 80) * .003)); } }, { passive: false });
    addEventListener('keydown', e => { if (e.key === 'Escape' && view) out(); });
  }
  $('out').onclick = out; $('track').onclick = () => { if (view) view.auto = true; };
  $('sound').onclick = () => { Sound.enabled ? Sound.disable() : Sound.enable(); $('sound').setAttribute('aria-pressed', !!Sound.enabled); $('sound').textContent = Sound.enabled ? 'Sound on' : 'Sound off'; };

  // ---- frame
  const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), focus = new T.Vector3(), sph = new T.Spherical(), still = matchMedia('(prefers-reduced-motion: reduce)');
  function tag(o, x, y, hidden) { if (hidden !== o.off) { o.off = hidden; o.el.style.visibility = hidden ? 'hidden' : ''; } if (!hidden) o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  let last = 0, slow = 0, boardAt = -1;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now;
    const ms = simMs(), c = S.clock(ms); sec = c.sec; if (c.date !== day) { loadDay(c.date); boardAt = -1; }
    const wpp = 2 * Math.tan(cam.fov * Math.PI / 360) / HH; // world size of a pixel at distance 1

    for (const t of dayTrips) {
      const p = S.locate(t, sec); if (!p) continue; let L = live.get(t.id);
      if (!L || L.t !== t) {
        if (L) drop(t.id, L);
        const el = document.createElement('button'); el.className = 'trn'; el.textContent = t.id; el.setAttribute('aria-label', `Follow train ${t.id} to ${endName(t)}`); el.onclick = () => pick('train', t.id); tags.append(el);
        const cars = Train.build(south(t)); cars.forEach(o => scene.add(o)); live.set(t.id, L = { t, cars, el, p: new T.Vector3(), rank: 0, dy: -26, speed: 0 });
      }
      const path = paths[t.sh], n = L.cars.length, len = n * Train.PITCH, max = end(t.sh); at(path, p.d, L.p);
      L.speed = L.at ? Math.abs(p.d - L.at.d) / Math.max(1e-3, dt) : 0; L.at = p; L.seen = ms;
      // True size up close. In wide views a train would be under a pixel, so it is drawn larger.
      const want = view ? 1 : clamp(44 * wpp * cam.position.distanceTo(L.p) * 1000 / len, 1, 26), k = L.k = cam.position.distanceTo(L.p) < 1.2 ? 1 : want, half = Math.min(len * k / 2, max / 2);
      const head = L.head = clamp(p.d + half, half * 2, max - 2), lift = k > 2;
      L.cars.forEach((m, i) => {
        const mid = head - (i + .5) * Train.PITCH * k; at(path, mid + 8.4 * k, a); at(path, mid - 8.4 * k, b);
        const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, o = (k - 1) * 2.2 / 1000; let y = (a.y + b.y) / 2; if (lift) y = Math.max(y, wide(a.x, a.z) + .008);
        m.scale.setScalar(k / 1000); m.position.set((a.x + b.x) / 2 - dz / l * o, y, (a.z + b.z) / 2 + dx / l * o); m.lookAt(m.position.x + dx, m.position.y + (lift ? 0 : a.y - b.y), m.position.z + dz);
        if (view && view.train === t.id) m.visible = i > 0; else m.visible = true;
      });
      const on = !!(sel && sel.kind === 'train' && sel.id === t.id); if (on !== L.on) { L.on = on; L.el.setAttribute('aria-pressed', on); }
    }
    for (const [id, L] of live) if (L.seen !== ms) drop(id, L);

    if (view) {
      const e = view.eye(v); if (!e) out(); else {
        view.t = Math.min(1, view.t + dt / 1.6); const s = still.matches ? 1 : view.t * view.t * (3 - 2 * view.t); cam.position.copy(view.from).lerp(v, s);
        if (view.auto) { let y; if (view.train) { const l = view.look(); y = Math.atan2(l.x, l.z); } else { const L = [...live.values()].map(L => [L, L.p.distanceTo(cam.position)]).filter(q => q[1] < .9).sort((p, q) => p[1] - q[1])[0], l = L ? L[0].p.clone().sub(cam.position) : view.look(); if (L && L[1] < .012) y = view.yaw; else y = Math.atan2(l.x, l.z); }
          let d = y - view.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); view.yaw += d * Math.min(1, dt * (view.train ? 3 : 1.6)); view.pitch += (0.02 - view.pitch) * Math.min(1, dt); }
        cam.lookAt(cam.position.x + Math.sin(view.yaw) * Math.cos(view.pitch), cam.position.y + Math.sin(view.pitch), cam.position.z + Math.cos(view.yaw) * Math.cos(view.pitch));
        ctl.target.copy(cam.position).addScaledVector(a.set(Math.sin(view.yaw), 0, Math.cos(view.yaw)), .05);
      }
    } else {
      const tgt = goal && goal.mid ? goal.mid() : sel && (sel.kind === 'train' ? live.get(sel.id)?.p : stations[sel.id].p);
      if (tgt) {
        if (goal) {
          const k = still.matches ? 1 : 1 - Math.pow(.93, dt * 60); focus.copy(tgt).sub(ctl.target).multiplyScalar(k); ctl.target.add(focus); cam.position.add(focus);
          sph.setFromVector3(v.copy(cam.position).sub(ctl.target)); sph.radius *= Math.pow(goal.d / sph.radius, k * .8); sph.phi += (goal.phi - sph.phi) * k * .6; cam.position.copy(ctl.target).add(v.setFromSpherical(sph));
          if ((goal.n -= dt * 60) <= 0 && !goal.mid) goal = null; else if (goal && goal.n <= 0) goal = null;
        } else if (sel && sel.kind === 'train') { focus.copy(tgt).sub(ctl.target); cam.position.add(focus); ctl.target.add(focus); }
      }
      ctl.update(); const floor = height(cam.position.x, cam.position.z) + .003; if (cam.position.y < floor) cam.position.y = floor;
    }
    const dist = view ? .05 : cam.position.distanceTo(ctl.target); cam.near = view ? .0003 : Math.max(.0008, Math.min(dist * .04, (cam.position.y - 1.3) * .5)); cam.far = Math.max(90, dist * 6); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    Atmosphere.update({ ms, camera: cam, target: ctl.target, distance: dist }); const night = Atmosphere.night || 0;
    if (now - slow > 400) { slow = now; stream(); nearStations(); v.copy(cam.position).multiplyScalar(1000); for (const t of tiles.values()) { t.land && t.land.userData.detail(v); t.track && t.track.userData.detail(v); } Land.sharpen(v, phone ? 4 : 8, aniso); Land.setNight(night); Trackside.setNight(night); Stations.setNight(night); for (const m of Train.glow) m.emissiveIntensity = night * .9; const q = Math.floor(sec / 10); if (q !== boardAt) { boardAt = q; for (const [id, o] of built) o && boards(id); } if (view && view.station) { const L = nextTrain(view.station, view.side); $('hint').textContent = L ? `Train ${L.t.id} to ${endName(L.t)}: ${L.at.stopped && L.eta < 45 ? 'at the platform' : `${hm(sec + L.eta)}, ${(L.p.distanceTo(stations[view.station].p) * .6214).toFixed(1)} miles away`}` : (() => { const d = view.side === 'Northbound' ? 0 : view.side === 'Southbound' ? 1 : -1, n = dayTrips.map(t => [t, t.st.find((q, i) => q[0] === view.station && i < t.st.length - 1)]).filter(q => q[1] && q[1][1] > sec && (d < 0 || q[0].dir === d)).sort((a, b) => a[1][1] - b[1][1])[0]; return n ? `Train ${n[0].id} to ${endName(n[0])}: ${hm(n[1][1])}, not departed yet` : 'No more trains today'; })(); } else if (view && view.train) { const L = live.get(view.train); if (L) $('hint').textContent = `Train ${L.t.id}, ${L.at.stopped ? 'at' : 'next stop'} ${stations[L.t.st[L.at.next][0]].name}`; } else if (now > hintT) $('hint').textContent = ''; }
    if (Sound.enabled) Sound.update({ night, atPlatform: !!(view && view.station), trains: [...live.values()].map(L => ({ id: L.t.id, distance: L.p.distanceTo(cam.position) * 1000, speed: Math.min(45, L.speed), stopped: L.at.stopped })).filter(t => t.distance < 3000) });

    const near = dist < 2.2; lines.forEach(l => l.visible = !near); lineU.w.value = 1.4 * wpp * dist;
    for (const s of Object.values(stations)) { s.mesh.visible = !near; s.mesh.scale.setScalar(Math.max(.01, 4 * wpp * cam.position.distanceTo(s.p))); }

    // labels: most important first, drop any that would overlap
    const used = [], pr = $('panel').getBoundingClientRect(), br = $('bar').getBoundingClientRect(); used.push([pr.left, pr.top, pr.right, pr.bottom], [br.left, br.top, br.right, br.bottom]);
    const list = [...live.values(), ...all].sort((p, q) => (q.on ? 1 : 0) - (p.on ? 1 : 0) || p.rank - q.rank);
    for (const o of list) {
      const dd = o.p.distanceTo(cam.position); v.copy(o.p); if (o.cars && o.k === 1) v.y += .007; v.project(cam); o.w = o.w || o.el.offsetWidth; o.h = o.h || o.el.offsetHeight;
      const x = (v.x + 1) / 2 * W - o.w / 2, y = (1 - v.y) / 2 * HH - o.h / 2 + o.dy, r = [x, y, x + o.w, y + o.h];
      const hide = (view && (!o.cars || dd < .25 || dd > 4)) || (near && !view && o.rank === 90) || v.z > 1 || x < 2 || y < 2 || r[2] > W - 2 || r[3] > HH || used.some(u => r[0] < u[2] + 2 && r[2] > u[0] - 2 && r[1] < u[3] && r[3] > u[1]);
      if (!hide) used.push(r); tag(o, x, y, hide);
    }
    $('clock').textContent = hm(sec); if (document.activeElement !== $('slider') || speed) $('slider').value = sec; draw(); R.render(scene, cam);
  }
  function drop(id, L) { L.cars.forEach(c => scene.remove(c)); L.el.remove(); live.delete(id); if (view && view.train === id) out(); }

  if (saved && saved.ms) { speed = saved.speed; $('speed').value = String(speed); setTime(saved.ms, false); }
  window.claude?.hot?.snapshot?.(() => isNow ? {} : { ms: simMs(), speed });
  size(); requestAnimationFrame(frame); requestAnimationFrame(() => { size(); $('load').remove(); });
  window.caltrain = { live, setTime, pick, act, out, cam, ctl, S, R, tiles, built, get view() { return view; }, scene };
}
const boot = d => start(d).catch(e => { console.error(e); $('msg').textContent = 'The map could not load. Reload the page to try again.'; $('prog').remove(); });
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
