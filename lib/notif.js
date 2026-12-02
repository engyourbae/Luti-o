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
          const texts = [...x.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)].map(m => clean(m[1])).filter(Boolean);
          if (texts.length) onToast({ app: appName(r.app), appId: String(r.app || ""), title: texts[0], body: texts.slice(1).join("\n") });
        }
      } finally { d.close(); }
    } catch {} finally { busy = false; }
  }
  const t = setInterval(poll, 1500); poll();
  return () => clearInterval(t);
};
