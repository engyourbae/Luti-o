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
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  public static bool Focus(long h){ var p=new IntPtr(h); if(!IsWindow(p)) return false; if(IsIconic(p)) ShowWindow(p,9);
    uint fp; uint ft=GetWindowThreadProcessId(GetForegroundWindow(),out fp); uint me=GetCurrentThreadId(); bool at=false; if(ft!=0 && ft!=me) at=AttachThreadInput(me,ft,true);
    BringWindowToTop(p); bool ok=SetForegroundWindow(p); if(at) AttachThreadInput(me,ft,false); return ok; }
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

// Tahap 3 (v1.2.4): deteksi OSD volume/kecerahan pada area tengah-atas maupun tengah-bawah layar.
// Tiga lapis, semuanya memindai jendela tingkat-atas (~8 ms saat "siaga", ~30 ms saat diam):
//  (1) Host OSD: kelas NativeHWNDHost / XamlExplorerHostIslandWindow milik explorer di area OSD atas/bawah, dengan batas ukuran ketat agar Snap Assist/jendela besar tidak tersentuh.
//  (2) Berbasis pemicu (tidak bergantung kelas/proses/ukuran/judul): setelah kecerahan atau volume berubah (peristiwa WMI WmiMonitorBrightnessEvent, atau perintah "arm"
//      dari Luti'o), jendela BARU tanpa bilah judul yang muncul di area tengah-bawah selama 3 dtk disembunyikan. Jendela aplikasi biasa (punya bilah judul),
//      proses Luti'o sendiri, Menu Mulai/Pencarian/Pengaturan, dan kelas taskbar/menu tidak disentuh.
//  (2b) v1.3.0: overlay layar penuh explorer (WorkerW NOACTIVATE+TRANSPARENT) tempat pil OSD Windows 11 digambar, disembunyikan selama masa siaga lalu dipulihkan.
//  (3) Semua jendela baru yang tidak disembunyikan pada masa siaga dicatat di osd.log ("kandidat ...") untuk diagnosis.
// Skrip berhenti sendiri bila Luti'o berhenti/crash; Explorer menampilkan OSD-nya lagi pada penekanan tombol berikutnya, jadi tidak ada yang perlu dipulihkan.
const OSDHIDE = (ppid, log) => `$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
Add-Type -TypeDefinition @'
using System; using System.Text; using System.Diagnostics; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class OH {
  public delegate bool EP(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct R { public int l, t, r, b; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out R r);
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr a, int x, int y, int w, int hh, uint f);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [DllImport("user32.dll", EntryPoint="GetWindowLongW")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  public static uint Me = 0; public static long ArmUntil = 0, ArmStart = 0; public static string Last = "";
  public static List<string> Logs = new List<string>();
  static Stopwatch clk = Stopwatch.StartNew();
  static Dictionary<long, long> seen = new Dictionary<long, long>();
  static Dictionary<long, long> seenChild = new Dictionary<long, long>();
  static Dictionary<uint, string> pn = new Dictionary<uint, string>();
  static bool first = true;
  static List<IntPtr> ovh = new List<IntPtr>();      // v1.3.0: overlay layar penuh yang sedang kita sembunyikan (dipulihkan setelah masa siaga)
  static Dictionary<long, int> ovLog = new Dictionary<long, int>();
  public static void Init() { try { SetProcessDPIAware(); } catch (Exception) { } }
  public static void Trigger(int ms) { long t = clk.ElapsedMilliseconds; if (t > ArmUntil) ArmStart = t; ArmUntil = t + ms; }
  public static bool Armed() { return clk.ElapsedMilliseconds <= ArmUntil; }
  static void Log(string s) { if (Logs.Count < 60) Logs.Add(s); }
  static string PName(uint pid) { string s; if (pn.TryGetValue(pid, out s)) return s; try { s = Process.GetProcessById((int)pid).ProcessName; } catch (Exception) { s = "?"; } pn[pid] = s; return s; }
  static bool Bad(string c) { return c == "tooltips_class32" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd" || c == "Progman" || c == "WorkerW" || c == "SysShadow" || c == "#32768" || c == "NotifyIconOverflowWindow" || c == "TopLevelWindowForOverflowXamlIsland" || c == "CabinetWClass" || c == "ExploreWClass" || c.StartsWith("TaskList"); }
  static bool Keep(string p) { return p == "StartMenuExperienceHost" || p == "SearchHost" || p == "SearchApp" || p == "SearchUI" || p == "SystemSettings" || p == "TextInputHost" || p == "Lutio" || p == "lutio" || p == "electron"; }
  static string Desc(IntPtr h, string c, string p, R r, int st, int ex) { string tt = ""; int tl = GetWindowTextLength(h); if (tl > 0) { StringBuilder tb = new StringBuilder(tl + 2); GetWindowText(h, tb, tl + 2); tt = tb.ToString(); if (tt.Length > 40) tt = tt.Substring(0, 40); }
    return c + " [" + p + "]" + (tt != "" ? " '" + tt + "'" : "") + " " + (r.r - r.l) + "x" + (r.b - r.t) + " @" + r.l + "," + r.t + " st=0x" + st.ToString("X") + " ex=0x" + ex.ToString("X"); }
  static string Kids(IntPtr h) { string o = ""; int cnt = 0; EnumChildWindows(h, (ch, l) => { if (cnt++ >= 12) return false; StringBuilder kb = new StringBuilder(64); GetClassName(ch, kb, 64); R kr; GetWindowRect(ch, out kr); o += kb.ToString() + ":" + (kr.r - kr.l) + "x" + (kr.b - kr.t) + (IsWindowVisible(ch) ? "v" : "h") + ";"; return true; }, IntPtr.Zero); return o; }
  static void Kill(IntPtr h) { SetWindowPos(h, IntPtr.Zero, -32000, -32000, 0, 0, 0x15); ShowWindow(h, 0); SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x97); }
  public static int Scan() {
    long now = clk.ElapsedMilliseconds; int n = 0; int sw0 = GetSystemMetrics(0), sh0 = GetSystemMetrics(1);
    bool boot = first; first = false; bool armed = now <= ArmUntil;
    // v1.3.1: overlay TIDAK dipulihkan lagi selama skrip hidup (Explorer menampilkannya kembali sendiri saat skrip berhenti)
    Dictionary<long, long> alive = new Dictionary<long, long>();
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      long k = h.ToInt64(); long fs; if (!seen.TryGetValue(k, out fs)) fs = boot ? now - 60000 : now;
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4);
      if (cl != 0) fs = now; // v1.2.11: host OSD permanen yang hanya di-cloak lalu di-uncloak saat dipakai dihitung "baru muncul"
      alive[k] = fs;
      R r; if (!GetWindowRect(h, out r)) return true;
      int w = r.r - r.l, hh = r.b - r.t;
      int cx = (r.l + r.r) / 2;
      bool centered = Math.Abs(cx - sw0 / 2) <= sw0 * 0.25;
      // Diagnostik v1.2.7: periksa pita atas DAN bawah. Posisi OSD dapat berbeda
      // antar build Windows/perangkat OEM; jangan batasi diagnosis ke bagian atas.
      bool diagTop = r.t <= sh0 * 0.22 && r.b <= sh0 * 0.40;
      bool diagBottom = r.b >= sh0 * 0.62 && r.t >= sh0 * 0.38;
      bool diagBand = centered && (diagTop || diagBottom) && w >= 40 && hh >= 8;
      // v1.2.9: deteksi child HWND baru dari SEMUA parent selama pemicu brightness aktif.
      // Hanya child yang baru muncul, berada di tengah-bawah, dan berukuran kapsul yang disembunyikan.
      if (armed) {
        EnumChildWindows(h, (ch, ll) => {
          if (!IsWindowVisible(ch)) return true;
          long ck = ch.ToInt64();
          if (seenChild.ContainsKey(ck)) return true;
          R cr; if (!GetWindowRect(ch, out cr)) return true;
          int cw = cr.r - cr.l, chh = cr.b - cr.t;
          int ccx = (cr.l + cr.r) / 2;
          bool ccenter = Math.Abs(ccx - sw0 / 2) <= sw0 * 0.22;
          bool cLower = cr.b >= sh0 * 0.55 && cr.t >= sh0 * 0.42 && cr.t <= sh0 + 80;
          if (!ccenter || !cLower || cw < 48 || cw > 760 || chh < 10 || chh > 150) return true;
          StringBuilder cc = new StringBuilder(128); GetClassName(ch, cc, 128);
          string childClass = cc.ToString();
          if (Bad(childClass) || childClass == "ReBarWindow32" || childClass == "MSTaskSwWClass" ||
              childClass == "SysListView32" || childClass == "Button" || childClass == "Edit" ||
              childClass == "Static" || childClass == "DirectUIHWND") return true;
          uint cp; GetWindowThreadProcessId(ch, out cp);
          string childProc = PName(cp);
          if (cp == Me || Keep(childProc) || childProc == "explorer" &&
              (childClass == "TrayButton" || childClass == "TrayNotifyWnd")) return true;
          int cs = GetWindowLong(ch, -16), ce = GetWindowLong(ch, -20);
          bool childPopup = (cs & 0x80000000) != 0 || (cs & 0x40000000) != 0 || (ce & 0x80) != 0;
          // Child OSD biasanya popup/tool window; hindari kontrol anak biasa.
          if (!childPopup) return true;
          int ccl = 0; DwmGetWindowAttribute(ch, 14, out ccl, 4);
          if (ccl != 0) return true;
          ShowWindow(ch, 0);
          seenChild[ck] = now;
          Log("disembunyikan-child (pemicu-baru) " + Desc(ch, childClass, childProc, cr, cs, ce) +
              " parentHwnd=0x" + h.ToInt64().ToString("X"));
          return true;
        }, IntPtr.Zero);
      }
      bool nearPill = r.l <= sw0 / 2 && r.r >= sw0 / 2 && r.t <= sh0 * 0.97 && r.b >= sh0 * 0.80; // v1.2.11: jendela host lebar/tinggi yang menutupi titik kapsul
      if (armed && (diagBand || nearPill)) {
        StringBuilder dc = new StringBuilder(128); GetClassName(h, dc, 128);
        uint dp; GetWindowThreadProcessId(h, out dp);
        int ds = GetWindowLong(h, -16), de = GetWindowLong(h, -20);
        string band = diagTop ? "atas" : (diagBottom ? "bawah" : "tengah");
        Log("diagnostik-" + band + " " + Desc(h, dc.ToString(), PName(dp), r, ds, de) + " cloaked=" + cl);  // ageMs dihapus: membuat setiap baris unik sehingga log penuh oleh baris taskbar
      }
      if (armed && !diagBand && !nearPill) { uint xp; GetWindowThreadProcessId(h, out xp); string xn = PName(xp); if (xn == "explorer" || xn == "ShellExperienceHost" || xn == "ShellHost" || xn == "TextInputHost") { StringBuilder xc = new StringBuilder(128); GetClassName(h, xc, 128); Log("diagnostik-shell " + Desc(h, xc.ToString(), xn, r, GetWindowLong(h, -16), GetWindowLong(h, -20)) + " cloaked=" + cl); } }
      // v1.3.0: pil OSD Windows 11 digambar di dalam jendela overlay layar penuh milik explorer (kelas WorkerW, NOACTIVATE + TRANSPARENT, tidak aktif).
      // Dari osd.log v1.2.11 jendela ini tidak pernah disentuh: kelas WorkerW ada di daftar Bad() dan ukurannya melebihi batas 95%. Selama masa siaga ia disembunyikan,
      // lalu dipulihkan (SW_SHOWNOACTIVATE) begitu masa siaga habis, sehingga keadaan awalnya (terlihat, transparan, tembus klik) kembali.
      if (cl == 0 && w >= sw0 * 0.90 && hh >= sh0 * 0.85) {
        int ovex = GetWindowLong(h, -20);
        if ((ovex & 0x08000020) == 0x08000020) {
          StringBuilder ovc = new StringBuilder(64); GetClassName(h, ovc, 64); string ovcn = ovc.ToString();
          uint ovpid; GetWindowThreadProcessId(h, out ovpid); string ovpn = PName(ovpid);
          if (ovcn == "WorkerW" && ovpn == "explorer" && ovpid != Me) {
            if (!ovLog.ContainsKey(k)) { ovLog[k] = 1; Log("overlay-OSD disembunyikan " + Desc(h, ovcn, ovpn, r, GetWindowLong(h, -16), ovex) + " anak=" + Kids(h)); }
            SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x97); ShowWindow(h, 0);
            if (!ovh.Contains(h)) ovh.Add(h);
            n++; return true;
          }
        }
      }
      if (cl != 0) return true;
      if (w < 40 || hh < 8) return true;
      // Windows 11 menampilkan kapsul brightness di tengah-ATAS layar.
      // OSD volume/legacy dapat muncul di tengah-BAWAH. Batasi area dan ukuran agar
      // Snap Assist, jendela aplikasi, dan panel besar tidak ikut dianggap OSD.
      bool topBand = r.t <= sh0 * 0.18 && r.b <= sh0 * 0.35;
      bool bottomBand = r.b >= sh0 * 0.70 && r.t >= sh0 * 0.45;
      bool osdBand = centered && (topBand || bottomBand);
      bool gate = armed && fs >= ArmStart - 1500;
      bool wideOk = gate && nearPill && w <= sw0 * 0.95 && hh <= sh0 * 0.50;
      if ((!osdBand || w > sw0 * 0.70 || hh > sh0 * 0.20) && !wideOk) return true;
      StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string c = sb.ToString();
      uint pid; GetWindowThreadProcessId(h, out pid);
      if (pid == Me || Bad(c)) return true;
      string p = PName(pid); if (Keep(p)) return true;
      bool knownHostClass = c == "NativeHWNDHost" || c == "XamlExplorerHostIslandWindow";
      bool host = knownHostClass && p == "explorer" && centered && (topBand || bottomBand) && w <= sw0 * 0.70 && hh <= sh0 * 0.20;
      int st = GetWindowLong(h, -16), ex = GetWindowLong(h, -20);
      bool popup = (st & 0xC00000) != 0xC00000;
      bool wideStyle = (ex & 0x08000088) != 0; // TOOLWINDOW / NOACTIVATE / TOPMOST
      if (host || (gate && popup && (!wideOk || osdBand || wideStyle))) { string d = Desc(h, c, p, r, st, ex); Last = d; Kill(h); n++; Log("disembunyikan " + (host ? "(host) " : "(pemicu) ") + d); return true; }
      if (armed) Log("kandidat-area-OSD " + Desc(h, c, p, r, st, ex) + " gate=" + gate + " popup=" + popup);
      return true; }, IntPtr.Zero);
    seen = alive; return n; }
}
'@
${SIDEF}
$lt=0; $pt=0; $fast=0; $seen=@{}; $nl=0; $ne=0; $wm=$false
function Lg($x){ try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' '+$x) }catch{} }
[OH]::Me=${ppid}; [OH]::Init()
try{ Register-WmiEvent -Namespace 'root/wmi' -Class 'WmiMonitorBrightnessEvent' -SourceIdentifier 'lutioBri' -ErrorAction Stop | Out-Null; $wm=$true }catch{}
Lg ('OSD v1.3.1 mulai ps='+$PSVersionTable.PSVersion+' OH='+[bool]('OH' -as [type])+' SI='+[bool]('SI' -as [type])+' wmi='+$wm+$(if($Error.Count -gt 0){' galat='+($Error[0]|Out-String).Trim().Replace([string][char]10,' ')}else{''}))
while($true){
  if([OH]::Armed() -or [Environment]::TickCount -lt $fast){ Start-Sleep -Milliseconds 8 } else { Start-Sleep -Milliseconds 30 }
  while(($l=[SI]::Next()) -ne $null){ if($l.Trim() -eq 'arm'){ [OH]::Trigger(3000); Lg 'pemicu arm dari Luti’o diterima' } }
  if($wm -and (Get-Event -SourceIdentifier 'lutioBri')){ Get-Event -SourceIdentifier 'lutioBri' | Remove-Event; [OH]::Trigger(3000); Lg 'pemicu WMI brightness diterima' }
  if(([Environment]::TickCount - $pt) -gt 1000){ $pt=[Environment]::TickCount; if([SI]::Eof -or -not (Get-Process -Id ${ppid})){ break } }
  [OH]::Logs.Clear(); $c=0; try{ $c=[OH]::Scan() }catch{ if($ne -lt 5){ $ne++; Lg ('GALAT Scan: '+$_.Exception.Message) } }
  foreach($sk in @([OH]::Logs)){
    if($sk.StartsWith('disembunyikan')){ if(([Environment]::TickCount - $lt) -gt 4000 -and $nl -lt 200){ $lt=[Environment]::TickCount; $nl++; Lg ('OSD '+$sk) } }
    elseif(-not $seen.ContainsKey($sk) -and $nl -lt 200){ $seen[$sk]=1; $nl++; Lg ('OSD '+$sk) } }
  if($c -gt 0){ $fast=[Environment]::TickCount+2500 }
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

// pembantu ikon (proses panjang, stdin): baris "id|s|<nama parsing shell>" -> ikon persis seperti di taskbar/Explorer (IShellItemImageFactory; berlaku untuk
// "shell:AppsFolder\<AUMID>", jalur file, dan .lnk); "id|i|<file>,<indeks>" -> ikon ke-indeks dari exe/dll/ico (ikon khusus pada pintasan, mis. profil Chrome).
// Balasan: "id|<PNG base64>" (kosong bila gagal).
const ICOS = `$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System; using System.Drawing; using System.Drawing.Imaging; using System.IO; using System.Runtime.InteropServices;
public static class IX {
  [StructLayout(LayoutKind.Sequential)] public struct SZ { public int cx, cy; }
  [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IIF { [PreserveSig] int GetImage(SZ size, int flags, out IntPtr phbm); }
  [DllImport("shell32.dll", CharSet=CharSet.Unicode, PreserveSig=false)]
  static extern void SHCreateItemFromParsingName([MarshalAs(UnmanagedType.LPWStr)] string path, IntPtr pbc, [In, MarshalAs(UnmanagedType.LPStruct)] Guid riid, [MarshalAs(UnmanagedType.Interface, IidParameterIndex=2)] out IIF ppv);
  [StructLayout(LayoutKind.Sequential)] struct BM { public int bmType, bmWidth, bmHeight, bmWidthBytes; public short bmPlanes, bmBitsPixel; public IntPtr bmBits; }
  [StructLayout(LayoutKind.Sequential)] struct BIH { public int biSize, biWidth, biHeight; public short biPlanes, biBitCount; public int biCompression, biSizeImage, biXPelsPerMeter, biYPelsPerMeter, biClrUsed, biClrImportant; }
  [DllImport("gdi32.dll")] static extern int GetObject(IntPtr h, int c, ref BM bm);
  [DllImport("gdi32.dll")] static extern int GetDIBits(IntPtr hdc, IntPtr hbm, uint start, uint lines, byte[] bits, ref BIH bi, uint usage);
  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
  [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
  [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr dc);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern uint PrivateExtractIcons(string file, int index, int cx, int cy, IntPtr[] phicon, uint[] piconid, uint nIcons, uint flags);
  [DllImport("user32.dll")] static extern bool DestroyIcon(IntPtr h);
  static string Enc(Bitmap src, int sz) {
    Bitmap o = src; bool own = false;
    if (src.Width != sz || src.Height != sz) {
      o = new Bitmap(sz, sz, PixelFormat.Format32bppArgb); own = true;
      using (Graphics g = Graphics.FromImage(o)) { g.Clear(Color.Transparent); g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality; g.DrawImage(src, new Rectangle(0, 0, sz, sz)); }
    }
    try { using (MemoryStream ms = new MemoryStream()) { o.Save(ms, ImageFormat.Png); return Convert.ToBase64String(ms.ToArray()); } }
    finally { if (own) o.Dispose(); }
  }
  static string FromHbitmap(IntPtr hb, int sz) {
    BM bm = new BM(); if (GetObject(hb, Marshal.SizeOf(typeof(BM)), ref bm) == 0) return "";
    int w = bm.bmWidth, h = bm.bmHeight; if (w <= 0 || h <= 0 || w > 1024 || h > 1024) return "";
    BIH bi = new BIH(); bi.biSize = 40; bi.biWidth = w; bi.biHeight = -h; bi.biPlanes = 1; bi.biBitCount = 32;
    byte[] buf = new byte[w * h * 4]; IntPtr dc = GetDC(IntPtr.Zero);
    int got = GetDIBits(dc, hb, 0, (uint)h, buf, ref bi, 0); ReleaseDC(IntPtr.Zero, dc); if (got == 0) return "";
    bool anyA = false, over = false;
    for (int i = 0; i < buf.Length; i += 4) { int a = buf[i + 3]; if (a != 0) anyA = true; if (buf[i] > a || buf[i + 1] > a || buf[i + 2] > a) over = true; }
    if (!anyA) { for (int i = 3; i < buf.Length; i += 4) buf[i] = 255; }
    else if (!over) { for (int i = 0; i < buf.Length; i += 4) { int a = buf[i + 3]; if (a > 0 && a < 255) { buf[i] = (byte)Math.Min(255, buf[i] * 255 / a); buf[i + 1] = (byte)Math.Min(255, buf[i + 1] * 255 / a); buf[i + 2] = (byte)Math.Min(255, buf[i + 2] * 255 / a); } } }
    using (Bitmap bmp = new Bitmap(w, h, PixelFormat.Format32bppArgb)) {
      BitmapData d = bmp.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
      try { for (int y = 0; y < h; y++) Marshal.Copy(buf, y * w * 4, new IntPtr(d.Scan0.ToInt64() + (long)y * d.Stride), w * 4); }
      finally { bmp.UnlockBits(d); }
      return Enc(bmp, sz);
    }
  }
  public static string Shell(string name, int sz) {
    IIF f; SHCreateItemFromParsingName(name, IntPtr.Zero, new Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), out f);
    SZ s; s.cx = sz; s.cy = sz; IntPtr hb;
    int hr = f.GetImage(s, 5, out hb);
    if (hr != 0 || hb == IntPtr.Zero) return "";
    try { return FromHbitmap(hb, sz); } finally { DeleteObject(hb); }
  }
  public static string Ico(string path, int index, int sz) {
    IntPtr[] hi = new IntPtr[1]; uint[] id = new uint[1];
    uint n = PrivateExtractIcons(path, index, sz, sz, hi, id, 1, 0);
    if (n == 0 || n == 0xFFFFFFFF || hi[0] == IntPtr.Zero) return "";
    try { using (Icon ic = Icon.FromHandle(hi[0])) { using (Bitmap bmp = ic.ToBitmap()) { return Enc(bmp, sz); } } } finally { DestroyIcon(hi[0]); }
  }
}
'@
while(($l=[Console]::In.ReadLine()) -ne $null){
  $a=$l.Split([char[]]@('|'),3); $o=''
  try{ if($a[1] -eq 's'){ $o=[IX]::Shell($a[2],96) } elseif($a[1] -eq 'i'){ $k=$a[2].LastIndexOf(','); if($k -gt 0){ $o=[IX]::Ico($a[2].Substring(0,$k),[int]$a[2].Substring($k+1),96) } } }catch{}
  [Console]::Out.WriteLine($a[0]+'|'+$o); [Console]::Out.Flush()
}`;

module.exports = function createSys(dir, emit, opt = {}) {
  const lib = path.join(dir, "ax.ps1"), libP = lib.replace(/\\/g, "/");
  const procs = [];
  const lines = (p, fn) => { let b = ""; p.stdout.on("data", d => { b += d; let i; while ((i = b.indexOf("\n")) >= 0) { const l = b.slice(0, i).trim(); b = b.slice(i + 1); if (l) fn(l); } }); };
  const ps = (code, cb) => execFile("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-Command", code], { windowsHide: true, maxBuffer: 8e6, timeout: 60000 }, (e, o) => cb && cb(e, (o || "").trim()));
  const file = (name, text) => { const f = path.join(dir, name); fs.writeFileSync(f, text); return f; };
  const keep = (name, text) => { const f = file(name, text), p = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-WindowStyle", "Hidden", "-File", f], { windowsHide: true }); procs.push(p); return p; };

  let audVol, audBase, audTgt = null, audChk = 0, audBad = false, directT = 0, dirBusy = false, dirPend = null, dirMute = null; const t0 = Date.now();
  const dlog = x => { try { fs.appendFileSync(path.join(dir, "aud.log"), new Date().toISOString().slice(0, 19) + " [node] " + x + "\n"); } catch {} };
  let osdArmT = 0, icoProc = null, icoSeq = 0; const icoWait = new Map();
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
  const ico = () => {
    if (icoProc && icoProc.exitCode === null && !icoProc.killed) return icoProc;
    const p = icoProc = spawn("powershell.exe", psArgs(file("ico.ps1", ICOS)), { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] }); procs.push(p); p.stdin.on("error", () => {});
    lines(p, l => { const i = l.indexOf("|"); if (i < 0) return; const id = l.slice(0, i), w = icoWait.get(id); if (w) { icoWait.delete(id); clearTimeout(w.t); w.res(l.slice(i + 1)); } });
    p.on("exit", () => { if (icoProc === p) icoProc = null; for (const w of icoWait.values()) { clearTimeout(w.t); w.res(""); } icoWait.clear(); });
    return p;
  };
  // permintaan ikon berurutan; batas waktu 25 dtk (termasuk kompilasi pertama) lalu dianggap gagal supaya jalur cadangan jalan
  const icoReq = (mode, arg) => new Promise(res => {
    if (!WIN) return res(""); const id = String(++icoSeq), t = setTimeout(() => { icoWait.delete(id); res(""); }, 25000); icoWait.set(id, { res, t });
    try { ico().stdin.write(id + "|" + mode + "|" + String(arg).replace(/[\r\n]/g, " ") + "\n"); } catch { clearTimeout(t); icoWait.delete(id); res(""); }
  });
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
    focus(hwnd, cb) { // cb(true/false): false = jendela sudah tidak ada / gagal dibawa ke depan (pemanggil bisa membuka ulang aplikasinya)
      if (WIN && /^\d+$/.test(String(hwnd))) ps(`. '${libP}'; [AX]::Focus(${hwnd})`, (e, o) => cb && cb(/true/i.test(o))); else cb && cb(false);
    },
    iconShell(name) { return icoReq("s", name); },
    iconFile(file, idx) { return icoReq("i", String(file) + "," + (+idx || 0)); },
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
      const p = osdProc = spawn("powershell.exe", psArgs(file("osd.ps1", OSDHIDE(process.pid, q1(path.join(dir, "osd.log"))))), { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] }); procs.push(p); p.stdin.on("error", () => {});
    },
    osdArm() { // kecerahan/volume baru saja berubah: jendela baru di tengah-bawah layar selama 3 dtk berikut dianggap OSD Windows dan disembunyikan
      const t = Date.now(); if (!WIN || !osdProc || osdProc.exitCode !== null || t - osdArmT < 80) return; osdArmT = t; try { osdProc.stdin.write("arm\n"); } catch {}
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
