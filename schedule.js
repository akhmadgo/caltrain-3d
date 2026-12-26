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
  function locate(trip, sec) {
    const s = trip.st; if (sec < s[0][2] || sec > s[s.length - 1][1]) return null;
    for (let i = 0; i < s.length - 1; i++) {
      const t0 = s[i][2], next = s[i + 1]; if (sec > next[2]) continue;
      const span = next[1] - t0, t1 = next[1] - Math.min(DWELL, span / 3), run = Math.max(1, t1 - t0);
      if (sec >= t1) return { d: next[3], next: i + 1, stopped: true };
      return { d: s[i][3] + (next[3] - s[i][3]) * ease((sec - t0) / run, Math.min(.3, 45 / run)), next: i + 1, stopped: false };
    }
    return null;
  }
  root.Schedule = { clock, toMs, services, locate };
})(typeof window === 'undefined' ? globalThis : window);
