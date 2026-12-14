const { contextBridge, ipcRenderer } = require("electron");
const on = (ch, fn) => ipcRenderer.on(ch, (_, d) => fn(d));
contextBridge.exposeInMainWorld("widget", {
  get: () => ipcRenderer.invoke("widget:get"), set: p => ipcRenderer.invoke("settings:set", p), ignore: b => ipcRenderer.send("widget:ignore", b), size: o => ipcRenderer.send("widget:size", o),
  move: o => ipcRenderer.send("widget:move", o), moved: () => ipcRenderer.send("widget:moved"), bounds: () => ipcRenderer.invoke("widget:bounds"), onSettings: fn => on("settings:changed", fn)
});
