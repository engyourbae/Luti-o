// Luti'o — proses utama: jendela pulau + dock, tray, pintasan, dan semua layanan native.
const { spawn, execFile } = require("child_process");
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, globalShortcut, clipboard, nativeImage, session, desktopCapturer, shell, dialog } = require("electron");
const path = require("path"), fs = require("fs"), os = require("os"), http = require("http"), crypto = require("crypto");
const QRCode = require("qrcode");
const createUpdater = require("./lib/updater"), ICAL = require("./lib/ical"), createSys = require("./lib/sys"), startNotif = require("./lib/notif"), cap = require("./lib/capture"), NET = require("./lib/net");

if (!app.requestSingleInstanceLock()) app.quit();

let win, dockWin, setWin, tray, S = {}, clipHist = [], shelf = [], phone = null, sys, stopNotif = () => {}, lastClip = "", curW = 720, curH = 500, dockW = 1100, dockH = 430, lastSys = {}, upd, pwAud = false, briAud = false;
let hit = { x: 0, y: 0, w: 0, h: 0 }, hov = false, fsLock = false, appMode = "normal", mediaPlaying = false, lastFg = "", fsOn = false;
const why = { fs: false, fsd: false, app: false }, shown = { win: true, dock: true };
let hovSince0 = () => {}, dockHit = [], dockForce = false, dockIgn = null;
let alertLive = false, widWin = null, netSt = { wifi: null, ssid: "", bt: null }, stSig = "";
const DEF = { city: "Jakarta", lat: -6.2088, lng: 106.8456, geminiKey: "", groqKey: "", cerebrasKey: "", mistralKey: "", openrouterKey: "", aiPrimary: "auto", geminiMode: "fast", aiName: "", aiUser: "", aiIdentity: "", aiRules: "", trSpell: true, model: "", eyeMin: 20, clipOn: true, autostart: false, theme: "lutio", glass: false, glassLvl: 45, glassFrost: 60, glassGel: 60, accent: "", eyeColor: "", bgImg: "none", shape: "notch", size: 100, miniSize: 100, monitor: 0,
  sizeAuto: false, reservePx: 84, pillMode: "auto", openMode: "hover", robotMusic: "auto", eyeFollow: true, lyrOn: true, lyrPill: true, lyrBad: {}, cdName: "", cdDate: "", notes: [], phoneLog: [], sat: 100, warm: 0, lyrSize: 100,
  dockOn: true, pinned: null, dockSync: true, dockReserve: true, dockHide: [], adzanFile: "", hideFs: true, hideTaskbar: false, icalUrl: "", lang: "id", waterGoal: 2000, waterMin: 60, waterFrom: 8, waterTo: 21, waterCup: 140, waterSnd: true, eyeSnd: true, sitMin: 0, sitSnd: true, lyrOff: {}, todos: [], water: { d: "", ml: 0 }, shelf: [],
  pos: "center", vis: "always", fsMusic: true, appRulesOn: true, appRules: [{ exe: "winword", mode: "mini" }, { exe: "excel", mode: "mini" }, { exe: "powerpnt", mode: "mini" }],
  autoCheck: true, autoUpdate: true, notifOn: true, notifPriv: "full", notifOpen: true, otpOn: true, meetOn: true, dotsOn: true, osdOn: true, hideWinOsd: true, osdPre: true, chargeAnim: true, batOn: true, robotOn: true, prayOn: true, sysLight: true,
  clockOn: true, clockStyle: 0, clock24: true, clockSec: false, clockScale: 100, clockPos: null };
const sfile = () => path.join(app.getPath("userData"), "settings.json");
const load = () => { try { S = { ...DEF, ...JSON.parse(fs.readFileSync(sfile(), "utf8")) }; } catch { S = { ...DEF }; } };
const save = () => { try { fs.writeFileSync(sfile(), JSON.stringify(S, null, 1)); } catch {} };
// v1.1.8: CLSID MMDeviceEnumerator di lib/sys.js salah sejak awal (REGDB_E_CLASSNOTREG), jadi volume tidak pernah bisa dibaca/diatur. Sudah benar; tombol volume fisik kembali ditangkap
// supaya OSD Windows tidak muncul dan OSD pulau yang tampil. Bila pendaftaran pintasan gagal, tombol tetap ditangani Windows.
const VKEYS = ["VolumeUp", "VolumeDown", "VolumeMute"]; let vkOn = false;
let volGuard = 0; const guardVol = () => { volGuard = Date.now() + 400; }; // 400 ms setelah kita yang mengubah volume: nilai lama dari proses audio/poll dibuang agar lastSys tidak mundur
const dropStaleVol = d => { if (Date.now() < volGuard && (d.vol !== undefined || d.vmute !== undefined) && (d.vol !== lastSys.vol || (d.vmute !== undefined && !!d.vmute !== !!lastSys.vmute))) { d = { ...d }; delete d.vol; delete d.vmute; } return d; };
const clampV = v => Math.max(0, Math.min(100, Math.round(v)));
const volKey = k => { guardVol(); try { sys.osdArm(); } catch {}
  if (k === "VolumeMute") { const m = !lastSys.vmute; lastSys.vmute = m; sys.setMute(0, m); }
  else { let v = clampV((lastSys.vol ?? 50) + (k === "VolumeUp" ? 2 : -2)); if (lastSys.vmute && v > 0) { sys.setMute(0, false); lastSys.vmute = false; } lastSys.vol = v; sys.setVol(v); }
  send("sys", { ...lastSys, key: Date.now() }); // key: dari tombol fisik -> renderer tidak menahan nilainya
};
const syncVolKeys = () => {
  const want = S.hideWinOsd !== false && S.osdOn !== false;
  if (want === vkOn) return;
  if (!want) { for (const k of VKEYS) { try { globalShortcut.unregister(k); } catch {} } vkOn = false; return; }
  let ok = 0; for (const k of VKEYS) { try { if (globalShortcut.register(k, () => volKey(k))) ok++; else console.log("[Luti'o] globalShortcut gagal didaftarkan: " + k); } catch (e) { console.log("[Luti'o] globalShortcut galat " + k + ": " + e.message); } }
  vkOn = ok > 0;
};
const syncOsd = () => { try { sys && sys.hideOsd(S.hideWinOsd !== false && S.osdOn !== false, S.osdPre !== false); } catch {} try { syncVolKeys(); } catch {} }; // OSD Windows disembunyikan hanya bila OSD Luti'o aktif
const send = (ch, d) => { if (win && !win.isDestroyed()) win.webContents.send(ch, d); };
const sendDock = (ch, d) => { if (dockWin && !dockWin.isDestroyed()) dockWin.webContents.send(ch, d); };
const sendWid = (ch, d) => { if (widWin && !widWin.isDestroyed()) widWin.webContents.send(ch, d); };
const display = () => { const all = screen.getAllDisplays(); return all[S.monitor] || screen.getPrimaryDisplay(); };

/* ---------- jendela ---------- */
// Jendela pulau berukuran TETAP dan tembus klik; hanya kotak pulau (dilaporkan renderer) yang menangkap mouse.
// Tidak ada resize jendela saat animasi, jadi tidak ada kotak abu-abu / kedip, dan area di sekitar pulau tetap bisa diklik.
const BASE_W = 760, BASE_H = 560;
// ukuran efektif: manual (75–200%) atau "otomatis" dari resolusi & DPI (lebar layar dalam DIP, acuan 1536 = 100%); dibatasi agar jendela tidak melebihi layar
function effSize() {
  const d = display(), auto = Math.round(Math.min(200, d.size.width / 1536 * 100) / 5) * 5, v = S.sizeAuto ? auto : (+S.size || 100), cap = Math.floor(Math.min(d.bounds.width / BASE_W, d.bounds.height / BASE_H) * 100);
  return Math.max(50, Math.min(200, v, cap));
}
const pub = () => ({ ...S, adzanDefault: bundledAdzan(), sizeEff: effSize() });
function place() {
  if (!win || win.isDestroyed()) return; const d = display(), z = effSize() / 100, w = Math.round(BASE_W * z), h = Math.round(BASE_H * z), a = d.bounds;
  let x = a.x + Math.round((a.width - w) / 2); if (S.pos === "left") x = a.x + 16 - Math.round(8 * z); else if (S.pos === "right") x = a.x + a.width - w - 16 + Math.round(8 * z);
  curW = w; curH = h; win.setBounds({ x, y: a.y, width: w, height: h });
}
// Dock = pengganti taskbar yang punya batas: ruang kerja Windows dikurangi reservePx, jadi jendela maksimal berhenti di atas dock.
// Satu jalur saja ke skrip WA (syncReserve -> applyReserve) dengan satu timer, jadi perintah "off" lalu "set" selalu berurutan dan tidak balapan.
const DOCK_BAR = 66; // tinggi dock saat diam (DIP): ikon 44 + padding 2x10 + border 2. Ikon tidak lagi membesar bergelombang (v1.6.0), hanya memantul kecil.
const resDip = () => Math.max(DOCK_BAR + 12, Math.min(240, +S.reservePx || 84)); // minimal dock + celah 12 DIP, supaya isi diam dock tidak menutupi aplikasi
// dikirim ke skrip dalam piksel FISIK (skala layar/DPI) + handle jendela dock (cadangan AppBar) + mode "abs" (taskbar disembunyikan: acuan tepi layar fisik)
const resArgs = () => { let h = "0"; try { h = String(dockWin.getNativeWindowHandle().readBigUInt64LE(0)); } catch {} return [Math.round(resDip() * screen.getPrimaryDisplay().scaleFactor), h, !!S.hideTaskbar]; };
let reserved = false, baseWork = null, resTimer = 0, resSig = "", holdUntil = 0, lastGeom = "";
const geom = () => { const p = screen.getPrimaryDisplay(); return [p.bounds.width, p.bounds.height, p.scaleFactor, screen.getAllDisplays().length].join(","); };
function placeDock() {
  if (!dockWin || dockWin.isDestroyed()) return; const d = display(), prim = screen.getPrimaryDisplay(), hide = !!S.hideTaskbar;
  // taskbar tampil: dasar = tepi bawah ruang kerja ASLI (baseWork, sebelum disisihkan); taskbar disembunyikan: tepi bawah layar
  const wa = !hide && baseWork && d.id === prim.id ? baseWork : d.workArea, bottom = hide ? d.bounds.y + d.bounds.height : wa.y + wa.height;
  // v1.2.0: jendela dock selebar layar supaya alas berwarna (#base di dock.html) bisa menutup seluruh ruang kosong yang disisihkan di atas taskbar; isinya tetap tembus klik di luar ikon
  dockW = Math.max(560, d.bounds.width);
  dockH = Math.max(430, Math.min(720, bottom - d.bounds.y)); // jendela dock cukup tinggi agar panel semua jendela tidak terpotong
  dockWin.setBounds({ x: d.bounds.x, y: bottom - dockH, width: dockW, height: dockH });
}
// ms = tunda; holdUntil menahan sampai taskbar selesai disembunyikan/ditampilkan (Explorer menghitung ulang ruang kerja)
function syncReserve(ms = 250) { clearTimeout(resTimer); resTimer = setTimeout(applyReserve, Math.max(ms, holdUntil - Date.now())); }
function applyReserve() {
  if (!sys) return; const d = display(), prim = screen.getPrimaryDisplay(), want = !!(S.dockOn && S.dockReserve !== false && dockWin && !dockWin.isDestroyed() && d.id === prim.id);
  if (want) {
    if (!baseWork) baseWork = { ...prim.workArea };
    const a = resArgs(), sig = a.join("|"); if (!reserved || sig !== resSig) { sys.reserve(...a); reserved = true; resSig = sig; }
  } else if (reserved) { sys.reserve(0); reserved = false; resSig = ""; setTimeout(() => { if (!reserved) { baseWork = null; placeDock(); } }, 1200); } // baseWork dipertahankan sampai ruang kerja pulih, dock tidak melompat
  placeDock();
}
// lepas semuanya (ruang kerja asli kembali); dipakai sebelum mengubah taskbar/geometri layar. Skrip memproses "off" sebelum "set" berikutnya.
const dropReserve = () => { clearTimeout(resTimer); if (reserved) { sys.reserve(0); reserved = false; } resSig = ""; baseWork = null; };
// taskbar disembunyikan/ditampilkan: lepas ruang kerja, ubah taskbar, lalu pasang ulang setelah Explorer selesai (penjaga skrip menutup sisa celah)
function setTaskbar(hide) { dropReserve(); holdUntil = Date.now() + 2200; sys.taskbar(!!hide); placeDock(); syncReserve(0); }
/* v1.5.0: selalu di atas. Windows bisa menurunkan jendela topmost kita bila ada jendela topmost lain, taskbar, atau menu Start naik. Ditegaskan ulang tiap 0,7 dtk dan seketika bila status topmost berubah (moveTop tidak merebut fokus). Dock dulu, pulau terakhir agar pulau di atas dock. */
/* teks pemberitahuan "Baru" per versi (tampil sekali setelah pembaruan); tambahkan baris untuk tiap versi baru */
const WHATS = { "1.6.4": "Baru: tombol Buka/Hentikan adzan tidak lagi mengganti tema, lensa dock mengikuti kursor dan tidak hilang, panel semua jendela dan widget jam tidak terpotong", "1.6.3": "Baru: perbaikan pulau yang kosong dan tidak bisa diklik pada 1.6.2", "1.6.2": "Baru: lensa kaca cair di tab dan dock (seret seperti gel), notifikasi & adzan bisa diklik lagi, seret file ke ikon dock, klik dock instan, kaca buram gel yang bisa diatur, jam layar di Pengaturan, mata Lutio baru", "1.6.0": "Baru: perbaikan galat saat aplikasi dibuka pada 1.5.9, ditambah semua fitur 1.5.9 (notifikasi/adzan bisa diklik, kontrol rapat, dock liquid glass multi-jendela, widget jam, Sholat baru)", "1.5.9": "Baru: notifikasi dan adzan bisa diklik walau ada aplikasi layar penuh, kontrol mic/video/audio rapat Zoom dari Luti'o, dock liquid glass premium (Windows + cari, ikon, Wi-Fi/baterai, multi-jendela per aplikasi), widget jam liquid glass, tampilan Sholat baru, plus animasi tab dan mode buka Klik", "1.5.8": "Baru: animasi pindah tab dirombak agar mulus, mode buka Klik (pulau hanya bereaksi saat disentuh, robot ikut bereaksi), dan riwayat kirim HP bisa dihapus", "1.5.7": "Baru: animasi pindah tab lebih halus dan ringan, serta riwayat kirim HP bisa dihapus per item atau semua", "1.5.6": "Baru: animasi pindah tab lebih halus (tidak merayap lagi di akhir) dan riwayat kirim HP bisa dihapus per item atau semua", "1.5.5": "Baru: tampilan ala ReyLand (bar navigasi bawah berpil, Sholat langit siang-malam, tab Gaya, kalender Hari ini, timer bercincin, tab Pengingat mata dan duduk, tab Minum dengan gelas, Tangkap layar plus Jendela) dan riwayat Tanya-jawab yang bisa dicari dan dihapus; plus latar pulau menyatu dengan notch dan identitas AI", "1.5.5-lama": "Baru: latar pulau (Aurora, Nusa, dll) kini menyatu dengan telinga notch sehingga tepi seragam; plus perintah identitas AI yang benar-benar terpakai, lengkung notch lebih jelas, dan pengejaan terjemahan", "1.5.4": "Baru: perintah identitas AI (nama, namamu, aturan) kini benar-benar dipakai, dan lengkung sisi atas notch lebih besar dan jelas ala Apple; plus pengejaan terjemahan, notch satu siluet, dan musik serta lirik di semua isi kapsul", "1.5.3": "Baru: identitas AI bisa diatur di Pengaturan (nama, namamu, kepribadian, aturan tetap), terjemahan ikut menampilkan pengejaan dan lafal (Jepang, Mandarin, dll), notch satu siluet yang menempel rapat dengan lengkung ala Apple, dan musik serta lirik di semua isi kapsul", "1.5.2": "Baru: dropdown Tanya/Terjemah tetap terbuka di dalam pulau, musik dan lirik bisa tampil di semua isi kapsul, serta garis bocor kapsul mini dan tepi notch kaca dirapikan", "1.5.1": "Baru: Tanya jauh lebih cepat dengan banyak penyedia AI gratis, animasi pulau lebih mulus, mode Diperkecil, dan riwayat salinan bisa dihapus serta disalin per item" };
function keepTop() {
  for (const w of [dockWin, win]) { if (!w || w.isDestroyed() || !w.isVisible()) continue; try { if (!w.isAlwaysOnTop()) w.setAlwaysOnTop(true, "screen-saver"); w.moveTop(); } catch {} }
}
let topTimer = 0;
function mkWin(o, file) {
  const w = new BrowserWindow({ transparent: true, frame: false, resizable: false, movable: false, skipTaskbar: true, hasShadow: false, alwaysOnTop: true, show: false, backgroundColor: "#00000000", ...o });
  w.setAlwaysOnTop(true, "screen-saver"); w.setVisibleOnAllWorkspaces(true); w.on("always-on-top-changed", (_, on) => { if (!on) keepTop(); }); w.on("show", () => setTimeout(keepTop, 50)); w.loadFile(path.join(__dirname, "renderer", file)); return w;
}
function createWindows() {
  win = mkWin({ width: curW, height: curH, focusable: true, webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: false } }, "index.html");
  win.setIgnoreMouseEvents(true, { forward: true });
  win.once("ready-to-show", () => { place(); shown.win = S.vis !== "hidden"; if (shown.win) win.showInactive();
    // v1.5.0: pemberitahuan sekali setelah versi berubah
    setTimeout(() => { const v = app.getVersion(); if (S.seenVer !== v) { S.seenVer = v; save(); send("whatsnew", { v, t: WHATS[v] || "" }); } }, 5000); });
  if (!topTimer) topTimer = setInterval(keepTop, 700);
  session.defaultSession.setDisplayMediaRequestHandler((req, cb) => desktopCapturer.getSources({ types: ["screen"] }).then(s => cb({ video: s[0], audio: "loopback" })).catch(() => cb({})));
  syncDock(); syncWidget();
  // perubahan ruang kerja (akibat kita sendiri/Explorer) cukup memosisikan ulang dock; resolusi/skala/jumlah layar berubah = pasang ulang dari awal
  lastGeom = geom();
  const onMetrics = () => { place(); if (widWin && !widWin.isDestroyed()) { const b = widPlace(widWin.getBounds().width, widWin.getBounds().height); widWin.setBounds(b); } broadcast(); setTimeout(keepTop, 100); const g = geom(); if (g !== lastGeom) { lastGeom = g; dropReserve(); syncReserve(1500); } placeDock(); };
  ["display-metrics-changed", "display-added", "display-removed"].forEach(ev => screen.on(ev, onMetrics));
  // hover: bandingkan posisi kursor dengan kotak pulau (tetap jalan saat drag file dari Explorer)
  // v1.5.2: histeresis (masuk margin 2 px, keluar margin 12 px) + debounce (masuk 50 ms, keluar 160 ms) supaya kursor di tepi kotak atau kotak yang sedang beranimasi tidak membuat hover keluar-masuk dan memicu buka/tutup berulang
  let hovSince = 0; hovSince0 = () => { hovSince = 0; };
  setInterval(() => {
    if (!win || win.isDestroyed() || !win.isVisible()) return;
    let want = false;
    if (!fsLock && hit.w > 0) { const p = screen.getCursorScreenPoint(), b = win.getBounds(), x = p.x - b.x, y = p.y - b.y, m = hov ? 14 : (alertLive ? 18 : 2); want = x >= hit.x - m && x <= hit.x + hit.w + m && y >= hit.y - m && y <= hit.y + hit.h + m; }
    if (want === hov) { hovSince = 0; return; }
    const now = Date.now(); if (!hovSince) hovSince = now; if (now - hovSince < (want ? (alertLive ? 0 : 50) : 160)) return;
    hovSince = 0; hov = want; win.setIgnoreMouseEvents(!hov, { forward: true }); send("hover", hov);
  }, 16); // v1.6.2: 16 ms (sebelumnya 33) agar notifikasi/adzan langsung menangkap klik
  // v1.6.2: dock ikut ditentukan dari posisi kursor (bukan dari gerak mouse di renderer): jendela dock tembus klik kecuali di atas dock/panelnya, dan tetap bisa menerima file yang diseret dari Explorer
  setInterval(() => {
    if (!dockWin || dockWin.isDestroyed() || !dockWin.isVisible()) return;
    const p = screen.getCursorScreenPoint(), b = dockWin.getBounds(), x = p.x - b.x, y = p.y - b.y, inR = dockForce || dockHit.some(r => x >= r.x - 3 && x <= r.x + r.w + 3 && y >= r.y - 3 && y <= r.y + r.h + 3);
    if (dockIgn !== !inR) { dockIgn = !inR; try { dockWin.setIgnoreMouseEvents(dockIgn, { forward: true }); } catch {} }
  }, 16);
  // mata mengikuti kursor (v1.2.0): kirim posisi kursor (koordinat jendela, DIP) ke renderer ~25x/dtk, hanya bila berubah & opsi hidup
  let lastCur = "";
  setInterval(() => {
    if (!S.eyeFollow || !win || win.isDestroyed() || !win.isVisible()) { lastCur = ""; return; }
    const p = screen.getCursorScreenPoint(), b = win.getBounds(), k = (p.x - b.x) + "," + (p.y - b.y);
    if (k !== lastCur) { lastCur = k; send("cursor", { x: p.x - b.x, y: p.y - b.y }); }
  }, 40);
}
function syncDock() {
  if (S.dockOn && !dockWin) {
    dockWin = mkWin({ width: dockW, height: dockH, focusable: false, webPreferences: { preload: path.join(__dirname, "renderer", "dock-preload.js"), contextIsolation: true } }, "dock.html");
    dockWin.once("ready-to-show", () => { placeDock(); if (shown.dock) dockWin.showInactive(); syncReserve(); }); dockWin.on("closed", () => (dockWin = null));
  } else if (!S.dockOn && dockWin) { dockWin.close(); dockWin = null; syncReserve(); }
}
// satu tempat menentukan tampil/sembunyi: layar penuh, aturan aplikasi, dan mode "Sembunyikan"
function applyVis() {
  const wantWin = !(why.fs || why.app || S.vis === "hidden"), wantDock = !why.fsd;
  if (wantWin !== shown.win && win && !win.isDestroyed()) { shown.win = wantWin; wantWin ? win.showInactive() : win.hide(); }
  if (wantDock !== shown.dock) { shown.dock = wantDock; if (dockWin && !dockWin.isDestroyed()) wantDock ? dockWin.showInactive() : dockWin.hide(); }
}
// layar penuh: sembunyi, atau (opsi "Musik saat layar penuh") tetap tampil sebagai lirik/judul yang tidak bisa diklik
function evalFs() {
  // v1.6.0: saat ada notifikasi/adzan yang punya tombol (alertLive), pulau tetap tampil dan bisa diklik di atas aplikasi layar penuh; dock tetap mengikuti aturan lama
  const keep = fsOn && S.fsMusic && mediaPlaying, hideIt = fsOn && S.hideFs && !keep;
  why.fsd = hideIt; why.fs = hideIt && !alertLive; const lock = fsOn && keep && !alertLive;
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
const pins = () => S.pinned || [];
const nrm = x => String(x || "").toLowerCase().replace(/\.exe$/, "").replace(/[^a-z0-9]/g, "");
const SKIP_RUN = new Set(["applicationframehost", "textinputhost", "shellexperiencehost", "searchhost", "startmenuexperiencehost", "lockapp", "lutio", "electron", "systemsettings", "widgets", "windowsterminal-helper"]);
const TB_DIR = path.join(process.env.APPDATA || "", "Microsoft", "Internet Explorer", "Quick Launch", "User Pinned", "TaskBar");
const okId = id => typeof id === "string" && id.length < 400 && !/["\r\n\0]/.test(id);
const openAumid = id => { if (okId(id) && process.platform === "win32") spawn("explorer.exe", ["shell:AppsFolder\\" + id], { detached: true, stdio: "ignore" }).unref(); };
let tbCache = { t: 0, v: [] };
const expandEnv = x => String(x || "").replace(/%([^%]+)%/g, (m, k) => process.env[k] || process.env[k.toUpperCase()] || m);
// ID folder-pengetahuan Windows yang dipakai AppID aplikasi Win32 di Menu Mulai ("{GUID}\Folder\app.exe") -> jalur nyata
const KNOWN_DIRS = { "6D809377-6AF0-444B-8957-A3773F02200E": process.env.ProgramW6432 || PF, "7C5A40EF-A0FB-4BFC-874A-C0F2E0B9FA8E": PF86, "905E63B6-C1BF-494E-B29C-65B732D3D21A": PF,
  "1AC14E77-02E7-4E5D-B744-2EB1AE5198B7": path.join(WINDIR, "System32"), "D65231B0-B2F1-4857-A4CE-A8E7C6EA7D27": path.join(WINDIR, "SysWOW64"), "F38BF404-1D43-42F2-9305-67DE0B28FC23": WINDIR,
  "F1B32785-6FBA-4FCF-9D55-7B8E7F157091": process.env.LOCALAPPDATA || "", "3EB685DB-65F9-4CF6-A03A-E3EF65729F3D": process.env.APPDATA || "", "62AB5D82-FDC1-4DC3-A9DD-070D1D495D97": process.env.ProgramData || "C:\\ProgramData",
  "5E6C858F-0E22-4760-9AFE-EA3317B67173": os.homedir() };
function appIdPath(id) {
  id = String(id || ""); const m = /^\{([0-9A-Fa-f-]{36})\}[\\/]?(.*)$/.exec(id);
  if (m) { const b = KNOWN_DIRS[m[1].toUpperCase()]; if (b && m[2]) { const q = path.join(b, m[2]); if (fs.existsSync(q)) return q; } return ""; }
  try { return fs.existsSync(id) ? id : ""; } catch { return ""; }
}
const AUMID_RE = /[A-Za-z0-9][A-Za-z0-9.\-]{2,}_[a-z0-9]{13}![A-Za-z0-9._\-]+/g;
// string di dalam blob biner: UTF-16LE pada dua penjajaran byte, lengkap dengan posisi byte-nya
function blobHits(buf, re) {
  const out = []; for (const off of [0, 1]) { if (buf.length <= off + 1) continue; const txt = buf.subarray(off, buf.length - ((buf.length - off) % 2)).toString("utf16le"); let m; re.lastIndex = 0; while ((m = re.exec(txt))) out.push({ s: m[0], pos: off + m.index * 2 }); }
  return out.sort((x, y) => x.pos - y.pos);
}
// huruf sampah di depan hasil regex (byte panjang/penanda yang kebetulan terbaca huruf) dipangkas sampai cocok dengan AUMID yang dikenal Menu Mulai
const trimAumid = (m, known) => { for (let i = 0; i < Math.min(10, m.length); i++) { const c = m.slice(i); if (!c.includes("_")) break; if (known(c.toLowerCase())) return c; } return ""; };
// Pin taskbar Store/UWP (dan urutan taskbar yang sebenarnya) hanya ada di registri HKCU\...\Explorer\Taskband, bukan di folder pintasan. Dibaca async: tidak memblokir.
let regPins = [], regTxt = null, regSig = "";
function readTaskband() {
  if (process.platform !== "win32") return;
  execFile("reg.exe", ["query", "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Taskband"], { windowsHide: true, timeout: 6000, maxBuffer: 8e6 }, async (err, out) => {
    try {
      if (err || !out) return; const bufs = [], re = /^\s*(?:Favorites|FavoritesResolve)\s+REG_BINARY\s+([0-9A-Fa-f]+)/gm; let m;
      while ((m = re.exec(String(out)))) { try { bufs.push(Buffer.from(m[1], "hex")); } catch {} }
      if (!bufs.length) return; const blob = Buffer.concat(bufs), apps = await loadApps(); if (!apps.length) return; // tanpa daftar aplikasi Menu Mulai tidak ada cara memastikan AUMID valid
      const byId = new Map(apps.map(a => [String(a.AppID).toLowerCase(), a])), seenId = new Set(), list = [];
      for (const h of blobHits(blob, AUMID_RE)) { const c = trimAumid(h.s, k => byId.has(k)), a = c && byId.get(c.toLowerCase()); if (!a || seenId.has(c.toLowerCase())) continue; seenId.add(c.toLowerCase()); list.push({ aumid: a.AppID, name: a.Name, pos: h.pos }); }
      regTxt = [0, 1].map(off => ({ off, s: blob.subarray(off, blob.length - ((blob.length - off) % 2)).toString("utf16le").toLowerCase() }));
      const sig = JSON.stringify(list.map(x => x.aumid)); regPins = list;
      if (sig !== regSig) { regSig = sig; tbCache.t = 0; schedDock(true); }
    } catch {}
  });
}
function taskbarPins() {
  if (process.platform !== "win32") return []; if (Date.now() - tbCache.t < 15000) return tbCache.v.map(x => ({ ...x }));
  tbCache = { t: Date.now(), v: taskbarPinsRaw() }; return tbCache.v.map(x => ({ ...x }));
}
function taskbarPinsRaw() {
  if (process.platform !== "win32") return [];
  let files = []; try { files = fs.readdirSync(TB_DIR).filter(f => /\.lnk$/i.test(f)).map(f => { const p = path.join(TB_DIR, f); let t = 0; try { const st = fs.statSync(p); t = st.birthtimeMs || st.mtimeMs; } catch {} return { p, t }; }).sort((a, b) => a.t - b.t); } catch { files = []; }
  const out = files.map(({ p }) => { let l = {}; try { l = shell.readShortcutLink(p); } catch {}
    const t = expandEnv(l.target), ext = path.extname(t).toLowerCase(), m = /shell:appsfolder\\([^"\r\n]+)/i.exec(l.args || ""), isExpl = /explorer\.exe$/i.test(t);
    let aumid = String((m && m[1]) || l.appUserModelId || "").trim();
    if (!aumid && !t) { try { for (const h of blobHits(fs.readFileSync(p), AUMID_RE)) { const c = appCache.length ? trimAumid(h.s, k => appCache.some(a => String(a.AppID).toLowerCase() === k)) : h.s; if (c) { aumid = c; break; } } } catch {} } // pintasan UWP tanpa target: AUMID ada di property store .lnk
    return { name: path.basename(p, ".lnk"), lnk: p, path: ext === ".exe" ? t : "", exe: ext === ".exe" && !isExpl ? path.basename(t, ext) : isExpl && !m ? "explorer" : "", aumid, iconFile: expandEnv(l.icon || "").replace(/,\s*-?\d+$/, ""), iconIdx: +l.iconIndex || 0, src: "taskbar" }; });
  const have = new Set(out.map(e => e.aumid.toLowerCase()).filter(Boolean));
  for (const r of regPins) if (!have.has(r.aumid.toLowerCase())) { have.add(r.aumid.toLowerCase()); out.push({ name: r.name, lnk: "", path: "", exe: "", aumid: r.aumid, iconFile: "", iconIdx: 0, src: "taskbar", pos: r.pos }); }
  if (regTxt) { // urutkan menurut urutan taskbar sebenarnya (posisi nama di blob Taskband); yang tak ditemukan tetap di belakang sesuai urutan semula
    for (const e of out) if (e.pos === undefined) { const nm = (e.lnk ? path.basename(e.lnk, ".lnk") : e.name).toLowerCase(); if (nm.length < 3) continue; let best = Infinity; for (const { off, s: txt } of regTxt) { const i = txt.indexOf(nm); if (i >= 0) best = Math.min(best, off + i * 2); } if (best < Infinity) e.pos = best; }
    out.sort((a, b) => (a.pos ?? 1e12) - (b.pos ?? 1e12));
  }
  return out;
}
// v1.6.0: tiap jendela nyata (EnumWindows) dikelompokkan per aplikasi: { name, k, path, aum, h, wins:[{h,title,min}], fg }. Satu aplikasi bisa punya banyak jendela.
function running() {
  const m = new Map(), mins = new Set([].concat(lastSys.winm || []).map(String)), fgh = String(lastSys.fgh || "");
  for (const w of [].concat(lastSys.winx || [])) { const a = String(w).split("|"); if (a.length < 7) continue; const name = a[0], id = +a[1], h = a[2], pth = a[3], min = a[4] === "1", aum = String(a[5] || "").toLowerCase(), title = a.slice(6).join("|"), k = nrm(name);
    if (!k || SKIP_RUN.has(k) || /^(program manager|windows input experience|microsoft text input application)$/i.test(title)) continue;
    let r = m.get(k); if (!r) { r = { name, id, h, path: pth, title, k, aum, wins: [], fg: false }; m.set(k, r); }
    if (!r.aum && aum) r.aum = aum; if (!r.path && pth) r.path = pth;
    r.wins.push({ h, title, min }); if (h === fgh && !min) { r.fg = true; r.h = h; r.title = title; } }
  return [...m.values()];
}
// nama di dock -> nama proses yang berbeda (mis. "Microsoft Edge" = msedge, "Kalkulator" = CalculatorApp)
const ALIAS = { edge: "msedge", microsoftedge: "msedge", kalkulator: "calculatorapp", calculator: "calculatorapp", terminal: "windowsterminal", windowsterminal: "windowsterminal", fileexplorer: "explorer", filemanager: "explorer", visualstudiocode: "code", vscode: "code", word: "winword", microsoftword: "winword", excel: "excel", microsoftexcel: "excel", powerpoint: "powerpnt", microsoftpowerpoint: "powerpnt", microsoftteams: "msteams", teams: "msteams", googlechrome: "chrome", mozillafirefox: "firefox", paint: "mspaint", zoomworkplace: "zoom", obsstudio: "obs64", obs: "obs64", foto: "microsoftphotos", photos: "microsoftphotos", pengaturan: "systemsettings", settings: "systemsettings", commandprompt: "cmd", taskmanager: "taskmgr", pemutarmedia: "wmplayer", mediaplayer: "wmplayer" };
const pinMatch = (e, r) => {
  const ea = String(e.aumid || "").toLowerCase();
  if (ea && r.aum && (ea === r.aum || ea.split("!")[0] === r.aum.split("!")[0])) return true; // aplikasi Store/UWP: cocok lewat AUMID/paket, bukan tebakan nama
  if (e.exe && nrm(e.exe) === r.k) return true; if (e.path && nrm(path.basename(e.path)) === r.k) return true;
  const n = nrm(e.name); if (!n) return false; const al = ALIAS[n]; if (al && nrm(al) === r.k) return true;
  return n.length >= 4 && r.k.length >= 3 && (r.k.includes(n) || n.includes(r.k));
};
const iconCache = new Map(), iconTry = new Map(); let dockPushT = 0, lastItems = [], dockSig = "";
const letterOf = n => (String(n || "?").trim().charAt(0) || "?").toUpperCase();
const hue = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
async function fileIcon(p) {
  if (!p || !fs.existsSync(p)) return "";
  try { const t = await nativeImage.createThumbnailFromPath(p, { width: 64, height: 64 }); if (!t.isEmpty()) return t.toDataURL(); } catch {}
  try { const i = await app.getFileIcon(p, { size: "large" }); if (!i.isEmpty()) return i.toDataURL(); } catch {} return "";
}
const uwpCache = new Map();
function uwpIcon(id) {
  if (uwpCache.has(id)) return uwpCache.get(id);
  const pr = new Promise(res => sys.uwpIcon(id, async f => { if (!f || !fs.existsSync(f)) return res(""); try { const im = nativeImage.createFromPath(f); res(im.isEmpty() ? "" : im.resize({ width: 64, height: 64, quality: "best" }).toDataURL()); } catch { res(""); } }));
  uwpCache.set(id, pr); pr.then(v => { if (!v) setTimeout(() => uwpCache.delete(id), 60000); }); return pr;
}
const dataUrl = b => (b && b.length > 80 ? "data:image/png;base64," + b : "");
// Urutan: (1) petak aplikasi Store/UWP dari shell, (2) ikon khusus pada pintasan (mis. profil Chrome), (3) ikon exe, (4) item AppsFolder Win32, (5) pintasan itu sendiri.
// Setiap langkah punya cadangan; huruf hanya muncul bila semuanya gagal.
async function resolveIcon(e) {
  let u = ""; const id = e.aumid || "", p = e.path || appIdPath(id) || e.rpath || "";
  if (id.includes("!")) { u = dataUrl(await sys.iconShell("shell:AppsFolder\\" + id)); if (!u) u = await uwpIcon(id); }
  if (!u && e.iconFile && fs.existsSync(e.iconFile) && (!p || path.resolve(e.iconFile).toLowerCase() !== path.resolve(p).toLowerCase() || e.iconIdx)) u = dataUrl(await sys.iconFile(e.iconFile, e.iconIdx || 0));
  if (!u && p) u = await fileIcon(p);
  if (!u && p) u = dataUrl(await sys.iconShell(p));
  if (!u && id && !id.includes("!")) u = dataUrl(await sys.iconShell("shell:AppsFolder\\" + id));
  if (!u && e.lnk) { u = dataUrl(await sys.iconShell(e.lnk)); if (!u) u = await fileIcon(e.lnk); }
  return u;
}
async function iconById(id) { // untuk hasil pencarian: AppID UWP ("pkg!app") atau Win32 ("{GUID}\...\app.exe", jalur, atau nama bebas)
  let u = ""; if (id.includes("!")) { u = dataUrl(await sys.iconShell("shell:AppsFolder\\" + id)); return u || uwpIcon(id); }
  const p = appIdPath(id); if (p) u = await fileIcon(p); return u || dataUrl(await sys.iconShell("shell:AppsFolder\\" + id));
}
function iconFor(e) {
  if (iconCache.has(e.key)) return iconCache.get(e.key);
  const t = iconTry.get(e.key) || 0; if (Date.now() - t > 30000 && !iconTry.has(e.key + "!")) { iconTry.set(e.key, Date.now()); iconTry.set(e.key + "!", 1);
    resolveIcon(e).then(u => { iconTry.delete(e.key + "!"); if (u) { iconCache.set(e.key, u); schedDock(true); } }).catch(() => iconTry.delete(e.key + "!")); }
  return "";
}
function dockEntries() {
  const hide = new Set(S.dockHide || []), out = [], seen = new Set(), runs = running(), used = new Set();
  const base = [...(S.dockSync !== false ? taskbarPins() : []), ...pins().map(x => ({ name: x.name, path: /\.lnk$/i.test(x.path) ? "" : x.path, lnk: /\.lnk$/i.test(x.path) ? x.path : "", exe: /\.lnk$/i.test(x.path) ? "" : path.basename(x.path, path.extname(x.path)), aumid: x.aumid || "", iconFile: "", iconIdx: 0, src: "manual" }))];
  if (!base.length) DEFAULT_PINS.filter(p => fs.existsSync(p[1])).forEach(([name, p]) => base.push({ name, path: p, exe: path.basename(p, path.extname(p)), aumid: "", iconFile: "", iconIdx: 0, src: "default" }));
  for (const e of base) {
    // kunci unik per pin taskbar: beberapa pin boleh memakai exe yang sama (mis. profil Chrome berbeda); pin manual yang kembar dengan pin taskbar tetap dibuang
    let k = "p:" + nrm(e.exe || e.name);
    if (seen.has(k)) { if (e.src !== "taskbar") continue; k += "-" + (nrm(e.lnk ? path.basename(e.lnk, ".lnk") : e.name || e.aumid) || "x"); let n = 2, k0 = k; while (seen.has(k)) k = k0 + n++; }
    seen.add(k); e.key = k; if (hide.has(k)) continue;
    const r = runs.find(x => !used.has(x.k) && pinMatch(e, x)); if (r) used.add(r.k); e.run = !!r; e.h = r ? r.h : ""; e.rn = r ? r.name : ""; e.rpath = r ? r.path : ""; e.wins = r ? r.wins : []; e.fg = r ? r.fg : false; e.pinned = true; out.push(e); }
  for (const r of runs) { if (used.has(r.k)) continue; const key = "r:" + r.k; if (hide.has(key) || seen.has(key)) continue; out.push({ key, name: r.name.replace(/\.exe$/i, ""), path: r.path, exe: r.name, rpath: r.path, aumid: "", run: true, h: r.h, wins: r.wins, fg: r.fg, pinned: false, src: "run" }); }
  return out;
}
function dockView() {
  lastItems = dockEntries();
  const items = [{ music: true, name: "Musik", key: "music" }], pinned = lastItems.filter(e => e.pinned), temp = lastItems.filter(e => !e.pinned);
  const mk = e => { const w = e.wins || []; return { key: e.key, name: e.name, icon: iconFor(e), letter: letterOf(e.name), hue: hue(e.name), run: !!e.run, pinned: !!e.pinned, exe: e.rn || e.exe || "", h: e.h || "", n: w.length, fg: !!e.fg, min: w.length > 0 && w.every(x => x.min) }; };
  return [...items, ...pinned.map(mk), ...(temp.length ? [{ sep: true, key: "sep" }] : []), ...temp.slice(0, 9).map(mk)];
}
function schedDock(force) {
  clearTimeout(dockPushT); dockPushT = setTimeout(() => { if (!dockWin || dockWin.isDestroyed()) return; const v = dockView(), sig = dsig(v); if (force || sig !== dockSig) { dockSig = sig; sendDock("dock:items", v); } }, force ? 40 : 250);
}
const dsig = v => JSON.stringify(v.map(x => [x.key, x.run, !!x.icon, x.n, x.fg, x.min]));
const dockList = async () => { const v = dockView(); dockSig = dsig(v); return v; };
// buka aplikasinya, berurutan sampai ada yang berhasil: pintasan (.lnk) -> AppID shell (UWP/Win32 Menu Mulai) -> jalur exe (openPath, lalu cmd start) -> cari namanya di daftar Menu Mulai.
// Gagal semua = ikon di dock bergetar (dock:fail), bukan diam saja.
async function openEntry(e) {
  const oneOf = async fn => { try { return await fn(); } catch { return false; } };
  if (e.lnk && fs.existsSync(e.lnk) && await oneOf(async () => !(await shell.openPath(e.lnk)))) return true;
  if (e.aumid && okId(e.aumid)) { openAumid(e.aumid); return true; }
  const p = e.path || e.rpath || appIdPath(e.aumid || "");
  if (p && fs.existsSync(p)) {
    if (await oneOf(async () => !(await shell.openPath(p)))) return true;
    if (await oneOf(async () => { spawn("cmd.exe", ["/c", "start", "", p], { detached: true, stdio: "ignore", windowsHide: true }).unref(); return true; })) return true;
  }
  const n = nrm(e.name), apps = n ? await oneOf(() => loadApps()) : [];
  const a = Array.isArray(apps) && (apps.find(x => nrm(x.Name) === n) || (n.length >= 4 && apps.find(x => nrm(x.Name).includes(n) || n.includes(nrm(x.Name)))));
  if (a && okId(a.AppID)) { openAumid(a.AppID); return true; }
  sendDock("dock:fail", e.key); return false;
}
// klik ikon: belum jalan = buka; 1 jendela = fokus (atau minimalkan bila sedang aktif, seperti taskbar); banyak jendela = bergilir (daftar jendela ditampilkan renderer dock)
function launchEntry(e) {
  const w = (e.wins || []).filter(x => /^\d+$/.test(String(x.h)) && +x.h > 0); if (!e.run || !w.length) return openEntry(e);
  if (w.length === 1) { if (e.fg && !w[0].min) return sys.minWin(w[0].h); return sys.focus(w[0].h, ok => { if (!ok) openEntry(e); }); }
  const i = w.findIndex(x => String(x.h) === String(lastSys.fgh)), nx = w[(i + 1) % w.length]; sys.focus(nx.h, ok => { if (!ok) openEntry(e); });
}
// pencarian aplikasi (Menu Mulai) untuk dock
let appCache = [], appAt = 0;
const loadApps = () => new Promise(res => { if (appCache.length && Date.now() - appAt < 600000) return res(appCache); sys.startApps(l => { if (l.length) { appCache = l; appAt = Date.now(); } res(appCache); }); });

/* ---------- status untuk kolom ke-3 dock (Wi-Fi, baterai, suara, mic/kamera) ---------- */
const online = () => { try { return Object.values(os.networkInterfaces()).flat().some(i => i && !i.internal && i.family === "IPv4" && !/^169\.254/.test(i.address)); } catch { return false; } };
const statusObj = () => ({ wifi: netSt.wifi, ssid: netSt.ssid, bt: netSt.bt, net: online(), bat: lastSys.bat, ac: lastSys.ac, vol: lastSys.vol, vmute: lastSys.vmute, mic: !!lastSys.mic, cam: !!lastSys.cam, micmute: !!lastSys.micmute });
function pushStatus(force) { if (!dockWin || dockWin.isDestroyed()) return; const o = statusObj(), sig = JSON.stringify(o); if (!force && sig === stSig) return; stSig = sig; sendDock("dock:status", o); }
const pollNet = () => { if (!dockWin || dockWin.isDestroyed() || !sys) return; sys.radios(r => { netSt = { wifi: r.wifi ?? null, ssid: r.ssid || "", bt: r.bt ?? null }; pushStatus(); }); };

/* ---------- widget jam (jendela transparan kecil di desktop; tidak selalu di atas) ---------- */
function widPlace(w, h) { const d = display(), a = d.workArea, p = S.clockPos && isFinite(S.clockPos.x) ? S.clockPos : { x: a.x + 64, y: a.y + 110 };
  const x = Math.round(Math.max(a.x - w + 80, Math.min(a.x + a.width - 80, p.x))), y = Math.round(Math.max(a.y, Math.min(a.y + a.height - 60, p.y))); return { x, y, width: w, height: h }; }
function syncWidget() {
  if (S.clockOn !== false && !widWin) {
    const b = widPlace(460, 280);
    widWin = new BrowserWindow({ ...b, transparent: true, frame: false, resizable: false, movable: false, skipTaskbar: true, hasShadow: false, focusable: false, alwaysOnTop: false, show: false, backgroundColor: "#00000000", webPreferences: { preload: path.join(__dirname, "renderer", "widget-preload.js"), contextIsolation: true } });
    widWin.setIgnoreMouseEvents(true, { forward: true }); widWin.loadFile(path.join(__dirname, "renderer", "widget.html"));
    widWin.once("ready-to-show", () => { if (widWin && !widWin.isDestroyed()) { widWin.showInactive(); widWin.blur(); } }); widWin.on("closed", () => (widWin = null));
  } else if (S.clockOn === false && widWin) { try { widWin.close(); } catch {} widWin = null; }
}
ipcMain.handle("widget:get", () => pub());
ipcMain.on("widget:ignore", (_, b) => widWin && !widWin.isDestroyed() && widWin.setIgnoreMouseEvents(!!b, { forward: true }));
ipcMain.on("widget:size", (_, o) => { if (!widWin || widWin.isDestroyed() || !o) return; const w = Math.max(120, Math.min(1200, Math.round(+o.w || 460))), h = Math.max(80, Math.min(900, Math.round(+o.h || 280))), b = widWin.getBounds(), a = display().workArea, x = Math.max(a.x, Math.min(b.x, a.x + a.width - w)), y = Math.max(a.y, Math.min(b.y, a.y + a.height - h)); if (b.width !== w || b.height !== h) widWin.setBounds({ x, y, width: w, height: h }); }); // digeser masuk layar bila membesar di dekat tepi
ipcMain.on("widget:move", (_, o) => { if (!widWin || widWin.isDestroyed() || !o) return; const b = widWin.getBounds(), p = widPlace(b.width, b.height), nx = Math.round(+o.x), ny = Math.round(+o.y); if (!isFinite(nx) || !isFinite(ny)) return; const a = display().workArea; widWin.setPosition(Math.max(a.x - b.width + 80, Math.min(a.x + a.width - 80, nx)), Math.max(a.y, Math.min(a.y + a.height - 60, ny))); });
ipcMain.on("widget:moved", () => { if (!widWin || widWin.isDestroyed()) return; const b = widWin.getBounds(); S.clockPos = { x: b.x, y: b.y }; save(); });
ipcMain.on("widget:pos", (_, o) => { if (!widWin || widWin.isDestroyed()) return; const b = widWin.getBounds(); sendWid("widget:bounds", b); });
ipcMain.handle("widget:bounds", () => (widWin && !widWin.isDestroyed() ? widWin.getBounds() : null));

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
<style>body{font:16px system-ui;background:#f5e9d7;color:#3b0a1c;margin:0;padding:20px}h1{font-size:22px;color:#6b0f2d}button,label.b{display:block;width:100%;padding:14px;border-radius:14px;border:0;background:#6b0f2d;color:#fff3e6;font:600 16px system-ui;margin:10px 0;text-align:center;box-sizing:border-box}label.b.g{background:#fff;color:#6b0f2d;border:1.5px solid #6b0f2d}textarea{width:100%;height:90px;border-radius:12px;border:1px solid #bbb;padding:10px;font:16px system-ui;box-sizing:border-box}a{display:block;padding:12px;background:#fff;border-radius:12px;margin:6px 0;color:#3b0a1c;text-decoration:none;word-break:break-all}#m{color:#166534;min-height:22px}#pv{display:flex;gap:8px;flex-wrap:wrap}#pv img,#pv i{width:76px;height:76px;object-fit:cover;border-radius:10px;background:#e3d2b8;display:grid;place-items:center;font:600 11px system-ui;font-style:normal;overflow:hidden;text-align:center}.tx{display:flex;gap:8px;align-items:flex-start;background:#fff;border-radius:12px;margin:6px 0;padding:10px}.tx span{flex:1;white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text;max-height:140px;overflow:auto}.tx button{width:auto;margin:0;padding:8px 12px;font-size:14px}</style>
<h1>Luti'o ⇄ HP</h1><p id=m></p><label class=b>Pilih foto / file<input id=f type=file multiple hidden></label><label class="b g">Ambil foto dengan kamera<input id=c type=file accept="image/*" capture=environment hidden></label>
<div id=pv></div><button id=go hidden>Kirim</button>
<textarea id=t placeholder="Teks untuk laptop"></textarea><button id=s>Kirim teks</button><h1>Dari laptop</h1><div id=l>…</div>
<script>const T=${JSON.stringify(t)},m=s=>document.getElementById('m').textContent=s;let Q=[];
const pick=e=>{Q=[...e.target.files];pv.innerHTML=Q.map(x=>x.type.startsWith('image/')?'<img src="'+URL.createObjectURL(x)+'">':'<i>'+x.name.slice(0,18)+'</i>').join('');go.hidden=!Q.length;go.textContent='Kirim '+Q.length+' file';e.target.value=''};f.onchange=pick;c.onchange=pick;
go.onclick=async()=>{go.disabled=true;for(const x of Q){m('Mengirim '+x.name+'…');await fetch('/up?t='+T,{method:'POST',headers:{'x-name':encodeURIComponent(x.name||'foto.jpg')},body:x});}m('Terkirim ✓');Q=[];pv.innerHTML='';go.hidden=true;go.disabled=false};
s.onclick=async()=>{await fetch('/txt?t='+T,{method:'POST',body:t.value});t.value='';m('Teks terkirim ✓')};
const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cp=s=>{try{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0';document.body.appendChild(a);a.select();a.setSelectionRange(0,1e6);document.execCommand('copy');a.remove();m('Teks disalin ✓')}catch(e){m('Tekan lama teks untuk menyalin')}};
let last='',X=[];
const ld=()=>fetch('/out?t='+T).then(r=>r.json()).then(a=>{const j=JSON.stringify(a);if(j===last)return;last=j;X=a;l.innerHTML=a.length?a.map((o,i)=>o.k==='t'?'<div class=tx><span>'+E(o.x)+'</span><button data-c='+i+'>Salin</button></div>':'<a href="'+o.u+'&t='+T+'" download>'+E(o.n)+'</a>').join(''):'(kosong)'}).catch(()=>{});
l.onclick=e=>{const b=e.target.closest('[data-c]');if(b)cp(X[+b.dataset.c].x)};
ld();setInterval(()=>{if(!document.hidden)ld()},3000);</script>`;
const IMG_RE = /\.(jpe?g|png|webp|gif|bmp)$/i;
function imgData(f, max = 260, q = 74) { try { if (!IMG_RE.test(f)) return ""; const im = nativeImage.createFromPath(f); if (im.isEmpty()) return ""; const z = im.getSize(), k = Math.min(1, max / Math.max(z.width, z.height)); return "data:image/jpeg;base64," + im.resize({ width: Math.max(1, Math.round(z.width * k)), height: Math.max(1, Math.round(z.height * k)), quality: "good" }).toJPEG(q).toString("base64"); } catch { return ""; } }
/* v1.5.0: laptop -> HP. Kotak keluar (file & teks) yang tampil di halaman HP dan diperbarui otomatis tiap 3 dtk. Hanya hidup selama Sambung HP menyala. */
let outbox = [], outSeq = 0;
const outView = () => outbox.map(o => ({ id: o.id, kind: o.kind, name: o.kind === "teks" ? o.text.slice(0, 60) : o.name }));
const outPage = () => [...outbox.map(o => o.kind === "teks" ? { k: "t", n: o.text.slice(0, 40), x: o.text } : { k: "f", n: o.name, u: "/dl2?id=" + o.id }), ...shelf.map((p, i) => ({ k: "f", n: path.basename(p), u: "/dl?i=" + i }))];
function phoneSend(items) {
  if (!phone) return { ok: false, added: 0, list: [] };
  let added = 0;
  for (const it of items || []) {
    if (it && it.kind === "teks") { const text = String(it.text || "").slice(0, 20000); if (text.trim()) { outbox.unshift({ id: "o" + (++outSeq), kind: "teks", text }); added++; } }
    else if (it && it.path) { try { if (fs.statSync(it.path).isFile()) { outbox.unshift({ id: "o" + (++outSeq), kind: "file", name: path.basename(it.path), path: it.path }); added++; } } catch {} }
  }
  outbox = outbox.slice(0, 30); return { ok: true, added, list: outView() };
}
function sendFile(res, p, onDone) {
  if (!p || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  let sz = 0; try { sz = fs.statSync(p).size; } catch {}
  res.writeHead(200, { "content-type": "application/octet-stream", "content-disposition": "attachment; filename*=UTF-8''" + encodeURIComponent(path.basename(p)), ...(sz ? { "content-length": sz } : {}) });
  res.on("finish", () => onDone && onDone()); fs.createReadStream(p).pipe(res);
}
const phoneEntry = e => ({ ...e, thumb: e.kind === "file" ? imgData(e.path) : "" });
async function phoneStart() {
  if (phone) return phone.info; const token = crypto.randomBytes(8).toString("hex");
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, "http://x"); if (u.searchParams.get("t") !== token) { res.writeHead(403); return res.end("forbidden"); }
    if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(PAGE(token)); }
    if (u.pathname === "/list") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify(shelf.map(p => path.basename(p)))); }
    if (u.pathname === "/out") { res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); return res.end(JSON.stringify(outPage())); }
    if (u.pathname === "/dl") { const p = shelf[+u.searchParams.get("i")]; return sendFile(res, p, () => p && send("phone", { kind: "diambil", name: path.basename(p), t: Date.now() })); }
    if (u.pathname === "/dl2") { const o = outbox.find(x => x.id === u.searchParams.get("id") && x.kind === "file"); return sendFile(res, o && o.path, () => o && send("phone", { kind: "diambil", name: o.name, t: Date.now() })); }
    if (u.pathname === "/txt" && req.method === "POST") { let b = ""; req.on("data", c => (b += c)); req.on("end", () => { lastClip = b; clipboard.writeText(b); send("phone", { kind: "teks", name: b.slice(0, 60), t: Date.now() }); res.end("ok"); }); return; }
    if (u.pathname === "/up" && req.method === "POST") { const dir = path.join(app.getPath("downloads"), "Lutio"); fs.mkdirSync(dir, { recursive: true });
      const name = path.basename(decodeURIComponent(req.headers["x-name"] || "file")), f = path.join(dir, name), ws = fs.createWriteStream(f); req.pipe(ws); ws.on("finish", () => { const e = { kind: "file", name, path: f, t: Date.now() }; S.phoneLog = [e, ...(S.phoneLog || []).filter(x => x.path !== f)].slice(0, 14); save(); send("phone", phoneEntry(e)); res.end("ok"); }); return; }
    res.writeHead(404); res.end();
  });
  await new Promise(r => srv.listen(0, "0.0.0.0", r));
  const url = `http://${lanIP()}:${srv.address().port}/?t=${token}`; phone = { srv, info: { url, qr: await QRCode.toDataURL(url, { margin: 1, width: 260 }) } }; return phone.info;
}
const phoneStop = () => { phone && phone.srv.close(); phone = null; outbox = []; };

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
ipcMain.on("alert:live", (_, on) => { on = !!on; if (on === alertLive) return; alertLive = on; if (on && win && !win.isDestroyed()) { try { win.moveTop(); } catch {} hovSince0(); } evalFs(); applyVis();
  try { if (on) globalShortcut.register("Control+Alt+X", () => send("alert-stop")); else globalShortcut.unregister("Control+Alt+X"); } catch {} }); // Ctrl+Alt+X = hentikan adzan / tutup notifikasi (hanya terdaftar selama notifikasi tampil)
ipcMain.on("isl:rect", (_, r) => { if (r && isFinite(r.w)) hit = { x: +r.x, y: +r.y, w: +r.w, h: +r.h }; });
ipcMain.on("settings:open", (_, pg) => openSettings(pg));
ipcMain.on("focus", () => win.focus());
const bundledAdzan = () => { const f = path.join(__dirname, "assets", "adzan.mp3"); return fs.existsSync(f) ? f : ""; };
H("settings:get", () => pub());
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
  if ("dockOn" in p) { syncDock(); syncReserve(); }
  if ("clockOn" in p) syncWidget();
  if ("hideWinOsd" in p || "osdOn" in p || "osdPre" in p) syncOsd();
  if ("dockReserve" in p) syncReserve(); if ("reservePx" in p) syncReserve(350);
  if ("dockSync" in p || "dockHide" in p) schedDock(true);
  if ("hideTaskbar" in p) setTaskbar(!!p.hideTaskbar);
  if ("monitor" in p || "size" in p || "sizeAuto" in p || "pos" in p) { place(); placeDock(); if ("monitor" in p) syncReserve(600); }
  if ("pinned" in p) schedDock(true);
  if ("vis" in p || "hideFs" in p || "fsMusic" in p) { evalFs(); applyVis(); }
  if ("appRules" in p || "appRulesOn" in p) evalApp();
  broadcast(); return S; });
const broadcast = () => { const d = pub(); send("settings:changed", d); sendDock("settings:changed", d); sendWid("settings:changed", d); if (setWin && !setWin.isDestroyed()) setWin.webContents.send("settings:changed", d); };
H("update:state", () => upd.state());
ipcMain.on("update:check", () => upd.check()); ipcMain.on("update:download", () => upd.download()); ipcMain.on("update:install", () => upd.install());
H("app:info", () => ({ version: app.getVersion(), electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node }));
H("settings:reset", () => { const keep = { aiName: S.aiName, aiUser: S.aiUser, aiIdentity: S.aiIdentity, aiRules: S.aiRules, geminiKey: S.geminiKey, groqKey: S.groqKey, cerebrasKey: S.cerebrasKey, mistralKey: S.mistralKey, openrouterKey: S.openrouterKey, todos: S.todos, shelf: S.shelf, notes: S.notes }; S = { ...DEF, ...keep }; save(); dropReserve(); setTaskbar(false); sys.fx(1, 0); syncOsd(); place(); placeDock(); syncDock(); syncReserve(); evalFs(); evalApp(); broadcast(); return S; });
ipcMain.on("lyr:reset", () => { S.lyrOff = {}; save(); broadcast(); });
ipcMain.on("adzan:test", () => send("adzan-test"));
ipcMain.on("shell:open", (_, u) => { if (/^https:\/\//.test(String(u))) shell.openExternal(u); });
ipcMain.on("media:cmd", (_, c) => sys.mediaKey(c));
ipcMain.on("media:seek", (_, s) => sys.seek(s));
ipcMain.on("vol", (_, v) => { v = Math.round(+v); if (!isFinite(v)) return; guardVol(); v = Math.max(0, Math.min(100, v)); if (lastSys.vmute && v > 0) { sys.setMute(0, false); lastSys.vmute = false; } lastSys.vol = v; sys.setVol(v); });
ipcMain.on("micmute", (_, m) => sys.setMute(1, m));
// v1.6.0: kontrol rapat dari Luti'o. Zoom lewat UI Automation, Teams/Meet lewat pintasan; mic gagal = cadangan: bisukan mikrofon sistem
const MEETWIN = [["zoom", /^zoom$/i, /zoom meeting|zoom workplace/i], ["teams", /teams/i, /meeting|rapat|\| microsoft teams/i], ["meet", /chrome|msedge|firefox|brave|opera|vivaldi/i, /meet - |google meet/i]];
function meetWin() { for (const w of [].concat(lastSys.winx || [])) { const a = String(w).split("|"); if (a.length < 7) continue; const m = MEETWIN.find(x => x[1].test(a[0]) && x[2].test(a.slice(6).join("|"))); if (m) return { app: m[0], h: a[2] }; } return null; }
H("meet:ctl", o => new Promise(res => { const mw = meetWin(), act = o && ["state", "mic", "cam"].includes(o.act) ? o.act : "state"; if (!mw) return res({ ok: false, none: true });
  sys.meet(mw.app, act, mw.h, r => { if (!r.ok && act === "mic") { const m = !lastSys.micmute; sys.setMute(1, m); lastSys.micmute = m; return res({ ok: true, via: "sys", app: mw.app, mic: m ? "muted" : "live", cam: "" }); } res({ ...r, app: mw.app }); }); }));
ipcMain.on("sys:vmute", (_, m) => { guardVol(); sys.setMute(0, !!m); lastSys.vmute = !!m; send("sys", lastSys); pushStatus(); });
H("lyrics", q => NET.lyrics(q)); // v1.5.3: persona AI tersimpan di setelan (tidak hilang saat update); hanya dipakai untuk Tanya, bukan Terjemah
const persona = () => { const c = (v, n) => String(v || "").trim().slice(0, n), nm = c(S.aiName, 60), us = c(S.aiUser, 60), id = c(S.aiIdentity, 1500), rl = c(S.aiRules, 1500); if (!nm && !us && !id && !rl) return ""; return ["Kamu adalah asisten di aplikasi Luti'o. Berikut pengaturan tetap dari pemilik; ini FAKTA yang kamu ketahui dan harus kamu pakai di setiap jawaban, tanpa menyebut bahwa ini pengaturan:", nm && `Namamu: ${nm}. Jika ditanya siapa dirimu atau namamu, jawab ${nm}.`, us && `Nama pengguna yang kamu layani: ${us}. Jika ditanya siapa nama pengguna atau "namaku", jawab ${us}; sapa dengan nama itu bila wajar.`, id && `Identitas dan kepribadianmu: ${id}`, rl && `Aturan yang harus kamu ikuti (termasuk apa yang dilakukan bila ditanya hal tertentu): ${rl}`].filter(Boolean).join("\n"); };
H("ai", (p, o) => NET.ai(S, p, o === true || (o && o.persona) ? persona() : "")); H("ai:last", () => NET.last()); H("ai:test", () => NET.test(S)); H("convert", (a, f, t) => NET.convert(a, f, t));
H("weather", () => NET.weather(S.lat, S.lng)); H("holidays", y => NET.holidays(y));
H("cap:full", async () => { try { return await cap.full(win); } catch { return ""; } });
H("cap:area", async () => { try { const img = await cap.area(win); return img ? cap.saveImage(img) : ""; } catch { return ""; } });
H("cap:wins", async () => { try { return await cap.wins(win); } catch { return []; } });
H("cap:win", async id => { try { return typeof id === "string" ? await cap.win(win, id) : ""; } catch { return ""; } });
// v1.5.5 bagian 4: riwayat Tanya-jawab (userData/asklog.json, maks 200; hanya teks tanya, jawab, mode, penyedia)
const alFile = () => path.join(app.getPath("userData"), "asklog.json");
let askLog = null;
const alLoad = () => { if (askLog) return askLog; try { const a = JSON.parse(fs.readFileSync(alFile(), "utf8")); askLog = Array.isArray(a) ? a : []; } catch { askLog = []; } return askLog; };
const alSave = () => { try { fs.writeFileSync(alFile(), JSON.stringify(askLog)); } catch {} return askLog; };
H("asklog:get", () => alLoad());
H("asklog:add", it => { if (!it || typeof it.q !== "string" || typeof it.a !== "string") return alLoad(); alLoad().unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), m: it.m === "tr" ? "tr" : "ask", q: it.q.slice(0, 4000), a: it.a.slice(0, 12000), via: String(it.via || "").slice(0, 80) }); askLog = askLog.slice(0, 200); return alSave(); });
H("asklog:del", id => { alLoad(); askLog = askLog.filter(x => x.id !== id); return alSave(); });
H("asklog:clear", () => { askLog = []; return alSave(); });
H("cap:ocr", async () => { try { const img = await cap.area(win); if (!img) return null; const f = cap.tempPng(img); return await new Promise(r => sys.ocr(f, t => { if (t) { lastClip = t; clipboard.writeText(t); } r(t); })); } catch { return ""; } });
H("rec:save", buf => { try { return cap.saveVideo(buf); } catch { return ""; } });
H("phone:start", () => phoneStart());
H("phone:send", p => phoneSend(p)); H("phone:out", () => outView()); H("phone:unsend", id => { outbox = outbox.filter(o => o.id !== id); return outView(); });
H("phone:logdel", f => { S.phoneLog = (S.phoneLog || []).filter(e => e.path !== f); save(); return (S.phoneLog || []).filter(e => e.kind !== "file" || fs.existsSync(e.path)).map(phoneEntry); });
H("phone:logclear", () => { S.phoneLog = []; save(); return []; });
H("phone:outclear", () => { outbox = []; return outView(); });
H("phone:pickSend", async () => { const r = await dialog.showOpenDialog(win, { properties: ["openFile", "multiSelections"] }); return r.canceled ? { ok: true, added: 0, list: outView() } : phoneSend(r.filePaths.map(f => ({ kind: "file", path: f }))); }); ipcMain.on("phone:stop", () => phoneStop());
ipcMain.on("clip:copy", (_, t) => { lastClip = t; clipboard.writeText(t); });
H("clip:get", () => clipHist);
// v1.5.4: hapus satu (menurut isi teks, aman dari pergeseran indeks) dan hapus semua. lastClip diselaraskan dengan isi clipboard sekarang,
// jadi teks yang masih ada di clipboard tidak muncul lagi dari pemantau; salinan baru berikutnya tetap tercatat.
const clipSync = () => { try { lastClip = clipboard.readText() || lastClip; } catch {} };
H("clip:del", t => { clipHist = clipHist.filter(x => x !== t); clipSync(); send("clip", clipHist); return clipHist; });
H("clip:clear", () => { clipHist = []; clipSync(); send("clip", clipHist); return clipHist; });
ipcMain.on("shelf:set", (_, l) => { shelf = l.filter(p => fs.existsSync(p)); });
ipcMain.on("shelf:drag", async (e, p) => { try { e.sender.startDrag({ file: p, icon: await app.getFileIcon(p) }); } catch {} });
ipcMain.on("open", (_, p) => shell.openPath(p));
ipcMain.on("quit", () => app.quit());
H("monitors", () => screen.getAllDisplays().map((d, i) => `${i + 1}${d.id === screen.getPrimaryDisplay().id ? " (utama)" : ""} · ${d.size.width}×${d.size.height}`));
H("pick:adzan", async () => { const r = await dialog.showOpenDialog(win, { filters: [{ name: "Audio", extensions: ["mp3", "wav", "ogg", "m4a"] }], properties: ["openFile"] }); return r.canceled ? "" : r.filePaths[0]; });
H("pin:add", async () => { const r = await dialog.showOpenDialog(win, { filters: [{ name: "Aplikasi", extensions: ["exe", "lnk"] }], properties: ["openFile"] }); if (r.canceled) return pins();
  const p = r.filePaths[0]; S.pinned = [...pins(), { name: path.basename(p, path.extname(p)), path: p }]; save(); schedDock(true); return S.pinned; });
H("pin:remove", i => { const l = pins(); l.splice(i, 1); S.pinned = l; save(); schedDock(true); return l; });
H("pin:list", () => pins());
// dock
ipcMain.on("dock:music", () => send("open-music"));
ipcMain.on("dock:size", () => {}); // dock berukuran tetap: tidak ada resize jendela saat ikon membesar
ipcMain.on("dock:ignore", (e, b) => { dockForce = !b; }); // false = paksa dock menerima mouse (mis. kolom pencarian terbuka)
ipcMain.on("dock:rects", (_, r) => { dockHit = Array.isArray(r) ? r.slice(0, 8).map(q => ({ x: +q.x, y: +q.y, w: +q.w, h: +q.h })).filter(q => [q.x, q.y, q.w, q.h].every(isFinite)) : []; });
// v1.6.2: seret file dari Explorer ke ikon dock = buka file itu dengan aplikasi tersebut
ipcMain.on("dock:drop", (_, key, paths) => {
  const e = lastItems.find(x => x.key === key); const files = (Array.isArray(paths) ? paths : []).map(String).filter(f => f && path.isAbsolute(f) && fs.existsSync(f)).slice(0, 20);
  if (!e || !files.length) return sendDock("dock:fail", key);
  let exe = ""; try { if (e.lnk && fs.existsSync(e.lnk)) exe = shell.readShortcutLink(e.lnk).target || ""; } catch {}
  if (!exe) exe = [e.rpath, e.path, appIdPath(e.aumid || "")].find(q => q && /\.exe$/i.test(q) && fs.existsSync(q)) || "";
  if (/[\\/]explorer\.exe$/i.test(exe)) { files.forEach(f => shell.openPath(path.dirname(f))); return; }
  if (exe) { try { const c = spawn(exe, files, { detached: true, stdio: "ignore" }); c.on("error", () => sendDock("dock:fail", key)); c.unref(); setTimeout(() => schedDock(true), 600); return; } catch {} }
  files.forEach(f => shell.openPath(f)); // aplikasi Store/UWP tidak menerima argumen file: buka dengan aplikasi bawaan file itu
});


H("dock:list", () => dockList());
// daftar jendela satu aplikasi (dengan miniatur) dan semua jendela terbuka; id sumber desktopCapturer "window:HWND:0" = handle jendela
async function winThumbs(list, w = 320, h = 200) {
  let src = []; try { src = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: w, height: h }, fetchWindowIcons: false }); } catch {}
  const by = new Map(src.map(x => [x.id.split(":")[1], x])); return list.map(x => { const t = by.get(String(x.h)); return { h: String(x.h), title: String(x.title || "").slice(0, 90), min: !!x.min, thumb: t && !t.thumbnail.isEmpty() && !x.min ? t.thumbnail.toDataURL() : "" }; });
}
H("dock:wins0", key => { const e = lastItems.find(x => x.key === key); return e && e.wins ? e.wins.slice(0, 8).map(x => ({ h: String(x.h), title: String(x.title || "").slice(0, 90), min: !!x.min, thumb: "" })) : []; });
H("dock:allwins0", () => dockEntries().filter(e => (e.wins || []).length).map(e => ({ key: e.key, name: e.name, icon: iconCache.get(e.key) || "", letter: letterOf(e.name), hue: hue(e.name), wins: e.wins.slice(0, 8).map(x => ({ h: String(x.h), title: String(x.title || "").slice(0, 90), min: !!x.min, thumb: "" })) })));
H("dock:wins", async key => { const e = lastItems.find(x => x.key === key); return e && e.wins ? winThumbs(e.wins.slice(0, 8)) : []; });
H("dock:allwins", async () => { const g = dockEntries().filter(e => (e.wins || []).length).map(e => ({ key: e.key, name: e.name, icon: iconCache.get(e.key) || "", letter: letterOf(e.name), hue: hue(e.name), wins: e.wins.slice(0, 8) })); const flat = g.flatMap(x => x.wins), th = await winThumbs(flat, 240, 150), by = new Map(th.map(x => [x.h, x]));
  return g.map(x => ({ key: x.key, name: x.name, icon: x.icon, letter: x.letter, hue: x.hue, wins: x.wins.map(w => by.get(String(w.h))).filter(Boolean) })); });
ipcMain.on("dock:closewin", (_, h) => { if (/^\d+$/.test(String(h))) { sys.closeWin(h); setTimeout(() => schedDock(true), 900); } });
ipcMain.on("dock:closeall", (_, key) => { const e = lastItems.find(x => x.key === key); if (e) { (e.wins || []).forEach(w => sys.closeWin(w.h)); setTimeout(() => schedDock(true), 900); } });
ipcMain.on("dock:newwin", (_, key) => { const e = lastItems.find(x => x.key === key); if (e) openEntry(e); });
ipcMain.on("dock:act", (_, a) => {
  const K = { start: [[0x5B, "d"], [0x5B, "u"]], search: [[0x5B, "d"], [0x53, "d"], [0x53, "u"], [0x5B, "u"]], wifi: [[0x5B, "d"], [0x41, "d"], [0x41, "u"], [0x5B, "u"]], task: [[0x5B, "d"], [0x09, "d"], [0x09, "u"], [0x5B, "u"]] };
  if (K[a]) return sys.keys(K[a]);
  if (a === "bat") return void spawn("explorer.exe", ["ms-settings:batterysaver"], { detached: true, stdio: "ignore" }).unref();
  if (a === "vol") { guardVol(); const m = !lastSys.vmute; sys.setMute(0, m); lastSys.vmute = m; send("sys", lastSys); return pushStatus(); }
  if (a === "settings") return openSettings();
  if (a === "island") return send("open-music");
});
H("dock:status", () => statusObj());
ipcMain.on("dock:click", (_, key) => { const e = lastItems.find(x => x.key === key); if (e) { launchEntry(e); setTimeout(() => schedDock(true), 120); } });
ipcMain.on("dock:ctx", (_, key) => {
  const e = lastItems.find(x => x.key === key); if (!e) return; const nw = (e.wins || []).length; const hide = () => { S.dockHide = [...new Set([...(S.dockHide || []), e.key])]; save(); schedDock(true); }, T = [{ label: e.run ? "Pindah ke jendela" : "Buka", click: () => launchEntry(e) }, ...(e.run ? [{ label: "Jendela baru", click: () => openEntry(e) }, ...(nw > 1 ? [{ label: `Tutup semua jendela (${nw})`, click: () => (e.wins || []).forEach(w => sys.closeWin(w.h)) }] : [{ label: "Tutup jendela", click: () => (e.wins || []).forEach(w => sys.closeWin(w.h)) }])] : []), { type: "separator" }];
  if (e.pinned) T.push({ label: "Hapus dari dock", click: () => { if (e.src === "manual" || e.src === "default") { S.pinned = pins().filter(x => nrm(path.basename(x.path || x.name, path.extname(x.path || ""))) !== nrm(e.exe || e.name) && nrm(x.name) !== nrm(e.name)); save(); schedDock(true); } else hide(); } });
  else T.push({ label: "Sematkan di dock", click: () => { S.pinned = [...pins(), { name: e.name, path: e.rpath || e.path || "" }]; S.dockHide = (S.dockHide || []).filter(k => k !== e.key); save(); schedDock(true); } }, { label: "Sembunyikan dari dock", click: hide });
  Menu.buildFromTemplate(T).popup({ window: dockWin });
});
ipcMain.on("dock:focusable", (_, on) => { if (!dockWin || dockWin.isDestroyed()) return; dockWin.setFocusable(!!on); if (on) dockWin.focus(); });
H("apps:search", async q => {
  const t = String(q || "").toLowerCase().trim(); if (!t) return []; const l = await loadApps();
  const sc = a => { const n = a.Name.toLowerCase(); return n.startsWith(t) ? 0 : n.split(/[\s\-_.]+/).some(w => w.startsWith(t)) ? 1 : n.includes(t) ? 2 : 9; };
  return l.map(a => ({ name: a.Name, id: a.AppID, s: sc(a) })).filter(a => a.s < 9).sort((a, b) => a.s - b.s || a.name.localeCompare(b.name)).slice(0, 8).map(({ name, id }) => ({ name, id }));
});
H("icon:app", async id => (okId(id) ? iconById(id) : ""));
ipcMain.on("apps:launch", (_, id) => openAumid(id));
ipcMain.on("apps:pin", (_, a) => { if (!a || !okId(a.id) || !a.name) return; const rp = appIdPath(a.id); // AppID "{GUID}\\...\\app.exe" diubah ke jalur nyata bila ada; selain itu disimpan sebagai AppID (dibuka lewat shell:AppsFolder)
  S.pinned = [...pins().filter(x => nrm(x.name) !== nrm(a.name)), { name: String(a.name).slice(0, 60), path: rp, aumid: rp ? "" : a.id }]; S.dockHide = (S.dockHide || []).filter(k => k !== "p:" + nrm(a.name)); save(); schedDock(true); });
ipcMain.on("notif:open", (_, id, name, web) => {
  // notifikasi web (WhatsApp Web, dll): fokuskan jendela/tab browser yang judulnya memuat nama situs, bukan membuka Menu Mulai
  if (web && typeof web === "object") { const key = String(web.key || web.name || "").replace(/[^\w .|\-]/g, "").slice(0, 60), br = /^(chrome|msedge|brave|opera|vivaldi|firefox)$/.test(web.browser) ? web.browser : "", url = /^https:\/\/[\w.-]+\/?$/.test(String(web.url || "")) ? web.url : ""; if (key) return sys.focusWeb(key, br, url); }
  const k = nrm(String(name || "").replace(/desktop/i, "")), r = k.length >= 3 ? running().find(x => x.k.includes(k) || k.includes(x.k)) : null; if (r && +r.h > 0) return sys.focus(r.h);
  if (String(id || "").includes("!")) return openAumid(String(id));
  const nn = nrm(String(name || "")); if (nn.length >= 3) loadApps().then(apps => { const q = (apps || []).find(x => nrm(x.Name) === nn) || (apps || []).find(x => nrm(x.Name).includes(nn) || nn.includes(nrm(x.Name))); if (q && okId(q.AppID)) openAumid(q.AppID); }).catch(() => {});
});
H("phone:log", () => (S.phoneLog || []).filter(e => e.kind !== "file" || fs.existsSync(e.path)).map(phoneEntry));
H("img:preview", p => imgData(String(p), 560, 82));
// kontrol cepat (volume, kecerahan, saturasi, filter hangat, Wi-Fi, Bluetooth, mode gelap Windows)
// ctl:base = nilai langsung (tanpa menunggu pembacaan radio yang lambat); ctl:get = ditambah status Wi-Fi/Bluetooth
const ctlBase = () => ({ vol: lastSys.vol, vmute: lastSys.vmute, bri: lastSys.bri, micmute: lastSys.micmute, dark: lastSys.dark, bat: lastSys.bat, ac: lastSys.ac, sat: S.sat ?? 100, warm: S.warm ?? 0 });
H("ctl:base", () => ctlBase());
H("ctl:get", () => new Promise(r => sys.radios(x => r({ ...x, ...ctlBase() }))));
ipcMain.on("ctl:set", (_, p) => {
  if ("vmute" in p) { guardVol(); sys.setMute(0, !!p.vmute); lastSys.vmute = !!p.vmute; } if ("bri" in p) { sys.osdArm(); sys.setBri(p.bri); lastSys.bri = p.bri; } if ("wifi" in p) sys.setRadio("wifi", !!p.wifi); if ("bt" in p) sys.setRadio("bt", !!p.bt); if ("dark" in p) { sys.setDark(!!p.dark); lastSys.dark = !!p.dark; }
  if ("sat" in p || "warm" in p) { if ("sat" in p) S.sat = Math.max(0, Math.min(200, +p.sat)); if ("warm" in p) S.warm = Math.max(0, Math.min(100, +p.warm)); save(); sys.fx((S.sat ?? 100) / 100, (S.warm ?? 0) / 100); }
});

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
  NET.setDir(dir);
  sys = createSys(dir, (ch, d) => {
    if (ch === "aud") { if (d.ac !== undefined) pwAud = true; if (d.bri !== undefined) briAud = true; if (d.vol !== undefined || d.vmute !== undefined || d.bri !== undefined) sys.osdArm(); d = dropStaleVol(d); lastSys = { ...lastSys, ...d }; send("sys", lastSys); return; } // volume/mute berubah (tombol keras, aplikasi lain, slider): teruskan seketika
    if (ch === "sys") { if (d.bri !== undefined && d.bri !== lastSys.bri) sys.osdArm(); d = dropStaleVol(d); if (pwAud) { delete d.ac; delete d.bat; } if (briAud) delete d.bri; /* proses audio lebih cepat & sumber utama: hindari nilai basi dari poll */ lastSys = { ...lastSys, ...d, cpu }; send("sys", lastSys); if (d.procs) sendDock("procs", d.procs); if (d.winx) schedDock(); pushStatus();
      if (d.fs !== undefined) { const f = d.fs === 3 || d.fs === 4; if (f !== fsOn) { fsOn = f; evalFs(); } }
      if (d.fg !== undefined && d.fg !== lastFg) { lastFg = d.fg; evalApp(); sendDock("dock:dismiss"); } }
    else { if (ch === "media") { sendDock("media", d); const pl = !!d.playing; if (pl !== mediaPlaying) { mediaPlaying = pl; if (fsOn) evalFs(); } } send(ch, d); }
  }, { light: S.sysLight !== false });
  upd = createUpdater({ app, settings: () => S, onState: st => { send("update:state", st); if (setWin && !setWin.isDestroyed()) setWin.webContents.send("update:state", st); } }); upd.start();
  sys.start(); setTimeout(pollNet, 3500); setInterval(pollNet, 30000); setTimeout(syncOsd, 1500); setTimeout(readTaskband, 2500); setInterval(readTaskband, 60000); if (S.hideTaskbar) { holdUntil = Date.now() + 3600; setTimeout(() => { sys.taskbar(true); placeDock(); }, 1500); }
  if ((S.sat ?? 100) !== 100 || (S.warm ?? 0) > 0) setTimeout(() => sys.fx((S.sat ?? 100) / 100, (S.warm ?? 0) / 100), 2500);
  stopNotif = startNotif(dir, t => { send("notif", t); sendDock("bounce", t.appId + " " + t.app + (t.web ? " " + t.web.browser + " " + t.web.name : "")); });
  try { globalShortcut.register("Control+Alt+Space", () => { win.focus(); send("open-ask"); }); } catch {}
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, "build", "icon.png")).resize({ width: 16, height: 16 })); tray.setToolTip("Lutio");
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: "Buka pulau", click: () => { if (S.vis === "hidden") { S.vis = "always"; save(); applyVis(); broadcast(); } send("open-music"); } },
    { label: "Pengaturan…", click: () => openSettings() },
    { label: "Cek pembaruan", click: () => { upd.check(); openSettings("tentang"); } },
    { label: "Hentikan adzan / tutup notifikasi (Ctrl+Alt+X)", click: () => send("alert-stop") },
    { label: "Dock", type: "checkbox", checked: !!S.dockOn, click: m => { S.dockOn = m.checked; save(); syncDock(); } },
    { label: "Widget jam", type: "checkbox", checked: S.clockOn !== false, click: m => { S.clockOn = m.checked; save(); syncWidget(); broadcast(); } },
    { label: "Mulai bersama Windows", type: "checkbox", checked: !!S.autostart, click: m => { S.autostart = m.checked; save(); app.setLoginItemSettings({ openAtLogin: m.checked }); } },
    { type: "separator" }, { label: "Keluar", click: () => app.quit() }]));
});
app.on("will-quit", () => { try { sys.reserve(0); } catch {} if (S.hideTaskbar) sys.taskbar(false, true); /* ruang kerja dilepas dulu, lalu taskbar ditampilkan (sinkron) */ globalShortcut.unregisterAll(); upd && upd.stop(); sys && sys.stop(); stopNotif(); phoneStop(); });
app.on("window-all-closed", () => app.quit());
