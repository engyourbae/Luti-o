// Luti'o — layanan jaringan: AI (Gemini), lirik (LRCLIB), cuaca & hujan (Open-Meteo), libur nasional (Nager.Date), kurs (open.er-api).
const { net } = require("electron");
const fs = require("fs"), path = require("path");
const J = async (u, o) => { const r = await net.fetch(u, { headers: { "user-agent": "Lutio/1.1 (https://github.com/engyourbae/Luti-o)" }, signal: AbortSignal.timeout(9000), ...o }); if (!r.ok) throw new Error(r.status); return r.json(); };

/* Gemini: model lama sering dimatikan Google (gemini-2.0-flash mati 1 Juni 2026). Urutan coba: model yang terakhir berhasil, model di Pengaturan, lalu cadangan.
   gemini-4-hydrogen = satu-satunya model Gemini 4 dengan kunci gratis (Neon/Carbon/Argon berbayar). Status 404 (model dimatikan), 403 dan 429 (model berbayar/kuota model itu habis) lanjut ke model berikutnya; galat lain (mis. kunci salah) langsung dilaporkan dengan bahasa jelas. */
const GEM_FALLBACK = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite", "gemini-3.6-flash"];
let gemOk = "";
const gemMsg = (st, b) => {
  const m = (b && b.error && b.error.message) || "";
  if (st === 400 && /API key/i.test(m)) return "kunci Gemini tidak valid, salin ulang dari aistudio.google.com";
  if (st === 401 || st === 403) return "kunci Gemini ditolak (" + st + "); pastikan kunci benar dan belum dicabut";
  if (st === 429) return "kuota gratis Gemini habis atau terlalu cepat (429); coba lagi nanti";
  if (st >= 500) return "server Gemini sedang sibuk (" + st + "); coba lagi";
  return st + (m ? " " + m.slice(0, 140) : "");
};
exports.gemini = async (S, prompt) => {
  if (!S.geminiKey) return "NOKEY";
  const key = String(S.geminiKey).trim();
  const body = JSON.stringify({ contents: Array.isArray(prompt) ? prompt.map(m => ({ role: m.r === "model" ? "model" : "user", parts: [{ text: m.t }] })) : [{ parts: [{ text: prompt }] }] });
  const list = [...new Set([gemOk, String(S.model || "").trim(), ...GEM_FALLBACK])].filter(m => m && !/^gemini-2\.0-/.test(m));
  let last = "model tidak ditemukan", bad = "";
  for (const m of list) {
    try {
      const r = await net.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body, signal: AbortSignal.timeout(25000) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) {
        const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
        if (t) { gemOk = m; return t; }
        return j.promptFeedback?.blockReason ? "ERR permintaan diblokir Gemini (" + j.promptFeedback.blockReason + ")" : "…";
      }
      last = gemMsg(r.status, j);
      if (r.status !== 404 && !bad) bad = last;
      if (![404, 403, 429].includes(r.status)) return "ERR " + last;
    } catch (e) { return "ERR " + (e && e.name === "TimeoutError" ? "waktu habis; periksa koneksi internet" : (e && e.message) || "tidak bisa terhubung"); }
  }
  return "ERR " + (bad || last + " (semua model yang dicoba sudah tidak tersedia; perbarui Luti'o)");
};
/* ---------- lirik: LRCLIB, beberapa kandidat, cache disk, bisa pindah ke kandidat berikutnya (tandai lirik salah) ---------- */
let cacheFile = "", cache = {};
exports.setDir = dir => { cacheFile = path.join(dir, "lyrics-cache.json"); try { cache = JSON.parse(fs.readFileSync(cacheFile, "utf8")); } catch { cache = {}; } };
const saveCache = () => { try { const k = Object.keys(cache); if (k.length > 250) k.slice(0, 50).forEach(x => delete cache[x]); if (cacheFile) fs.writeFileSync(cacheFile, JSON.stringify(cache)); } catch {} };
const norm = t => String(t || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const cleanTitle = t => String(t || "").replace(/\s*[\(\[][^\)\]]*(remaster|version|live|feat|ft\.|with|mono|stereo|edit|mix|deluxe|bonus|from|soundtrack)[^\)\]]*[\)\]]/gi, "").replace(/\s+[-–—]\s+(.*(remaster|version|live|mono|stereo|edit|mix|deluxe|bonus|from).*)$/i, "").replace(/\s+/g, " ").trim();
const firstArtist = a => String(a || "").split(/\s*(?:,|&|;| feat\.? | ft\.? | x )\s*/i)[0].trim();
async function candidates(title, artist, dur) {
  const t1 = cleanTitle(title), a1 = firstArtist(artist), out = new Map(), add = l => (l || []).forEach(x => { if (x && (x.syncedLyrics || x.plainLyrics) && !out.has(x.id)) out.set(x.id, x); });
  const tries = [
    async () => { const q = `track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}${dur ? "&duration=" + Math.round(dur) : ""}`; add([await J(`https://lrclib.net/api/get?${q}`)]); },
    async () => { add(await J(`https://lrclib.net/api/search?track_name=${encodeURIComponent(t1)}&artist_name=${encodeURIComponent(a1)}`)); },
    async () => { add(await J(`https://lrclib.net/api/search?q=${encodeURIComponent(t1 + " " + a1)}`)); },
    async () => { add(await J(`https://lrclib.net/api/search?q=${encodeURIComponent(t1)}`)); }
  ];
  for (const f of tries) { try { await f(); } catch {} if ([...out.values()].filter(x => x.syncedLyrics).length >= 3) break; }
  const na = norm(a1), nt = norm(t1);
  const score = x => { let sc = 0; if (x.syncedLyrics) sc += 100; if (dur && x.duration) sc -= Math.min(60, Math.abs(x.duration - dur) * 4); if (norm(x.artistName).includes(na) || na.includes(norm(x.artistName))) sc += 25; if (norm(x.trackName) === nt) sc += 15; return sc; };
  return [...out.values()].sort((a, b) => score(b) - score(a)).slice(0, 8);
}
exports.lyrics = async ({ title, artist, dur, skip = 0 }) => {
  const key = norm(title) + "|" + norm(firstArtist(artist)) + "|" + Math.round((dur || 0) / 3);
  let list = cache[key];
  if (!list) { list = (await candidates(title, artist, dur)).map(x => ({ s: x.syncedLyrics || "", p: x.plainLyrics || "", d: x.duration || 0 })); if (list.length) { cache[key] = list; saveCache(); } }
  if (!list || !list.length) return { lrc: "", plain: "", n: 0, i: 0 };
  const i = ((skip % list.length) + list.length) % list.length, c = list[i];
  return { lrc: c.s, plain: c.p, n: list.length, i };
};
const WX = c => c === 0 ? "Cerah" : c <= 3 ? "Berawan" : c <= 48 ? "Berkabut" : c <= 57 ? "Gerimis" : c <= 67 ? "Hujan" : c <= 77 ? "Salju" : c <= 82 ? "Hujan lebat" : "Badai petir";
exports.weather = async (lat, lng) => {
  try {
    const j = await J(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&minutely_15=precipitation&forecast_minutely_15=8&daily=temperature_2m_max,temperature_2m_min&timezone=auto`);
    const p = j.minutely_15?.precipitation || [], i = p.findIndex(x => x > 0.1);
    return { temp: Math.round(j.current.temperature_2m), text: WX(j.current.weather_code), hi: Math.round(j.daily.temperature_2m_max[0]), lo: Math.round(j.daily.temperature_2m_min[0]), rainIn: i >= 0 ? i * 15 : -1 };
  } catch { return null; }
};
exports.holidays = async year => { try { return (await J(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`)).map(h => ({ d: h.date, n: h.localName })); } catch { return []; } };
exports.convert = async (amt, from, to) => { try { const j = await J(`https://open.er-api.com/v6/latest/${from.toUpperCase()}`); const r = j.rates?.[to.toUpperCase()]; return r ? amt * r : null; } catch { return null; } };
