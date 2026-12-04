// Luti'o — pembaca notifikasi Windows dari basis data wpndatabase.db (salinan sementara, hanya baca).
const fs = require("fs"), path = require("path"), os = require("os");
let Database = null; try { Database = require("better-sqlite3"); } catch {}

module.exports = function startNotif(tmpDir, onToast) {
  if (process.platform !== "win32" || !Database) return () => {};
  const dir = path.join(process.env.LOCALAPPDATA || "", "Microsoft", "Windows", "Notifications"), db = path.join(dir, "wpndatabase.db");
  let lastId = -1, sig = "", busy = false;
  const stamp = () => ["", "-wal"].map(s => { try { return fs.statSync(db + s).mtimeMs + ":" + fs.statSync(db + s).size; } catch { return "0"; } }).join("|");
  const clean = s => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
  const appName = id => { let n = String(id || "").split("!")[0].replace(/_[a-z0-9]{13}$/i, "").split(".").pop() || id; if (/^[A-Z0-9]{8}\..*/i.test(id)) n = id.split("_")[0].split(".").slice(1).join(" "); return n.replace(/[-_]/g, " "); };
  // ---- notifikasi web (Chrome/Edge/Brave/dll): muncul dengan appId browser, situs ada di teks "attribution" atau atribut launch ----
  const browserOf = id => /msedge|microsoft\.?edge|^edge/i.test(id) ? "msedge" : /brave/i.test(id) ? "brave" : /opera/i.test(id) ? "opera" : /vivaldi/i.test(id) ? "vivaldi" : /chrome/i.test(id) ? "chrome" : /firefox|^[0-9A-F]{16}$/.test(id) ? "firefox" : "";
  const HOST = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
  const SITES = [[/(^|\.)whatsapp\.(com|net)$/i, "WhatsApp", "WhatsApp"], [/(^|\.)telegram\.org$|^t\.me$/i, "Telegram", "Telegram"], [/(^|\.)messenger\.com$/i, "Messenger", "Messenger"], [/(^|\.)facebook\.com$/i, "Facebook", "Facebook|Messenger"],
    [/(^|\.)instagram\.com$/i, "Instagram", "Instagram"], [/(^|\.)discord\.com$/i, "Discord", "Discord"], [/^mail\.google\.com$/i, "Gmail", "Gmail"], [/(^|\.)outlook\.(live|office|office365)\.com$/i, "Outlook", "Outlook"],
    [/(^|\.)slack\.com$/i, "Slack", "Slack"], [/^teams\.(microsoft|live)\.com$/i, "Teams", "Teams"], [/(^|\.)(x|twitter)\.com$/i, "X", "Twitter"], [/^calendar\.google\.com$/i, "Kalender", "Calendar|Kalender"]];
  const webInfo = (host, browser) => {
    host = String(host || "").toLowerCase(); const k = SITES.find(s => s[0].test(host)); if (k) return { site: host, name: k[1], key: k[2], browser, url: "https://" + host + "/" };
    const lab = host.replace(/^(www|web|app|m|mail|chat)\./, "").split(".")[0] || host; return { site: host, name: lab.charAt(0).toUpperCase() + lab.slice(1), key: lab, browser, url: "https://" + host + "/" };
  };
  function parse(r) {
    const x = Buffer.isBuffer(r.Payload) ? r.Payload.toString("utf8") : String(r.Payload || ""), appId = String(r.app || ""), browser = browserOf(appId);
    let texts = [...x.matchAll(/<text([^>]*)>([\s\S]*?)<\/text>/g)].map(m => ({ t: clean(m[2]), attr: /placement\s*=\s*["']attribution/i.test(m[1]) })).filter(o => o.t);
    let host = (texts.find(o => o.attr && HOST.test(o.t)) || {}).t || "";
    if (!host && browser && texts.length >= 2 && HOST.test(texts[texts.length - 1].t) && !/\s/.test(texts[texts.length - 1].t)) host = texts[texts.length - 1].t;
    texts = texts.filter(o => !o.attr && !(host && o.t === host));
    if (!host && browser) { const ln = /launch\s*=\s*"([^"]*)"/i.exec(x), u = ln && /https?:\/\/([a-z0-9.-]+\.[a-z]{2,})/i.exec(ln[1].replace(/&amp;/g, "&")); if (u) host = u[1]; }
    const web = host && (browser || texts.length ? webInfo(host, browser) : null);
    return { texts: texts.map(o => o.t), web, appId };
  }
  function poll() {
    if (busy) return; const s = stamp(); if (s === sig) return; sig = s; busy = true;
    const copy = path.join(tmpDir, "wpn-copy"); fs.mkdirSync(copy, { recursive: true });
    try {
      for (const ext of ["", "-wal", "-shm"]) { const src = db + ext, dst = path.join(copy, "w.db" + ext); try { fs.copyFileSync(src, dst); } catch { try { fs.rmSync(dst, { force: true }); } catch {} } }
      const d = new Database(path.join(copy, "w.db"), { readonly: false, fileMustExist: true });
      try {
        if (lastId < 0) lastId = d.prepare("SELECT IFNULL(MAX(Id),0) m FROM Notification").get().m;
        const rows = d.prepare("SELECT n.Id, n.Payload, h.PrimaryId app FROM Notification n LEFT JOIN NotificationHandler h ON n.HandlerId=h.RecordId WHERE n.Type='toast' AND n.Id>? ORDER BY n.Id").all(lastId);
        for (const r of rows) {
          lastId = Math.max(lastId, r.Id);
          const x = Buffer.isBuffer(r.Payload) ? r.Payload.toString("utf8") : String(r.Payload || "");
          const p = parse(r), texts = p.texts;
          if (texts.length) onToast({ app: p.web ? p.web.name : appName(r.app), appId: p.appId, title: texts[0], body: texts.slice(1).join("\n"), web: p.web || undefined });
        }
      } finally { d.close(); }
    } catch {} finally { busy = false; }
  }
  const t = setInterval(poll, 1500); poll();
  return () => clearInterval(t);
};
