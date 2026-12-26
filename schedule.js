// Timetable logic, no drawing. Times are seconds after midnight in California; a service day runs 3 am to 3 am.
(function (root) {
  const DWELL = 40;
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function clock(ms) {
    const p = {}; for (const x of fmt.formatToParts(ms)) p[x.type] = +x.value;
    let sec = p.hour * 3600 + p.minute * 60 + p.second + (ms % 1000) / 1000, day = Date.UTC(p.year, p.month - 1, p.day);
    if (sec < 10800) { sec += 86400; day -= 864e5; }
    return { sec, date: new Date(day).toISOString().slice(0, 10) };
  }
  // Epoch ms for a service date and second of day (two passes settle daylight saving)
  function toMs(date, sec) {
    const want = Date.parse(date + 'T00:00:00Z') + sec * 1000; let ms = want + 8 * 36e5;
    for (let i = 0; i < 2; i++) { const c = clock(ms); ms += want - (Date.parse(c.date + 'T00:00:00Z') + c.sec * 1000); }
    return Math.round(ms);
  }
  function services(net, date) {
    const d = date.replace(/-/g, ''), wd = new Date(date + 'T00:00:00Z').getUTCDay(), on = new Set(); let holiday = '';
    for (const c of net.cal) if (c.days[wd] && d >= c.a && d <= c.b) on.add(c.id);
    for (const [id, day, type, name] of net.ex) if (day === d) { holiday = name; type === 1 ? on.add(id) : on.delete(id); }
    return { on, holiday };
  }
  // Distance share covered at time share u, with a gentle start and stop
  function ease(u, a) { const v = 1 / (1 - a); return u < a ? v * u * u / (2 * a) : u > 1 - a ? 1 - v * (1 - u) ** 2 / (2 * a) : v * (u - a / 2); }
  // Fit a trip to what is known right now. rt: { fix: { sec, d, held } | null, stops: { station: [arrive, depart] } }, seconds of the day.
  // The later of two estimates wins: the published prediction, or how far behind the timetable the train's own position is.
  function adjust(trip, rt) {
    const base = trip.base || trip.st, n = base.length, st = base.map(s => s.slice()), f = rt.fix, known = base.map(s => f && s[3] < f.d - 60 ? null : rt.stops[s[0]]), first = known.findIndex(Boolean);
    let ahead = f ? base.findIndex(s => s[3] > f.d + 60) : -1, gps = null, late = 0; if (f && ahead < 0) ahead = n - 1;
    if (f && ahead > 0) { const a = base[ahead - 1], b = base[ahead], u = (f.d - a[3]) / (b[3] - a[3]); gps = f.sec - (a[2] + (b[1] - a[2]) * Math.max(0, Math.min(1, u))); if (f.d - a[3] < 60) gps = Math.max(0, gps); }
    if (first >= 0) for (let i = first; i < n; i++) { const k = known[i]; if (k) { st[i][1] = k[0] || k[1]; st[i][2] = Math.max(st[i][1], k[1] || k[0]); late = st[i][1] - base[i][1]; } else { st[i][1] += late; st[i][2] += late; } }
    let next = first >= 0 ? first : ahead, by = 'times'; if (next < 0) next = n - 1; if (ahead > 0 && ahead > next) next = ahead;
    late = first >= 0 ? st[next][1] - base[next][1] : 0;
    if (gps !== null && (first < 0 || gps > late + 90)) { const add = gps - late; for (let i = next; i < n; i++) { st[i][1] += add; st[i][2] += add; } late = gps; by = 'gps'; }
    for (let i = next; i < n; i++) { st[i][1] = Math.max(st[i][1], base[i][1]); st[i][2] = Math.max(st[i][2], base[i][2]); } // trains do not leave ahead of the timetable, though the feed often says so
    late = Math.max(late, 0);
    const now = f ? f.sec : Infinity; for (let i = next - 1; i >= 0; i--) { const cap = Math.min(now - 1, st[i + 1][1] - 20); st[i][2] = Math.min(st[i][2] + late, cap); st[i][1] = Math.min(st[i][1] + late, st[i][2]); }
    for (let i = 1; i < n; i++) { st[i][1] = Math.max(st[i][1], st[i - 1][2] + 20); st[i][2] = Math.max(st[i][2], st[i][1]); }
    return { st, late, by, fix: f && next > 0 ? { sec: f.sec, d: Math.min(Math.max(f.d, base[next - 1][3]), base[next][3]), next, held: !!f.held } : null };
  }
  function locate(trip, sec) {
    const f = trip.fix; if (f && sec >= f.sec && sec <= trip.st[f.next][2]) { // on from the last GPS point to the next predicted stop
      if (f.held) return { d: f.d, next: f.next, stopped: true, held: true }; const b = trip.st[f.next], t1 = Math.max(f.sec + 1, b[1]), u = Math.min(1, (sec - f.sec) / (t1 - f.sec)); return { d: f.d + (b[3] - f.d) * u, next: f.next, stopped: u >= 1 || b[3] - f.d < 40 }; }
    const s = trip.st; if (sec < s[0][2] || sec > s[s.length - 1][1]) return null;
    for (let i = 0; i < s.length - 1; i++) {
      const t0 = s[i][2], next = s[i + 1]; if (sec > next[2]) continue;
      const span = next[1] - t0, t1 = next[1] - Math.min(DWELL, span / 3), run = Math.max(1, t1 - t0);
      if (sec >= t1) return { d: next[3], next: i + 1, stopped: true };
      return { d: s[i][3] + (next[3] - s[i][3]) * ease((sec - t0) / run, Math.min(.3, 45 / run)), next: i + 1, stopped: false };
    }
    return null;
  }
  root.Schedule = { clock, toMs, services, locate, adjust };
})(typeof window === 'undefined' ? globalThis : window);
