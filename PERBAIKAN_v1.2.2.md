# Luti'O v1.2.2 — OSD Windows, ikon & klik dock, pin taskbar

## File yang berubah
`lib/sys.js`, `main.js`, `package.json`, `RELEASE_NOTES.md`, `PERBAIKAN_v1.2.2.md`

## 1. Pil kecerahan/volume Windows masih muncul
Log lama hanya mencatat `OSD dilewati: NativeHWNDHost ukuran 628x461` dan tidak pernah `OSD disembunyikan`, jadi pil yang tampak tidak pernah cocok dengan filter ukuran/kelas/judul (v1.1.9, v1.1.10, v1.2.1 semuanya menebak bentuk jendelanya). v1.2.2 menambah jalur yang tidak bergantung pada tebakan itu:
- Pemicu: peristiwa WMI kecerahan di dalam skrip OSD, plus perintah `arm` dari Luti'o setiap kali kecerahan/volume berubah (proses audio, tombol volume, slider).
- Selama 3 dtk setelah pemicu, jendela baru tanpa bilah judul (`WS_CAPTION` tidak ada) di area tengah-bawah layar disembunyikan (digeser ke -32000 lalu `SW_HIDE`).
- Pengecualian: proses Luti'o, `StartMenuExperienceHost`, `SearchHost`, `SearchApp`, `SystemSettings`, `TextInputHost`, kelas taskbar/menu/File Explorer.
- Host OSD `explorer` (kelas `NativeHWNDHost` / `XamlExplorerHostIslandWindow`) di tengah-bawah tetap disembunyikan tanpa pemicu, kini sampai 70% lebar/tinggi layar.

Cara cek: buka `%APPDATA%\lutio\osd.log`. Baris pertama harus `OSD v1.2.2 mulai ...`. Tekan tombol kecerahan, lalu harus muncul `OSD disembunyikan (host|pemicu) ...`. Bila pil masih tampil, kirim isi `osd.log` (baris `kandidat ...` menunjukkan kelas, proses, gaya, dan ukuran jendela sebenarnya). Bila baris pertama bukan `v1.2.2`, yang berjalan masih versi lama (mis. installer lama): jalankan lewat `npm start` atau buat installer baru dengan `npm run dist`.

## 2. Dock: tidak bisa dibuka / hanya huruf
- Penyebab: aplikasi Win32 hasil pencarian punya AppID `{GUID}\...\app.exe`; kode lama hanya membuka AppID yang mengandung `!` dan hanya mengambil ikon dari jalur file nyata, sehingga tidak bisa dibuka dan ikon jatuh ke huruf.
- `apps:pin` kini menerjemahkan GUID folder-pengetahuan (Program Files, Program Files (x86), System32, LocalAppData, dst.) ke jalur nyata; bila gagal disimpan sebagai AppID dan dibuka lewat `shell:AppsFolder\<AppID>`.
- Klik: `AX.Focus` memakai `AttachThreadInput` dan mengembalikan hasil; bila gagal/jendela hilang, aplikasi dibuka lewat pintasannya.

## 3. Dock: ikon sama dengan taskbar
Proses PowerShell panjang `ico.ps1` (dikompilasi sekali) melayani dua permintaan: `s` = ikon shell dari `shell:AppsFolder\<AUMID>`, jalur file, atau `.lnk` (ukuran 96 px, alfa dipertahankan), `i` = ikon ke-N dari exe/dll/ico (ikon khusus pintasan). Bila proses ini gagal, jalur lama (thumbnail Electron, manifest UWP) tetap dipakai.

## 4. Dock: semua pin taskbar
- Kunci dock unik per pin taskbar (`p:chrome`, `p:chrome-<nama pintasan>`), sehingga beberapa profil Chrome tidak lagi menjadi satu ikon.
- Pin Store/UWP dibaca dari registri `HKCU\...\Explorer\Taskband` (async, tiap 60 dtk), divalidasi terhadap daftar aplikasi Menu Mulai, lalu digabung dengan pin dari folder pintasan. Urutan mengikuti urutan taskbar bila nama pin ditemukan di blob registri.

## Teruji / belum
Teruji: `node --check` untuk `main.js` dan `lib/sys.js`, keseimbangan kurung blok C#, simulasi Node untuk kunci dock dan pencarian AUMID. Belum teruji: kompilasi C# (OH, IX, AX) dan perilaku nyata di Windows. Jika ada kegagalan, `osd.log` dan `aud.log` di `%APPDATA%\lutio` adalah titik awal diagnosis.
