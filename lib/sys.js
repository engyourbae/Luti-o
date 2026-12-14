// Luti'o — lapisan sistem Windows lewat PowerShell: media (SMTC), audio, caps lock, kecerahan, baterai,
// mic/kamera aktif, jendela & proses, Bluetooth, layar penuh. Semua aman bila dijalankan di non-Windows (diam saja).
const { spawn, execFile, execFileSync } = require("child_process"), fs = require("fs"), path = require("path");
const WIN = process.platform === "win32";

const CS = `using System; using System.Text; using System.Runtime.InteropServices;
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
  // v1.6.0: daftar jendela nyata (seperti taskbar): satu baris per jendela "pid|hwnd|iconic|aumid|judul". Jendela alat, berpemilik, tersembunyi, atau di desktop virtual lain (cloaked) dibuang.
  public delegate bool EW(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EW cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr p, EW cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint c);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern int GetApplicationUserModelId(IntPtr h, ref uint n, StringBuilder s);
  public static long FgH(){ return GetForegroundWindow().ToInt64(); }
  public static bool Close(long h){ return PostMessage(new IntPtr(h), 0x10, IntPtr.Zero, IntPtr.Zero); }
  public static void Min(long h){ ShowWindow(new IntPtr(h), 6); }
  public static string Wins(){
    var sb = new StringBuilder();
    EnumWindows((h, l) => {
      if(!IsWindowVisible(h)) return true;
      int ex = GetWindowLong(h, -20);
      if((ex & 0x80) != 0 && (ex & 0x40000) == 0) return true;
      if(GetWindow(h, 4) != IntPtr.Zero && (ex & 0x40000) == 0) return true;
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4); if(cl != 0) return true;
      var t = new StringBuilder(256); GetWindowText(h, t, 256); if(t.Length == 0) return true;
      var c = new StringBuilder(64); GetClassName(h, c, 64); string cn = c.ToString();
      if(cn == "Progman" || cn == "WorkerW" || cn == "Shell_TrayWnd" || cn == "Shell_SecondaryTrayWnd" || cn == "Windows.UI.Core.CoreWindow" || cn == "XamlExplorerHostIslandWindow") return true;
      uint pid; GetWindowThreadProcessId(h, out pid); uint rp = pid; string aum = "";
      if(cn == "ApplicationFrameWindow"){ uint hp = pid; EnumChildWindows(h, (ch, x) => { uint cp; GetWindowThreadProcessId(ch, out cp); if(cp != hp){ rp = cp; return false; } return true; }, IntPtr.Zero); }
      IntPtr ph = OpenProcess(0x1000, false, rp);
      if(ph != IntPtr.Zero){ uint n = 256; var a = new StringBuilder(256); if(GetApplicationUserModelId(ph, ref n, a) == 0) aum = a.ToString(); CloseHandle(ph); }
      sb.Append(rp).Append('|').Append(h.ToInt64()).Append('|').Append(IsIconic(h) ? 1 : 0).Append('|').Append(aum).Append('|').Append(t.ToString().Replace('\\n', ' ').Replace('\\r', ' ')).Append('\\n');
      return true;
    }, IntPtr.Zero);
    return sb.ToString();
  }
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
$S=@{}; $pc=@{}; $i=0; $capN=${light ? 4 : 2}; $briN=${light ? 20 : 4}; $batN=${light ? 30 : 15}
while($true){
  $S.caps=(([AX]::GetKeyState(0x14) -band 1) -eq 1)
  try{$S.vol=[int][math]::Round([AX]::Vol(0)*100);$S.vmute=[AX]::Mute(0)}catch{}
  try{$S.micmute=[AX]::Mute(1)}catch{$S.micmute=$null}
  $q=0; [void][AX]::SHQueryUserNotificationState([ref]$q); $S.fs=$q
  if($i%$capN -eq 0){$S.mic=InUse 'microphone';$S.cam=InUse 'webcam'}
  if($i%$briN -eq 0){$b=(Get-CimInstance -Namespace root/wmi -ClassName WmiMonitorBrightness).CurrentBrightness; if($b -ne $null){$S.bri=[int]$b}}
  if($i%$batN -eq 0){$ps=[System.Windows.Forms.SystemInformation]::PowerStatus; if($ps.BatteryChargeStatus -ne 'NoSystemBattery' -and $ps.BatteryLifePercent -le 1){$S.bat=[int][math]::Round($ps.BatteryLifePercent*100);$S.ac=([int]$ps.PowerLineStatus -eq 1)}}
  if($i%10 -eq 0){try{$S.dark=((Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize').AppsUseLightTheme -eq 0)}catch{}}
  if($i%2 -eq 0){
    if($i%120 -eq 0){ $pc=@{} }
    $wl=@(); $wx=@(); $wm=@()
    foreach($ln in ([AX]::Wins() -split "\`n")){
      if(-not $ln){continue}
      $a=$ln.Split([char]'|',5); $wp=[int]$a[0]
      if(-not $pc.ContainsKey($wp)){ $nm='';$pp=''; try{ $q=Get-Process -Id $wp -ErrorAction Stop; $nm=$q.Name; try{$pp=$q.Path}catch{} }catch{}; $pc[$wp]=@($nm,$pp) }
      $nm=$pc[$wp][0]; if(-not $nm){continue}
      $wl+=($nm+'|'+$a[4]); $wx+=($nm+'|'+$wp+'|'+$a[1]+'|'+$pc[$wp][1]+'|'+$a[2]+'|'+$a[3]+'|'+$a[4])
      if($a[2] -eq '1'){ $wm+=$a[1] }
    }
    $S.win=@($wl); $S.winx=@($wx); $S.winm=@($wm)
  }
  if($i%5 -eq 0){ $S.procs=@(Get-Process | % {$_.Name.ToLower()} | sort -Unique) }
  try{$S.fgh=[AX]::FgH()}catch{}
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

// v1.6.0: kontrol rapat. Zoom: cari tombol Mute/Video lewat UI Automation (tanpa merebut fokus); bila tidak ketemu atau aplikasi lain: kirim pintasan ke jendela rapat lalu kembalikan fokus.
const MEETCTL = lib => `param([string]$app,[string]$act,[string]$hw)
$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
. '${lib}'
Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,System.Windows.Forms
$res=@{ok=$false;mic='';cam='';via='none'}
function Pick($root,$rx,$rxNo){
  $c=New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button)
  foreach($e in $root.FindAll([System.Windows.Automation.TreeScope]::Descendants,$c)){ $n=[string]$e.Current.Name; if($n -match $rx -and -not ($rxNo -and $n -match $rxNo)){ return $e } }
  return $null
}
try{
  $h=[int64]$hw
  if($h -le 0 -and $app -eq 'zoom'){ $p=Get-Process -Name zoom | ? {$_.MainWindowHandle -ne 0} | Select-Object -First 1; if($p){ $h=[int64]$p.MainWindowHandle } }
  if($h -gt 0 -and $app -eq 'zoom'){
    $root=[System.Windows.Automation.AutomationElement]::FromHandle([IntPtr]$h)
    $mic=Pick $root '(?i)(^|\\s)(un)?mute|bisu|senyap|bunyikan' '(?i)all|semua|everyone'
    $cam=Pick $root '(?i)video' '(?i)settings|pengaturan|more|lainnya|\\^'
    if($mic){ $res.mic=$(if([string]$mic.Current.Name -match '(?i)unmute|bunyikan|aktifkan|nyalakan|buka bisu'){'muted'}else{'live'}) }
    if($cam){ $res.cam=$(if([string]$cam.Current.Name -match '(?i)start|mulai|nyalakan|aktifkan'){'off'}else{'on'}) }
    if($mic -or $cam){ $res.ok=$true; $res.via='uia' }
    $el=$null; if($act -eq 'mic'){$el=$mic}elseif($act -eq 'cam'){$el=$cam}
    if($el){ try{ $el.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); $res.ok=$true; $res.via='uia'; if($act -eq 'mic'){$res.mic=$(if($res.mic -eq 'muted'){'live'}else{'muted'})}else{$res.cam=$(if($res.cam -eq 'off'){'on'}else{'off'})}; $act='' }catch{} }
  }
  if($act -eq 'mic' -or $act -eq 'cam'){
    if($h -gt 0){
      $prev=[AX]::FgH(); [void][AX]::Focus($h); Start-Sleep -Milliseconds 150
      $k=@{ zoom=@{mic='%a';cam='%v'}; teams=@{mic='^+m';cam='^+o'}; meet=@{mic='^d';cam='^e'} }[$app][$act]
      if($k){ [System.Windows.Forms.SendKeys]::SendWait($k); $res.ok=$true; $res.via='key' }
      Start-Sleep -Milliseconds 120; if($prev -gt 0 -and $prev -ne $h){ [void][AX]::Focus($prev) }
    }
  }
}catch{}
($res|ConvertTo-Json -Compress)`;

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

// v1.3.3: BUKTI osd.log tahap 2: tidak ada jendela explorer/ShellHost/ShellExperienceHost yang berubah saat pil tampil; satu-satunya jendela layar-penuh yang bisa memuatnya adalah
//   Windows.UI.Core.CoreWindow [TextInputHost] 'Windows Input Experience' 1920x1080 (cloaked=2 saat diam), yang selama ini DIABAIKAN (Keep). Jalur baru TIH: saat jendela itu di-uncloak dalam masa siaga,
//   geser ke luar layar SEGERA (tanpa Kill/hide), verifikasi lewat UI Automation (slider/Brightness/Volume), lalu pulihkan posisinya begitu di-cloak lagi / masa siaga habis / skrip berhenti.
// v1.3.2 tahap 3: log ringkas (rinci hanya bila berkas osd-debug.txt ada), Pre bisa dimatikan lewat pengaturan osdPre. Isi di bawah dari tahap 2:
// v1.3.2 tahap 2: penyembunyi OSD (kotak kecerahan/volume Windows). Dasar tahap 1 dipertahankan (pelacakan perubahan keadaan jendela, bukan tebakan kelas/posisi) dan ditambah:
//  (a) HOOK peristiwa jendela (SetWinEventHook: EVENT_OBJECT_SHOW + EVENT_OBJECT_UNCLOAKED) di thread C# sendiri dengan pompa pesan: jendela OSD yang dikenal disembunyikan dalam hitungan milidetik,
//      tanpa menunggu putaran pemindai (8-30 ms) maupun pemicu WMI/arm. Ini menutup celah balapan "pil sempat tampil sebelum pemicu sampai".
//  (b) PRA-SEMBUNYI: jendela yang pernah dikenali sebagai host OSD (HWND yang sama, atau jendela baru dengan tanda tangan kelas|proses|ukuran yang sama dan bentuk OSD) disembunyikan saat tampil
//      meski belum ada pemicu. Tanda tangan disimpan di osd-host.txt sehingga berlaku sejak penekanan tombol pertama pada peluncuran berikutnya. Konsekuensi: flyout lain yang memakai host yang sama
//      (mis. indikator Caps Lock) ikut tersembunyi selama OSD Luti'o aktif. Matikan lewat pengaturan osdPre (tahap 3).
//  (c) CADANGAN UI Automation: tepat sekali per pemicu baru (bukan per setiap "arm"), di thread C# terpisah, hanya bila belum ada jendela yang disembunyikan pada pemicu itu. Mencari elemen yang namanya
//      memuat Brightness/Kecerahan/Volume di dalam jendela tingkat-atas milik explorer/ShellHost/ShellExperienceHost yang baru muncul, di tengah layar, tanpa bilah judul, lalu menyembunyikannya (Kill) dan mencatat di osd.log.
//      Bila kompilasi UI Automation gagal, penyembunyi tetap jalan tanpa cadangan itu (dicatat di baris awal osd.log).
// Skrip berhenti sendiri bila Luti'o berhenti/crash; Explorer menampilkan OSD-nya lagi pada penekanan tombol berikutnya, jadi tidak ada yang perlu dipulihkan.
// Catatan teknis: String.raw dipakai agar tanda kutip C# tidak perlu di-escape; file .ps1 ditulis UTF-8 tanpa BOM sehingga SELURUH skrip dibuat ASCII (tahap 1 memuat tanda kutip pintar yang PowerShell 5.1 anggap pembatas string).
const OH_CS = String.raw`using System; using System.IO; using System.Text; using System.Threading; using System.Diagnostics; using System.Collections.Generic; using System.Runtime.InteropServices;
public static class OH {
  public delegate bool EP(IntPtr h, IntPtr l);
  public delegate void WEP(IntPtr hk, uint ev, IntPtr h, int io, int ic, uint th, uint ts);
  [StructLayout(LayoutKind.Sequential)] public struct R { public int l, t, r, b; }
  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam; public uint time; public int x; public int y; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EP cb, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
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
  [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint emin, uint emax, IntPtr mod, WEP cb, uint pid, uint tid, uint flags);
  [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [DllImport("user32.dll")] static extern bool TranslateMessage(ref MSG m);
  [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref MSG m);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  public static uint Me = 0;
  public static long ArmUntil = 0, ArmStart = 0, UiaDue = 0;
  public static int EpHidden = 0;
  public static bool Pre = true, Dbg = false, Pending = false;
  static List<string> Miss = new List<string>();
  public static string SigFile = "";
  static readonly object Lk = new object();
  static List<string> Q = new List<string>();
  static Stopwatch clk = Stopwatch.StartNew();
  class WS { public bool ok; public int cl, l, t, r, b; public long since; }
  static Dictionary<long, WS> prev = new Dictionary<long, WS>();
  static Dictionary<long, long> hosts = new Dictionary<long, long>();
  static Dictionary<string, bool> sigs = new Dictionary<string, bool>();
  static Dictionary<uint, string> pn = new Dictionary<uint, string>();
  static WEP hookCb;
  static bool first = true;
  static IntPtr tihH = IntPtr.Zero; static R tihR; static bool tihOut = false; static long tihT = 0;
  static long holdUntil = 0;
  public static void Init() { try { SetProcessDPIAware(); } catch (Exception) { } }
  public static void Trigger(int ms) { long t = clk.ElapsedMilliseconds; if (t > ArmUntil) { ArmStart = t; EpHidden = 0; UiaDue = t + 150; Pending = true; lock (Lk) { Miss.Clear(); } } ArmUntil = t + ms; }
  public static bool Armed() { long t = clk.ElapsedMilliseconds; return t <= ArmUntil || t <= holdUntil; }
  static void Log(string s) { lock (Lk) { if (Q.Count < 200) Q.Add(s); } }
  static void Note(string s) { lock (Lk) { if (Miss.Count < 8 && !Miss.Contains(s)) Miss.Add(s); } }
  public static string[] Drain() { lock (Lk) { string[] a = Q.ToArray(); Q.Clear(); return a; } }
  static string PName(uint pid) { string s; lock (Lk) { if (pn.TryGetValue(pid, out s)) return s; } try { s = Process.GetProcessById((int)pid).ProcessName; } catch (Exception) { s = "?"; } lock (Lk) { if (pn.Count > 400) pn.Clear(); pn[pid] = s; } return s; }
  static bool Bad(string c) { return c == "tooltips_class32" || c == "Shell_TrayWnd" || c == "Shell_SecondaryTrayWnd" || c == "Progman" || c == "WorkerW" || c == "SysShadow" || c == "#32768" || c == "NotifyIconOverflowWindow" || c == "TopLevelWindowForOverflowXamlIsland" || c == "CabinetWClass" || c == "ExploreWClass" || c.StartsWith("TaskList"); }
  static bool Keep(string p) { return p == "StartMenuExperienceHost" || p == "SearchHost" || p == "SearchApp" || p == "SearchUI" || p == "SystemSettings" || p == "TextInputHost" || p == "Lutio" || p == "lutio" || p == "electron"; }
  static bool Shell(string p) { return p == "explorer" || p == "ShellHost" || p == "ShellExperienceHost"; }
  static string Sig(string cn, string p, R r) { return cn + "|" + p + "|" + (r.r - r.l) + "x" + (r.b - r.t); }
  static string Desc(IntPtr h, string c, string p, R r, int st, int ex) { string tt = ""; int tl = GetWindowTextLength(h); if (tl > 0) { StringBuilder tb = new StringBuilder(tl + 2); GetWindowText(h, tb, tl + 2); tt = tb.ToString(); if (tt.Length > 40) tt = tt.Substring(0, 40); }
    return c + " [" + p + "]" + (tt != "" ? " '" + tt + "'" : "") + " " + (r.r - r.l) + "x" + (r.b - r.t) + " @" + r.l + "," + r.t + " st=0x" + st.ToString("X") + " ex=0x" + ex.ToString("X"); }
  static string Kids(IntPtr h) { string o = ""; int cnt = 0; EnumChildWindows(h, (ch, l) => { if (cnt++ >= 12) return false; StringBuilder kb = new StringBuilder(64); GetClassName(ch, kb, 64); R kr; GetWindowRect(ch, out kr); o += kb.ToString() + ":" + (kr.r - kr.l) + "x" + (kr.b - kr.t) + (IsWindowVisible(ch) ? "v" : "h") + ";"; return true; }, IntPtr.Zero); return o; }
  static void Kill(IntPtr h) { SetWindowPos(h, IntPtr.Zero, -32000, -32000, 0, 0, 0x15); ShowWindow(h, 0); SetWindowPos(h, IntPtr.Zero, 0, 0, 0, 0, 0x97); }
  // ---- jalur TextInputHost (jendela layar-penuh yang dicurigai memuat pil): geser keluar layar, verifikasi lewat UIA, pulihkan ----
  static bool IsTih(string cn, string p, R r, int sw0, int sh0) { return p == "TextInputHost" && cn == "Windows.UI.Core.CoreWindow" && r.l > -20000 && (r.r - r.l) >= sw0 * 9 / 10 && (r.b - r.t) >= sh0 * 9 / 10; }
  static void TihHide(IntPtr h, R r, long now, string how) {
    if (!HasUia) { Note("tih-uncloak-tanpa-uia 'Windows Input Experience'"); return; }
    lock (Lk) { if (tihOut) return; tihOut = true; tihH = h; tihR = r; tihT = now; }
    SetWindowPos(h, IntPtr.Zero, -32000, -32000, 0, 0, 0x15);
    Log("tih-digeser(" + how + ") TextInputHost CoreWindow " + (r.r - r.l) + "x" + (r.b - r.t) + " @" + r.l + "," + r.t);
    Thread th = new Thread(TihVerify); th.IsBackground = true; th.Start(); }
  static void TihVerify() {
    IntPtr h; lock (Lk) { h = tihH; } string hit = null;
    try { hit = TihFind(h, clk.ElapsedMilliseconds + 900); } catch (Exception e) { Log("GALAT tih-uia: " + e.Message); }
    if (hit == null) { Log("tih-bukan-OSD (tanpa slider/Brightness/Volume): posisi dipulihkan"); TihRestore(); return; }
    EpHidden++; Log("disembunyikan (tih-uia " + hit + ") TextInputHost CoreWindow"); }
  public static void TihRestore() {
    IntPtr h; R r; lock (Lk) { if (!tihOut) return; h = tihH; r = tihR; tihOut = false; }
    if (r.l > -20000) SetWindowPos(h, IntPtr.Zero, r.l, r.t, 0, 0, 0x15); }
  static void TihCheck(long now) {
    IntPtr h; long t; bool o; lock (Lk) { h = tihH; t = tihT; o = tihOut; } if (!o) return;
    int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4); bool act = now <= ArmUntil || now <= holdUntil;
    if (cl != 0 || !IsWindowVisible(h) || (!act && now - t > 1500) || now - t > 15000) TihRestore(); }
  // bentuk jendela yang boleh dianggap OSD: "" = boleh disembunyikan, selain itu = alasan penolakan
  static string Why(string cn, string p, R r, int st, int ex, int sw0, int sh0) {
    int w = r.r - r.l, hh = r.b - r.t; bool cap = (st & 0xC00000) == 0xC00000; bool shell = Shell(p);
    int cx = (r.l + r.r) / 2, cy = (r.t + r.b) / 2;
    bool centered = Math.Abs(cx - sw0 / 2) <= sw0 * 0.25; bool vband = cy <= sh0 * 0.35 || cy >= sh0 * 0.55;
    if (Bad(cn)) return "kelas-dikecualikan";
    if (cap) return "berbilah-judul";
    if (w < 40 || hh < 8) return "terlalu-kecil";
    if (!centered || !vband) return "bukan-tengah";
    if (shell && (w > sw0 * 0.70 || hh > sh0 * 0.50)) return "terlalu-besar";
    if (!shell && (w > sw0 * 0.50 || hh > sh0 * 0.25 || (ex & 0x08000088) == 0)) return "bukan-pil";
    return ""; }
  // catat jendela sebagai host OSD: HWND + tanda tangan (disimpan ke berkas bila baru)
  static void Learn(IntPtr h, string cn, string p, R r, long now, string how) {
    string sg = Sig(cn, p, r); bool isNew = false;
    lock (Lk) { hosts[h.ToInt64()] = now; if (!sigs.ContainsKey(sg) && sigs.Count < 20) { sigs[sg] = true; isNew = true; } }
    holdUntil = now + 2500; EpHidden++;
    if (isNew && SigFile != "") { try { File.AppendAllText(SigFile, sg + "\r\n"); } catch (Exception) { } }
  }
  public static void LoadSigs(string f) {
    SigFile = f;
    try { if (File.Exists(f)) { string[] a = File.ReadAllLines(f); lock (Lk) { foreach (string s in a) { string x = s.Trim(); if (x.Length > 0 && x.Length < 200 && sigs.Count < 20) sigs[x] = true; } } } } catch (Exception) { }
  }
  public static int SigCount() { lock (Lk) { return sigs.Count; } }
  // daftar jendela milik shell Windows (termasuk yang tersembunyi/cloaked) untuk diagnosis: dipanggil sekali saat skrip mulai
  public static void Inventory() {
    int cnt = 0;
    EnumWindows((h, l) => {
      if (cnt >= 70) return false;
      uint pid; GetWindowThreadProcessId(h, out pid); if (pid == Me) return true;
      string p = PName(pid); if (!Shell(p) && p != "TextInputHost") return true;
      R r; GetWindowRect(h, out r); int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4);
      StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64);
      cnt++; Log("inventaris " + Desc(h, sb.ToString(), p, r, GetWindowLong(h, -16), GetWindowLong(h, -20)) + " vis=" + IsWindowVisible(h) + " cloaked=" + cl);
      return true; }, IntPtr.Zero);
  }
  // ---- hook peristiwa jendela (thread sendiri dengan pompa pesan) ----
  public static void StartHook() { Thread t = new Thread(HookLoop); t.IsBackground = true; t.Start(); }
  static void HookLoop() {
    try {
      hookCb = OnEvt;
      IntPtr h1 = SetWinEventHook(0x8002, 0x8002, IntPtr.Zero, hookCb, 0, 0, 0);
      IntPtr h2 = SetWinEventHook(0x8018, 0x8018, IntPtr.Zero, hookCb, 0, 0, 0);
      Log("hook-jendela " + (h1 != IntPtr.Zero && h2 != IntPtr.Zero ? "aktif" : "sebagian/gagal show=" + h1 + " uncloak=" + h2));
      if (h1 == IntPtr.Zero && h2 == IntPtr.Zero) return;
      MSG m; while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { TranslateMessage(ref m); DispatchMessage(ref m); }
    } catch (Exception e) { Log("GALAT hook: " + e.Message); }
  }
  static void OnEvt(IntPtr hk, uint ev, IntPtr h, int io, int ic, uint th, uint ts) {
    try {
      if (io != 0 || ic != 0 || h == IntPtr.Zero) return;
      long now = clk.ElapsedMilliseconds; long k = h.ToInt64(); bool known; int ns;
      lock (Lk) { known = hosts.ContainsKey(k); ns = sigs.Count; }
      bool active = now <= ArmUntil || now <= holdUntil;
      if (!known && !active && !(Pre && ns > 0)) return;
      if (!IsWindowVisible(h)) return;
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4); if (cl != 0) return;
      int st = GetWindowLong(h, -16), ex = GetWindowLong(h, -20);
      if ((st & 0xC00000) == 0xC00000) return;
      R r; if (!GetWindowRect(h, out r)) return;
      uint pid; GetWindowThreadProcessId(h, out pid); if (pid == Me) return;
      string p = PName(pid);
      StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string cn = sb.ToString();
      if (p == "TextInputHost") { if (active && IsTih(cn, p, r, GetSystemMetrics(0), GetSystemMetrics(1))) TihHide(h, r, now, "hook"); return; }
      if (Keep(p)) return;
      string why = Why(cn, p, r, st, ex, GetSystemMetrics(0), GetSystemMetrics(1));
      if (known && why != "kelas-dikecualikan") why = "";
      if (why != "") return;
      bool sigOk; lock (Lk) { sigOk = sigs.ContainsKey(Sig(cn, p, r)); }
      if (!(active || (Pre && (known || sigOk)))) return;
      string d = Desc(h, cn, p, r, st, ex);
      Kill(h); Learn(h, cn, p, r, now, "hook");
      Log("disembunyikan " + (known ? "(hook) " : "(hook-baru) ") + d);
    } catch (Exception) { }
  }
  public static int Scan() {
    long now = clk.ElapsedMilliseconds; int n = 0; int sw0 = GetSystemMetrics(0), sh0 = GetSystemMetrics(1);
    bool boot = first; first = false;
    bool active = now <= ArmUntil || now <= holdUntil;
    bool pre = Pre && !active; TihCheck(now);
    Dictionary<long, WS> cur = new Dictionary<long, WS>(); Dictionary<long, WS> old = prev;
    EnumWindows((h, l) => {
      long k = h.ToInt64();
      bool vis = IsWindowVisible(h);
      R r; if (!GetWindowRect(h, out r)) return true;
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4);
      WS o; bool had = old.TryGetValue(k, out o);
      WS c = new WS(); c.ok = vis && cl == 0; c.cl = cl; c.l = r.l; c.t = r.t; c.r = r.r; c.b = r.b;
      if (boot) c.since = now - 60000;
      else if (had && o.ok == c.ok && o.l == c.l && o.t == c.t && o.r == c.r && o.b == c.b) c.since = o.since;
      else c.since = now;
      cur[k] = c;
      if (!c.ok) return true;
      if (active && c.since >= ArmStart - 1500) { uint tp; GetWindowThreadProcessId(h, out tp); if (tp != Me && PName(tp) == "TextInputHost") { StringBuilder tb = new StringBuilder(64); GetClassName(h, tb, 64); if (IsTih(tb.ToString(), "TextInputHost", r, sw0, sh0)) TihHide(h, r, now, "pindai"); return true; } }
      if (!active && !(pre && (hosts.Count > 0 || sigs.Count > 0))) return true;
      bool isHost; lock (Lk) { isHost = hosts.ContainsKey(k); }
      bool recent = c.since >= ArmStart - 1500;
      bool fresh = c.since >= now - 1000;
      if (!isHost && !(active ? recent : fresh)) return true;
      uint pid; GetWindowThreadProcessId(h, out pid);
      if (pid == Me) return true;
      string p = PName(pid); if (Keep(p)) return true;
      StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string cn = sb.ToString();
      int st = GetWindowLong(h, -16), ex = GetWindowLong(h, -20);
      bool cap = (st & 0xC00000) == 0xC00000; bool shell = Shell(p);
      string why = Why(cn, p, r, st, ex, sw0, sh0);
      if (isHost && why != "kelas-dikecualikan" && why != "berbilah-judul") why = "";
      if (why == "" && !active && !isHost) { bool sigOk; lock (Lk) { sigOk = sigs.ContainsKey(Sig(cn, p, r)); } if (!sigOk) return true; }
      if (why == "") {
        string d = Desc(h, cn, p, r, st, ex); Kill(h); Learn(h, cn, p, r, now, "scan"); n++;
        Log("disembunyikan " + (isHost ? "(host-ulang) " : (active ? "(perubahan) " : "(tanda-tangan) ")) + d);
      } else if (active && (shell || !cap)) {
        if (Dbg) Log("abaikan[" + why + "] " + Desc(h, cn, p, r, st, ex) + (shell ? " anak=" + Kids(h) : "")); else if (why != "kelas-dikecualikan" && why != "terlalu-kecil") Note(why + " " + Desc(h, cn, p, r, st, ex));
      }
      return true; }, IntPtr.Zero);
    if (UiaDue != 0 && now >= UiaDue) { UiaDue = 0; if (EpHidden == 0) Uia(); }
    if (Pending && !active && now > ArmUntil) { Pending = false; if (EpHidden == 0) { string ms; lock (Lk) { ms = string.Join(" | ", Miss.ToArray()); } Log("tanpa-hasil: pemicu selesai tanpa jendela yang disembunyikan; kandidat ditolak: " + (ms == "" ? "(tidak ada)" : ms)); } }
    prev = cur; return n; }
  //UIA_HERE
}`;
// bagian UI Automation disisipkan ke kelas OH di tempat //UIA_HERE (nama tipe UIA ditulis lengkap karena tanpa "using" agar versi cadangan tanpa UIA tetap bisa dikompilasi)
const OH_UIA = String.raw`  public static bool HasUia = true;
  static volatile bool uiaBusy = false; static long uiaLast = -100000;
  // sekali per pemicu baru (dipanggil dari Scan bila belum ada yang disembunyikan), di thread sendiri; paling cepat tiap 2 dtk
  public static void Uia() {
    long t = clk.ElapsedMilliseconds; if (uiaBusy || t - uiaLast < 2000) return;
    uiaBusy = true; uiaLast = t; Thread th = new Thread(UiaWork); th.IsBackground = true; th.Start(); }
  static bool KW(string s) { if (s == null || s.Length == 0) return false; return s.IndexOf("brightness", StringComparison.OrdinalIgnoreCase) >= 0 || s.IndexOf("kecerahan", StringComparison.OrdinalIgnoreCase) >= 0 || s.IndexOf("volume", StringComparison.OrdinalIgnoreCase) >= 0; }
  // jendela tingkat-atas milik explorer/ShellHost/ShellExperienceHost yang terlihat, tanpa bilah judul, berbentuk OSD (di tengah), dan baru muncul/berubah (atau host dikenal)
  static List<IntPtr> UiaCands() {
    List<IntPtr> res = new List<IntPtr>(); int sw0 = GetSystemMetrics(0), sh0 = GetSystemMetrics(1); Dictionary<long, WS> old = prev;
    EnumWindows((h, l) => {
      if (res.Count >= 8) return false;
      if (!IsWindowVisible(h)) return true;
      int cl = 0; DwmGetWindowAttribute(h, 14, out cl, 4); if (cl != 0) return true;
      uint pid; GetWindowThreadProcessId(h, out pid); if (pid == Me) return true;
      string p = PName(pid); if (!Shell(p)) return true;
      R r; if (!GetWindowRect(h, out r)) return true;
      StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string cn = sb.ToString();
      int st = GetWindowLong(h, -16), ex = GetWindowLong(h, -20);
      long k = h.ToInt64(); bool isHost; lock (Lk) { isHost = hosts.ContainsKey(k); }
      WS o; bool rec = old.TryGetValue(k, out o) && o.since >= ArmStart - 1500;
      string why = Why(cn, p, r, st, ex, sw0, sh0);
      if (why == "" && !isHost && !rec) why = "tidak-baru";
      if (why != "") { if (why != "kelas-dikecualikan" && why != "berbilah-judul") { if (Dbg) Log("uia-lewati[" + why + "] " + Desc(h, cn, p, r, st, ex)); else if (why != "terlalu-kecil") Note("uia:" + why + " " + Desc(h, cn, p, r, st, ex)); } return true; }
      res.Add(h); return true; }, IntPtr.Zero);
    return res; }
  // telusuri pohon UI Automation jendela (lebar-dulu, dibatasi kedalaman 8 / 150 simpul / tenggat) mencari elemen bernama/AutomationId Brightness|Kecerahan|Volume
  static string UiaFind(IntPtr h, long deadline, bool slider) {
    var root = System.Windows.Automation.AutomationElement.FromHandle(h); if (root == null) return null;
    var walker = System.Windows.Automation.TreeWalker.RawViewWalker;
    Queue<System.Windows.Automation.AutomationElement> q = new Queue<System.Windows.Automation.AutomationElement>(); Queue<int> dq = new Queue<int>();
    q.Enqueue(root); dq.Enqueue(0); int nodes = 0;
    while (q.Count > 0 && nodes < (slider ? 400 : 150) && clk.ElapsedMilliseconds < deadline) {
      var e = q.Dequeue(); int d = dq.Dequeue(); nodes++;
      try {
        string nm = e.Current.Name; string id = e.Current.AutomationId;
        if (KW(nm) || KW(id) || (slider && e.Current.ControlType == System.Windows.Automation.ControlType.Slider)) return e.Current.ControlType.ProgrammaticName + ":" + (nm == null ? "" : nm) + "/" + (id == null ? "" : id);
      } catch (Exception) { }
      if (d >= (slider ? 14 : 8)) continue;
      try { var ch = walker.GetFirstChild(e); int cnt = 0; while (ch != null && cnt++ < 30) { q.Enqueue(ch); dq.Enqueue(d + 1); ch = walker.GetNextSibling(ch); } } catch (Exception) { }
    }
    return null; }
  static string TihFind(IntPtr h, long deadline) { return UiaFind(h, deadline, true); }
  static void UiaWork() {
    try {
      long dl = clk.ElapsedMilliseconds + 1500; Dictionary<long, bool> done = new Dictionary<long, bool>(); int walked = 0;
      while (clk.ElapsedMilliseconds < dl && EpHidden == 0) {
        List<IntPtr> c = UiaCands();
        foreach (IntPtr h in c) {
          long k = h.ToInt64(); if (done.ContainsKey(k)) continue; done[k] = true; walked++;
          string hit = null; try { hit = UiaFind(h, dl + 600, false); } catch (Exception e) { Log("GALAT uia-cari: " + e.Message); }
          R r; if (!GetWindowRect(h, out r)) continue;
          uint pid; GetWindowThreadProcessId(h, out pid); string p = PName(pid);
          StringBuilder sb = new StringBuilder(64); GetClassName(h, sb, 64); string cn = sb.ToString();
          int st = GetWindowLong(h, -16), ex = GetWindowLong(h, -20); string d = Desc(h, cn, p, r, st, ex);
          if (hit == null) { if (Dbg) Log("uia-tanpa-kecocokan " + d); else Note("uia-tanpa-kecocokan " + d); continue; }
          if (!IsWindowVisible(h)) continue;
          Kill(h); Learn(h, cn, p, r, clk.ElapsedMilliseconds, "uia");
          Log("disembunyikan (uia " + hit + ") " + d);
        }
        Thread.Sleep(60);
      }
      if (walked == 0 && EpHidden == 0 && Dbg) Log("uia: tidak ada kandidat dalam 1.5 dtk");
    } catch (Exception e) { Log("GALAT uia: " + e.Message); }
    finally { uiaBusy = false; }
  }`;
const OH_STUB = String.raw`  public static bool HasUia = false;
  static string TihFind(IntPtr h, long dl) { return null; }
  public static void Uia() { }`;
const OSDHIDE = (ppid, log, sigf, dbgf, pre) => String.raw`$ErrorActionPreference='SilentlyContinue'
${LOWPRI}
$cs=@'
${OH_CS}
'@
$uia=@'
${OH_UIA}
'@
$stub=@'
${OH_STUB}
'@
$ue=''; $ok=$false
function Lg($x){ try{ Add-Content -Path '${log}' -Value ((Get-Date -Format s)+' '+$x) }catch{} }
try{
  Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes,WindowsBase -ErrorAction Stop
  $refs=@([Windows.Automation.AutomationElement].Assembly.Location,[Windows.Automation.ControlType].Assembly.Location,[System.Windows.Rect].Assembly.Location)
  Add-Type -TypeDefinition $cs.Replace('//UIA_HERE',$uia) -ReferencedAssemblies $refs -ErrorAction Stop
  $ok=$true
}catch{ $ue=' uia-gagal='+($_.Exception.Message -replace '\s+',' ') }
if(-not $ok){
  try{ Add-Type -TypeDefinition $cs.Replace('//UIA_HERE',$stub) -ErrorAction Stop }catch{ Lg ('GAGAL kompilasi OH: '+($_.Exception.Message -replace '\s+',' ')+$ue); exit }
}
${SIDEF}
$qt=$false; $lt=0; $fast=0; $pt=0; $seen=@{}; $nl=0; $ne=0; $wm=$false; $inv=$false
[OH]::Me=${ppid}; [OH]::Init(); [OH]::Pre=${pre ? "$true" : "$false"}; [OH]::Dbg=(Test-Path '${dbgf}'); [OH]::LoadSigs('${sigf}')
try{ Register-WmiEvent -Namespace 'root/wmi' -Class 'WmiMonitorBrightnessEvent' -SourceIdentifier 'lutioBri' -ErrorAction Stop | Out-Null; $wm=$true }catch{}
try{ [OH]::StartHook() }catch{ Lg ('GALAT StartHook: '+$_.Exception.Message) }
Lg ('OSD v1.3.3 mulai mode='+$(if([OH]::Dbg){'debug'}else{'ringkas'})+' ps='+$PSVersionTable.PSVersion+' OH='+[bool]('OH' -as [type])+' SI='+[bool]('SI' -as [type])+' wmi='+$wm+' uia='+[OH]::HasUia+' pre='+[OH]::Pre+' tanda-tangan='+[OH]::SigCount()+$ue)
while($true){
  if([OH]::Armed() -or [Environment]::TickCount -lt $fast){ Start-Sleep -Milliseconds 8 } else { Start-Sleep -Milliseconds 30 }
  while(($l=[SI]::Next()) -ne $null){ if($l.Trim() -eq 'quit'){ $qt=$true } elseif($l.Trim() -eq 'arm'){ [OH]::Trigger(3000); if([OH]::Dbg){ Lg 'pemicu arm dari Luti''o diterima' } } }
  if($wm -and (Get-Event -SourceIdentifier 'lutioBri')){ Get-Event -SourceIdentifier 'lutioBri' | Remove-Event; [OH]::Trigger(3000); if([OH]::Dbg){ Lg 'pemicu WMI brightness diterima' } }
  if($qt){ break }
  if(([Environment]::TickCount - $pt) -gt 1000){ $pt=[Environment]::TickCount; if([SI]::Eof -or -not (Get-Process -Id ${ppid})){ break } }
  $c=0
  try{ if(-not $inv){ $inv=$true; [OH]::Scan() | Out-Null; if([OH]::Dbg){ [OH]::Inventory() } } else { $c=[OH]::Scan() } }catch{ if($ne -lt 5){ $ne++; Lg ('GALAT Scan: '+$_.Exception.Message) } }
  foreach($sk in @([OH]::Drain())){
    if($sk -match '^disembunyikan \((host-ulang|hook|tanda-tangan)\)'){ if(([Environment]::TickCount - $lt) -gt 1500 -and $nl -lt 400){ $lt=[Environment]::TickCount; $nl++; Lg ('OSD '+$sk) } }
    elseif($sk.StartsWith('disembunyikan')){ if($nl -lt 400){ $nl++; Lg ('OSD '+$sk) } }
    elseif(-not $seen.ContainsKey($sk) -and $nl -lt 400){ $seen[$sk]=1; $nl++; Lg ('OSD '+$sk) } }
  if($c -gt 0){ $fast=[Environment]::TickCount+2500 }
}
[OH]::TihRestore()`;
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
  // v1.6.2: satu proses PowerShell "pekerja" hidup terus untuk fokus/minimize/tutup/tombol. Sebelumnya tiap klik di dock memulai powershell.exe baru (300-800 ms); kini perintah dikirim lewat stdin dan langsung dikerjakan (< 30 ms).
  let wkProc = null, wkSeq = 0, wkReady = false; const wkWait = new Map();
  const WK = () => `$ErrorActionPreference='SilentlyContinue'; [Console]::OutputEncoding=[Text.Encoding]::UTF8
. '${libP}'
[Console]::Out.WriteLine('READY'); [Console]::Out.Flush()
while(($l=[Console]::In.ReadLine()) -ne $null){
  $a=$l.Trim().Split(' ')
  if($a[0] -eq 'F'){ $r=$false; try{$r=[AX]::Focus([long]$a[2])}catch{}; [Console]::Out.WriteLine('R '+$a[1]+' '+$r); [Console]::Out.Flush() }
  elseif($a[0] -eq 'M'){ try{[AX]::Min([long]$a[1])}catch{} }
  elseif($a[0] -eq 'C'){ try{[AX]::Close([long]$a[1])}catch{} }
  elseif($a[0] -eq 'K'){ foreach($p in $a[1..($a.Length-1)]){ $q=$p.Split(':'); try{[AX]::keybd_event([byte][int]$q[0],0,[uint32][int]$q[1],0)}catch{} } }
}`;
  const wkEnsure = () => {
    if (!WIN) return null; if (wkProc && wkProc.exitCode === null && !wkProc.killed) return wkProc;
    try { if (!fs.existsSync(lib)) return null; wkProc = spawn("powershell.exe", psArgs(file("wk.ps1", WK())), { windowsHide: true, stdio: ["pipe", "pipe", "ignore"] }); procs.push(wkProc); wkReady = false;
      lines(wkProc, l => { if (l === "READY") { wkReady = true; return; } const m = /^R (\d+) (\w+)/.exec(l); if (m) { const cb = wkWait.get(+m[1]); if (cb) { wkWait.delete(+m[1]); clearTimeout(cb.t); cb.f(/true/i.test(m[2])); } } });
      wkProc.stdin.on("error", () => {}); wkProc.on("exit", () => { wkProc = null; wkReady = false; for (const [, c] of wkWait) { clearTimeout(c.t); c.f(false); } wkWait.clear(); }); } catch { wkProc = null; }
    return wkProc;
  };
  const wkSend = line => { const p = wkEnsure(); if (!p) return false; try { return p.stdin.write(line + "\n"), true; } catch { return false; } };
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
      fs.writeFileSync(lib, "Add-Type -TypeDefinition @'\n" + CS + "\n'@\n"); setTimeout(wkEnsure, 2500);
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
      if (!WIN || !/^\d+$/.test(String(hwnd))) return cb && cb(false);
      const id = ++wkSeq; if (cb) { const t = setTimeout(() => { if (wkWait.delete(id)) cb(false); }, 4000); wkWait.set(id, { f: cb, t }); }
      if (!wkSend(`F ${id} ${hwnd}`)) { const w = wkWait.get(id); if (w) { clearTimeout(w.t); wkWait.delete(id); } ps(`. '${libP}'; [AX]::Focus(${hwnd})`, (e, o) => cb && cb(/true/i.test(o))); }
    },
    closeWin(h) { if (WIN && /^\d+$/.test(String(h))) { if (!wkSend(`C ${h}`)) ps(`. '${libP}'; [AX]::Close(${h})`); } },
    minWin(h) { if (WIN && /^\d+$/.test(String(h))) { if (!wkSend(`M ${h}`)) ps(`. '${libP}'; [AX]::Min(${h})`); } },
    keys(seq) { // seq: daftar [kode, "d"|"u"]; mis. Win+S = [[0x5B,"d"],[0x53,"d"],[0x53,"u"],[0x5B,"u"]]
      if (!WIN || !Array.isArray(seq)) return; const ok = seq.filter(x => Array.isArray(x) && Number.isInteger(x[0]) && x[0] > 0 && x[0] < 256).slice(0, 12); if (!ok.length) return;
      if (wkReady && wkSend("K " + ok.map(([k, m]) => k + ":" + (m === "u" ? 2 : 0)).join(" "))) return;
      const c = ok.map(([k, m]) => `[AX]::keybd_event(${k},0,${m === "u" ? 2 : 0},0)`).join("; "); ps(`. '${libP}'; ${c}`);
    },
    // v1.6.0: kontrol rapat (Zoom lewat UI Automation, Teams/Meet lewat pintasan). cb({ok, mic:"live|muted|", cam:"on|off|", via})
    meet(app, act, hwnd, cb) {
      if (!WIN) return cb && cb({ ok: false });
      const a = ["zoom", "teams", "meet"].includes(app) ? app : "zoom", c = ["state", "mic", "cam"].includes(act) ? act : "state", h = /^\d+$/.test(String(hwnd)) ? String(hwnd) : "0";
      execFile("powershell.exe", [...psArgs(file("meet.ps1", MEETCTL(q1(libP)))), "-app", a, "-act", c, "-hw", h], { windowsHide: true, timeout: 15000 }, (e, o) => { let r = { ok: false }; try { r = JSON.parse(String(o || "").trim().split(/\r?\n/).pop()); } catch {} cb && cb(r); });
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
    hideOsd(on, pre) { // sembunyikan OSD volume/kecerahan Windows selama proses ini hidup (berhenti sendiri bila Luti'o mati)
      if (!WIN) return; if (osdProc) { const o = osdProc; osdProc = null; try { o.stdin.write("quit\n"); } catch {} setTimeout(() => { try { o.kill(); } catch {} }, 1500); } if (!on) return;
      const p = osdProc = spawn("powershell.exe", psArgs(file("osd.ps1", OSDHIDE(process.pid, q1(path.join(dir, "osd.log")), q1(path.join(dir, "osd-host.txt")), q1(path.join(dir, "osd-debug.txt")), pre !== false))), { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] }); procs.push(p); p.stdin.on("error", () => {});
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
