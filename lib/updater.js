// Luti'o — cek & pasang pembaruan. Installer: electron-updater (rilis GitHub, latest.yml). Portable / mode dev: hanya memberi tahu.
const REPO = "engyourbae/Luti-o";
const cmp = (a, b) => { const x = String(a).replace(/^v/, "").split(/[.-]/).map(n => parseInt(n, 10) || 0), y = String(b).replace(/^v/, "").split(/[.-]/).map(n => parseInt(n, 10) || 0); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0) ? 1 : -1; } return 0; };

module.exports = function createUpdater({ app, settings, onState }) {
  const portable = !!process.env.PORTABLE_EXECUTABLE_DIR, dev = !app.isPackaged;
  let st = { state: dev ? "dev" : "idle", current: app.getVersion(), portable }, au = null, timer = 0;
  const set = p => { st = { ...st, ...p }; onState(st); };

  if (!dev && !portable) {
    try {
      au = require("electron-updater").autoUpdater;
      au.logger = null; au.autoInstallOnAppQuit = true; au.allowPrerelease = false;
      au.on("checking-for-update", () => set({ state: "checking", err: "" }));
      au.on("update-available", i => set({ state: settings().autoUpdate !== false ? "downloading" : "available", version: i.version, percent: 0 }));
      au.on("update-not-available", () => set({ state: "none", checkedAt: Date.now() }));
      au.on("download-progress", p => set({ state: "downloading", percent: Math.round(p.percent || 0) }));
      au.on("update-downloaded", i => set({ state: "ready", version: i.version, percent: 100 }));
      au.on("error", e => set({ state: "error", err: String((e && e.message) || e).split("\n")[0].slice(0, 160) }));
    } catch (e) { au = null; st = { ...st, state: "error", err: "Modul pembaruan tidak termuat" }; }
  }

  // portable: bandingkan dengan rilis terbaru di GitHub
  async function checkManual() {
    set({ state: "checking", err: "" });
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { accept: "application/vnd.github+json", "user-agent": "Lutio" } });
      if (!r.ok) throw new Error("GitHub " + r.status);
      const j = await r.json(), v = String(j.tag_name || "").replace(/^v/, "");
      if (v && cmp(v, app.getVersion()) > 0) set({ state: "manual", version: v, url: j.html_url });
      else set({ state: "none", checkedAt: Date.now() });
    } catch (e) { set({ state: "error", err: String((e && e.message) || e).slice(0, 160) }); }
  }

  const api = {
    state: () => st,
    check() {
      if (dev) return set({ state: "dev" });
      if (st.state === "checking" || st.state === "downloading") return;
      if (portable || !au) return checkManual();
      au.autoDownload = settings().autoUpdate !== false;
      au.checkForUpdates().catch(() => {});
    },
    download() { if (au && st.state === "available") { set({ state: "downloading", percent: 0 }); au.downloadUpdate().catch(() => {}); } },
    install() { if (au && st.state === "ready") setImmediate(() => au.quitAndInstall(false, true)); },
    start() {
      if (dev) return;
      const tick = () => { if (settings().autoCheck !== false) api.check(); };
      setTimeout(tick, 20000); timer = setInterval(tick, 6 * 3600 * 1000);
    },
    stop() { clearInterval(timer); }
  };
  return api;
};
