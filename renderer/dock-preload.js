const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("dock", {
  list: () => ipcRenderer.invoke("dock:list"),
  launch: id => ipcRenderer.send("dock:launch", id),
  music: () => ipcRenderer.send("dock:music"),
  preview: exe => ipcRenderer.invoke("dock:preview", exe), focus: id => ipcRenderer.send("win:focus", id),
  size: (w, h) => ipcRenderer.send("dock:size", w, h),
  ignore: b => ipcRenderer.send("dock:ignore", b),
  onProcs: fn => ipcRenderer.on("procs", (_, d) => fn(d)),
  onBounce: fn => ipcRenderer.on("bounce", (_, d) => fn(d)),
  onMedia: fn => ipcRenderer.on("media", (_, d) => fn(d)),
  onList: fn => ipcRenderer.on("dock:refresh", () => fn())
});
