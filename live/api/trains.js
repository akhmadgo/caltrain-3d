// Live Caltrain positions and predicted times for the map, from 511.org.
// The key is read from the TOKEN_511 setting on the host. It is never sent to the browser, logged or put in an error.
// 511 allows 60 requests an hour: positions every 80 seconds (45) and predictions every 5 minutes (12), shared by everyone.
const CARS = 80e3, TIMES = 300e3;
let last = null, tried = 0, timed = 0, times = [], busy = null;
const spot = {}; // where each train was when it last moved, to tell how long it has been standing

async function feed(name, key) {
  const r = await fetch(`https://api.511.org/transit/${name}?agency=CT&format=json&api_key=${key}`, { signal: AbortSignal.timeout(9000) });
  if (!r.ok) throw Error(`511 answered ${r.status}`);
  return JSON.parse((await r.text()).replace(/^\uFEFF/, '')).Entities || [];
}

async function load(key) {
  const both = Date.now() - timed > TIMES, [cars, next] = await Promise.allSettled([feed('vehiclepositions', key), both ? feed('tripupdates', key) : times]);
  if (next.value) { if (both) timed = Date.now(); times = next.value; }
  if (cars.status === 'rejected' && (!both || next.status === 'rejected')) throw Error('511 did not answer');
  const trains = {}, train = id => trains[id] || (trains[id] = {});
  for (const e of cars.value || []) {
    const v = e.Vehicle, p = v && v.Position, id = v && v.Trip && v.Trip.TripId; if (!id || !p || !p.Latitude || !p.Longitude) continue;
    const at = v.Timestamp, q = spot[id], moved = !q || at - q.at > 1800 || Math.hypot((p.Latitude - q.la) * 111000, (p.Longitude - q.lo) * 88000) > 80;
    if (moved) spot[id] = { la: p.Latitude, lo: p.Longitude, since: at, at }; else q.at = at;
    Object.assign(train(id), { la: p.Latitude, lo: p.Longitude, at, since: spot[id].since });
  }
  for (const e of times) {
    const u = e.TripUpdate, id = u && u.Trip && u.Trip.TripId; if (!id) continue;
    train(id).stops = (u.StopTimeUpdates || []).map(s => [s.StopId, s.Arrival && s.Arrival.Time || 0, s.Departure && s.Departure.Time || 0]);
  }
  return { time: Math.round(Date.now() / 1000), trains };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const key = process.env.TOKEN_511;
  if (!key) return res.status(503).json({ error: 'The 511 token is not set on the server' });
  if (Date.now() - tried > CARS) {
    tried = Date.now();
    busy = load(key.trim()).then(d => { last = d; }).catch(e => console.warn(e.name === 'TimeoutError' ? '511 timed out' : 'Live feed failed')).finally(() => { busy = null; });
  }
  if (busy) await busy;
  if (!last) { res.setHeader('Cache-Control', 'public, s-maxage=20'); return res.status(503).json({ error: 'Live trains are not available right now' }); }
  res.setHeader('Cache-Control', 'public, max-age=15, s-maxage=40, stale-while-revalidate=40');
  res.status(200).json(last);
}
