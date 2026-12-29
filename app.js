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
  R.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); R.outputEncoding = T.sRGBEncoding; R.debug.checkShaderErrors = false; // asking for errors makes the browser wait for every program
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
  // From high up at night the land gets moonlight and the towns their lights (pale, grey parts of the photo); the outer 13 km fade into the sky so the map has no visible edge
  const nightU = { value: 0 }, wideEdge = wideM.clone(); wideEdge.transparent = true; wideM.onBeforeCompile = wideEdge.onBeforeCompile = s => { s.uniforms.holes = { value: holeT }; s.uniforms.uNightMap = nightU; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D holes; uniform float uNightMap;').replace('#include <map_fragment>', `if(texture2D(holes,vUv).r>.5)discard;
#include <map_fragment>
vec2 rim = smoothstep( vec2( 0. ), vec2( .105 ), min( vUv, 1. - vUv ) ); diffuseColor.a *= rim.x * rim.y;`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if ( uNightMap > 0. ) { vec3 q = diffuseColor.rgb, w = mapTexelToLinear( texture2D( map, vUv, 3.5 ) ).rgb; float hi = max( w.r, max( w.g, w.b ) ), sat = ( hi - min( w.r, min( w.g, w.b ) ) ) / max( hi, .001 ), town = smoothstep( .07, .17, hi ) * smoothstep( .56, .36, sat );
  totalEmissiveRadiance += uNightMap * ( dot( q, vec3( .35, .45, .2 ) ) * vec3( .16, .21, .34 ) + town * smoothstep( .1, .42, dot( q, vec3( .33 ) ) ) * vec3( 1., .68, .34 ) * .8 ); }`); };
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals();
  { // in 16 x 16 pieces, so only the land in view is drawn
    const n = 16, step = Math.ceil((GRID - 1) / n), p = new T.Vector3();
    for (let bj = 0; bj < GRID - 1; bj += step) for (let bi = 0; bi < GRID - 1; bi += step) {
      const I = [], box = new T.Box3(), i1 = Math.min(GRID - 1, bi + step), j1 = Math.min(GRID - 1, bj + step);
      for (let j = bj; j <= j1; j++) for (let i = bi; i <= i1; i++) { const k = j * GRID + i; box.expandByPoint(p.fromArray(pos, k * 3)); if (i < i1 && j < j1) I.push(k, k + GRID, k + 1, k + 1, k + GRID, k + GRID + 1); }
      const q = new T.BufferGeometry(); for (const a of ['position', 'uv', 'normal']) q.setAttribute(a, g.attributes[a]); q.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); q.boundingBox = box; q.boundingSphere = box.getBoundingSphere(new T.Sphere());
      const rim = Math.min(bi, bj) < 2 * step || Math.max(bi, bj) >= GRID - 1 - 2 * step, m = new T.Mesh(q, rim ? wideEdge : wideM); if (rim) m.renderOrder = 1001; m.matrixAutoUpdate = false; // the rim blends with the sky, so it is drawn after it
      scene.add(m);
    }
  }

  // ---- detailed squares: load around the view, let go of distant ones
  const keepN = phone ? 4 : 7; let busy = 0, pin = null;
  // While someone is still choosing a stop, get the likeliest one ready: its ground, people and every drawing program, one small piece per frame
  async function warm(id) {
    if (navigator.connection && navigator.connection.saveData) return; const s = stations[id].p, k = sqKey(s.x, s.z), [x, y] = k.split('-').map(Number); if (!squares.some(q => q[0] === x && q[1] === y)) return; pin = { k, x, y };
    const people = await People.preload().catch(() => []); for (let i = 0; i < 100 && !(tiles.get(k) && tiles.get(k).done); i++) await new Promise(r => setTimeout(r, 100)); if (cutting || view) return;
    const list = new Map(), add = o => { if (o.material) for (const m of [].concat(o.material)) { const q = m.uuid + !!o.isInstancedMesh + !!o.isSkinnedMesh; if (!list.has(q)) list.set(q, o); } }; for (const o of [scene, ...people]) o.traverse(add); const st = build(id); if (st) st.traverse(add);
    const real = scene.traverse; for (const o of list.values()) { if (view) return; await new Promise(requestAnimationFrame); scene.traverse = f => f(o); try { R.compile(scene, cam); for (const m of [].concat(o.material)) for (const t of ['map', 'normalMap', 'roughnessMap']) if (m[t] && m[t].image) R.initTexture(m[t]); } finally { delete scene.traverse; if (scene.traverse !== real) scene.traverse = real; } }
  }
  const fetched = new Set(), ahead = () => { for (const d of dirs(me.station)) { const c = nextCall(me.station, d), L = c && live.get(c.t.id); if (!L) continue; const k = sqKey(L.p.x, L.p.z), [x, y] = k.split('-').map(Number); if (fetched.has(k) || !squares.some(q => q[0] === x && q[1] === y)) continue; fetched.add(k); fetch('pk/' + k + '.bin', { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => fetched.delete(k)); } };
  function stream() {
    const low = cam.position.y < 6 || view, a = ctl.target, b = cam.position, far = (s, p) => Math.hypot(s.x - p.x, s.z - p.z);
    const want = low ? squares.map(([x, y]) => { const s = { x: ((x + .5) / 4 - 330) / 8 * SIZE, z: ((y + .5) / 4 - 794) / 8 * SIZE }; return { k: x + '-' + y, x, y, d: view ? far(s, b) : Math.min(far(s, a), far(s, b) + 1) }; }).filter(s => s.d < 7).sort((p, q) => p.d - q.d).slice(0, keepN) : pin ? [pin] : [];
    for (const t of tiles.values()) if (t.done && t.land && t.land.visible !== !!low) { t.land.visible = !!low; if (t.track) t.track.visible = !!low; mark(t, low ? 255 : 0); }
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
    const el = document.createElement('button'); el.className = 'stn'; el.textContent = name; el.onclick = () => goStation(id); tags.append(el);
    const m = major.indexOf(id); all.push(stations[id] = { id, name, el, mesh, p: mesh.position, rank: m < 0 ? 40 : 10 + m, dy: -20 });
  }
  for (const [name, la, lo] of [['Pacific Ocean', 37.3, -122.55], ['San Francisco Bay', 37.67, -122.29], ['Oakland', 37.8, -122.25], ['Santa Cruz', 36.98, -122.02], ['Mount Hamilton', 37.342, -121.643]]) {
    const [x, z] = toXZ(la, lo), el = document.createElement('div'); el.className = 'place'; el.textContent = name; tags.append(el); all.push({ el, p: new T.Vector3(x, wide(x, z), z), rank: 90, dy: 0 });
  }
  function build(id) { if (!built.has(id)) { try { const o = place(Stations.build(id)); scene.add(o); built.set(id, o); boards(id); } catch (e) { console.warn('station', id, e.message); built.set(id, null); } } return built.get(id); }
  const stands = id => { const o = build(id); return o ? o.userData.stand : []; };
  function nearStations() { for (const s of Object.values(stations)) { const d = s.p.distanceTo(cam.position), on = d < 1.8 || (sel && sel.id === s.id); if (on) build(s.id); else if (d > 2.6 && !(pin && !view && pin.k === sqKey(s.p.x, s.p.z)) && built.has(s.id)) { const o = built.get(s.id); built.delete(s.id); if (o) { scene.remove(o); o.userData.dispose(); } } } }
  function boards(id) {
    const rows = [], nowS = sec; for (const t of dayTrips) { const i = t.st.findIndex(s => s[0] === id); if (i < 0 || i === t.st.length - 1) continue; const s = t.st[i]; if (s[2] + 20 < nowS) continue; rows.push({ s: s[2], wait: wait(s[2]), tone: !t.rt ? 'plan' : t.late >= 90 ? 'late' : 'ok', dir: t.dir, train: t.id, to: endName(t), type: kind(t), time: hm(s[2]), status: t.rt ? punct(t) : 'Timetable' }); }
    rows.sort((a, b) => a.s - b.s); const top = l => l.slice(0, 6); Stations.setBoard && Stations.setBoard(id, { clock: hm(sec), rows: top(rows), nb: top(rows.filter(r => r.dir === 0)), sb: top(rows.filter(r => r.dir !== 0)) });
  }

  const live = new Map();

  // ---- time
  let base = Date.now(), real = performance.now(), speed = 1, isNow = true, sel = null, day = '', dayTrips = [], info = {}, sec = 0, stamp = '';
  const simMs = () => isNow ? Date.now() : base + (performance.now() - real) * speed;
  function setTime(ms, now) { base = ms; real = performance.now(); isNow = !!now; if (now) { speed = 1; $('speed').value = '1'; } $('when').classList.toggle('moved', !isNow); $('now').hidden = isNow; stamp = ''; applyFeed(); }
  $('now').onclick = () => { setTime(Date.now(), true); $('timebox').hidden = true; $('when').setAttribute('aria-expanded', false); };
  $('speed').onchange = e => { const ms = simMs(); speed = +e.target.value; setTime(ms, false); };
  $('date').onchange = e => { if (e.target.value) setTime(S.toMs(e.target.value, sec), false); };
  $('time').onchange = e => { const [h, m] = e.target.value.split(':').map(Number); if (h >= 0) { const s = h * 3600 + m * 60; setTime(S.toMs(day, s < 10800 ? s + 86400 : s), false); } };
  $('when').onclick = () => { const b = $('timebox'); b.hidden = !b.hidden; $('when').setAttribute('aria-expanded', !b.hidden); const m = Math.floor(sec / 60) % 1440; $('time').value = String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  function loadDay(d) { day = d; info = S.services(net, d); dayTrips = trips.filter(t => info.on.has(t.s)).sort((a, b) => a.st[0][2] - b.st[0][2]); $('date').value = d; for (const t of dayTrips) if (t.base) { t.st = t.base; t.fix = null; t.rt = t.held = false; } applyFeed(); if (page === 'train' && !dayTrips.some(t => t.id === trainId)) { page = me ? 'station' : 'pick'; if (sel && sel.kind === 'train') sel = null; } stamp = ''; }

  // ---- live trains: positions and predicted times from 511.org, through a small server that holds the key
  const FEED = (location.hostname === 'localhost' && new URLSearchParams(location.search).get('feed')) || document.querySelector('meta[name=live-feed]').content; let feed = null, feedOn = false;
  function project(path, x, z, reach = 300) { let m = 1e9, d = 0; for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i], ex = b[0] - a[0], ez = b[2] - a[2], k = clamp(((x - a[0]) * ex + (z - a[2]) * ez) / (ex * ex + ez * ez || 1), 0, 1), q = Math.hypot(a[0] + ex * k - x, a[2] + ez * k - z); if (q < m) { m = q; d = a[3] + (b[3] - a[3]) * k; } } return m < reach ? d : null; }
  function applyFeed() { // only while the clock shows the present; any other time uses the timetable
    const on = isNow && feed && Date.now() / 1000 - feed.time < 600; if (!on && !feedOn) return; feedOn = on; boardAt = -1; stamp = '';
    const at = t => { if (!t) return 0; const c = S.clock(t * 1000); return c.date === day ? c.sec : 0; };
    for (const t of dayTrips) {
      t.base = t.base || t.st; const q = on && feed.trains[t.id]; if (!q) { t.st = t.base; t.fix = null; t.rt = t.held = false; continue; }
      const stops = {}; for (const [id, a, b] of q.stops || []) { const k = net.stop[id], x = at(a), y = at(b); if (k && (x || y)) stops[k] = [x || y, y || x]; }
      let fix = null; if (q.la && Date.now() / 1000 - q.at < 600) { const [x, z] = toXZ(q.la, q.lo), d = project(paths[t.sh], x * 1000, z * 1000), s = at(q.at); if (d !== null && s) { t.still = q.at - (q.since || q.at); const held = t.still >= 100; fix = { d, held, sec: held ? Math.max(s, sec) : s }; t.seen = q.at; } }
      if (!fix && !Object.keys(stops).length) { t.st = t.base; t.fix = null; t.rt = t.held = false; continue; }
      const n = S.adjust(t, { fix, stops }); t.st = n.st; t.fix = n.fix; t.late = n.late; t.by = n.by; t.held = !!(n.fix && n.fix.held); t.rt = true; t.gps = !!fix;
    }
    dayTrips.sort((a, b) => a.st[0][2] - b.st[0][2]);
  }
  async function pull() { if (FEED && !document.hidden && isNow) { try { const r = await fetch(FEED); if (r.ok) { const j = await r.json(); if (j.trains) feed = j; } } catch (e) {} } applyFeed(); }
  setInterval(pull, 30e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); }); setTimeout(pull, 500);
  const punct = t => { const m = Math.round(t.late / 60); return m >= 2 ? m + ' min late' : m <= -2 ? -m + ' min early' : 'On time'; };
  const was = (t, i) => t.rt && Math.round(t.late / 60) >= 2 && hm(t.base[i][2]) !== hm(t.st[i][2]) ? `<s>${hm(t.base[i][2])}</s> ` : '';
  const source = t => t && t.rt ? (t.gps ? `GPS seen ${Math.max(0, Date.now() / 1000 - t.seen) < 75 ? 'less than a minute' : Math.round((Date.now() / 1000 - t.seen) / 60) + ' min'} ago` : 'Predicted times, no GPS yet') + (t.by === 'gps' && t.late >= 90 ? '. Delay worked out from its position' : '') + ', 511.org' : feedOn ? 'Timetable, no live data for this train' : FEED && isNow ? 'Timetable times, live data is not available right now' : 'Timetable times, not live';

  // ---- panel: choose a stop, then a direction, then a train
  const kind = t => net.routes[t.r].replace(/ (Weekday|Weekend)$/, ''), endName = t => stations[t.st[t.st.length - 1][0]].name;
  let page = 'pick', me = null, trainId = null, old = null; try { old = JSON.parse(localStorage.getItem('caltrain3d')); if (!stations[old.station]) old = null; } catch (e) {}
  const farSouth = id => stations[id].p.z > stations.tamien.p.z + 1;
  const toward = (id, dir) => dir === 0 ? (farSouth(id) ? 'San Jose' : 'San Francisco') : farSouth(id) ? 'Gilroy' : 'San Jose';
  const calls = (id, dir, list) => list.map(t => { const i = t.st.findIndex(s => s[0] === id); return i >= 0 && i < t.st.length - 1 && t.dir === dir ? { t, i, s: t.st[i][2] } : null; }).filter(Boolean).sort((a, b) => a.s - b.s);
  const dirs = id => [0, 1].filter(d => calls(id, d, dayTrips.length ? dayTrips : trips).length);
  const wait = s => { const m = Math.max(0, Math.round((s - sec) / 60)); return m < 1 ? 'Now' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + m % 60 + ' min'; };
  const miles = (a, b) => { const d = a.distanceTo(b) * .6214; return d < .2 ? 'at your stop' : d.toFixed(1) + ' miles away'; };
  const where = t => { const L = live.get(t.id); const min = Math.round((t.still || 0) / 60), n0 = L && L.at.next; if (L && t.held && n0) { const a = t.base[n0 - 1], b = t.base[n0], s = L.at.d - a[3] < 150 ? a : b[3] - L.at.d < 150 ? b : null; return s ? `Standing at ${stations[s[0]].name} for ${min} min` : `Stopped between ${stations[a[0]].name} and ${stations[b[0]].name} for ${min} min`; } if (!L || L.at.wait) return sec < t.st[0][2] ? `Leaves ${stations[t.st[0][0]].name} at ${hm(t.st[0][2])}` : 'Trip finished'; const n = L.at.next; return L.at.stopped || !n ? 'At ' + stations[t.st[n][0]].name : `Between ${stations[t.st[n - 1][0]].name} and ${stations[t.st[n][0]].name}`; };
  function goStation(id, dir) {
    const D = dirs(id), keep = dir ?? (me ? me.dir : old ? old.dir : 0); me = { station: id, dir: D.includes(keep) ? keep : D[0] ?? 0 }; page = 'station'; trainId = null; stamp = ''; $('view').scrollTop = 0;
    try { localStorage.setItem('caltrain3d', JSON.stringify(me)); } catch (e) {}
    if (view && view.station === id && !cutting) return stand(); cut(stations[id].name, stations[id].p, () => { if (view) leave(); sel = null; stand(); if (view) view.t = 1; }); setTimeout(() => { if (page === 'station') ahead(); }, 3500);
  }
  const track = t => { // stops between the train and yours, with the train on the line
    const mi = t.st.findIndex(s => s[0] === me.station), L = live.get(t.id), n = L ? L.at.next : 0; if (mi < 1) return `<div class="track"><p>${esc(where(t))}</p></div>`; const from = Math.max(0, Math.min(mi - 1, n - 1)), st = t.st.slice(from, mi + 1), a = t.st[from], b = t.st[from + 1], part = L ? clamp((L.at.d - a[3]) / Math.max(1, b[3] - a[3]), 0, 1) : 0, left = mi - Math.max(n, from + (part > 0 ? 1 : 0)) , at = part / (st.length - 1) * 100;
    return `<div class="track${t.held ? ' held' : ''}"><div class="rail" aria-hidden="true">${st.map((s, i) => `<i style="left:${i / (st.length - 1) * 100}%"></i>`).join('')}${L ? `<b style="left:${at}%"></b>` : ''}</div><p>${esc(where(t))}${L && !L.at.wait ? ', ' + (left > 0 ? left + (left === 1 ? ' stop before yours' : ' stops before yours') : 'your stop is next') : ''}</p></div>`; };
  function goTrain(id) {
    trainId = id; page = 'train'; stamp = ''; $('view').scrollTop = 0; const t = dayTrips.find(t => t.id === id); if (me && t && t.st.some(s => s[0] === me.station)) me.dir = t.dir;
    if (t && sec <= t.st[t.st.length - 1][1]) cut('Train ' + id, live.has(id) ? live.get(id).p : stations[t.st[0][0]].p, () => chase(id));
  }
  const nextCall = (id, d) => calls(id, d, dayTrips).find(c => c.s + 20 >= sec);
  function follow(id, dir) {
    const c = nextCall(id, dir); if (!c) return goStation(id, dir); me = { station: id, dir }; try { localStorage.setItem('caltrain3d', JSON.stringify(me)); } catch (e) {}
    goTrain(c.t.id);
  }
  const flip = t => { // the next train each way from your stop
    const l = me ? dirs(me.station).map(d => nextCall(me.station, d)).filter(Boolean) : []; if (l.length < 2) return '';
    return '<div class="dirs" role="group" aria-label="Next train each way">' + l.map(c => `<button data-follow="${c.t.dir}" aria-pressed="${c.t.dir === t.dir}"><b>${c.t.dir ? 'Southbound' : 'Northbound'}</b><small>${c.t.id}, ${wait(c.s)}</small></button>`).join('') + '</div>'; };
  let allStops = innerWidth > 820; const go = {
    all() { allStops = !allStops; stamp = ''; },
    stations() { page = 'pick'; stamp = ''; if (view) leave(); sel = null; goal = null; home(); },
    platform() { goStation(me.station, me.dir); }, both() { both(true); }, close() { chase(trainId); },
    near() { const m = $('near'); if (!navigator.geolocation) { m.textContent = 'Location is not available here'; return; } m.textContent = 'Finding you…';
      navigator.geolocation.getCurrentPosition(p => { const [x, z] = toXZ(p.coords.latitude, p.coords.longitude), b = Object.values(stations).sort((a, c) => Math.hypot(a.p.x - x, a.p.z - z) - Math.hypot(c.p.x - x, c.p.z - z))[0]; Math.hypot(b.p.x - x, b.p.z - z) > 80 ? m.textContent = 'You are far from the line. Pick a stop below' : goStation(b.id); }, () => { m.textContent = 'Location is off. Pick a stop below'; }, { timeout: 9000, maximumAge: 6e4 }); }
  };
  const stopRows = q => { const w = q.trim().toLowerCase(), l = net.stations.filter(s => s[1].toLowerCase().includes(w)); return l.length ? l.map(s => `<button class="row stop" data-station="${esc(s[0])}"><i></i><span>${esc(s[1])}</span></button>`).join('') : '<p class="sub">No stop with that name</p>'; };
  function draw() {
    const v = $('view'), key = page === 'pick' ? 'pick' : [page, day, Math.floor(sec / 10), me && me.station + me.dir, trainId, live.size, view ? 1 : 0, sel ? 1 : 0].join(); if (key === stamp) return; stamp = key; mode();
    const top = v.scrollTop, f = document.activeElement, fi = v.contains(f) ? [...v.querySelectorAll('button')].indexOf(f) : -1; let h = '';
    if (page === 'pick') {
      h = '<h2>Which stop?</h2>' + (old || me ? (o => `<button class="last" data-follow="${o.dir}" data-at="${esc(o.station)}"><b>${esc(stations[o.station].name)}</b><small>Follow the next ${o.dir ? 'southbound' : 'northbound'} train</small></button>`)(me || old) : '') +
        '<div class="find"><input id="q" type="search" placeholder="Search stops" aria-label="Search stops" autocomplete="off"><button id="near" data-go="near">Nearest to me</button></div><div id="stops">' + stopRows('') + '</div>';
    } else if (page === 'station') {
      const D = dirs(me.station), firsts = []; const way = d => {
        const list = calls(me.station, d, dayTrips).filter(c => c.s + 20 >= sec), c = list[0], head = `<button class="way" data-follow="${d}"><b>${d ? 'Southbound' : 'Northbound'}</b><small>to ${toward(me.station, d)}</small></button>`; if (c) firsts.push(c.t);
        if (!c) { const n = new Date(Date.parse(day + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10), on = S.services(net, n).on, f = calls(me.station, d, trips.filter(t => on.has(t.s)))[0]; return `<section>${head}<p>${day.replace(/-/g, '') > net.end ? 'This timetable copy ended January 31, 2027.' : 'No more trains today.' + (f ? ` First one tomorrow: ${hm(f.s)}.` : '')}</p></section>`; }
        return `<section>${head}<p class="big"><b>${wait(c.s)}</b><span>${was(c.t, c.i)}${hm(c.s)}, train ${esc(c.t.id)}${kind(c.t) === 'Local' ? '' : ' ' + esc(kind(c.t))}</span>${c.t.rt ? `<small class="rt${c.t.late >= 90 ? ' late' : ''}">${punct(c.t)}</small>` : ''}</p>${track(c.t)}<button class="see" data-follow="${d}">Follow this train</button>` +
          (list.length > 1 ? '<h3>After that</h3>' + list.slice(1, 5).map(c => `<button class="later" data-train="${esc(c.t.id)}"><b>${hm(c.s)}</b><small>${wait(c.s)}</small></button>`).join('') : '') + '</section>'; };
      h = `<div class="top"><h2>${esc(stations[me.station].name)}</h2><button data-go="stations">Change stop</button></div><div class="ways">` + D.map(way).join('') + '</div>' +
        (view ? '' : '<div class="acts"><button class="alt" data-go="platform">Stand on the platform</button></div>') + (view && D.length > 1 ? `<div class="acts"><button class="alt" data-dir="${1 - me.dir}">Cross to the ${me.dir ? 'northbound' : 'southbound'} platform</button></div>` : '') + `<p class="sub">${source(firsts.find(t => t.rt) || firsts[0])}${info.holiday ? '. ' + esc(info.holiday) + ' schedule' : ''}</p>`;
    } else {
      const t = dayTrips.find(t => t.id === trainId), L = live.get(trainId), mi = me ? t.st.findIndex(s => s[0] === me.station) : -1, n = L ? L.at.next : sec < t.st[0][2] ? 0 : t.st.length, mine = mi >= 0 && sec <= t.st[mi][2] + 20;
      h = `<div class="top"><h2>Train ${esc(t.id)} to ${esc(endName(t))}</h2><button data-go="${me ? 'platform' : 'stations'}">${me ? 'Back to platform' : 'All stops'}</button></div>` + flip(t) +
        (mine ? `<p class="eta"><b>${wait(t.st[mi][2])}</b><span>${esc(stations[me.station].name)} at ${was(t, mi)}${hm(t.st[mi][2])}</span></p>` : '') + (t.rt ? `<p class="sub rt${t.late >= 90 ? ' late' : ''}">${punct(t)}</p>` : '') + `<p class="sub">${mine ? '' : esc(where(t)) + '. '}${L && mine ? miles(L.p, stations[me.station].p).replace(/^a/, 'A') + '. ' : ''}${source(t)}</p>` +
        (mine ? track(t) : '') + (mi >= 0 && !mine ? `<p class="sub">This train has left ${esc(stations[me.station].name)}.</p>` + (nextCall(me.station, t.dir) ? `<div class="acts"><button data-follow="${t.dir}">Follow the next one</button></div>` : '') : '') +
        (L && mine ? `<div class="acts"><button class="alt" data-go="${sel ? 'both' : 'close'}">${sel ? 'Show my stop too' : 'Back to my train'}</button></div>` : '') +
        `<button class="row all" data-go="all" aria-expanded="${allStops}">${allStops ? 'Hide stops' : 'All stops and times'}</button>` + (allStops ? t.st.map((s, i) => `<button class="row stop ${i < n ? 'past' : i === n ? 'next' : ''} ${i === mi ? 'mine' : ''}" data-station="${esc(s[0])}"><i></i><span>${esc(stations[s[0]].name)}${i === mi ? '<small>Your stop</small>' : ''}</span><time>${hm(s[1])}</time></button>`).join('') : '');
    }
    v.innerHTML = h; v.scrollTop = top; if (fi >= 0) v.querySelectorAll('button')[fi]?.focus({ preventScroll: true });
  }
  $('view').addEventListener('input', e => { if (e.target.id === 'q') $('stops').innerHTML = stopRows(e.target.value); });
  $('view').addEventListener('keydown', e => { if (e.target.id === 'q' && e.key === 'Enter') { const b = $('stops').querySelector('button'); if (b) b.click(); } });
  const mode = () => { document.body.dataset.page = page; };
  $('view').onclick = e => { const b = e.target.closest('button'), d = b && b.dataset; if (!b) return; if (d.go) go[d.go](); else if (d.follow) follow(d.at || me.station, +d.follow); else if (d.train) goTrain(d.train); else if (d.station) goStation(d.station, d.dir === undefined ? undefined : +d.dir); else if (d.dir) goStation(me.station, +d.dir); };

  People.init(scene); Crossings.init(scene, height, (sh, x, z) => project(paths[sh], x, z, 25)).catch(e => console.warn('crossings', e.message));
  // ---- cameras: free orbit, standing on a platform, riding up front
  let W = 0, HH = 0, goal = null, touched = false, view = null;
  const mid = toXZ(37.46, -122.17), fit = net.stations.filter(s => s[2] > 37.25).map(s => stations[s[0]].p);
  function home() { // aim and back off until San Francisco to south San Jose fills the uncovered area
    const tall = W < 821, a = tall ? 2.3 : .6, up = tall ? 1.05 : .72, pr = $('panel').getBoundingClientRect();
    const box = tall ? [40, 50, W - 40, pr.top - 25] : [pr.right + 50, 60, W - 70, HH - 60], q = new T.Vector3(), side = new T.Vector3(), fwd = new T.Vector3();
    let dist = 100; ctl.target.set(mid[0], 0, mid[1]); cam.near = 1; cam.far = 900; cam.updateProjectionMatrix();
    const put = () => { cam.position.set(ctl.target.x + Math.sin(a) * Math.cos(up) * dist, Math.sin(up) * dist, ctl.target.z - Math.cos(a) * Math.cos(up) * dist); cam.lookAt(ctl.target); cam.updateMatrixWorld(); };
    for (let n = 0; n < 30; n++) {
      put(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of fit) { q.copy(p).project(cam); const x = (q.x + 1) / 2 * W, y = (1 - q.y) / 2 * HH; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const wpp = 2 * Math.tan(cam.fov * Math.PI / 360) / HH * dist; side.setFromMatrixColumn(cam.matrixWorld, 0); fwd.set(-side.z, 0, side.x).negate();
      ctl.target.addScaledVector(side, ((x0 + x1) - (box[0] + box[2])) / 2 * wpp * .8).addScaledVector(fwd, -((y0 + y1) - (box[1] + box[3])) / 2 * wpp / Math.sin(up) * .8);
      dist = Math.min(320, dist * (1 + .8 * (Math.max((x1 - x0) / (box[2] - box[0]), (y1 - y0) / (box[3] - box[1])) - 1)));
    }
    put(); ctl.maxDistance = dist * 1.35; // no farther than the map is meant to be seen from
  }
  function lens() {
    cam.fov = view ? view.fov : 38; const p = $('panel').getBoundingClientRect();
    cam.setViewOffset(W, HH, W > 820 ? -p.right / 2 : 0, W > 820 ? 0 : (HH - p.top) / 2, W, HH);
    cam.updateProjectionMatrix(); const tall = W < 821; R.setScissorTest(tall); if (tall) { const y = Math.max(0, HH - p.top - 24); R.setScissor(0, y, W, HH - y); $('aim').style.bottom = HH - p.top + 10 + 'px'; } // nothing is drawn behind the panel
  }
  // Phone, on the platform: which way the train is, with arrows to turn
  let spin = 0; const turn = r => { spin = r; view.auto = false; };
  // From above: the stretch between two stops lies across the screen, the way the train is going to the right; the arrows move along it
  let leg = null, slide = null; const legOf = L => clamp(L.at.next, 1, L.t.st.length - 1);
  function stretch(n) {
    const L = live.get(trainId); if (!L) return; const st = L.t.st, i = clamp(n, 1, st.length - 1), path = paths[L.t.sh], A = st[i - 1][3], B = st[i][3], pts = [0, .25, .5, .75, 1].map(k => { const p = new T.Vector3(); at(path, A + (B - A) * k, p); return p; }), c = pts[0].clone().add(pts[4]).multiplyScalar(.5), y = Math.atan2(pts[4].x - pts[0].x, pts[4].z - pts[0].z) + Math.PI / 2;
    const top = $('panel').getBoundingClientRect().top, x1 = W - 78, y1 = top - 90, p0 = cam.position.clone(), t0 = ctl.target.clone(), pos = new T.Vector3(), near = cam.near, far = cam.far; let d = pts[0].distanceTo(pts[4]) * .6;
    for (let k = 0; k < 50; k++, d *= 1.08) { pos.copy(c).add(v.setFromSphericalCoords(d, .8, y + Math.PI)); cam.position.copy(pos); cam.near = d * .02; cam.far = d * 9; cam.updateProjectionMatrix(); cam.lookAt(c); cam.updateMatrixWorld(); if (pts.every(p => { v.copy(p).project(cam); const x = (v.x + 1) / 2 * W, q = (1 - v.y) / 2 * HH; return x > 78 && x < x1 && q > 50 && q < y1; })) break; }
    cam.position.copy(p0); cam.near = near; cam.far = far; cam.lookAt(t0); cam.updateMatrixWorld(); sel = null; goal = null; spin = 0; touched = true; stamp = ''; leg = { id: trainId, i, on: i === legOf(L) }; slide = { p0, t0, p1: pos.clone(), t1: c, k: 0 };
  }
  function aim() {
    const box = $('aim'), st = me && stations[me.station], up = page === 'train' && !view, L = W > 820 || !st ? null : up ? live.get(trainId) : view && view.station ? nextTrain(me.station, me.dir) : null, off = !L || !!cutting; if (box.hidden !== off) box.hidden = off; if (off) return null;
    if (leg && (!up || leg.id !== trainId || sel)) leg = slide = null; const now = up && legOf(L); if (leg && leg.on && leg.i !== now) stretch(now); // keep up when the train passes a stop
    const e = $('to'), say = (w, deg) => { if (e.lastChild.textContent !== w) e.lastChild.textContent = w; e.firstChild.style.display = deg === null ? 'none' : ''; if (deg !== null) e.firstChild.style.transform = `rotate(${deg.toFixed(0)}deg)`; };
    $('left').disabled = !!leg && leg.i <= 1; $('right').disabled = !!leg && leg.i >= L.t.st.length - 1; if (up) { say('Train ' + L.t.id, !leg || leg.i === now ? null : leg.i > now ? -90 : 90); return null; }
    const d = Math.atan2(L.p.x - cam.position.x, L.p.z - cam.position.z) - view.yaw, r = Math.atan2(Math.sin(d), Math.cos(d)), far = cam.position.distanceTo(L.p); say('Train ' + L.t.id + (far < .15 ? ', here' : ', ' + (far / 1.609344).toFixed(1) + ' mi'), -r * 57.2958); return r;
  }
  // The first tap on either arrow pulls back to the stretch the train is on; after that they move one stretch at a time
  const step = n => { const L = live.get(trainId); if (view) turn(-n * Math.PI / 4); else if (L) stretch(leg ? leg.i + n : legOf(L)); };
  $('left').onclick = () => step(-1); $('right').onclick = () => step(1); $('to').onclick = () => { const r = aim(); if (r !== null) turn(r); else if (page === 'train') { leg = slide = null; chase(trainId); } };
  function size() { W = document.documentElement.clientWidth; HH = document.documentElement.clientHeight; R.setSize(W, HH, false); $('c').style.width = W + 'px'; $('c').style.height = HH + 'px'; cam.aspect = W / HH; lens(); if (!touched) home(); for (const o of [...all, ...live.values()]) o.w = o.h = 0; }
  addEventListener('resize', size); ctl.addEventListener('start', () => { touched = true; goal = null; slide = null; });
  const fly = (d, phi) => { goal = { d, n: 110, phi: phi || 1.24 }; touched = true; };

  // Straight there: a short fade instead of a flight, held until the ground around the new place has loaded
  let cutting = 0; const cover = $('cut');
  function cut(name, p, go) {
    const my = ++cutting, t0 = performance.now(); cover.textContent = name; cover.classList.add('on'); goal = null; touched = true;
    setTimeout(() => { if (my !== cutting) return; go(); requestAnimationFrame(() => stream());
      const wait = () => { if (my !== cutting) return; const q = p && tiles.get(sqKey(p.x, p.z)); if (p && !(q && q.done) && performance.now() - t0 < 3500) return setTimeout(wait, 40); requestAnimationFrame(() => requestAnimationFrame(() => { if (my === cutting) { cutting = 0; cover.classList.remove('on'); } })); }; wait(); }, still.matches ? 0 : 110);
  }
  const heading = L => { const p = paths[L.t.sh], f = new T.Vector3(), g = new T.Vector3(); at(p, L.at.d + 90, f); at(p, L.at.d - 90, g); return Math.atan2(f.x - g.x, f.z - g.z); };
  function chase(id) { // beside and behind the train, then keep up with it
    const L = live.get(id); if (!L) return; if (view) leave(); sel = { kind: 'train', id }; goal = null; stamp = ''; const y = heading(L), k = W < 821 ? 1.25 : 1; L.turn = y; // above and behind, looking the way it is going
    ctl.target.copy(L.p); cam.position.copy(L.p).add(new T.Vector3(-Math.sin(y) * .3 + Math.cos(y) * .13, .17, -Math.cos(y) * .3 - Math.sin(y) * .13).multiplyScalar(k));
  }

  // Look around with a drag, zoom with wheel or pinch; pulling back past the widest view lifts off into the orbit view
  function enter(v) { spin = 0; leg = slide = null; if (v.train) People.leave(); view = Object.assign({ yaw: 0, pitch: 0, fov: 62, auto: true, from: cam.position.clone(), t: 0 }, v); const l = view.look(); view.yaw = view.gaze = Math.atan2(l.x, l.z); view.pitch = 0; goal = null; touched = true; ctl.enabled = false; document.body.classList.add('pov'); lens(); }
  function leave() { if (!view) return; spin = 0; People.leave(); const f = new T.Vector3(Math.sin(view.yaw), 0, Math.cos(view.yaw)); ctl.target.copy(cam.position).addScaledVector(f, .03); cam.position.addScaledVector(f, -.02); cam.position.y += .012; view = null; ctl.enabled = true; document.body.classList.remove('pov'); lens(); }
  function nextTrain(id, dir) { for (const c of calls(id, dir, dayTrips)) if (c.s + 20 >= sec && live.has(c.t.id)) return live.get(c.t.id); return null; }
  function both(now) { // rise until the stop and the train are both in frame
    const st = stations[me.station], L = page === 'train' ? live.get(trainId) : nextTrain(me.station, me.dir); if (view) leave(); stamp = ''; leg = slide = null;
    if (!L) { sel = { kind: 'station', id: st.id }; return fly(2.5, 1); }
    sel = null; goal = { d: clamp(L.p.distanceTo(st.p) * 1.7, .7, 90), n: 150, phi: 1, mid: () => L.p.clone().add(st.p).multiplyScalar(.5) }; touched = true;
    if (now) { goal = null; cut('', null, () => { // your stop ahead, the train below, backing off until both are clear of the edges and the panel
      const m = L.p.clone().add(st.p).multiplyScalar(.5), y = Math.atan2(L.p.x - st.p.x, L.p.z - st.p.z), pr = $('panel').getBoundingClientRect(), tall = W < 821, box = tall ? [50, 60, W - 50, pr.top - 50] : [pr.right + 60, 70, W - 60, HH - 70]; let d = Math.max(.5, L.p.distanceTo(st.p) * .8);
      for (let n = 0; n < 40; n++, d *= 1.1) { ctl.target.copy(m); cam.position.copy(m).add(v.setFromSphericalCoords(d, .8, y)); cam.near = d * .02; cam.far = d * 9; cam.updateProjectionMatrix(); cam.lookAt(m); cam.updateMatrixWorld();
        if ([L.p, st.p].every(p => { v.copy(p).project(cam); const x = (v.x + 1) / 2 * W, q = (1 - v.y) / 2 * HH; return x > box[0] && x < box[2] && q > box[1] && q < box[3]; })) break; }
    }); }
  }
  function out() { if (!view) return; const id = view.train; if (!id) return both(); leave(); sel = { kind: 'train', id }; fly(1.2, 1.15); stamp = ''; }
  function stand() {
    const id = me.station, l0 = stands(id); if (!l0.length) return; const s = l0.find(q => q.dir === 'NS'[me.dir]) || l0[0], e = new T.Vector3(...s.pos).multiplyScalar(.001), l = new T.Vector3(...s.look).multiplyScalar(.001);
    const back = W < 821 ? 3.1 : 2.7; People.enter(id, s, l0);
    stamp = ''; enter({ station: id, eye: v => { const f = view.yaw, c = Math.cos(f), n = Math.sin(f), side = W < 821 ? .35 : .75, d = view.fov < 40 ? .2 : back; return v.set(e.x - (n * d + c * side) / 1000, e.y + .00028, e.z - (c * d - n * side) / 1000); }, look: () => l.clone().sub(e) });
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
  $('sound').onclick = () => { Sound.enabled ? Sound.disable() : Sound.enable(); $('sound').setAttribute('aria-pressed', !!Sound.enabled);  };

  // ---- frame
  const v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), focus = new T.Vector3(), sph = new T.Spherical(), still = matchMedia('(prefers-reduced-motion: reduce)');
  function tag(o, x, y, hidden) { if (hidden !== o.off) { o.off = hidden; o.el.style.visibility = hidden ? 'hidden' : ''; } if (!hidden) o.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  const up1 = new T.Vector3(0, 1, 0); let last = 0, slow = 0, boardAt = -1, seenN = 0, lateN = 0;
  // Sharpness follows the machine: fewer pixels when frames run late, back up when there has been room for a while
  let calmN = 0, badAt = 9, badT = 0; const full = R.getPixelRatio(), least = Math.min(full, phone ? 1 : 1.25);
  const pace = dt => {
    if (dt > .25 || cutting || busy) return; seenN++; if (dt > .0205) lateN++; if (seenN < 45) return; const r = R.getPixelRatio(), late = lateN / seenN, now = performance.now(); seenN = lateN = 0;
    if (late > .4 && r > least) { badAt = r; badT = now; calmN = 0; R.setPixelRatio(Math.max(least, r - (late > .8 ? .5 : .25))); }
    else if (late < .06 && r < full && ++calmN > 6 && (r + .25 < badAt || now - badT > 45e3)) { calmN = 0; R.setPixelRatio(Math.min(full, r + .25)); } else if (late >= .06) calmN = 0;
  };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || .016); last = now; pace(dt);
    const ms = simMs(), c = S.clock(ms); sec = c.sec; if (c.date !== day) { loadDay(c.date); boardAt = -1; }
    const wpp = 2 * Math.tan(cam.fov * Math.PI / 360) / HH; // world size of a pixel at distance 1

    for (const t of dayTrips) {
      const p = S.locate(t, sec) || (page === 'train' && t.id === trainId && sec < t.st[0][2] ? { d: t.st[0][3], next: 0, stopped: true, wait: true } : null); if (!p) continue; let L = live.get(t.id);
      if (L && L.t === t && L.fix !== t.fix) { L.off = Math.abs(L.at.d - p.d) < 6000 ? L.at.d - p.d : 0; L.fix = t.fix; } // glide to a new GPS point instead of jumping
      if (L && L.off) { L.off *= Math.exp(-dt / 2.5); if (Math.abs(L.off) < .3) L.off = 0; p.d += L.off; }
      if (!L || L.t !== t) {
        if (L) drop(t.id, L);
        const el = document.createElement('button'); el.className = 'trn'; el.textContent = t.id; el.setAttribute('aria-label', `Follow train ${t.id} to ${endName(t)}`); el.onclick = () => goTrain(t.id); tags.append(el);
        const cars = Train.build(south(t)); cars.forEach(o => scene.add(o)); live.set(t.id, L = { t, cars, el, p: new T.Vector3(), rank: 0, dy: -26, speed: 0, fix: t.fix, off: 0 });
      }
      const path = paths[t.sh], n = L.cars.length, len = n * Train.PITCH, max = end(t.sh); at(path, p.d, L.p);
      L.speed = L.at ? Math.abs(p.d - L.at.d) / Math.max(1e-3, dt) : 0; L.at = p; L.seen = ms;
      // True size up close. In wide views a train would be under a pixel, so it is drawn larger.
      const want = view ? 1 : clamp((leg ? 84 : phone ? 60 : 44) * wpp * cam.position.distanceTo(L.p) * 1000 / len, 1, 26), k = L.k = cam.position.distanceTo(L.p) < 1.2 ? 1 : want, half = Math.min(len * k / 2, max / 2);
      const head = L.head = clamp(p.d + half, half * 2, max - 2), lift = k > 2;
      L.cars.forEach((m, i) => {
        const mid = head - (i + .5) * Train.PITCH * k; at(path, mid + 8.4 * k, a); at(path, mid - 8.4 * k, b);
        const dx = a.x - b.x, dz = a.z - b.z, l = Math.hypot(dx, dz) || 1, o = (k - 1) * 2.2 / 1000; let y = (a.y + b.y) / 2; if (lift) y = Math.max(y, wide(a.x, a.z) + .008);
        const fat = leg && k > 2 ? 3.2 : 1; m.scale.set(k * fat / 1000, k * fat / 1000, k / 1000); // a train is long and thin: from high up it is drawn wider
        m.position.set((a.x + b.x) / 2 - dz / l * o, y, (a.z + b.z) / 2 + dx / l * o); m.lookAt(m.position.x + dx, m.position.y + (lift ? 0 : a.y - b.y), m.position.z + dz);
        if (view && view.train === t.id) m.visible = i > 0; else m.visible = true;
      });
      const on = !!(sel && sel.kind === 'train' && sel.id === t.id); if (on !== L.on) { L.on = on; L.el.setAttribute('aria-pressed', on); }
    }
    for (const [id, L] of live) if (L.seen !== ms) drop(id, L);

    if (spin) { const q = still.matches || Math.abs(spin) < .002 ? spin : spin * Math.min(1, dt * 7); spin -= q; if (view) view.yaw += q; }
    if (slide) { slide.k = still.matches ? 1 : Math.min(1, slide.k + dt / .9); const q = slide.k * slide.k * (3 - 2 * slide.k); cam.position.lerpVectors(slide.p0, slide.p1, q); ctl.target.lerpVectors(slide.t0, slide.t1, q); if (slide.k === 1) slide = null; }
    if (view) {
      const e = view.eye(v); if (!e) out(); else {
        view.t = Math.min(1, view.t + dt / .7); const s = still.matches ? 1 : view.t * view.t * (3 - 2 * view.t); cam.position.copy(view.from).lerp(v, s);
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
          if ((goal.n -= dt * 60) <= 0) { const f = goal.then; goal = null; if (f) f(); }
        } else if (sel && sel.kind === 'train') { // stay with the train and turn as the track turns, keeping any angle or zoom the person chose
          focus.copy(tgt).sub(ctl.target); cam.position.add(focus); ctl.target.add(focus); const L = live.get(sel.id), y = heading(L), was = L.turn ?? y, d = Math.atan2(Math.sin(y - was), Math.cos(y - was)) * (still.matches ? 1 : Math.min(1, dt * 1.5)); L.turn = was + d;
          v.copy(cam.position).sub(ctl.target).applyAxisAngle(up1, d); cam.position.copy(ctl.target).add(v); }
      }
      ctl.update(); const floor = height(cam.position.x, cam.position.z) + .003; if (cam.position.y < floor) cam.position.y = floor;
    }
    const dist = view ? .05 : cam.position.distanceTo(ctl.target); cam.near = view ? .0003 : Math.max(.0008, Math.min(dist * .04, (cam.position.y - 1.3) * .5)); cam.far = Math.max(90, dist * 6); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (view && view.station) { const n = nextTrain(view.station, me.dir), y = People.you, q = n && y && n.p.distanceTo(cam.position) < 1.5 ? Math.atan2(n.p.x * 1000 - y.pos[0], n.p.z * 1000 - y.pos[1]) : view.gaze; People.update(dt, q ?? view.yaw); }
    if (dist < 3) Crossings.update({ camera: cam, dt, rate: isNow ? 1 : Math.max(1, speed), trains: [...live.values()].filter(L => !L.at.wait).map(L => ({ id: L.t.id, shape: L.t.sh, d: L.at.d, half: L.cars.length * Train.PITCH / 2, speed: L.speed, stopped: L.at.stopped })) });
    Atmosphere.update({ ms, camera: cam, target: ctl.target, distance: dist }); const night = Atmosphere.night || 0; nightU.value = night * clamp((cam.position.y - 2) / 12, 0, 1);
    if (now - slow > 400) { slow = now; stream(); nearStations(); v.copy(cam.position).multiplyScalar(1000); for (const t of tiles.values()) { t.land && t.land.userData.detail(v); t.track && t.track.userData.detail(v); } Land.sharpen(v, phone ? 4 : 8, aniso); Land.setNight(night); Trackside.setNight(night); Stations.setNight(night); for (const m of Train.glow) m.emissiveIntensity = night * .9; const q = Math.floor(sec / 10); if (q !== boardAt) { boardAt = q; for (const [id, o] of built) o && boards(id); } }
    if (Sound.enabled) Sound.update({ night, bell: Crossings.nearest, atPlatform: !!(view && view.station), trains: [...live.values()].map(L => ({ id: L.t.id, distance: L.p.distanceTo(cam.position) * 1000, speed: Math.min(45, L.speed), stopped: L.at.stopped })).filter(t => t.distance < 3000) });

    const near = dist < 2.2; lines.forEach(l => l.visible = !near); lineU.w.value = 1.4 * wpp * dist;
    for (const s of Object.values(stations)) { s.mesh.visible = !near; s.mesh.scale.setScalar(Math.max(.01, 4 * wpp * cam.position.distanceTo(s.p))); }

    // labels: most important first, drop any that would overlap
    const used = [], pr = $('panel').getBoundingClientRect(); used.push([pr.left, pr.top, pr.right, pr.bottom]);
    const list = [...live.values(), ...all].sort((p, q) => (q.on ? 1 : 0) - (p.on ? 1 : 0) || p.rank - q.rank);
    for (const o of list) {
      const dd = o.p.distanceTo(cam.position); v.copy(o.p); if (o.cars && o.k === 1) v.y += .007; v.project(cam); o.w = o.w || o.el.offsetWidth; o.h = o.h || o.el.offsetHeight;
      const x = (v.x + 1) / 2 * W - o.w / 2, y = (1 - v.y) / 2 * HH - o.h / 2 + o.dy, r = [x, y, x + o.w, y + o.h];
      const hide = (view && (!o.cars || dd < .25 || dd > 4)) || (near && !view && o.rank === 90) || v.z > 1 || x < 2 || y < 2 || r[2] > W - 2 || r[3] > HH || used.some(u => r[0] < u[2] + 2 && r[2] > u[0] - 2 && r[1] < u[3] && r[3] > u[1]);
      if (!hide) used.push(r); tag(o, x, y, hide);
    }
{ const w = isNow ? hm(sec) : new Date(day + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) + ', ' + hm(sec); if ($('when').textContent !== w) $('when').textContent = w; } draw(); aim(); R.render(scene, cam);
  }
  function drop(id, L) { L.cars.forEach(c => scene.remove(c)); L.el.remove(); live.delete(id); if (view && view.train === id) out(); }

  if (saved && saved.ms) { speed = saved.speed; $('speed').value = String(speed); setTime(saved.ms, false); }
  window.claude?.hot?.snapshot?.(() => isNow ? {} : { ms: simMs(), speed });
  size(); requestAnimationFrame(frame); requestAnimationFrame(() => { size(); $('load').remove(); setTimeout(() => { if (page === 'pick') warm(old ? old.station : 'palo_alto').catch(e => console.warn('warm', e.message)); }, 500); });
  new ResizeObserver(() => lens()).observe($('panel'));
  window.caltrain = { SIZE, project: (sh, x, z) => project(paths[sh], x, z, 25), pull, get feed() { return feed; }, dayTrips: () => dayTrips, live, setTime, goStation, goTrain, follow, go, out, cam, ctl, S, R, tiles, built, get view() { return view; }, scene };
}
const boot = d => start(d).catch(e => { console.error(e); $('msg').textContent = 'The map could not load. Reload the page to try again.'; $('prog').remove(); });
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
