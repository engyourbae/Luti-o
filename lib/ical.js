// Luti'o — agenda dari tautan iCal (Google Calendar: Setelan kalender > "Alamat rahasia dalam format iCal"). Mendukung RRULE dasar.
const { net } = require("electron");
const unfold = t => t.replace(/\r?\n[ \t]/g, "");
const pd = (v, p) => { // -> ms, allDay
  if (/VALUE=DATE(?!-)/.test(p) || /^\d{8}$/.test(v)) return { t: new Date(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)).getTime(), all: true };
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)/.exec(v); if (!m) return null;
  return { t: m[7] ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(), all: false };
};
const DAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
function expand(ev, from, to) {
  const out = [], dur = ev.end - ev.start;
  if (!ev.rrule) { if (ev.end >= from && ev.start <= to) out.push(ev.start); return out; }
  const r = Object.fromEntries(ev.rrule.split(";").map(x => x.split("="))), iv = +r.INTERVAL || 1, until = r.UNTIL ? pd(r.UNTIL, "").t : Infinity, cnt = +r.COUNT || Infinity, by = r.BYDAY ? r.BYDAY.split(",").map(x => DAYS.indexOf(x.slice(-2))) : null;
  const ex = new Set(ev.ex), d0 = new Date(ev.start); let n = 0;
  for (let i = 0; i < 4000 && n < cnt; i++) {
    const cands = [];
    if (r.FREQ === "DAILY") cands.push(new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i * iv, d0.getHours(), d0.getMinutes()));
    else if (r.FREQ === "WEEKLY") { const base = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i * 7 * iv - d0.getDay(), d0.getHours(), d0.getMinutes()); (by || [d0.getDay()]).forEach(w => cands.push(new Date(base.getFullYear(), base.getMonth(), base.getDate() + w, d0.getHours(), d0.getMinutes()))); }
    else if (r.FREQ === "MONTHLY") cands.push(new Date(d0.getFullYear(), d0.getMonth() + i * iv, d0.getDate(), d0.getHours(), d0.getMinutes()));
    else if (r.FREQ === "YEARLY") cands.push(new Date(d0.getFullYear() + i * iv, d0.getMonth(), d0.getDate(), d0.getHours(), d0.getMinutes()));
    else break;
    for (const c of cands.sort((a, b) => a - b)) { const t = c.getTime(); if (t < ev.start) continue; if (t > until || n >= cnt) return out; n++; if (ex.has(t)) continue; if (t + dur >= from && t <= to) out.push(t); }
    if (cands.length && Math.min(...cands) > to) break;
  }
  return out;
}
exports.upcoming = async (url, days = 7) => {
  const r = await net.fetch(url.replace(/^webcal:/, "https:"), { headers: { "user-agent": "Lutio/1.0" } }); if (!r.ok) throw new Error(r.status);
  const txt = unfold(await r.text()), from = Date.now() - 36e5, to = from + days * 864e5, res = [];
  for (const blk of txt.split("BEGIN:VEVENT").slice(1)) {
    const body = blk.split("END:VEVENT")[0], get = k => { const m = new RegExp("^" + k + "([^:\\n]*):(.*)$", "m").exec(body); return m ? { p: m[1], v: m[2].replace(/\r$/, "") } : null; };
    const s = get("DTSTART"), e = get("DTEND"), sm = get("SUMMARY"); if (!s || !sm || /STATUS:CANCELLED/.test(body)) continue;
    const a = pd(s.v, s.p), b = e ? pd(e.v, e.p) : a; if (!a) continue;
    const ex = [...body.matchAll(/^EXDATE([^:\n]*):(.*)$/gm)].flatMap(m => m[2].replace(/\r/, "").split(",").map(v => (pd(v, m[1]) || {}).t)).filter(Boolean);
    const rr = get("RRULE"), title = sm.v.replace(/\\,/g, ",").replace(/\\n/g, " ").replace(/\;/g, ";");
    for (const t of expand({ start: a.t, end: (b || a).t, rrule: rr && rr.v, ex }, from, to)) res.push({ title, start: t, end: t + ((b || a).t - a.t), all: a.all });
  }
  return res.sort((x, y) => x.start - y.start).slice(0, 40);
};
