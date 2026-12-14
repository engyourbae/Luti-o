# Luti'o

Luti'o adalah pulau kecil di atas layar Windows (gaya Dynamic Island) dengan dock, lirik musik, OSD kecerahan/volume, notifikasi, dan robot beranimasi yang matanya hidup.

**Versi saat ini: 1.6.0** (perbaikan galat "Cannot access H before initialization" yang membuat aplikasi gagal dibuka di 1.5.9; sebelumnya 1.5.9: dock liquid glass 3 kolom dengan multi-jendela, kontrol rapat Zoom dari pulau, notifikasi/adzan bisa diklik di atas layar penuh, widget jam liquid glass, tampilan Sholat baru; sebelumnya 1.5.8: animasi pindah tab dirombak, mode buka Klik dengan reaksi robot; sebelumnya 1.5.7: animasi pulau lebih ringan saat bergerak; sebelumnya 1.5.6: animasi pindah tab lebih halus, riwayat kirim HP bisa dihapus; sebelumnya 1.5.5: pembaruan tampilan Luti'o baru selesai: bar navigasi bawah berpil berlabel, Sholat langit siang-malam, Tangkap layar kartu besar, tab Gaya untuk tema dan latar, kartu Hari ini di Kalender, timer bercincin, tab Pengingat untuk istirahat mata dan duduk terlalu lama, tab Minum dengan gelas visual, tangkap Jendela, riwayat Tanya-jawab) (rilis gabungan 1.5.2–1.5.4 + latar pulau menyatu dengan telinga notch) — Latar pulau (Aurora, Nusa, dll) kini ikut siluet notch sehingga telinga dan badan seragam; perintah identitas AI kini benar-benar terpakai (dikirim sebagai instruksi sistem); lengkung telinga notch lebih besar dan jelas; pengaturan identitas AI (nama AI, namamu, kepribadian, aturan tetap; tersimpan permanen dan tidak hilang saat update); terjemahan ke Jepang, Mandarin, Arab, Korea, Rusia, Thai, dan Hindi kini menampilkan pengejaan huruf Latin (Romaji/Pinyin dll) dan lafal ala Indonesia; notch kini satu siluet utuh (badan + telinga) yang menempel sempurna di tepi atas layar di semua resolusi, dengan lengkung halus ala Apple dan ikut animasi, ukuran mini, serta efek kaca; garis bocor pada kapsul mata mode Diperkecil ditutup; dropdown Tanya/Terjemah dan bahasa terbuka di dalam pulau (tidak hilang lagi); dan musik serta lirik bisa tampil di semua pilihan Isi kapsul; sebelumnya (1.5.1): Riwayat salinan, mode tampil "Diperkecil", animasi pulau lebih mulus, dan Tanya lebih cepat dengan penyedia AI gratis; sebelumnya (1.5.0): Kirim file dan teks dari laptop ke HP (tab HP), dan pulau/dock selalu di atas jendela lain; sebelumnya (1.4.1): Tanya & Terjemah diperbaiki (model Gemini bawaan kini gemini-4-hydrogen dengan cadangan otomatis); tampilan Liquid Glass (tema Kaca, efek kaca di pulau, dock, dan Pengaturan); sebelumnya: penyembunyi OSD Windows 11 kini menyembunyikan overlay terus-menerus; kedipan mata mulus (kelopak turun-naik ke tengah) dan penyembunyi OSD Windows 11 yang menarget overlay layar penuh `explorer`. Rincian: [RELEASE_NOTES.md](RELEASE_NOTES.md).

## Situs resmi
Situs statis (HTML/CSS/JS tanpa build). Taruh di GitHub Pages atau hosting statis mana pun.

- Isi `window.LUTIO.repo` di `index.html` (mis. `namaakun/lutio`) agar tombol unduh menuju GitHub Releases terbaru.
- Teks: `assets/i18n.js` (ID/EN). Perilaku: `assets/app.js`. Gaya: `assets/style.css`.

## Aplikasi (Electron, Windows)
- Jalankan: `npm install`, lalu `npm start`. Bangun installer: `npm run dist`.
- Berkas diagnosis OSD: `osd.log` di folder data aplikasi.

## Tema dan efek kaca
- Pengaturan > Tampilan: pilih tema Kaca Malam, Kaca Embun, Kaca Senja, atau Kaca Giok; atau nyalakan "Efek kaca" untuk tema apa pun.
- "Kebeningan kaca" mengatur tembus pandang pulau; "Hemat performa kaca" mematikan efek bergerak (otomatis saat layar penuh, baterai lemah, atau mode mini).
- Berkas: `renderer/glass.css` (pulau), `glass-dock.css` (dock), `glass-settings.css` (Pengaturan), `glass-fx.js` (kilau kursor dan hemat otomatis).

## Lisensi
MIT, lihat [LICENSE](LICENSE).
