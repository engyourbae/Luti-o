// Luti'o — lapisan sistem Windows lewat PowerShell: media (SMTC), audio, caps lock, kecerahan, baterai,
// mic/kamera aktif, jendela & proses, Bluetooth, layar penuh. Semua aman bila dijalankan di non-Windows (diam saja).
const { spawn, execFile, execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const WIN = process.platform === "win32";

const CS = `using System; using System.Runtime.InteropServices;
[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IAEV { int _0(); int _1(); int _2(); int _3(); int SetVol(float l, ref Guid g); int _5(); int GetVol(out float l); int _7(); int _8(); int _9(); int _10();
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m); }
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMD { int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
public interface IMMDE { int _0(); int GetDefaultAudioEndpoint(int flow, int role, out IMMD d); }
[ComImport, Guid("BCDE0395-E52F-44F2-8D74-96BC3FA0A4A8")] public class MMDE {}
public static class AX {
  static IAEV Ep(int flow){ var e=(IMMDE)(new MMDE()); IMMD d; e.GetDefaultAudioEndpoint(flow,0,out d); var g=typeof(IAEV).GUID; object o; d.Activate(ref g,23,IntPtr.Zero,out o); return (IAEV)o; }
  public static float Vol(int f){ float v; Ep(f).GetVol(out v); return v; }
  public static bool Mute(int f){ bool m; Ep(f).GetMute(out m); return m; }
  public static void SetMute(int f,bool m){ var g=Guid.Empty; Ep(f).SetMute(m,ref g); }
  public static void SetVol(int f,float v){ var g=Guid.Empty; Ep(f).SetVol(v,ref g); }
  [DllImport("user32.dll")] public static extern short GetKeyState(int k);
  [DllImport("shell32.dll")] public static extern int SHQueryUserNotificationState(out int s);
  [DllImport("user32.dll")] public static extern void keybd_event(byte b, byte s, uint f, int e);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr FindWindow(string c, string w);
  [StructLayout(LayoutKind.Sequential)] public struct RC { public int l, t, r, b; }
  [StructLayout(LayoutKind.Sequential)] public struct ABD { public int cb; public IntPtr hw; public uint cm; public uint ed; public RC rc; public IntPtr lp; }
  [DllImport("shell32.dll")] static extern UIntPtr SHAppBarMessage(uint m, ref ABD d);
  public static void Focus(long h){ var p=new IntPtr(h); if(IsIconic(p)) ShowWindow(p,9); SetForegroundWindow(p); }
  [DllImport("user32.dll")] static extern IntPtr FindWindowEx(IntPtr p, IntPtr c, string cls, string w);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  public static uint FgPid(){ uint p; GetWindowThreadProcessId(GetForegroundWindow(), out p); return p; }
  public static void Bar(bool hide){ int c = hide ? 0 : 5; IntPtr h = FindWindow("Shell_TrayWnd", null); if (h != IntPtr.Zero) ShowWindow(h, c);
    IntPtr s = IntPtr.Zero; while ((s = FindWindowEx(IntPtr.Zero, s, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) ShowWindow(s, c); }
  public static void AutoHide(bool on){ var d=new ABD(); d.cb=Marshal.SizeOf(d); d.hw=FindWindow("Shell_TrayWnd",null); d.lp=(IntPtr)(on?1:2); SHAppBarMessage(0xA, ref d); }
}`;

const AWAIT = `Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
function Await($op,$t){$m=$asTask.MakeGenericMethod($t);$n=$m.Invoke($null,@($op));$n.Wait(-1)|Out-Null;$n.Result}`;

const MEDIA = `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
${AWAIT}
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$mgr=Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
while($true){
  $s=$mgr.GetCurrentSession()
  if($s){
    $p=Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $i=$s.GetPlaybackInfo(); $tl=$s.GetTimelineProperties()
    $o=@{title=[string]$p.Title;artist=[string]$p.Artist;app=[string]$s.SourceAppUserModelId;playing=([int]$i.PlaybackStatus -eq 4);pos=[math]::Round($tl.Position.TotalSeconds,1);dur=[math]::Round($tl.EndTime.TotalSeconds,1)}
  } else { $o=@{title='';artist='';app='';playing=$false;pos=0;dur=0} }
  [Console]::Out.WriteLine(($o|ConvertTo-Json -Compress)); [Console]::Out.Flush()
  Start-Sleep -Milliseconds 1000
}`;

const POLL = lib => `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
. '${lib}'
function InUse($k){ $r="HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\$k"; @(Get-ChildItem $r -Recurse | Get-ItemProperty | ? { $_.LastUsedTimeStart -and $_.LastUsedTimeStop -eq 0 }).Count -gt 0 }
$S=@{}; $i=0
while($true){
  $S.caps=(([AX]::GetKeyState(0x14) -band 1) -eq 1)
  try{$S.vol=[int][math]::Round([AX]::Vol(0)*100);$S.vmute=[AX]::Mute(0)}catch{}
  try{$S.micmute=[AX]::Mute(1)}catch{$S.micmute=$null}
  $q=0; [void][AX]::SHQueryUserNotificationState([ref]$q); $S.fs=$q
  if($i%2 -eq 0){$S.mic=InUse 'microphone';$S.cam=InUse 'webcam'}
  if($i%3 -eq 0){$b=(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness).CurrentBrightness; if($b -ne $null){$S.bri=[int]$b}}
  if($i%15 -eq 0){$bt=Get-CimInstance Win32_Battery; if($bt){$S.bat=[int]$bt.EstimatedChargeRemaining;$S.ac=([int]$bt.BatteryStatus -ne 1)}}
  if($i%5 -eq 0){$S.win=@(Get-Process | ? {$_.MainWindowTitle} | % { $_.Name+'|'+$_.MainWindowTitle }); $S.procs=@(Get-Process | % {$_.Name.ToLower()} | sort -Unique)}
  try{$S.fg=(Get-Process -Id ([AX]::FgPid())).ProcessName.ToLower()}catch{$S.fg=''}
    $i++; [Console]::Out.WriteLine(($S|ConvertTo-Json -Compress -Depth 3)); [Console]::Out.Flush(); Start-Sleep -Milliseconds 1000
}`;

// Taskbar benar-benar hilang: mode sembunyi-otomatis (agar jendela memakai ruang penuh) + jendela taskbar disembunyikan terus-menerus.
// Skrip berhenti sendiri dan memulihkan taskbar bila Luti'o berhenti/crash.
const TBLOOP = (lib, ppid) => `$ErrorActionPreference='SilentlyContinue'
. '${lib}'
[AX]::AutoHide($true); [AX]::Bar($true)
while($true){ Start-Sleep -Milliseconds 500; if(-not (Get-Process -Id ${ppid})){ break }; [AX]::Bar($true) }
[AX]::Bar($false); [AX]::AutoHide($false)`;
const TBSHOW = lib => `$ErrorActionPreference='SilentlyContinue'
. '${lib}'
[AX]::Bar($false); [AX]::AutoHide($false)`;

const BT = `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
$r=@(Get-PnpDevice -Class Bluetooth -Status OK | % { $b=(Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2').Data; if($b -ne $null){ @{n=$_.FriendlyName;b=[int]$b} } })
ConvertTo-Json -Compress -InputObject $r`;

const OCR = `param($p)
$ErrorActionPreference='Stop'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
${AWAIT}
[void][Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
[void][Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
[void][Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime]
$f=Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($p)) ([Windows.Storage.StorageFile])
$s=Await ($f.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$d=Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($s)) ([Windows.Graphics.Imaging.BitmapDecoder])
$b=Await ($d.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$e=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$r=Await ($e.RecognizeAsync($b)) ([Windows.Media.Ocr.OcrResult])
$r.Text`;

const SEEK = sec => `$ErrorActionPreference='SilentlyContinue'
${AWAIT}
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$m=Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$s=$m.GetCurrentSession(); if($s){ [void]$s.TryChangePlaybackPositionAsync([long](${Math.round(sec * 1e7)})) ; Start-Sleep -Milliseconds 400 }`;

module.exports = function createSys(dir, emit) {
  const lib = path.join(dir, "ax.ps1"), libP = lib.replace(/\\/g, "/");
  const procs = [];
  const lines = (p, fn) => { let b = ""; p.stdout.on("data", d => { b += d; let i; while ((i = b.indexOf("\n")) >= 0) { const l = b.slice(0, i).trim(); b = b.slice(i + 1); if (l) fn(l); } }); };
  const ps = (code, cb) => execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", code], { windowsHide: true, maxBuffer: 8e6, timeout: 60000 }, (e, o) => cb && cb(e, (o || "").trim()));
  const file = (name, text) => { const f = path.join(dir, name); fs.writeFileSync(f, text); return f; };
  const keep = (name, text) => { const f = file(name, text), p = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", f], { windowsHide: true }); procs.push(p); return p; };

  let btPrev = new Map(), btTimer = 0, tbProc = null;
  return {
    start() {
      if (!WIN) return;
      fs.writeFileSync(lib, "Add-Type -TypeDefinition @'\n" + CS + "\n'@\n");
      lines(keep("media.ps1", MEDIA), l => { try { emit("media", JSON.parse(l)); } catch {} });
      lines(keep("poll.ps1", POLL(libP)), l => { try { emit("sys", JSON.parse(l)); } catch {} });
      const bt = () => ps(BT + "\n", (e, o) => { try { const a = [].concat(JSON.parse(o || "[]")).filter(Boolean), cur = new Map(a.map(x => [x.n, x.b]));
        for (const [n, b] of cur) if (!btPrev.has(n) && btPrev.size + 1 > 0 && btTimer > 0) emit("bt", { name: n, battery: b }); btPrev = cur; btTimer++; } catch {} });
      setTimeout(bt, 4000); setInterval(bt, 20000);
    },
    stop() { procs.forEach(p => { try { p.kill(); } catch {} }); },
    mediaKey(cmd) { const k = { playpause: 0xB3, next: 0xB0, prev: 0xB1 }[cmd]; if (WIN && k) ps(`. '${libP}'; [AX]::keybd_event(${k},0,0,0); [AX]::keybd_event(${k},0,2,0)`); },
    focus(hwnd) { if (WIN && /^\d+$/.test(String(hwnd))) ps(`. '${libP}'; [AX]::Focus(${hwnd})`); },
    taskbar(hide, sync) {
      if (!WIN) return;
      if (tbProc) { try { tbProc.kill(); } catch {} tbProc = null; }
      const args = f => ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", f];
      if (hide) { const f = file("tbhide.ps1", TBLOOP(libP, process.pid)); tbProc = spawn("powershell.exe", args(f), { windowsHide: true }); procs.push(tbProc); return; }
      const f = file("tbshow.ps1", TBSHOW(libP));
      if (sync) { try { execFileSync("powershell.exe", args(f), { windowsHide: true, timeout: 6000 }); } catch {} } else execFile("powershell.exe", args(f), { windowsHide: true });
    },
    seek(sec) { if (WIN) ps(SEEK(sec)); },
    setVol(v) { if (WIN) ps(`. '${libP}'; [AX]::SetVol(0,${(Math.max(0, Math.min(100, v)) / 100).toFixed(2)})`); },
    setMute(flow, m) { if (WIN) ps(`. '${libP}'; [AX]::SetMute(${flow},$${m ? "true" : "false"})`); },
    ocr(img, cb) { if (!WIN) return cb(""); const f = file("ocr.ps1", OCR); execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", f, "-p", img], { windowsHide: true, timeout: 60000, maxBuffer: 8e6 }, (e, o) => cb((o || "").trim())); }
  };
};
