// Luti'o — tangkap layar penuh / area, OCR (Windows OCR offline), simpan rekaman.
const { app, BrowserWindow, desktopCapturer, clipboard, screen, ipcMain } = require("electron");
const path = require("path"), fs = require("fs");

const dirOf = (kind, sub) => { const d = path.join(app.getPath(kind), "Lutio"); fs.mkdirSync(d, { recursive: true }); return d; };
const stamp = () => new Date().toISOString().replace(/[:.]/g, "-");

async function shot(win) {
  const d = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  win.hide(); await new Promise(r => setTimeout(r, 230));
  try {
    const srcs = await desktopCapturer.getSources({ types: ["screen"], thumbnailSize: { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) } });
    return { img: (srcs.find(x => x.display_id === String(d.id)) || srcs[0]).thumbnail, d };
  } finally { win.showInactive(); }
}
const save = img => { const f = path.join(dirOf("pictures"), "Lutio-" + stamp() + ".png"); fs.writeFileSync(f, img.toPNG()); return f; };

exports.full = async win => { const { img } = await shot(win); clipboard.writeImage(img); return save(img); };

// overlay pilih area; kembalikan NativeImage terpotong (atau null bila dibatalkan)
exports.area = async win => {
  const { img, d } = await shot(win), ov = new BrowserWindow({ x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height, frame: false, resizable: false, movable: false, skipTaskbar: true, alwaysOnTop: true, show: false, backgroundColor: "#000",
    webPreferences: { preload: path.join(__dirname, "..", "renderer", "area-preload.js"), contextIsolation: true } });
  ov.setAlwaysOnTop(true, "screen-saver"); await ov.loadFile(path.join(__dirname, "..", "renderer", "area.html"));
  ov.webContents.send("init", img.toDataURL()); ov.show(); ov.focus();
  return new Promise(res => {
    const done = (_, r) => { cleanup(); if (!ov.isDestroyed()) ov.close(); if (!r || r.w < 4 || r.h < 4) return res(null);
      const k = img.getSize().width / d.bounds.width; res(img.crop({ x: Math.round(r.x * k), y: Math.round(r.y * k), width: Math.round(r.w * k), height: Math.round(r.h * k) })); };
    const cleanup = () => ipcMain.removeListener("area:done", done);
    ipcMain.once("area:done", done); ov.on("closed", () => { cleanup(); res(null); });
  });
};
// v1.5.5 bagian 4: daftar jendela (miniatur kecil) dan tangkap satu jendela
exports.wins = async win => {
  const me = win && !win.isDestroyed() ? win.getMediaSourceId() : "";
  const srcs = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: 260, height: 160 }, fetchWindowIcons: false });
  return srcs.filter(x => x.id !== me && x.name && !x.thumbnail.isEmpty()).slice(0, 12).map(x => ({ id: x.id, name: x.name.slice(0, 60), thumb: x.thumbnail.toDataURL() }));
};
exports.win = async (win, id) => {
  win.hide(); await new Promise(r => setTimeout(r, 230));
  try {
    const srcs = await desktopCapturer.getSources({ types: ["window"], thumbnailSize: { width: 3840, height: 2160 } });
    const s = srcs.find(x => x.id === id); if (!s || s.thumbnail.isEmpty()) return "";
    clipboard.writeImage(s.thumbnail); return save(s.thumbnail);
  } finally { win.showInactive(); }
};
exports.saveImage = img => { clipboard.writeImage(img); return save(img); };
exports.tempPng = img => { const f = path.join(app.getPath("temp"), "lutio-ocr.png"); fs.writeFileSync(f, img.toPNG()); return f; };
exports.saveVideo = buf => { const f = path.join(dirOf("videos"), "Lutio-" + stamp() + ".webm"); fs.writeFileSync(f, Buffer.from(buf)); return f; };
