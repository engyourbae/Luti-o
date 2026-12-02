const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("area", { onInit: fn => ipcRenderer.on("init", (_, d) => fn(d)), done: r => ipcRenderer.send("area:done", r) });
