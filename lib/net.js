// Luti'o — layanan jaringan: AI (Gemini), lirik (LRCLIB), cuaca & hujan (Open-Meteo), libur nasional (Nager.Date), kurs (open.er-api).
const { net } = require("electron");
const J = async (u, o) => { const r = await net.fetch(u, { headers: { "user-agent": "Lutio/1.0" }, ...o }); if (!r.ok) throw new Error(r.status); return r.json(); };

exports.gemini = async (S, prompt) => {
  if (!S.geminiKey) return "NOKEY";
  try {
    const j = await J(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(S.model)}:generateContent?key=${encodeURIComponent(S.geminiKey)}`,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
    return j.candidates?.[0]?.content?.parts?.map(p => p.text).join("") || j.error?.message || "…";
  } catch (e) { return "ERR " + e.message; }
};
exports.lyrics = async ({ title, artist, dur }) => {
  try { const j = await J(`https://lrclib.net/api/get?track_name=${encodeURIComponent(title)}&artist_name=${encodeURIComponent(artist)}${dur ? "&duration=" + Math.round(dur) : ""}`); return j.syncedLyrics || ""; }
  catch { try { const a = await J(`https://lrclib.net/api/search?q=${encodeURIComponent(title + " " + artist)}`); return (a.find(x => x.syncedLyrics) || {}).syncedLyrics || ""; } catch { return ""; } }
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
