const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("pick", { onInit: fn => ipcRenderer.on("init", (_, d) => fn(d)), done: id => ipcRenderer.send("pick:done", id) });
