const { contextBridge, ipcRenderer, webUtils } = require("electron");
const on = (ch, fn) => ipcRenderer.on(ch, (_, d) => fn(d));
contextBridge.exposeInMainWorld("dock", {
  list: () => ipcRenderer.invoke("dock:list"), click: k => ipcRenderer.send("dock:click", k), ctx: k => ipcRenderer.send("dock:ctx", k), music: () => ipcRenderer.send("dock:music"),
  preview: exe => ipcRenderer.invoke("dock:preview", exe), focus: id => ipcRenderer.send("win:focus", id),
  ignore: b => ipcRenderer.send("dock:ignore", b), focusable: b => ipcRenderer.send("dock:focusable", b),
  search: q => ipcRenderer.invoke("apps:search", q), icon: id => ipcRenderer.invoke("icon:app", id), launchApp: id => ipcRenderer.send("apps:launch", id), pinApp: a => ipcRenderer.send("apps:pin", a),
  get: () => ipcRenderer.invoke("settings:get"), rect: r => ipcRenderer.send("dock:rect", r), drop: (k, f) => ipcRenderer.send("dock:drop", k, f), pathOf: f => { try { return webUtils.getPathForFile(f); } catch { return ""; } },
  onItems: fn => on("dock:items", fn), onProcs: fn => on("procs", fn), onBounce: fn => on("bounce", fn), onMedia: fn => on("media", fn), onSettings: fn => on("settings:changed", fn), onList: fn => ipcRenderer.on("dock:refresh", () => fn())
});
