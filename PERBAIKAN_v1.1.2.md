# Luti'O v1.1.2 — Bagian 1 dari 3: perbaikan Glitter (kedip/berkedip)

Akar penyebab & perbaikan:
1. Kapsul ditulis ulang total ±2x per detik (tiap data sistem/media masuk memaksa innerHTML ikon + teks dibuat ulang) -> ikon & teks berkedip.
   Sekarang: ikon tidak disentuh bila hanya teks berubah (jam/timer), DOM ditulis hanya bila isinya berubah (`setHtml`).
2. Saat pindah isi kapsul/mode, isi lama hilang mendadak -> sekarang fade opacity 0,24 dtk (tanpa blur/geser).
3. Halaman pulau & tab saling tumpang saat berpindah (dua isi terlihat bersamaan) dan memakai scale/translate/will-change yang membuat teks buram-berkilau.
   Sekarang: halaman keluar langsung disembunyikan, halaman masuk hanya memudar.
4. Tombol putar/jeda, ikon mute, dan baris baterai di tab Kontrol ditulis ulang tiap detik -> kini hanya saat berubah.
5. Jendela pengaturan menyiarkan perubahan yang sama berulang -> renderer mengabaikan bila tidak ada yang berubah.
6. Dock: daftar ikon dipasang ulang tiap pembaruan (animasi ikon restart) -> kini hanya bila susunan berubah.

File berubah: renderer/renderer.js, renderer/style.css, renderer/dock.js, package.json (versi 1.1.2).

---

# Bagian 2 dari 3: volume berfungsi penuh + tombol fisik volume lewat OSD pulau

Akar penyebab: `[Console]::In.ReadLineAsync()` di PowerShell bersifat sinkron (memblokir), jadi di skrip AUD (audio) dan WA (ruang kerja dock)
setiap perintah terlambat satu langkah dan loop pemantau tidak pernah berjalan -> slider volume tidak berpengaruh, tombol fisik tidak terdeteksi, dock tidak menyisihkan ruang.

Perbaikan:
1. `lib/sys.js`: kelas C# `SI` (thread latar membaca stdin ke antrean) disisipkan ke AUD dan WA; loop kini non-blok (`[SI]::Next()`, `[SI]::Eof` -> keluar saat induk mati).
   - AUD: perintah `v`/`m` dijalankan seketika, lalu volume/mute dibaca ulang dan langsung dikirim (`{"vol","vmute"}`). Pemantauan: volume/mute ±120 ms, baterai ±150 ms, kecerahan ±1 dtk. Emisi `ac/bat/bri` dipertahankan.
   - WA: perintah `set`/`off` diproses berurutan tanpa menunggu; penjaga ruang kerja tiap ±1,5 dtk (cadangan AppBar setelah 3x gagal tetap ada).
2. `main.js`: `globalShortcut` untuk `VolumeUp`/`VolumeDown`/`VolumeMute` (langkah 2%, mute otomatis lepas bila naik) didaftarkan di `syncOsd()` hanya bila `hideWinOsd` dan `osdOn` aktif, dilepas bila salah satunya mati. Bila pendaftaran gagal, dicatat ke konsol dan cadangan OSDHIDE tetap jalan.
   - Penjaga nilai basi 400 ms: setelah volume diubah dari Luti'o, nilai lama dari proses audio/poll dibuang agar `lastSys` tidak mundur.
3. `renderer/renderer.js`: sys dari tombol fisik membawa tanda `key`; renderer tidak menahannya dengan `volHold`, jadi OSD pulau langsung muncul.
4. `OSDHIDE`: batas ukuran jendela dilonggarkan (800x300) dan `osd.log` kini juga mencatat alasan jendela host OSD yang dilewati (berjudul/cloaked/ukuran) untuk diagnosis.

Teruji: `node --check` semua file; logika tombol volume (clamp 0-100, mute toggle, naik saat mute, daftar/lepas pintasan, buang nilai basi) dengan stub; skrip PowerShell hasil template diperiksa visual.
Belum teruji (tidak ada Windows di sini): jalannya skrip AUD/WA di PowerShell asli, apakah `globalShortcut` menangkap tombol Fn+volume di ASUS Vivobook, dan apakah OSD Windows benar-benar tertahan.
Bila OSD Windows masih muncul: periksa `%APPDATA%\Luti'o\osd.log` dan `aud.log` lalu kirim isinya.

---

# Bagian 3 dari 3: dock menggantikan taskbar (tidak tumpang tindih) + opsi "Tampilkan lirik"

## 3A. Dock sebagai pengganti taskbar yang punya batas
Alur: `set <px> <hwndDock> <abs>` -> skrip WA mengubah ruang kerja (SPI_SETWORKAREA, tinggi dikurangi `reservePx` x skala DPI) lalu `Refit` memaksa jendela yang sudah maksimal menyesuaikan tinggi; `off` memulihkan.
Mode `abs` (taskbar disembunyikan): batas bawah = tinggi layar FISIK - px; bila tidak, tepi bawah ruang kerja asli - px.

Celah yang ditutup:
1. `lib/sys.js` (WA): `set` yang identik dengan keadaan berlaku dilewati (tanpa siaran ulang -> tanpa kedip); penjaga memakai `Refit` dari batas bawah SAAT INI (jendela mengikuti nilai Explorer, bukan nilai lama); bila resolusi/skala berubah, `orig` diambil ulang otomatis; AppBar cadangan kini juga `Refit` + mengatur `setB` sehingga `off` memulihkan benar; `Undo` melakukan `Refit` ke batas bawah aktual; `Refit` hanya menyentuh jendela di monitor utama (sebelumnya jendela maksimal di monitor lain yang tepinya kebetulan sama ikut berubah).
2. `main.js`: semua `setTimeout` terpisah (900/1200/1500/2200/2600 ms) diganti SATU jalur: `syncReserve(ms)` -> `applyReserve()` dengan satu timer, plus `holdUntil` yang menahan pemasangan sampai Explorer selesai menyembunyikan/menampilkan taskbar. Perintah dikirim hanya bila berubah (`resSig`: px, handle, abs), jadi `off` lalu `set` selalu berurutan dan tidak ada siaran berulang.
   - `setTaskbar(hide)`: `off` -> ubah taskbar -> tahan 2,2 dtk -> `set` (dipakai handler `hideTaskbar`, reset pengaturan; saat start 3,6 dtk).
   - `display-metrics-changed`/`display-added`/`display-removed`: perubahan ruang kerja saja cukup `placeDock()`; hanya bila resolusi/skala/jumlah layar berubah dilakukan `off` lalu `set` (menggantikan penanda waktu `resBusy` yang bisa meleset).
   - `baseWork` (ruang kerja asli) dipertahankan sampai ruang kerja pulih setelah `off`, jadi dock tidak melompat naik sesaat.
   - Keluar: `reserve(0)` dulu, lalu taskbar ditampilkan (sinkron). Crash: WA membaca EOF stdin -> `Undo`; skrip taskbar memantau PID induk -> taskbar tampil lagi.
3. `placeDock()`: taskbar disembunyikan -> dasar jendela dock = tepi bawah layar dan bilah dock rata dengan tepi itu (`--db: 0`); taskbar tampil -> 6 px di atas tepi bawah ruang kerja asli. `reservePx` dibatasi minimal 72 DIP (bilah 60 + celah 12) supaya isi diam dock tidak menutupi aplikasi; default 84 tetap. Ikon yang membesar tetap boleh naik di atas batas.
4. `renderer/dock.js`: zona sambutan di atas dock sebelumnya tetap 40 px (menangkap klik di konten aplikasi, mis. bar pemutar Spotify). Kini dibatasi pada celah antara dock dan batas `reservePx` (6-40 px).
5. `renderer/settings.js`: slider `reservePx` min 72 + teks bantuan "Dock menggantikan taskbar".

## 3B. Opsi "Tampilkan lirik" (`lyrOn`, default true)
- Mati: kapsul = robot bergaya musik (`ms-*`) + ikon musik + judul lagu; tab Musik tanpa `#lyrWrap` (juga tombol geser/ganti lirik), tinggi `TH.musicNL` = 136 (bukan `TH.music` = 214, karena tanpa area lirik akan ada ±88 px kosong); `lyrExtra = 0`; `loadLyr` tidak dipanggil (tanpa permintaan jaringan); layar penuh hanya judul.
- Hidup lagi: `lyrToggled()` memuat lirik lagu yang sedang diputar (`loadLyr(lrcKey)`).
- Ukuran lewat `goto()`/`applyMusicSize()`, teks kapsul lewat `setHtml()`/fade opacity yang sudah ada: tidak ada Glitter baru.
- Diuji (Playwright, API di-stub): hidup -> kapsul "Baris satu"; mati -> "About You", `#lyrWrap` tersembunyi, tinggi 136, lirik 1x diminta dan tidak bertambah saat ganti lagu; hidup lagi -> diminta ulang. Tanpa galat konsol.

File berubah: lib/sys.js, main.js, renderer/renderer.js, renderer/settings.js, renderer/dock.js, renderer/dock.html, renderer/style.css, PERBAIKAN_v1.1.2.md.

## Yang TIDAK teruji (Windows tidak tersedia di sini)
- Skrip PowerShell WA (kompilasi C#, SPI_SETWORKAREA, `Refit`, AppBar) hanya diperiksa keseimbangan kurung dan sintaks JS pembungkusnya; belum dijalankan di Windows.
- Perilaku Explorer saat `AutoHide` dinyalakan/dimatikan (menghitung ulang ruang kerja) diasumsikan; penjaga 1,5 dtk dan AppBar cadangan dirancang menutup selisihnya.
- Dock sebagai AppBar dari proses lain (hwnd Electron didaftarkan oleh proses PowerShell) belum terbukti diterima shell; ini hanya cadangan.
- Jika tombol bawah aplikasi masih tertutup: naikkan "Tinggi ruang yang disisihkan" lalu laporkan bila masih terjadi.

---

# Lanjutan: volume sistem tidak berubah (OSD benar, volume asli tidak)

Gejala: OSD pulau menampilkan angka baru, tetapi volume Windows tidak naik/turun. OSD dihitung di sisi Luti'o (`lastSys.vol` langsung diubah), jadi angkanya tidak membuktikan perintah sampai ke perangkat audio.
Penyebab pasti tidak bisa dipastikan tanpa Windows; yang dicurigai: proses audio PowerShell (`AUD`) tidak menerapkan perintah `v`. Perubahan di `lib/sys.js`:
1. Diagnosis: `aud.log` (folder data Luti'o, sama dengan `settings.json`) kini mencatat saat proses audio mulai (versi PowerShell, apakah `SI` dan `AX` terkompilasi, galat pertama), 30 perintah pertama beserta HRESULT `SetVol` dan volume hasil baca ulang, serta saat proses audio berhenti (kode keluar).
2. `AX.SetVol` mengembalikan HRESULT (sebelumnya `void`).
3. Cadangan otomatis: ±1,5 dtk setelah perubahan volume terakhir, bila proses audio belum melaporkan volume yang sama (atau tidak melaporkan apa pun), volume diterapkan lewat PowerShell sekali pakai (`. ax.ps1; [AX]::SetVol(...)`, jalur yang sama dengan `focus`/`mediaKey` yang sudah berfungsi). Bila ini terjadi setelah 8 dtk sejak start, proses audio dianggap rusak dan perubahan berikutnya langsung memakai jalur cadangan (tertunda ±1-2 dtk per perubahan, mute ikut). Bila nilai yang dilaporkan bergeser (mis. langkah driver kasar), dianggap bekerja dan cadangan tidak dipakai.
Diuji: simulasi Node dengan proses audio palsu (tidak membalas -> cadangan terpanggil sekali dan tercatat; membalas -> tidak ada cadangan). Skrip PowerShell-nya belum dijalankan di Windows.
