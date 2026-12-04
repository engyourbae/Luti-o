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
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] public class MMDE {}
public static class AX {
  static IAEV Ep(int flow){ var e=(IMMDE)(new MMDE()); IMMD d; e.GetDefaultAudioEndpoint(flow,0,out d); var g=typeof(IAEV).GUID; object o; d.Activate(ref g,23,IntPtr.Zero,out o); return (IAEV)o; }
  public static float Vol(int f){ float v; Ep(f).GetVol(out v); return v; }
  public static bool Mute(int f){ bool m; Ep(f).GetMute(out m); return m; }
  public static void SetMute(int f,bool m){ var g=Guid.Empty; Ep(f).SetMute(m,ref g); }
  public static int SetVol(int f,float v){ var g=Guid.Empty; return Ep(f).SetVol(v,ref g); } // mengembalikan HRESULT (0 = berhasil)
  [StructLayout(LayoutKind.Sequential)] public struct SPS { public byte ac; public byte fl; public byte pct; public byte ss; public int lt; public int ft; }
  [DllImport("kernel32.dll")] static extern bool GetSystemPowerStatus(out SPS s);
  public static int Pw(){ SPS s; if(!GetSystemPowerStatus(out s) || (s.fl & 128) != 0 || s.pct > 100) return -1; return (s.ac == 1 ? 1000 : 0) + s.pct; }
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

const LOWPRI = "try{(Get-Process -Id $PID).PriorityClass='BelowNormal'}catch{}";
const MEDIA = `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
${LOWPRI}
${AWAIT}
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
[void][Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
$mgr=Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$lastApp=''
while($true){
  $s=$null
  try{ $pl2=@(); foreach($x in $mgr.GetSessions()){ $ap=[string]$x.SourceAppUserModelId; if($ap -match 'luti.?o|electron'){continue}; if([int]$x.GetPlaybackInfo().PlaybackStatus -eq 4){ $pl2+=$x } }
    if($pl2.Count -gt 0){ $s=$pl2[0]; foreach($x in $pl2){ if([string]$x.SourceAppUserModelId -eq $lastApp){ $s=$x } } } }catch{}
  if(-not $s){ $c=$mgr.GetCurrentSession(); if($c -and ([string]$c.SourceAppUserModelId) -notmatch 'luti.?o|electron'){ $s=$c } }
  if($s){ $lastApp=[string]$s.SourceAppUserModelId
    $p=Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $i=$s.GetPlaybackInfo(); $tl=$s.GetTimelineProperties(); $pl=([int]$i.PlaybackStatus -eq 4)
    $pos=[double]$tl.Position.TotalSeconds; $dur=[double]$tl.EndTime.TotalSeconds
    if($pl){ $age=([DateTimeOffset]::UtcNow - $tl.LastUpdatedTime).TotalSeconds; $rt=1.0; if($i.PlaybackRate){$rt=[double]$i.PlaybackRate}; if($age -gt 0 -and $age -lt 7200 -and ($dur -le 0 -or ($pos+$age*$rt) -le ($dur+3))){ $pos=$pos+$age*$rt } }
    $o=@{title=[string]$p.Title;artist=[string]$p.Artist;app=[string]$s.SourceAppUserModelId;playing=$pl;pos=[math]::Round($pos,2);dur=[math]::Round($dur,1)}
  } else { $o=@{title='';artist='';app='';playing=$false;pos=0;dur=0} }
  [Console]::Out.WriteLine(($o|ConvertTo-Json -Compress)); [Console]::Out.Flush()
  Start-Sleep -Milliseconds 800
}`;

const POLL = (lib, light) => `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
${LOWPRI}
. '${lib}'
Add-Type -AssemblyName System.Windows.Forms
function InUse($k){ $r="HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\$k"; @(Get-ChildItem $r -Recurse | Get-ItemProperty | ? { $_.LastUsedTimeStart -and $_.LastUsedTimeStop -eq 0 }).Count -gt 0 }
$S=@{}; $i=0; $capN=${light ? 4 : 2}; $briN=${light ? 20 : 4}; $batN=${light ? 30 : 15}
while($true){
  $S.caps=(([AX]::GetKeyState(0x14) -band 1) -eq 1)
  try{$S.vol=[int][math]::Round([AX]::Vol(0)*100);$S.vmute=[AX]::Mute(0)}catch{}
  try{$S.micmute=[AX]::Mute(1)}catch{$S.micmute=$null}
  $q=0; [void][AX]::SHQueryUserNotificationState([ref]$q); $S.fs=$q
  if($i%$capN -eq 0){$S.mic=InUse 'microphone';$S.cam=InUse 'webcam'}
  if($i%$briN -eq 0){$b=(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness).CurrentBrightness; if($b -ne $null){$S.bri=[int]$b}}
  if($i%$batN -eq 0){$ps=[System.Windows.Forms.SystemInformation]::PowerStatus; if($ps.BatteryChargeStatus -ne 'NoSystemBattery' -and $ps.BatteryLifePercent -le 1){$S.bat=[int][math]::Round($ps.BatteryLifePercent*100);$S.ac=([int]$ps.PowerLineStatus -eq 1)}}
  if($i%10 -eq 0){try{$S.dark=((Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize').AppsUseLightTheme -eq 0)}catch{}}
  if($i%5 -eq 0){
    $pr=@(Get-Process | ? {$_.MainWindowTitle})
    $S.win=@($pr | % { $_.Name+'|'+$_.MainWindowTitle })
    $S.winx=@($pr | % { $p=''; try{$p=$_.Path}catch{}; ($_.Name+'|'+$_.Id+'|'+[int64]$_.MainWindowHandle+'|'+$p+'|'+$_.MainWindowTitle) })
    $S.procs=@(Get-Process | % {$_.Name.ToLower()} | sort -Unique)
  }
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


/* ---------- kontrol cepat ---------- */
const RADIO_GET = `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
${AWAIT}
[void][Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
[void](Await ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus]))
$rs=Await ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
$o=@{wifi=$null;bt=$null;ssid=''}
foreach($r in $rs){ if([int]$r.Kind -eq 1){$o.wifi=([int]$r.State -eq 1)}; if([int]$r.Kind -eq 3){$o.bt=([int]$r.State -eq 1)} }
$n=(netsh wlan show interfaces | Select-String '^\\s*SSID\\s*:' | Select-Object -First 1); if($n){$o.ssid=($n.ToString() -replace '^\\s*SSID\\s*:\\s*','').Trim()}
ConvertTo-Json -Compress -InputObject $o`;
const RADIO_SET = (kind, on) => `$ErrorActionPreference='SilentlyContinue'
${AWAIT}
$asTask2=([System.WindowsRuntimeSystemExtensions].GetMethods()|?{$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'})[0]
[void][Windows.Devices.Radios.Radio,Windows.System.Devices,ContentType=WindowsRuntime]
[void](Await ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus]))
$rs=Await ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]])
foreach($r in $rs){ if([int]$r.Kind -eq ${kind}){ [void](Await ($r.SetStateAsync(${on ? 1 : 2})) ([Windows.Devices.Radios.RadioAccessStatus])) } }`;
const BRI_SET = p => `$ErrorActionPreference='SilentlyContinue'; Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightnessMethods | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{Timeout=1;Brightness=${Math.max(0, Math.min(100, Math.round(p)))}} | Out-Null`;
const DARK_SET = d => `$k='HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize'; Set-ItemProperty $k AppsUseLightTheme ${d ? 0 : 1} -Type DWord; Set-ItemProperty $k SystemUsesLightTheme ${d ? 0 : 1} -Type DWord`;
// filter warna layar (saturasi + hangat/night light) lewat Magnification API; hidup selama skrip jalan, reset saat Luti'o berhenti
const FX = `$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class MG { [DllImport("Magnification.dll")] public static extern bool MagInitialize(); [DllImport("Magnification.dll")] public static extern bool MagUninitialize(); [DllImport("Magnification.dll")] public static extern bool MagSetFullscreenColorEffect(float[] e); }
'@
[void][MG]::MagInitialize()
function Set-Fx([double]$sat,[double]$warm){
  $lw=@(0.299,0.587,0.114); $f=@(1.0,(1-0.28*$warm),(1-0.62*$warm)); $m=New-Object 'float[]' 25
  for($r=0;$r -lt 3;$r++){ for($c=0;$c -lt 3;$c++){ $v=(1-$sat)*$lw[$r]; if($r -eq $c){$v+=$sat}; $m[$r*5+$c]=[float]($v*$f[$c]) } }
  $m[18]=1.0; $m[24]=1.0; [void][MG]::MagSetFullscreenColorEffect($m)
}
while(($l=[Console]::In.ReadLine()) -ne $null){ if($l.Trim() -eq 'quit'){ break }; $a=$l.Trim().Split(' '); if($a.Count -ge 2){ Set-Fx ([double]$a[0]) ([double]$a[1]) } }
Set-Fx 1 0; [void][MG]::MagUninitialize()`;

// Tahap 3: sembunyikan OSD volume/kecerahan bawaan Windows. Memindai jendela host OSD (NativeHWNDHost = Win10, XamlExplorerHostIslandWindow = Win11)
// yang terlihat, tanpa judul, berukuran kecil, dan tidak ter-cloak, lalu menyembunyikannya (~25x/dtk). Tidak ada yang perlu dipulihkan:
// skrip berhenti sendiri bila Luti'o berhenti/crash (cek induk tiap ~1 dtk) dan Explorer menampilkan OSD-nya lagi pada penekanan tombol berikutnya.
const OSDHIDE = (ppid, log) => `$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Diagnostics; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class OH {
  public delegate bool EP(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct R { public int l,t,r,b; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  public static string Last = "", Skip = "", Cand = ""; public static uint Me = 0; public static List<string> Skips = new List<string>();
  static string Desc(IntPtr h, string c, R r) { uint pd; GetWindowThreadProcessId(h, out pd); int tl = GetWindowTextLength(h); string tt = ""; if (tl > 0) { var tb = new StringBuilder(tl + 2); GetWindowText(h, tb, tl + 2); tt = tb.ToString(); if (tt.Length > 40) tt = tt.Substring(0, 40); } return c + " [" + PName(pd) + "]" + (tt != "" ? " '" + tt + "'" : "") + " " + (r.r - r.l) + "x" + (r.b - r.t) + " @" + r.l + "," + r.t; }
  static Dictionary<uint, string> pn = new Dictionary<uint, string>();
  static string PName(uint pid) { string s; if (pn.TryGetValue(pid, out s)) return s; try { s = Process.GetProcessById((int)pid).ProcessName; } catch { s = "?"; } pn[pid] = s; return s; }
  static bool Bad(string c) { return c == "tooltips_class32" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd" || c == "Progman" || c == "WorkerW" || c == "SysShadow" || c == "#32768" || c == "NotifyIconOverflowWindow" || c == "CabinetWClass" || c == "ExploreWClass" || c.StartsWith("TaskList"); }
  static bool Shell(string p) { return p == "explorer" || p == "ShellExperienceHost" || p == "ShellHost" || p == "StartMenuExperienceHost" || p == "SearchHost" || p == "SystemSettings"; } // proses milik shell Windows (bukan aplikasi pengguna)
  public static int Hide(){ int n = 0; int sw = GetSystemMetrics(0), sh = GetSystemMetrics(1); EnumWindows((h, l) => {
    if (!IsWindowVisible(h)) return true;
    var sb = new StringBuilder(64); GetClassName(h, sb, 64); string c = sb.ToString();
    bool known = (c == "NativeHWNDHost" || c == "XamlExplorerHostIslandWindow");
    if (known) {
      int tl = GetWindowTextLength(h); string tt = "";
      if (tl > 0) { var tb = new StringBuilder(tl + 2); GetWindowText(h, tb, tl + 2); tt = tb.ToString(); }
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4); if (cl != 0) return true;
      R r; GetWindowRect(h, out r); int w = r.r - r.l, hh = r.b - r.t;
      uint kp; GetWindowThreadProcessId(h, out kp); string kn = PName(kp);
      bool pillPos = Math.Abs((r.l + r.r) / 2 - sw / 2) <= sw * 0.12 && r.b >= sh * 0.70 && r.t < sh;
      bool big = (w > 1000 || hh > 400);
      // host OSD Windows bisa lebih besar dari kapsul yang tampak (mis. 628x461): jendela explorer di tengah-bawah layar tetap dianggap OSD
      if (w <= 0 || hh <= 0 || w > 1400 || hh > 700 || (big && !(pillPos && kn == "explorer"))) { Skips.Add("dilewati " + Desc(h, c, r)); return true; }
      if (tl > 0) {
        // berjudul: hanya disembunyikan bila berbentuk pil OSD (kecil, di tengah-bawah layar utama)
        int cx0 = (r.l + r.r) / 2;
        if (w < 120 || w > 900 || hh < 30 || hh > 260 || Math.Abs(cx0 - sw / 2) > sw * 0.12 || r.b < sh * 0.70 || r.t >= sh) { Skip = c + " berjudul '" + tt + "' " + w + "x" + hh + " @" + r.l + "," + r.t; return true; }
        Last = c + " berjudul '" + tt + "' " + w + "x" + hh + " @" + r.l + "," + r.t;
      } else Last = c + " " + w + "x" + hh + " @" + r.l + "," + r.t;
      SetWindowPos(h, IntPtr.Zero, -32000, -32000, 0, 0, 0x15); SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x97); n++; return true;
    }
    // jendela lain (mis. OSD kecerahan Win11): kecil, tidak ter-cloak, di tengah-bawah layar utama. Boleh BERJUDUL bila milik proses shell Windows
    // (flyout kecerahan Win11 sering berjudul/berkelas lain sehingga lolos dari cabang di atas); jendela aplikasi pengguna berjudul tetap dilewati.
    if (Bad(c)) return true;
    int cl2 = 0; DwmGetWindowAttribute(h, 14, out cl2, 4); if (cl2 != 0) return true;
    R q; GetWindowRect(h, out q); int w2 = q.r - q.l, h2 = q.b - q.t;
    int cx = (q.l + q.r) / 2; bool pos2 = Math.Abs(cx - sw / 2) <= sw * 0.12 && q.b >= sh * 0.70 && q.t < sh;
    if (w2 < 120 || w2 > 900 || h2 < 30 || h2 > 260) { if (pos2 && w2 >= 120 && w2 <= 1000 && h2 <= 700) { uint pm; GetWindowThreadProcessId(h, out pm); if (pm != Me) Skips.Add("kandidat-besar " + Desc(h, c, q)); } return true; }
    if (!pos2) return true;
    uint pid; GetWindowThreadProcessId(h, out pid); string p = PName(pid); int tl2 = GetWindowTextLength(h);
    if (Shell(p)) {
      Last = c + " [" + p + "] " + w2 + "x" + h2 + " @" + q.l + "," + q.t + (tl2 > 0 ? " (berjudul)" : "");
      SetWindowPos(h, IntPtr.Zero, -32000, -32000, 0, 0, 0x15); SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x97); n++;
    } else if (tl2 == 0) { Cand = c + " [" + p + "]"; }
    return true; }, IntPtr.Zero); return n; }
}
'@
$lt=0; $lc=''; $pt=0; $fast=0; $seen=@{}; $nl=0
[OH]::Me=${ppid}
while($true){
  if([Environment]::TickCount -lt $fast){ Start-Sleep -Milliseconds 12 } else { Start-Sleep -Milliseconds 40 }
  if(([Environment]::TickCount - $pt) -gt 1000){ $pt=[Environment]::TickCount; if(-not (Get-Process -Id ${ppid})){ break } }
  [OH]::Cand=''; [OH]::Skips.Clear(); $c=[OH]::Hide()
  foreach($sk in @([OH]::Skips)){ if(-not $seen.ContainsKey($sk) -and $nl -lt 80){ $seen[$sk]=1; $nl++; try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' OSD '+$sk) }catch{} } }
  if([OH]::Cand -ne '' -and [OH]::Cand -ne $lc){ $lc=[OH]::Cand; try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' OSD kandidat (tidak disembunyikan): '+$lc) }catch{} }
  if($c -gt 0){ $fast=[Environment]::TickCount+1500 }
  if($c -gt 0 -and ([Environment]::TickCount - $lt) -gt 4000){ $lt=[Environment]::TickCount; try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' OSD disembunyikan: '+[OH]::Last) }catch{} }
}`;
// fokus jendela/tab browser untuk notifikasi web (WhatsApp Web, dll): 1) jendela yang judulnya cocok, 2) tab cocok di jendela browser lain lewat UI Automation
// (dipilih lalu jendelanya difokuskan), 3) buka URL situs di browser bawaan.
const WEBFOCUS = `param($key,$br,$url)
$ErrorActionPreference='SilentlyContinue'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class WF {
  public delegate bool EP(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern void keybd_event(byte b, byte s, uint f, int e);
  public static List<object[]> List(){ var o = new List<object[]>(); EnumWindows((h, l) => { if (!IsWindowVisible(h)) return true; var sb = new StringBuilder(512); GetWindowText(h, sb, 512); if (sb.Length == 0) return true;
    uint p; GetWindowThreadProcessId(h, out p); o.Add(new object[]{ h.ToInt64(), (int)p, sb.ToString() }); return true; }, IntPtr.Zero); return o; }
  public static void Focus(long hv){ var h = new IntPtr(hv); if (IsIconic(h)) ShowWindow(h, 9); keybd_event(0x12,0,0,0); keybd_event(0x12,0,2,0); SetForegroundWindow(h); }
}
'@
$map=@{chrome='chrome';msedge='msedge';brave='brave';opera='opera';vivaldi='vivaldi';firefox='firefox'}
$names=@(); if($br -and $map[$br]){ $names=@($map[$br]) } else { $names=@($map.Values) }
$pids=@{}; foreach($p in @(Get-Process -Name $names)){ $pids[[int]$p.Id]=$p.ProcessName }
$wins=@([WF]::List() | ? { $pids.ContainsKey([int]$_[1]) })
$rx=(($key -split '\\|' | ? { $_ } | % { [regex]::Escape($_) }) -join '|'); if(-not $rx){ $rx='WhatsApp' }
$hit=$wins | ? { $_[2] -match $rx } | Select-Object -First 1
if($hit){ [WF]::Focus([int64]$hit[0]); exit }
for($try=0; $try -lt 2; $try++){
  foreach($w in $wins){
    try{
      $el=[Windows.Automation.AutomationElement]::FromHandle([IntPtr][int64]$w[0])
      $cond=New-Object Windows.Automation.PropertyCondition([Windows.Automation.AutomationElement]::ControlTypeProperty,[Windows.Automation.ControlType]::TabItem)
      foreach($t in $el.FindAll([Windows.Automation.TreeScope]::Descendants,$cond)){
        if($t.Current.Name -match $rx){ $sp=$t.GetCurrentPattern([Windows.Automation.SelectionItemPattern]::Pattern); $sp.Select(); Start-Sleep -Milliseconds 150; [WF]::Focus([int64]$w[0]); exit }
      }
    }catch{}
  }
  Start-Sleep -Milliseconds 450
}
if($url -match '^https://'){ Start-Process $url } elseif($wins.Count -gt 0){ [WF]::Focus([int64]$wins[0][0]) }`;
// pembaca stdin non-blok untuk proses panjang (AUD/WA): [Console]::In.ReadLineAsync() di PowerShell sebenarnya sinkron/memblokir,
// jadi baris dibaca di thread latar C# lalu diambil tanpa menunggu lewat [SI]::Next(); [SI]::Eof = stdin ditutup (induk mati).
const SIDEF = `Add-Type -TypeDefinition @'
using System; using System.Collections.Concurrent; using System.Threading;
public static class SI {
  static ConcurrentQueue<string> q = new ConcurrentQueue<string>(); public static volatile bool Eof;
  public static void Start(){ var t = new Thread(() => { try { string l; while ((l = Console.In.ReadLine()) != null) q.Enqueue(l); } catch {} Eof = true; }); t.IsBackground = true; t.Start(); }
  public static string Next(){ string s; return q.TryDequeue(out s) ? s : null; }
}
'@
[SI]::Start()`;
// proses audio panjang (stdin): kompilasi C# SEKALI, lalu perintah "v 0.50" (volume) / "m <flow> <0|1>" (mute) dijalankan seketika.
// Juga memantau volume/mute tiap 150 ms dan melapor hanya saat berubah (tombol keras laptop, slider, aplikasi lain) -> sinkron dua arah.
const AUD = (lib, log) => `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
function Lg($x){ try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' '+$x) }catch{} }
. '${lib}'
${SIDEF}
# diagnosis (aud.log di folder data Luti'o): versi PowerShell, apakah pembaca stdin (SI) terkompilasi, lalu 30 perintah pertama beserta HRESULT dan volume hasil baca ulang
Lg ('aud mulai ps='+$PSVersionTable.PSVersion+' SI='+[bool]('SI' -as [type])+' AX='+[bool]('AX' -as [type])+$(if($Error.Count -gt 0){' galat='+($Error[0]|Out-String).Trim().Replace([string][char]10,' ')}else{''}))
$lv=-1; $lm=-1; $lb=-1; $lp=-2; $bf=0; $briOk=$true; $nc=0
$sw=[Diagnostics.Stopwatch]::StartNew(); $tv=-1000; $tp=-1000; $tb=-5000
function ChkVol($force){
  try{ $v=[int][math]::Round([AX]::Vol(0)*100); $m=[AX]::Mute(0)
    if($force -or $v -ne $script:lv -or [bool]$m -ne [bool]$script:lm){ $script:lv=$v; $script:lm=$m; [Console]::Out.WriteLine('{"vol":'+$v+',"vmute":'+$(if($m){'true'}else{'false'})+'}'); [Console]::Out.Flush() } }catch{}
}
while($true){
  $eof=[SI]::Eof; $cmd=$false
  # perintah dari induk (tidak memblokir): v <0..1> = volume, m <flow> <0|1> = mute
  while(($l=[SI]::Next()) -ne $null){
    $a=$l.Trim().Split(' ')
    try{
      if($a[0] -eq 'v'){ $hr=[AX]::SetVol(0,[single]([double]$a[1])); $cmd=$true; $nc++; if($nc -le 30){ Lg ('cmd '+$l+' hr='+$hr+' baca='+[math]::Round([AX]::Vol(0),3)) } }
      elseif($a[0] -eq 'm'){ [AX]::SetMute([int]$a[1],([int]$a[2] -eq 1)); if([int]$a[1] -eq 0){ $cmd=$true }; $nc++; if($nc -le 30){ Lg ('cmd '+$l) } }
    }catch{ Lg ('perintah gagal: '+$l+' -> '+$_.Exception.Message) }
  }
  $now=$sw.ElapsedMilliseconds
  # volume/mute: segera setelah perintah (baca ulang agar UI sinkron), lalu dipantau ~120 ms (tombol keras, aplikasi lain)
  if($cmd){ $tv=$now; ChkVol $true } elseif($now-$tv -ge 120){ $tv=$now; ChkVol $false }
  if($now-$tp -ge 150){ $tp=$now
    try{ $pw=[AX]::Pw(); if($pw -ne $lp){ $lp=$pw; if($pw -ge 0){ [Console]::Out.WriteLine('{"ac":'+$(if($pw -ge 1000){'true'}else{'false'})+',"bat":'+($pw%1000)+'}'); [Console]::Out.Flush() } } }catch{}
  }
  if($briOk -and $now-$tb -ge 1000){ $tb=$now
    try{ $b=(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1).CurrentBrightness; if($b -eq $null){ $bf++; if($bf -ge 3){$briOk=$false} } elseif([int]$b -ne $lb){ $lb=[int]$b; [Console]::Out.WriteLine('{"bri":'+$lb+'}'); [Console]::Out.Flush() } }catch{ $bf++; if($bf -ge 3){$briOk=$false} }
  }
  if($eof){ break }
  Start-Sleep -Milliseconds 25
}`;
// cadangan ruang kerja: sisihkan strip di bawah layar supaya jendela maksimal tidak tertimpa dock; dipulihkan saat berhenti
const WA = `$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
Add-Type -TypeDefinition @'
using System; using System.Runtime.InteropServices;
public static class WK { [StructLayout(LayoutKind.Sequential)] public struct R { public int l,t,r,b; }
  [StructLayout(LayoutKind.Sequential)] public struct AB { public int cb; public IntPtr hw; public uint cm; public uint ed; public R rc; public IntPtr lp; }
  public delegate bool EP(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfo(uint a, uint b, ref R r, uint f);
  [DllImport("user32.dll")] static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("shell32.dll")] static extern UIntPtr SHAppBarMessage(uint m, ref AB d);
  public static R Get(){ R r=new R(); SystemParametersInfo(0x30,0,ref r,0); return r; }
  public static void Set(R r){ SystemParametersInfo(0x2F,0,ref r,3); }
  // aplikasi yang sudah dimaksimalkan tidak selalu ikut menyesuaikan diri: paksa tinggi jendelanya mengikuti ruang kerja baru
  public static int Refit(int from, int to){ if(from==to) return 0; int n=0, sw=GetSystemMetrics(0); EnumWindows((h,l)=>{ if(IsWindowVisible(h)&&IsZoomed(h)){ int st=GetWindowLong(h,-16); if((st&0x40000)==0&&(st&0xC00000)==0) return true; R r; GetWindowRect(h,out r);
      int cx=(r.l+r.r)/2; if(cx<0||cx>=sw) return true; // hanya jendela di monitor utama (ruang kerja yang diubah milik monitor utama)
      if(r.b>=from-2&&r.b<=from+24&&r.r-r.l>=400){ SetWindowPos(h,IntPtr.Zero,r.l,r.t,r.r-r.l,to+(r.b-from)-r.t,0x4014); n++; } } return true; }, IntPtr.Zero); return n; }
  public static void BarOn(long hwnd, int l, int r, int b, int px){ AB d=new AB(); d.cb=Marshal.SizeOf(d); d.hw=new IntPtr(hwnd); SHAppBarMessage(0,ref d); d.ed=3; d.rc.l=l; d.rc.r=r; d.rc.b=b; d.rc.t=b-px; SHAppBarMessage(2,ref d); d.rc.t=d.rc.b-px; SHAppBarMessage(3,ref d); }
  public static void BarOff(long hwnd){ AB d=new AB(); d.cb=Marshal.SizeOf(d); d.hw=new IntPtr(hwnd); SHAppBarMessage(1,ref d); } }
'@
[void][WK]::SetProcessDPIAware()
$orig=$null; $px=0; $curB=0; $setB=0; $hw=0; $abs=$false; $mode='spi'; $fails=0; $gw=0; $gh=0
# batas bawah ruang kerja baru: abs (taskbar disembunyikan) = tinggi layar FISIK - px; bila tidak = tepi bawah ruang kerja asli - px
function Apply(){ $n=New-Object 'WK+R'; $n.l=$orig.l; $n.t=$orig.t; $n.r=$orig.r; $n.b=$(if($abs){[WK]::GetSystemMetrics(1)-$px}else{$orig.b-$px}); $script:setB=$n.b; [WK]::Set($n) }
function Undo(){
  if($mode -eq 'bar' -and $hw -ne 0){ [WK]::BarOff($hw); $script:mode='spi'; Start-Sleep -Milliseconds 300 }
  if($orig -ne $null){ $c=[WK]::Get(); $from=$setB; if($c.b -eq $setB){ $c.b=$orig.b; [WK]::Set($c) }; Start-Sleep -Milliseconds 300; $to=([WK]::Get()).b; [void][WK]::Refit($from,$to); $script:orig=$null; $script:px=0; $script:curB=0 } }
${SIDEF}
$sw=[Diagnostics.Stopwatch]::StartNew(); $tg=0
while($true){
  $eof=[SI]::Eof
  # perintah dari induk, berurutan (off lalu set tidak balapan): set <px> <hwnd> <abs> | off
  while(($l=[SI]::Next()) -ne $null){
    $a=$l.Trim().Split(' ')
    if($a[0] -eq 'set' -and $a.Count -ge 2){
      $np=[int]$a[1]; $nh=$(if($a.Count -ge 3){[long]$a[2]}else{[long]0}); $na=($a.Count -ge 4 -and $a[3] -eq '1')
      if($orig -eq $null){ $orig=[WK]::Get(); $curB=$orig.b; $gw=[WK]::GetSystemMetrics(0); $gh=[WK]::GetSystemMetrics(1) }
      elseif($mode -eq 'spi' -and $np -eq $px -and $na -eq $abs -and $nh -eq $hw -and ([WK]::Get()).b -eq $setB){ continue } # sama dengan yang berlaku: tidak perlu menyiarkan ulang
      if($mode -eq 'bar' -and $hw -ne 0){ [WK]::BarOff($hw); $mode='spi'; Start-Sleep -Milliseconds 300 }
      $px=$np; $hw=$nh; $abs=$na; $fails=0
      $from=$curB; Apply; $curB=$setB; Start-Sleep -Milliseconds 400; [void][WK]::Refit($from,$setB) }
    elseif($a[0] -eq 'off'){ Undo }
  }
  if($eof){ break }
  # penjaga ~1,5 dtk: Explorer (mis. taskbar disembunyikan/ditampilkan) kadang mengembalikan ruang kerja; terapkan lagi. Bila tetap gagal 3x, pakai AppBar (cadangan)
  if($sw.ElapsedMilliseconds-$tg -ge 1500){ $tg=$sw.ElapsedMilliseconds
    if($px -gt 0 -and $orig -ne $null){
      if([WK]::GetSystemMetrics(0) -ne $gw -or [WK]::GetSystemMetrics(1) -ne $gh){
        # resolusi/skala berubah: ruang kerja asli lama tidak berlaku, ambil ulang (induk juga mengirim off+set)
        if($mode -eq 'bar' -and $hw -ne 0){ [WK]::BarOff($hw); $mode='spi' }
        Start-Sleep -Milliseconds 500; $orig=[WK]::Get(); $gw=[WK]::GetSystemMetrics(0); $gh=[WK]::GetSystemMetrics(1); $curB=$orig.b; $from=$curB; Apply; $curB=$setB; Start-Sleep -Milliseconds 400; [void][WK]::Refit($from,$setB); $fails=0
      } elseif($mode -eq 'spi'){
        $c=[WK]::Get()
        if($c.b -ne $setB){ $fails++
          if($fails -ge 3 -and $hw -ne 0){ $mode='bar'; [WK]::BarOn($hw,$orig.l,$orig.r,$(if($abs){[WK]::GetSystemMetrics(1)}else{$orig.b}),$px); Start-Sleep -Milliseconds 400; $nb=([WK]::Get()).b; [void][WK]::Refit($c.b,$nb); $curB=$nb; $setB=$nb }
          else { $from=$c.b; Apply; Start-Sleep -Milliseconds 300; [void][WK]::Refit($from,$setB); $curB=$setB } }
        else { $fails=0 }
      }
    }
  }
  Start-Sleep -Milliseconds 50
}
Undo`;
// ikon aplikasi UWP/Store dari manifest paket
const UWPICON = id => `$ErrorActionPreference='SilentlyContinue'
$id='${String(id).replace(/'/g, "")}'; $pfn=$id.Split('!')[0]; $aid=$id.Split('!')[1]
$pk=Get-AppxPackage | ? { $_.PackageFamilyName -eq $pfn } | Select-Object -First 1
if($pk){ [xml]$m=Get-Content (Join-Path $pk.InstallLocation 'AppxManifest.xml'); $apps=@($m.Package.Applications.Application); $ap=$apps | ? { $_.Id -eq $aid } | Select-Object -First 1; if(-not $ap){$ap=$apps[0]}
  $rel=$ap.VisualElements.Square44x44Logo; if(-not $rel){$rel=$ap.VisualElements.Square150x150Logo}
  if($rel){ $full=Join-Path $pk.InstallLocation $rel; $dir=Split-Path $full; $base=[IO.Path]::GetFileNameWithoutExtension($full)
    $c=@(Get-ChildItem $dir -Filter ($base+'*.png') | ? { $_.Name -notmatch 'altform-(unplated|lightunplated)' })
    $pick=($c | ? { $_.Name -match 'targetsize-(48|64|96)' } | Select-Object -First 1); if(-not $pick){$pick=($c | ? { $_.Name -match 'scale-(200|150|100)' } | Sort-Object Length -Descending | Select-Object -First 1)}; if(-not $pick){$pick=($c | Sort-Object Length -Descending | Select-Object -First 1)}
    if($pick){ $pick.FullName } } }`;
const STARTAPPS = `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
ConvertTo-Json -Compress -InputObject @(Get-StartApps | Select-Object Name,AppID)`;

module.exports = function createSys(dir, emit, opt = {}) {
  const lib = path.join(dir, "ax.ps1"), libP = lib.replace(/\\/g, "/");
  const procs = [];
  const lines = (p, fn) => { let b = ""; p.stdout.on("data", d => { b += d; let i; while ((i = b.indexOf("\n")) >= 0) { const l = b.slice(0, i).trim(); b = b.slice(i + 1); if (l) fn(l); } }); };
  const ps = (code, cb) => execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", code], { windowsHide: true, maxBuffer: 8e6, timeout: 60000 }, (e, o) => cb && cb(e, (o || "").trim()));
  const file = (name, text) => { const f = path.join(dir, name); fs.writeFileSync(f, text); return f; };
  const keep = (name, text) => { const f = file(name, text), p = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", f], { windowsHide: true }); procs.push(p); return p; };

  let audVol, audBase, audTgt = null, audChk = 0, audBad = false, directT = 0, dirBusy = false, dirPend = null, dirMute = null; const t0 = Date.now();
  const dlog = x => { try { fs.appendFileSync(path.join(dir, "aud.log"), new Date().toISOString().slice(0, 19) + " [node] " + x + "\n"); } catch {} };
  let btPrev = new Map(), btTimer = 0, tbProc = null, fxProc = null, waProc = null, audProc = null, osdProc = null, audPend = null, audTimer = 0, fxWant = null, fxIdle = 0, fxExiting = false;
  const q1 = s => String(s).replace(/\\/g, "/").replace(/'/g, "''"), psArgs = f => ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", f];
  // satu proses audio hidup terus; bila mati, dihidupkan lagi saat ada perintah berikutnya
  const aud = () => {
    if (audProc && audProc.exitCode === null && !audProc.killed) return audProc;
    const p = audProc = spawn("powershell.exe", psArgs(file("aud.ps1", AUD(q1(lib), q1(path.join(dir, "aud.log"))))), { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] });
    procs.push(p); p.stdin.on("error", () => {}); lines(p, l => { try { const o = JSON.parse(l); if (o.vol !== undefined) audVol = o.vol; emit("aud", o); } catch {} }); p.on("exit", c => { dlog("proses audio berhenti, kode=" + c); if (audProc === p) audProc = null; }); return p;
  };
  const audSend = s => { try { aud().stdin.write(s + "\n"); } catch {} };
  // CADANGAN: bila proses audio tidak menerapkan volume (tidak merespons / mati), terapkan lewat PowerShell sekali pakai (lambat, ±1-2 dtk per perubahan, tetapi pasti jalan)
  const direct = code => new Promise(res => execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", `. '${q1(lib)}'; ${code}`], { windowsHide: true, timeout: 20000 }, (e, o, er) => { if (e) dlog("cadangan gagal: " + e.message + " " + String(er || "").slice(0, 200)); res(); }));
  const kickDirect = () => { if (dirBusy) return; dirBusy = true; (async () => { while (dirPend !== null || dirMute !== null) { const x = dirPend, m = dirMute; dirPend = dirMute = null; if (m !== null) await direct(`[AX]::SetMute(0,$${m ? "true" : "false"})`); if (x !== null) await direct(`$h=[AX]::SetVol(0,[single]${(x / 100).toFixed(3)}); Write-Output $h`); } dirBusy = false; })(); };
  const volDirect = v => { dirPend = v; kickDirect(); }, muteDirect = m => { dirMute = !!m; kickDirect(); };
  // dipanggil ±1,5 dtk setelah perubahan volume terakhir: bila proses audio belum melaporkan nilai yang sama, pakai cadangan; bila ini terjadi setelah proses audio punya waktu start (8 dtk), anggap proses audio rusak dan pakai cadangan langsung untuk perubahan berikutnya
  const verifyVol = () => { const t = audTgt; audTgt = null; if (t === null) return; if (audVol !== undefined && (Math.abs(audVol - t) <= 3 || audVol !== audBase)) return; /* nilai bergeser = proses audio bekerja (mis. langkah driver kasar) */
    dlog(`volume ${t} belum diterapkan proses audio (laporan=${audVol}); memakai cadangan` + (Date.now() - t0 > 8000 && !audBad ? "; proses audio dianggap rusak, mode langsung" : "")); if (Date.now() - t0 > 8000) audBad = true; volDirect(t); };
  const fxIsId = w => Math.abs(w[0] - 1) < .005 && w[1] < .005;
  // efek warna: satu proses; saat 100%/0 efek dipulihkan (matriks identitas) dan proses ditutup bersih setelah 15 dtk diam; permintaan baru menunggu proses lama selesai
  const fxPush = () => {
    clearTimeout(fxIdle); if (!fxWant || fxExiting) return;
    if (!fxProc || fxProc.exitCode !== null || fxProc.killed) {
      if (fxIsId(fxWant)) return;
      const p = fxProc = spawn("powershell.exe", psArgs(file("fx.ps1", FX)), { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] }); procs.push(p); p.stdin.on("error", () => {});
      p.on("exit", () => { if (fxProc === p) fxProc = null; fxExiting = false; if (fxWant && !fxIsId(fxWant)) setTimeout(fxPush, 60); });
    }
    try { fxProc.stdin.write(`${fxWant[0].toFixed(3)} ${fxWant[1].toFixed(3)}\n`); } catch {}
    if (fxIsId(fxWant)) fxIdle = setTimeout(() => { if (fxProc && fxWant && fxIsId(fxWant)) { fxExiting = true; try { fxProc.stdin.write("quit\n"); fxProc.stdin.end(); } catch {} } }, 15000);
  };
  return {
    start() {
      if (!WIN) return;
      fs.writeFileSync(lib, "Add-Type -TypeDefinition @'\n" + CS + "\n'@\n");
      lines(keep("media.ps1", MEDIA), l => { try { emit("media", JSON.parse(l)); } catch {} });
      lines(keep("poll.ps1", POLL(libP, opt.light !== false)), l => { try { emit("sys", JSON.parse(l)); } catch {} });
      aud();
      const bt = () => ps(BT + "\n", (e, o) => { try { const a = [].concat(JSON.parse(o || "[]")).filter(Boolean), cur = new Map(a.map(x => [x.n, x.b]));
        for (const [n, b] of cur) if (!btPrev.has(n) && btPrev.size + 1 > 0 && btTimer > 0) emit("bt", { name: n, battery: b }); btPrev = cur; btTimer++; } catch {} });
      setTimeout(bt, 4000); setInterval(bt, 20000);
    },
    stop() { try { if (waProc) { waProc.stdin.write("off\n"); waProc.stdin.end(); } if (fxProc) fxProc.stdin.end(); } catch {} procs.forEach(p => { if (p !== waProc && p !== fxProc) { try { p.kill(); } catch {} } }); },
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
    hideOsd(on) { // sembunyikan OSD volume/kecerahan Windows selama proses ini hidup (berhenti sendiri bila Luti'o mati)
      if (!WIN) return; if (osdProc) { try { osdProc.kill(); } catch {} osdProc = null; } if (!on) return;
      osdProc = spawn("powershell.exe", psArgs(file("osd.ps1", OSDHIDE(process.pid, q1(path.join(dir, "osd.log"))))), { windowsHide: true, stdio: "ignore" }); procs.push(osdProc);
    },
    focusWeb(key, br, url) { if (!WIN) return; execFile("powershell.exe", [...psArgs(file("webfocus.ps1", WEBFOCUS)), "-key", String(key), "-br", String(br || ""), "-url", String(url || "")], { windowsHide: true, timeout: 20000 }, () => {}); },
    radios(cb) { if (!WIN) return cb({}); ps(RADIO_GET, (e, o) => { try { cb(JSON.parse(o || "{}")); } catch { cb({}); } }); },
    setRadio(kind, on, cb) { if (WIN) ps(RADIO_SET(kind === "wifi" ? 1 : 3, on), () => cb && cb()); },
    setBri(p) { if (WIN) ps(BRI_SET(p)); },
    setDark(d) { if (WIN) ps(DARK_SET(d)); },
    fx(sat, warm) { // proses panjang: terus hidup agar efek warna bertahan
      if (!WIN) return; sat = +sat; warm = +warm; if (!isFinite(sat) || !isFinite(warm)) return;
      fxWant = [Math.max(0, Math.min(2, sat)), Math.max(0, Math.min(1, warm))]; fxPush();
    },
    reserve(px, hwnd, abs) { // sisihkan strip bawah (px FISIK) dari ruang kerja; px=0 memulihkan. hwnd = jendela dock (cadangan AppBar); abs = taskbar disembunyikan (acuan tepi layar)
      if (!WIN) return; if (!waProc || waProc.exitCode !== null) { if (!px) return; waProc = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", file("wa.ps1", WA)], { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] }); procs.push(waProc); }
      try { waProc.stdin.write(px ? `set ${Math.round(px)} ${/^\d+$/.test(String(hwnd)) ? hwnd : 0} ${abs ? 1 : 0}\n` : "off\n"); } catch {}
    },
    uwpIcon(id, cb) { if (!WIN) return cb(""); ps(UWPICON(id), (e, o) => cb((o || "").split(/\r?\n/)[0].trim())); },
    startApps(cb) { if (!WIN) return cb([]); ps(STARTAPPS, (e, o) => { try { cb([].concat(JSON.parse(o || "[]")).filter(x => x && x.Name && x.AppID)); } catch { cb([]); } }); },
    setVol(v) { // antrean: terdepan + penutup (maks ~28 perintah/dtk), hanya nilai terbaru yang dikirim
      if (!WIN) return; v = Math.round(+v); if (!isFinite(v)) return; audPend = Math.max(0, Math.min(100, v)); if (audTgt === null) audBase = audVol; audTgt = audPend;
      if (audBad) { clearTimeout(directT); directT = setTimeout(() => { audTgt = null; volDirect(audPend ?? v); audPend = null; }, 120); return; } // mode langsung: tanpa proses audio rusak
      clearTimeout(audChk); audChk = setTimeout(verifyVol, 1500);
      if (audTimer) return;
      const go = () => { audTimer = 0; if (audPend === null) return; const x = audPend; audPend = null; audSend("v " + (x / 100).toFixed(3)); audTimer = setTimeout(go, 35); };
      go();
    },
    setMute(flow, m) { if (!WIN) return; if (audBad && flow !== 1) return muteDirect(m); audSend(`m ${flow === 1 ? 1 : 0} ${m ? 1 : 0}`); },
    ocr(img, cb) { if (!WIN) return cb(""); const f = file("ocr.ps1", OCR); execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", f, "-p", img], { windowsHide: true, timeout: 60000, maxBuffer: 8e6 }, (e, o) => cb((o || "").trim())); }
  };
};
