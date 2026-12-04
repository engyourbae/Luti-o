# Luti'o v1.1.1 — Patch Tahap 1 (dari 3)

## Cara pasang
1. Tutup Luti'o (ikon tray → Keluar).
2. Ekstrak `Luti-o-patch.zip` ke folder proyek `Luti-o-main`, pilih **Timpa semua** (struktur folder sama).
3. Jalankan `npm start` untuk mencoba, atau `npm run dist` untuk membuat installer.
4. Sekali saja: Pengaturan → Dock → geser **Tinggi ruang yang disisihkan** sedikit, supaya ruang kerja diterapkan ulang.

## Catatan perubahan (Tahap 1: tampilan & ruang kerja)
- **#1 Mode "Luti'o saja"**: robot kini tepat di tengah. Penyebab: elemen kosong (teks & titik mic/kamera) tetap menambah gap 8px. Sekarang disembunyikan saat kosong, padding simetris, lebar kapsul dibulatkan genap.
- **#13 Jam**: posisi jam ikut diperbaiki dengan sebab yang sama; angka memakai lebar tetap (tabular) agar tidak bergoyang tiap menit.
- **#2 Notch**: telinga cekung `.ear` kini menumpang 1px ke badan pulau dan 1px ke atas, tanpa ring/box-shadow tipis dan tanpa tepi gradien keras, jadi garis putih hilang.
- **#3 Getar saat berubah ukuran**: isi halaman (`.pg`) kini berukuran tetap dan dipusatkan, tidak ikut reflow tiap frame, dan dirender sebagai layer sendiri (transform/opacity). Pegas dibuat teredam kritis (tanpa overshoot, sebelumnya melebihi target ±22px), lalu dikunci tepat di ukuran akhir.
- **#12 Ukuran**: "Ukuran pulau" 75–200%, plus **Ukuran otomatis sesuai layar** (dihitung dari lebar layar dalam DIP, jadi memperhitungkan resolusi dan DPI; acuan 1536 = 100%). Jendela (BASE_W/BASE_H) naik ke 760×560 dan dibatasi agar tidak melebihi layar. Kotak hover dihitung benar pada zoom besar.
- **#4 Dock menimpa Spotify**: skrip ruang kerja kini sadar DPI (SetProcessDPIAware) dan menerima piksel fisik (DIP × skala layar); jendela yang sudah dimaksimalkan dipaksa menyesuaikan tinggi; ada penjaga tiap 2,5 dtk (menerapkan ulang bila Windows mengembalikan); bila gagal 3x, otomatis memakai AppBar sebagai cadangan; saat taskbar disembunyikan, acuannya tepi layar. Pengaturan baru: **Tinggi ruang yang disisihkan** (40–200).
- **#14 Robot tidak kembali ke mode musik**: ini bug, bukan fitur. Sebabnya pembaca media Windows memakai "sesi saat ini" yang berganti saat fokus pindah ke aplikasi/Pengaturan (sesi kosong atau milik Luti'o sendiri), sehingga musik dianggap berhenti. Sekarang dipilih sesi yang sedang **memutar**, sesi Luti'o/Electron diabaikan, dan status "tidak ada musik" yang hanya sesaat (<3 dtk) diabaikan.

## Yang perlu dicoba sendiri (API Windows tidak bisa diuji di server)
- Maksimalkan Spotify/Chrome: bagian bawah harus berhenti di atas dock. Coba juga dengan taskbar disembunyikan dan skala layar 125%/150%.
- Setelah Luti'o ditutup, ruang kerja harus pulih (jendela maksimal kembali turun ke tepi bawah/taskbar).
- Putar lagu, buka Pengaturan/aplikasi lain, kembali: robot harus tetap bergaya musik.
- Ukuran otomatis di layar Anda: lihat angka "Sekarang: …%" di Pengaturan → Tampilan.

## Belum dikerjakan (Tahap 2 & 3)
Tahap 2: lirik besar/tebal & saat tak ada lirik (#5, #6), volume dua arah (#7), saturasi (#8). Tahap 3: OSD volume/kecerahan (#9), animasi charger (#10), notifikasi WhatsApp Web (#11).
