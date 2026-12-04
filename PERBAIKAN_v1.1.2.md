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
