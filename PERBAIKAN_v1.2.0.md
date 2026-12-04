# Luti'O v1.2.0 — dikerjakan dalam 3 bagian

## STATUS: Bagian 1 dari 3 SELESAI
- [x] Bagian 1: animasi kapsul/notch mulus tanpa glitch + alas dock berwarna sesuai tema
- [ ] Bagian 2: kedipan mata atas+bawah menuju tengah + mesin ekspresi (kiri/kanan, senang, marah, diam, lelah, senyum, dll.)
- [ ] Bagian 3: tombol ON/OFF "Mata mengikuti kursor" (Pengaturan) + sambungan i18n + integrasi mata mini/robot

## Bagian 1 — yang diubah
Akar penyebab animasi "goyang" saat membesar/mengecil:
1. Pegas lama memakai integrasi numerik: pada frame pertama `dt` bisa NEGATIF (timestamp rAF < performance.now()) sehingga pegas melangkah mundur, dan di akhir ada "snap" paksa saat melewati target -> sentakan di awal dan akhir.
   Sekarang: pegas critically-damped bentuk tertutup (`renderer/renderer.js`, class `Spr`): tanpa overshoot, tanpa langkah mundur, kecepatan tetap kontinu bila target berganti di tengah animasi (mis. tinggi lirik berubah).
2. Lebar/tinggi pulau berupa angka pecahan tiap frame, sehingga tepi dan isi jatuh di setengah piksel yang berbeda-beda -> teks bergetar.
   Sekarang: ukuran pulau dibulatkan ke kelipatan 2 piksel PERANGKAT (memperhitungkan DPI dan zoom), lebar halaman kapsul digenapkan -> titik tengah selalu bulat, isi tidak bergeser.
3. Isi tiap halaman kini punya lapisan sendiri (`will-change: opacity`) dan ukuran tetap; saat pulau berubah ukuran hanya jendela potongnya yang bergerak. `will-change:width,height` yang tidak berguna dihapus, diganti `contain: layout style`.
4. Render isi tab berat (kalender, sholat, hari, klip, dll.) tidak lagi dikerjakan di frame pertama animasi, ditunda 24 ms -> tidak tersendat saat mulai membesar.

Alas dock (taskbar):
- Jendela dock kini selebar layar; elemen `#base` (dock.html) menutup seluruh ruang kosong yang disisihkan (tinggi = "Tinggi ruang yang disisihkan"), warnanya = warna tema aktif (`--isl`): gelap untuk tema gelap, terang untuk tema terang. Tanpa garis pembatas, tembus klik.
- Bilah ikon dock di atas alas dibuat sedikit lebih terang/gelap dari alas (campuran `--isl` dan `--fg`) agar tetap terbaca.
- Alas hanya aktif bila opsi "Dock menggantikan taskbar" (`dockReserve`) hidup.

File berubah (Bagian 1): main.js, package.json, renderer/renderer.js, renderer/style.css, renderer/dock.html, renderer/dock.js, PERBAIKAN_v1.2.0.md.

Teruji di sini (Chromium headless): tidak ada galat konsol; lebar pulau turun/naik monoton tanpa overshoot, ukuran genap; posisi tengah konstan pada DPR 1 dan 1,25; alas dock tampil benar pada tema gelap (Luti'O) dan terang (Putih).
Belum teruji (tidak ada Windows/Electron di sini): kehalusan pada layar 120 Hz sesungguhnya dan penempatan alas di atas taskbar Windows. Bila alas menutupi tombol bawah aplikasi, kecilkan "Tinggi ruang yang disisihkan" atau matikan "Dock menggantikan taskbar".
