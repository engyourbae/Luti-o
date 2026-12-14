const { contextBridge, ipcRenderer, webUtils } = require("electron");
const on = (ch, fn) => ipcRenderer.on(ch, (_, d) => fn(d)), inv = (ch, ...a) => ipcRenderer.invoke(ch, ...a), snd = (ch, ...a) => ipcRenderer.send(ch, ...a);
contextBridge.exposeInMainWorld("atol", {
  rect: r => snd("isl:rect", r), openSettings: pg => snd("settings:open", pg), focus: () => snd("focus"), get: () => inv("settings:get"), set: p => inv("settings:set", p),
  mediaCmd: c => snd("media:cmd", c), seek: s => snd("media:seek", s), vol: v => snd("vol", v), micMute: m => snd("micmute", m),
  lyrics: q => inv("lyrics", q), ai: (p, o) => inv("ai", p, o), aiLast: () => inv("ai:last"), convert: (a, f, t) => inv("convert", a, f, t), weather: () => inv("weather"), holidays: y => inv("holidays", y),
  capFull: () => inv("cap:full"), capArea: () => inv("cap:area"), capOcr: () => inv("cap:ocr"), capWins: () => inv("cap:wins"), capWin: id => inv("cap:win", id), askLogGet: () => inv("asklog:get"), askLogAdd: i => inv("asklog:add", i), askLogDel: id => inv("asklog:del", id), askLogClear: () => inv("asklog:clear"), recSave: b => inv("rec:save", b),
  phoneStart: () => inv("phone:start"), phoneSend: p => inv("phone:send", p), phonePickSend: () => inv("phone:pickSend"), phoneOut: () => inv("phone:out"), phoneUnsend: id => inv("phone:unsend", id), onWhatsNew: fn => on("whatsnew", fn), phoneStop: () => snd("phone:stop"), clipCopy: t => snd("clip:copy", t), clipGet: () => inv("clip:get"),
  shelfSet: l => snd("shelf:set", l), shelfDrag: p => snd("shelf:drag", p), openPath: p => snd("open", p), quit: () => snd("quit"), pathOf: f => webUtils.getPathForFile(f),
  monitors: () => inv("monitors"), pickAdzan: () => inv("pick:adzan"), pinAdd: () => inv("pin:add"), pinRemove: i => inv("pin:remove", i), pinList: () => inv("pin:list"),
  calGet: () => inv("cal:get"), appOpen: id => snd("app:open", id), notifOpen: (id, n, w) => snd("notif:open", id, n, w), appIcon: id => inv("icon:app", id),
  ctlGet: () => inv("ctl:get"), ctlBase: () => inv("ctl:base"), ctlSet: p => snd("ctl:set", p), phoneLog: () => inv("phone:log"), phoneLogDel: f => inv("phone:logdel", f), phoneLogClear: () => inv("phone:logclear"), phoneOutClear: () => inv("phone:outclear"), imgPreview: p => inv("img:preview", p),
  onMedia: fn => on("media", fn), onSys: fn => on("sys", fn), onBt: fn => on("bt", fn), onNotif: fn => on("notif", fn), onDl: fn => on("dl", fn),
  clipDel: t => inv("clip:del", t), clipClear: () => inv("clip:clear"), onClip: fn => on("clip", fn), onPhone: fn => on("phone", fn), onAsk: fn => on("open-ask", fn), onMusic: fn => on("open-music", fn),
  updDownload: () => snd("update:download"), updInstall: () => snd("update:install"), onUpdate: fn => on("update:state", fn),
  onHover: fn => on("hover", fn), onSettings: fn => on("settings:changed", fn), onAppMode: fn => on("appmode", fn), onFs: fn => on("fsmode", fn), onAdzanTest: fn => on("adzan-test", fn), adzanState: b => snd("adzan:state", !!b), onAdzanStop: fn => on("adzan:stop", fn), capPickWin: () => inv("cap:pickwin"), onCursor: fn => on("cursor", fn),
  alertLive: b => snd("alert:live", !!b), onAlertStop: fn => on("alert-stop", fn), meetCtl: o => inv("meet:ctl", o), vmuteSet: m => snd("sys:vmute", !!m)
});
