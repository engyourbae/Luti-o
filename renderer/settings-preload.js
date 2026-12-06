const { contextBridge, ipcRenderer } = require("electron");
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a), snd = (c, ...a) => ipcRenderer.send(c, ...a);
contextBridge.exposeInMainWorld("lset", {
  get: () => inv("settings:get"), set: p => inv("settings:set", p), reset: () => inv("settings:reset"), info: () => inv("app:info"), aiTest: () => inv("ai:test"),
  monitors: () => inv("monitors"), pickAdzan: () => inv("pick:adzan"), pinAdd: () => inv("pin:add"), pinRemove: i => inv("pin:remove", i), pinList: () => inv("pin:list"),
  adzanTest: () => snd("adzan:test"), lyrReset: () => snd("lyr:reset"), openUrl: u => snd("shell:open", u), quit: () => snd("quit"),
  updGet: () => inv("update:state"), updCheck: () => snd("update:check"), updDownload: () => snd("update:download"), updInstall: () => snd("update:install"),
  onUpdate: fn => ipcRenderer.on("update:state", (_, d) => fn(d)),
  onChanged: fn => ipcRenderer.on("settings:changed", (_, d) => fn(d)), onGoto: fn => ipcRenderer.on("goto", (_, p) => fn(p))
});
