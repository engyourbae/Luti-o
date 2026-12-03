// Luti'o — proses utama: jendela pulau + dock, tray, pintasan, dan semua layanan native.
const { spawn } = require("child_process");
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, globalShortcut, clipboard, nativeImage, session, desktopCapturer, shell, dialog } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os"), http = require("http"), crypto = require("crypto");
const QRCode = require("qrcode");
const createUpdater = require("./lib/updater"), ICAL = require("./lib/ical"), createSys = require("./lib/sys"), startNotif = require("./lib/notif"), cap = require("./lib/capture"), NET = require("./lib/net");

if (!app.requestSingleInstanceLock()) app.quit();

let win, dockWin, setWin, tray, S = {}, clipHist = [], shelf = [], phone = null, sys, stopNotif = () => {}, lastClip = "", curW = 640, curH = 450, dockW = 760, dockH = 290, lastSys = {}, upd;
let hit = { x: 0, y: 0, w: 0, h: 0 }, hov = false, fsLock = false, appMode = "normal", mediaPlaying = false, lastFg = "", fsOn = false;
const why = { fs: false, app: false }, shown = { win: true, dock: true };
const DEF = { city: "Jakarta", lat: -6.2088, lng: 106.8456, geminiKey: "", model: "gemini-2.0-flash", eyeMin: 20, clipOn: true, autostart: false, theme: "kopi", shape: "pill", size: 100, monitor: 0,
  dockOn: true, pinned: null, adzanFile: "", hideFs: true, hideTaskbar: false, icalUrl: "", lang: "id", waterGoal: 2000, waterMin: 60, lyrOff: {}, todos: [], water: { d: "", ml: 0 }, shelf: [],
  pos: "center", vis: "always", fsMusic: true, appRulesOn: true, appRules: [{ exe: "winword", mode: "mini" }, { exe: "excel", mode: "mini" }, { exe: "powerpnt", mode: "mini" }],
  autoCheck: true, autoUpdate: true, notifOn: true, otpOn: true, meetOn: true, dotsOn: true, osdOn: true, batOn: true, robotOn: true, prayOn: true };
const sfile = () => path.join(app.getPath("userData"), "settings.json");
const load = () => { try { S = { ...DEF, ...JSON.parse(fs.readFileSync(sfile(), "utf8")) }; } catch { S = { ...DEF }; } };
const save = () => { try { fs.writeFileSync(sfile(), JSON.stringify(S, null, 1)); } catch {} };
const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d); };
const sendDock = (ch, d) => { if (dockWin && !dockWin.isDestroyed()) dockWin.webContents.send(ch, d); };
const display = () => { const all = screen.getAllDisplays(); return all[S.monitor] || screen.getPrimaryDisplay(); };

/* ---------- jendela ---------- */
// Jendela pulau berukuran TETAP dan tembus klik; hanya kotak pulau (dilaporkan renderer) yang menangkap mouse.
// Tidak ada resize jendela saat animasi, jadi tidak ada kotak abu-abu / kedip, dan area di sekitar pulau tetap bisa diklik.
const BASE_W = 640, BASE_H = 450;
function place() {
  if (!win || win.isDestroyed()) return; const d = display(), z = (S.size || 100) / 100, w = Math.round(BASE_W * z), h = Math.round(BASE_H * z), a = d.bounds;
  let x = a.x + Math.round((a.width - w) / 2); if (S.pos === "left") x = a.x + 16 - Math.round(8 * z); else if (S.pos === "right") x = a.x + a.width - w - 16 + Math.round(8 * z);
  curW = w; curH = h; win.setBounds({ x, y: a.y, width: w, height: h });
}
function placeDock() { if (!dockWin) return; const d = display(), a = S.hideTaskbar ? d.bounds : d.workArea; dockWin.setBounds({ x: Math.round(d.bounds.x + (d.bounds.width - dockW) / 2), y: a.y + a.height - dockH + 4, width: dockW, height: dockH }); }
function mkWin(o, file) {
  const w = new BrowserWindow({ transparent: true, frame: false, resizable: false, movable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true, show: false, backgroundColor: "#00000000", ...o });
  w.setAlwaysOnTop(true, "screen-saver"); w.setVisibleOnAllWorkspaces(true); w.loadFile(path.join(__dirname, "renderer", file)); return w;
}
function createWindows() {
  win = mkWin({ width: curW, height: curH, focusable: true, webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: false } }, "index.html");
  win.setIgnoreMouseEvents(true, { forward: true });
  win.once("ready-to-show", () => { place(); shown.win = S.vis !== "hidden"; if (shown.win) win.showInactive(); });
  session.defaultSession.setDisplayMediaRequestHandler((req, cb) => desktopCapturer.getSources({ types: ["screen"] }).then(s => cb({ video: s[0], audio: "loopback" })).catch(() => cb({})));
  syncDock();
  screen.on("display-metrics-changed", () => { place(); placeDock(); });
  // hover: bandingkan posisi kursor dengan kotak pulau (tetap jalan saat drag file dari Explorer)
  setInterval(() => {
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    let inb = false;
    if (!fsLock && hit.w > 0) { const p = screen.getCursorScreenPoint(), b = win.getBounds(), x = p.x - b.x, y = p.y - b.y, m = 6; inb = x >= hit.x - m && x <= hit.x + hit.w + m && y >= hit.y - m && y <= hit.y + hit.h + m; }
    if (inb !== hov) { hov = inb; win.setIgnoreMouseEvents(!inb, { forward: true }); send("hover", inb); }
  }, 33);
}
function syncDock() {
  if (S.dockOn && !dockWin) {
    dockWin = mkWin({ width: dockW, height: dockH, focusable: false, webPreferences: { preload: path.join(__dirname, "renderer", "dock-preload.js"), contextIsolation: true } }, "dock.html");
    dockWin.once("ready-to-show", () => { placeDock(); if (shown.dock) dockWin.showInactive(); }); dockWin.on("closed", () => (dockWin = null));
  } else if (!S.dockOn && dockWin) { dockWin.close(); dockWin = null; }
}
// satu tempat menentukan tampil/sembunyi: layar penuh, aturan aplikasi, dan mode "Sembunyikan"
function applyVis() {
  const wantWin = !(why.fs || why.app || S.vis === "hidden"), wantDock = !why.fs;
  if (wantWin !== shown.win && win && !win.isDestroyed()) { shown.win = wantWin; wantWin ? win.showInactive() : win.hide(); }
  if (wantDock !== shown.dock) { shown.dock = wantDock; if (dockWin && !dockWin.isDestroyed()) wantDock ? dockWin.showInactive() : dockWin.hide(); }
}
// layar penuh: sembunyi, atau (opsi "Musik saat layar penuh") tetap tampil sebagai lirik/judul yang tidak bisa diklik
function evalFs() {
  const keep = fsOn && S.fsMusic && mediaPlaying, hideIt = fsOn && S.hideFs && !keep;
  why.fs = hideIt; const lock = fsOn && keep;
  if (lock !== fsLock) { fsLock = lock; if (win && !win.isDestroyed()) { win.setIgnoreMouseEvents(true, { forward: true }); hov = false; send("fsmode", lock); } }
  applyVis();
}
// aturan per aplikasi (mis. winword = kecil, excel = sembunyi)
const normExe = x => String(x || "").trim().toLowerCase().replace(/\.exe$/, "");
function evalApp() {
  const r = S.appRulesOn !== false && lastFg ? (S.appRules || []).find(x => normExe(x.exe) === lastFg) : null, m = r ? r.mode : "normal";
  why.app = m === "hide"; const send_ = m === "hide" ? "normal" : m;
  if (send_ !== appMode) { appMode = send_; send("appmode", appMode); }
  applyVis();
}

/* ---------- dock ---------- */
const PF = process.env["ProgramFiles"] || "C:\\Program Files", PF86 = process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", WINDIR = process.env.windir || "C:\\Windows";
const DEFAULT_PINS = [["Explorer", path.join(WINDIR, "explorer.exe")], ["Edge", path.join(PF86, "Microsoft", "Edge", "Application", "msedge.exe")], ["Chrome", path.join(PF, "Google", "Chrome", "Application", "chrome.exe")],
  ["Notepad", path.join(WINDIR, "System32", "notepad.exe")], ["Kalkulator", path.join(WINDIR, "System32", "calc.exe")], ["Terminal", path.join(WINDIR, "System32", "cmd.exe")]];
const pins = () => (S.pinned || DEFAULT_PINS.filter(p => fs.existsSync(p[1])).map(([name, p]) => ({ name, path: p })));
async function dockList() {
  const out = [{ music: true, name: "Musik", id: -1 }];
  for (const [i, p] of pins().entries()) { try { const ic = await app.getFileIcon(p.path, { size: "large" }); out.push({ id: i, name: p.name, exe: path.basename(p.path, path.extname(p.path)), icon: ic.toDataURL() }); } catch {} }
  return out;
}

/* ---------- clipboard ---------- */
setInterval(() => {
  if (!S.clipOn) return; let t = ""; try { t = clipboard.readText(); } catch {} if (!t || t === lastClip) return; lastClip = t;
  clipHist = [t, ...clipHist.filter(x => x !== t)].slice(0, 30); send("clip", clipHist);
}, 900);

/* ---------- CPU ---------- */
let cpuPrev = os.cpus(), cpu = 0;
setInterval(() => { const c = os.cpus(); let idle = 0, tot = 0; c.forEach((x, i) => { const p = cpuPrev[i]; for (const k in x.times) { const d = x.times[k] - p.times[k]; tot += d; if (k === "idle") idle += d; } }); cpuPrev = c; cpu = tot ? Math.round(100 * (1 - idle / tot)) : 0; }, 2000);

/* ---------- sambung HP ---------- */
function lanIP() { const bad = /vmware|virtualbox|vethernet|vpn|hyper-v|wsl|docker|tailscale|loopback/i; let best = "127.0.0.1";
  for (const [n, list] of Object.entries(os.networkInterfaces())) { if (bad.test(n)) continue; for (const a of list || []) if (a.family === "IPv4" && !a.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(a.address)) { if (/^192\.168/.test(a.address)) return a.address; best = a.address; } } return best; }
const PAGE = t => `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Luti'o</title>
<style>body{font:16px system-ui;background:#f2ece0;color:#14120f;margin:0;padding:20px}h1{font-size:22px}button,label.b{display:block;width:100%;padding:14px;border-radius:14px;border:0;background:#14120f;color:#fff;font:600 16px system-ui;margin:10px 0;text-align:center}textarea{width:100%;height:90px;border-radius:12px;border:1px solid #bbb;padding:10px;font:16px system-ui;box-sizing:border-box}a{display:block;padding:12px;background:#fff;border-radius:12px;margin:6px 0;color:#14120f;text-decoration:none;word-break:break-all}#m{color:#0f6b66;min-height:22px}</style>
<h1>Luti'o ⇄ HP</h1><p id=m></p><label class=b>Kirim file ke laptop<input id=f type=file multiple hidden></label>
<textarea id=t placeholder="Teks untuk laptop"></textarea><button id=s>Kirim teks</button><h1>File dari laptop</h1><div id=l>…</div>
<script>const T=${JSON.stringify(t)},m=s=>document.getElementById('m').textContent=s;
f.onchange=async()=>{for(const x of f.files){m('Mengirim '+x.name+'…');await fetch('/up?t='+T,{method:'POST',headers:{'x-name':encodeURIComponent(x.name)},body:x});}m('Terkirim ✓');f.value=''};
s.onclick=async()=>{await fetch('/txt?t='+T,{method:'POST',body:t.value});t.value='';m('Teks terkirim ✓')};
fetch('/list?t='+T).then(r=>r.json()).then(a=>{l.innerHTML=a.length?a.map((n,i)=>'<a href="/dl?t='+T+'&i='+i+'">'+n+'</a>').join(''):'(kosong)'});</script>`;
async function phoneStart() {
  if (phone) return phone.info; const token = crypto.randomBytes(8).toString("hex");
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); if (u.searchParams.get("t") !== token) { res.writeHead(403); return res.end("forbidden"); }
    if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(PAGE(token)); }
    if (u.pathname === "/list") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(shelf.map(p => path.basename(p)))); }
    if (u.pathname === "/dl") { const p = shelf[+u.searchParams.get("i")]; if (!p || !fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { "content-disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(path.basename(p)) }); return fs.createReadStream(p).pipe(res); }
    if (u.pathname === "/txt" && req.method === "POST") { let b = ""; req.on("data", c => (b += c)); req.on("end", () => { lastClip = b; clipboard.writeText(b); send("phone", { kind: "teks", name: b.slice(0, 60) }); res.end("ok"); }); return; }
    if (u.pathname === "/up" && req.method === "POST") { const dir = path.join(app.getPath("downloads"), "Lutio"); fs.mkdirSync(dir, { recursive: true });
      const name = path.basename(decodeURIComponent(req.headers["x-name"] || "file")), f = path.join(dir, name), ws = fs.createWriteStream(f); req.pipe(ws); ws.on("finish", () => { send("phone", { kind: "file", name, path: f }); res.end("ok"); }); return; }
    res.writeHead(404); res.end();
  });
  await new Promise(r => srv.listen(0, "0.0.0.0", r));
  const url = `http://${lanIP()}:${srv.address().port}/?t=${token}`; phone = { srv, info: { url, qr: await QRCode.toDataURL(url, { margin: 1, width: 260 }) } }; return phone.info;
}
const phoneStop = () => { phone && phone.srv.close(); phone = null; };

/* ---------- unduhan browser (pantau folder Unduhan) ---------- */
const DL = new Map(); // nama -> {size, t}
setInterval(() => {
  const dir = app.getPath("downloads"); let list = []; try { list = fs.readdirSync(dir).filter(f => /\.(crdownload|part|opdownload)$/i.test(f)); } catch { return; }
  const now = new Set(list);
  for (const f of list) { try { const st = fs.statSync(path.join(dir, f)); DL.set(f, { size: st.size }); } catch {} }
  for (const [f] of DL) if (!now.has(f)) { DL.delete(f); send("dl", { done: true, name: f.replace(/\.(crdownload|part|opdownload)$/i, "") }); }
  const act = [...DL].filter(([f]) => now.has(f)); send("dl", act.length ? { name: act[0][0].replace(/\.(crdownload|part|opdownload)$/i, ""), size: act[0][1].size, count: act.length } : { none: true });
}, 1500);

/* ---------- IPC ---------- */
const H = (ch, fn) => ipcMain.handle(ch, (_, ...a) => fn(...a));
ipcMain.on("isl:rect", (_, r) => { if (r && isFinite(r.w)) hit = { x: +r.x, y: +r.y, w: +r.w, h: +r.h }; });
ipcMain.on("settings:open", (_, pg) => openSettings(pg));
ipcMain.on("focus", () => win.focus());
const bundledAdzan = () => { const f = path.join(__dirname, "assets", "adzan.mp3"); return fs.existsSync(f) ? f : ""; };
H("settings:get", () => ({ ...S, adzanDefault: bundledAdzan() }));
H("cal:get", async () => { if (!S.icalUrl) return { ok: false, ev: [] }; try { return { ok: true, ev: await ICAL.upcoming(S.icalUrl) }; } catch (e) { return { ok: false, err: String(e.message || e), ev: [] }; } });
ipcMain.on("app:open", (_, id) => { if (/^[\w.!\-_ {}\\]+$/.test(String(id)) && process.platform === "win32") spawn("explorer.exe", ["shell:AppsFolder\\" + id], { detached: true, stdio: "ignore" }).unref(); });
H("dock:preview", async exe => {
  const titles = new Set([].concat(lastSys.win || []).filter(w => w.split("|")[0].toLowerCase() === String(exe).toLowerCase()).map(w => w.slice(w.indexOf("|") + 1)));
  if (!titles.size) return [];
  const src = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: 320, height: 200 } });
  return src.filter(x => titles.has(x.name)).slice(0, 5).map(x => ({ title: x.name, id: (x.id.split(":")[1] || ""), thumb: x.thumbnail.isEmpty() ? "" : x.thumbnail.toDataURL() }));
});
ipcMain.on("win:focus", (_, id) => sys.focus(id));
H("settings:set", p => { Object.assign(S, p); save();
  if ("autostart" in p) app.setLoginItemSettings({ openAtLogin: !!p.autostart });
  if ("dockOn" in p) syncDock();
  if ("hideTaskbar" in p) { sys.taskbar(!!p.hideTaskbar); setTimeout(placeDock, 1200); }
  if ("monitor" in p || "size" in p || "pos" in p) { place(); placeDock(); }
  if ("pinned" in p) sendDock("dock:refresh");
  if ("vis" in p || "hideFs" in p || "fsMusic" in p) { evalFs(); applyVis(); }
  if ("appRules" in p || "appRulesOn" in p) evalApp();
  broadcast(); return S; });
const broadcast = () => { const d = { ...S, adzanDefault: bundledAdzan() }; send("settings:changed", d); if (setWin && !setWin.isDestroyed()) setWin.webContents.send("settings:changed", d); };
H("update:state", () => upd.state());
ipcMain.on("update:check", () => upd.check()); ipcMain.on("update:download", () => upd.download()); ipcMain.on("update:install", () => upd.install());
H("app:info", () => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node }));
H("settings:reset", () => { const keep = { geminiKey: S.geminiKey, todos: S.todos, shelf: S.shelf }; S = { ...DEF, ...keep }; save(); sys.taskbar(false); place(); placeDock(); syncDock(); evalFs(); evalApp(); broadcast(); return S; });
ipcMain.on("lyr:reset", () => { S.lyrOff = {}; save(); broadcast(); });
ipcMain.on("adzan:test", () => send("adzan-test"));
ipcMain.on("shell:open", (_, u) => { if (/^https:\/\//.test(String(u))) shell.openExternal(u); });
ipcMain.on("media:cmd", (_, c) => sys.mediaKey(c));
ipcMain.on("media:seek", (_, s) => sys.seek(s));
ipcMain.on("vol", (_, v) => sys.setVol(v));
ipcMain.on("micmute", (_, m) => sys.setMute(1, m));
H("lyrics", q => NET.lyrics(q)); H("ai", p => NET.gemini(S, p)); H("convert", (a, f, t) => NET.convert(a, f, t));
H("weather", () => NET.weather(S.lat, S.lng)); H("holidays", y => NET.holidays(y));
H("cap:full", async () => { try { return await cap.full(win); } catch { return ""; } });
H("cap:area", async () => { try { const img = await cap.area(win); return img ? cap.saveImage(img) : ""; } catch { return ""; } });
H("cap:ocr", async () => { try { const img = await cap.area(win); if (!img) return null; const f = cap.tempPng(img); return await new Promise(r => sys.ocr(f, t => { if (t) { lastClip = t; clipboard.writeText(t); } r(t); })); } catch { return ""; } });
H("rec:save", buf => { try { return cap.saveVideo(buf); } catch { return ""; } });
H("phone:start", () => phoneStart()); ipcMain.on("phone:stop", () => phoneStop());
ipcMain.on("clip:copy", (_, t) => { lastClip = t; clipboard.writeText(t); });
H("clip:get", () => clipHist);
ipcMain.on("shelf:set", (_, l) => { shelf = l.filter(p => fs.existsSync(p)); });
ipcMain.on("shelf:drag", async (e, p) => { try { e.sender.startDrag({ file: p, icon: await app.getFileIcon(p) }); } catch {} });
ipcMain.on("open", (_, p) => shell.openPath(p));
ipcMain.on("quit", () => app.quit());
H("monitors", () => screen.getAllDisplays().map((d, i) => `${i + 1}${d.id === screen.getPrimaryDisplay().id ? " (utama)" : ""} · ${d.size.width}×${d.size.height}`));
H("pick:adzan", async () => { const r = await dialog.showOpenDialog(win, { filters: [{ name: "Audio", extensions: ["mp3", "wav", "ogg", "m4a"] }], properties: ["openFile"] }); return r.canceled ? "" : r.filePaths[0]; });
H("pin:add", async () => { const r = await dialog.showOpenDialog(win, { filters: [{ name: "Aplikasi", extensions: ["exe", "lnk"] }], properties: ["openFile"] }); if (r.canceled) return pins();
  const p = r.filePaths[0]; S.pinned = [...pins(), { name: path.basename(p, path.extname(p)), path: p }]; save(); sendDock("dock:refresh"); return S.pinned; });
H("pin:remove", i => { const l = pins(); l.splice(i, 1); S.pinned = l; save(); sendDock("dock:refresh"); return l; });
H("pin:list", () => pins());
// dock
H("dock:list", () => dockList());
ipcMain.on("dock:launch", (_, id) => { const p = pins()[id]; p && shell.openPath(p.path); });
ipcMain.on("dock:music", () => send("open-music"));
ipcMain.on("dock:size", () => {}); // dock berukuran tetap: tidak ada resize jendela saat ikon membesar
ipcMain.on("dock:ignore", (e, b) => dockWin && !dockWin.isDestroyed() && dockWin.setIgnoreMouseEvents(b, { forward: true }));

/* ---------- jendela pengaturan ---------- */
function openSettings(page) {
  if (setWin && !setWin.isDestroyed()) { if (setWin.isMinimized()) setWin.restore(); setWin.show(); setWin.focus(); if (page) setWin.webContents.send("goto", page); return; }
  setWin = new BrowserWindow({ width: 940, height: 660, minWidth: 780, minHeight: 540, title: "Pengaturan Luti'o", backgroundColor: "#f3eee5", autoHideMenuBar: true, icon: path.join(__dirname, "build", "icon.png"),
    webPreferences: { preload: path.join(__dirname, "renderer", "settings-preload.js"), contextIsolation: true } });
  setWin.setMenu(null); setWin.loadFile(path.join(__dirname, "renderer", "settings.html"), { hash: page || "" }); setWin.on("closed", () => (setWin = null));
}

/* ---------- mulai ---------- */
app.whenReady().then(() => {
  load(); createWindows();
  const dir = app.getPath("userData");
  sys = createSys(dir, (ch, d) => {
    if (ch === "sys") { lastSys = { ...lastSys, ...d, cpu }; send("sys", lastSys); if (d.procs) sendDock("procs", d.procs);
      if (d.fs !== undefined) { const f = d.fs === 3 || d.fs === 4; if (f !== fsOn) { fsOn = f; evalFs(); } }
      if (d.fg !== undefined && d.fg !== lastFg) { lastFg = d.fg; evalApp(); } }
    else { if (ch === "media") { sendDock("media", d); const pl = !!d.playing; if (pl !== mediaPlaying) { mediaPlaying = pl; if (fsOn) evalFs(); } } send(ch, d); }
  });
  upd = createUpdater({ app, settings: () => S, onState: st => { send("update:state", st); if (setWin && !setWin.isDestroyed()) setWin.webContents.send("update:state", st); } }); upd.start();
  sys.start(); if (S.hideTaskbar) setTimeout(() => { sys.taskbar(true); setTimeout(placeDock, 1200); }, 1500);
  stopNotif = startNotif(dir, t => { send("notif", t); sendDock("bounce", t.appId + " " + t.app); });
  try { globalShortcut.register("Control+Alt+Space", () => { win.focus(); send("open-ask"); }); } catch {}
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: 16, height: 16 })); tray.setToolTip("Lutio");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Buka pulau", click: () => { if (S.vis === "hidden") { S.vis = "always"; save(); applyVis(); broadcast(); } send("open-music"); } },
    { label: "Pengaturan…", click: () => openSettings() },
    { label: "Cek pembaruan", click: () => { upd.check(); openSettings("tentang"); } },
    { label: "Dock", type: "checkbox", checked: !!S.dockOn, click: m => { S.dockOn = m.checked; save(); syncDock(); } },
    { label: "Mulai bersama Windows", type: "checkbox", checked: !!S.autostart, click: m => { S.autostart = m.checked; save(); app.setLoginItemSettings({ openAtLogin: m.checked }); } },
    { type: "separator" }, { label: "Keluar", click: () => app.quit() }]));
});
app.on("will-quit", () => { if (S.hideTaskbar) sys.taskbar(false, true); globalShortcut.unregisterAll(); upd && upd.stop(); sys && sys.stop(); stopNotif(); phoneStop(); });
app.on("window-all-closed", () => app.quit());
