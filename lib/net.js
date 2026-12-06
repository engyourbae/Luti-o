// Luti'o — layanan jaringan: AI (Gemini, Groq, Cerebras, Mistral, OpenRouter), lirik (LRCLIB), cuaca & hujan (Open-Meteo), libur nasional (Nager.Date), kurs (open.er-api).
const { net } = require("electron");
const fs = require("fs"), path = require("path");
const J = async (u, o) => { const r = await net.fetch(u, { headers: { "user-agent": "Lutio/1.1 (https://github.com/engyourbae/Luti-o)" }, signal: AbortSignal.timeout(9000), ...o }); if (!r.ok) throw new Error(r.status); return r.json(); };

/* ---------- AI (v1.5.1): Gemini + penyedia gratis lain (Groq, Cerebras, Mistral, OpenRouter) ----------
   Penyebab Tanya lambat/gagal di v1.5.0: model Gemini baru "berpikir" dulu (tingkat sedang) sebelum menjawab, dan urutan cadangan mencoba model satu per satu dengan batas 25 dtk.
   Perbaikan: tingkat berpikir diturunkan (thinkingLevel), model cepat dicoba lebih dulu, batas waktu per percobaan pendek, dan jika satu penyedia gagal langsung pindah ke penyedia lain yang kuncinya diisi.
   ID model gratis sering berubah, jadi untuk penyedia OpenAI-compatible daftar model diambil langsung dari /models (disimpan 6 jam). */
const GEM_FAST = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.6-flash"];
const GEM_SMART = ["gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const OAI = {
  groq: { name: "Groq", base: "https://api.groq.com/openai/v1", key: "groqKey", model: "groqModel", tmo: 12000, pref: [/gpt-oss-120b/, /llama-3\.3-70b/, /llama-4/, /gpt-oss-20b/, /qwen/, /llama-3\.1-8b/], bad: /whisper|guard|tts|orpheus|embed|moderation|playai|compound|safeguard/i, fb: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"] },
  cerebras: { name: "Cerebras", base: "https://api.cerebras.ai/v1", key: "cerebrasKey", model: "cerebrasModel", tmo: 12000, pref: [/gpt-oss/, /llama-?3\.3-70b/, /qwen-3/, /llama-?3\.1-8b/], bad: /embed|guard|moderation/i, fb: ["llama-3.3-70b", "llama3.1-8b"] },
  mistral: { name: "Mistral", base: "https://api.mistral.ai/v1", key: "mistralKey", model: "mistralModel", tmo: 20000, pref: [/^mistral-small-latest$/, /mistral-small/, /open-mistral-nemo/, /ministral/, /mistral-medium/], bad: /embed|moderation|ocr|voxtral|codestral|pixtral|devstral/i, fb: ["mistral-small-latest", "open-mistral-nemo"] },
  openrouter: { name: "OpenRouter", base: "https://openrouter.ai/api/v1", key: "openrouterKey", model: "openrouterModel", tmo: 25000, free: true, pref: [/gpt-oss/, /llama-3\.3-70b/, /gemma/, /qwen/, /deepseek/, /mistral/], bad: /embed|moderation|vision|image|audio|lyria|guard/i, fb: [] }
};
const NAMES = { gemini: "Gemini", ...Object.fromEntries(Object.entries(OAI).map(([k, v]) => [k, v.name])) };
let gemOk = "", last = null; const okModel = {}, modelCache = {};
const httpErr = (st, body) => Object.assign(new Error("http " + st), { st, body });
const kindOf = e => e && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : !e || !e.st ? "net" : e.st === 401 || e.st === 403 ? "auth" : e.st === 404 ? "nomodel" : e.st === 429 ? "quota" : e.st === 400 ? "bad" : e.st >= 500 ? "busy" : "net";
const KMSG = { auth: "kunci ditolak atau tidak valid", quota: "kuota gratis habis atau terlalu cepat", timeout: "waktu habis", busy: "server sedang sibuk", nomodel: "model tidak tersedia", bad: "permintaan ditolak", net: "tidak bisa terhubung" };
const msgs = p => (Array.isArray(p) ? p : [{ r: "user", t: String(p) }]).map(m => ({ role: m.r === "model" ? "assistant" : "user", content: m.t }));
const think = (m, fast) => !fast ? null : /flash-lite|3\.6-flash|3-flash/.test(m) ? "minimal" : "low";

async function gemTry(S, key, model, prompt, fast, sys) {
  const lvl = think(model, fast), mk = tc => JSON.stringify({ contents: Array.isArray(prompt) ? prompt.map(m => ({ role: m.r === "model" ? "model" : "user", parts: [{ text: m.t }] })) : [{ parts: [{ text: prompt }] }], ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}), ...(tc ? { generationConfig: { thinkingConfig: { thinkingLevel: tc } } } : {}) });
  const go = async tc => { const r = await net.fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body: mk(tc), signal: AbortSignal.timeout(fast ? 15000 : 30000) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw httpErr(r.status, j); return j; };
  let j; try { j = await go(lvl); } catch (e) { if (lvl && e.st === 400 && !/API key/i.test((e.body && e.body.error && e.body.error.message) || "")) j = await go(null); else throw e; }
  const t = (j.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("").trim();
  if (t) return t;
  if (j.promptFeedback?.blockReason) return "ERR permintaan diblokir Gemini (" + j.promptFeedback.blockReason + ")";
  throw Object.assign(new Error("kosong"), { st: 503 });
}
async function gemini(S, prompt, until, sys) {
  const key = String(S.geminiKey).trim(), fast = S.geminiMode !== "smart", mine = String(S.model || "").trim();
  const base = fast ? GEM_FAST : GEM_SMART, user = mine && mine !== "gemini-4-hydrogen" ? mine : "";
  const list = [...new Set([gemOk, user, ...base])].filter(m => m && !/^gemini-2\.0-/.test(m)).slice(0, 5);
  let kind = "net";
  for (const m of list) {
    if (Date.now() > until) break;
    try { const t = await gemTry(S, key, m, prompt, fast, sys); gemOk = m; return { ok: true, text: t, model: m }; }
    catch (e) { kind = kindOf(e); if (kind === "auth" || (kind === "bad" && /API key/i.test((e.body && e.body.error && e.body.error.message) || ""))) return { ok: false, kind: "auth" }; }
  }
  return { ok: false, kind };
}
async function listModels(id, key) {
  const c = modelCache[id]; if (c && Date.now() - c.t < 6 * 3600e3) return c.list;
  const P = OAI[id], r = await net.fetch(P.base + "/models", { headers: { authorization: "Bearer " + key }, signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw httpErr(r.status);
  const j = await r.json().catch(() => ({})); let ids = (j.data || j.models || []).map(m => (typeof m === "string" ? m : m.id || m.name)).filter(Boolean);
  if (P.free) ids = ids.filter(i => /:free$/.test(i));
  ids = ids.filter(i => !P.bad.test(i));
  const rank = i => { const k = P.pref.findIndex(rx => rx.test(i)); return k < 0 ? 99 : k; };
  ids = ids.map((i, n) => [i, n]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(x => x[0]);
  if (ids.length) modelCache[id] = { t: Date.now(), list: ids }; return ids;
}
async function oaiTry(id, key, model, prompt, sys) {
  const P = OAI[id], r = await net.fetch(P.base + "/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + key, ...(id === "openrouter" ? { "x-title": "Luti'o" } : {}) }, body: JSON.stringify({ model, messages: sys ? [{ role: "system", content: sys }, ...msgs(prompt)] : msgs(prompt) }), signal: AbortSignal.timeout(P.tmo) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw httpErr(r.status, j);
  const t = String(j.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  if (t) return t; throw Object.assign(new Error("kosong"), { st: 503 });
}
async function oai(id, S, prompt, until, sys) {
  const P = OAI[id], key = String(S[P.key]).trim(); let found = [], kind = "net";
  try { found = await listModels(id, key); } catch (e) { kind = kindOf(e); if (kind === "auth") return { ok: false, kind }; }
  const list = [...new Set([okModel[id], String(S[P.model] || "").trim(), ...found.slice(0, id === "openrouter" ? 4 : 2), ...(found.length ? [] : P.fb)])].filter(Boolean).slice(0, id === "openrouter" ? 4 : 3);
  for (const m of list) {
    if (Date.now() > until) break;
    try { const t = await oaiTry(id, key, m, prompt, sys); okModel[id] = m; return { ok: true, text: t, model: m }; }
    catch (e) { kind = kindOf(e); if (kind === "auth" || kind === "timeout") return { ok: false, kind }; }
  }
  return { ok: false, kind };
}
const have = (S, id) => !!String(id === "gemini" ? S.geminiKey || "" : S[OAI[id].key] || "").trim();
const order = S => { const all = ["groq", "cerebras", "gemini", "mistral", "openrouter"].filter(id => have(S, id)); const p = S.aiPrimary; return p && p !== "auto" && all.includes(p) ? [p, ...all.filter(x => x !== p)] : all; };
const run = (id, S, prompt, until, sys) => id === "gemini" ? gemini(S, prompt, until, sys) : oai(id, S, prompt, until, sys);
exports.ai = async (S, prompt, sys) => {
  const ids = order(S); if (!ids.length) return "NOKEY";
  const until = Date.now() + 45000, fails = [];
  for (const id of ids) {
    let r; try { r = await run(id, S, prompt, until, sys); } catch (e) { r = { ok: false, kind: kindOf(e) }; }
    if (r.ok) { last = { prov: NAMES[id], model: r.model }; return r.text; }
    fails.push(NAMES[id] + ": " + (KMSG[r.kind] || KMSG.net));
    if (Date.now() > until) break;
  }
  return "ERR " + fails.join(" · ") + (fails.length && fails.every(f => /waktu habis|tidak bisa terhubung/.test(f)) ? ". Periksa koneksi internet atau VPN" : "");
};
exports.gemini = exports.ai;
exports.last = () => last;
exports.test = async S => {
  const out = [], ids = ["gemini", "groq", "cerebras", "mistral", "openrouter"].filter(id => have(S, id));
  await Promise.all(ids.map(async id => { const t0 = Date.now(); let r; try { r = await run(id, S, "Balas hanya dengan kata: OK", Date.now() + 25000); } catch (e) { r = { ok: false, kind: kindOf(e) }; } out.push({ id, name: NAMES[id], ok: !!r.ok, ms: Date.now() - t0, model: r.model || "", err: r.ok ? "" : KMSG[r.kind] || KMSG.net }); }));
  return ids.map(id => out.find(o => o.id === id));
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
