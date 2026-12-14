const { contextBridge, ipcRenderer, webUtils } = require("electron");
const on = (ch, fn) => ipcRenderer.on(ch, (_, d) => fn(d));
contextBridge.exposeInMainWorld("dock", {
  list: () => ipcRenderer.invoke("dock:list"), click: k => ipcRenderer.send("dock:click", k), ctx: k => ipcRenderer.send("dock:ctx", k), music: () => ipcRenderer.send("dock:music"),
  preview: exe => ipcRenderer.invoke("dock:preview", exe), focus: id => ipcRenderer.send("win:focus", id),
  ignore: b => ipcRenderer.send("dock:ignore", b), focusable: b => ipcRenderer.send("dock:focusable", b),
  search: q => ipcRenderer.invoke("apps:search", q), icon: id => ipcRenderer.invoke("icon:app", id), launchApp: id => ipcRenderer.send("apps:launch", id), pinApp: a => ipcRenderer.send("apps:pin", a),
  wins: k => ipcRenderer.invoke("dock:wins", k), wins0: k => ipcRenderer.invoke("dock:wins0", k), allWins0: () => ipcRenderer.invoke("dock:allwins0"), allWins: () => ipcRenderer.invoke("dock:allwins"), closeWin: h => ipcRenderer.send("dock:closewin", h), closeAll: k => ipcRenderer.send("dock:closeall", k), newWin: k => ipcRenderer.send("dock:newwin", k),
  act: a => ipcRenderer.send("dock:act", a), status: () => ipcRenderer.invoke("dock:status"), onStatus: fn => on("dock:status", fn), onFail: fn => on("dock:fail", fn),
  get: () => ipcRenderer.invoke("settings:get"),
  rects: r => ipcRenderer.send("dock:rects", r), pathOf: f => { try { return webUtils.getPathForFile(f) || ""; } catch { return ""; } }, drop: (k, p) => ipcRenderer.send("dock:drop", k, p), onDismiss: fn => on("dock:dismiss", fn),
  onItems: fn => on("dock:items", fn), onProcs: fn => on("procs", fn), onBounce: fn => on("bounce", fn), onMedia: fn => on("media", fn), onSettings: fn => on("settings:changed", fn), onList: fn => ipcRenderer.on("dock:refresh", () => fn())
});
