# Luti'o v1.1.1 — Patch Tahap 1 + 2 (dari 3)

## Cara pasang
1. Tutup Luti'o (ikon tray → Keluar).
2. Ekstrak `Luti-o-patch.zip` (Tahap 1), lalu `Luti-o-patch-tahap2.zip` ke folder proyek `Luti-o-main`, pilih **Timpa semua** (struktur folder sama).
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

## Catatan perubahan (Tahap 2: lirik, volume, saturasi)
- **#5 Lirik gaya Spotify**: huruf 800 (tebal), baris aktif besar dan putih dan selalu di tengah, baris lain redup (tetangga sedikit lebih terang), geser halus hanya dengan transform/opacity. Area lirik kini berukuran TETAP, jadi pulau tidak lagi berubah tinggi tiap ganti baris. Ukuran diatur di **Pengaturan → Musik & Lirik → Ukuran lirik** (70–160%). Tinggi maksimum tab Musik (160%) = 387 < BASE_H 560, jadi tidak terpotong pada ukuran pulau sampai 200% (jendela diskalakan utuh). Baris yang sangat panjang otomatis diperkecil agar muat.
- **#6 Tanpa lirik**: intro, jeda, instrumental, dan baris kosong di file LRC tidak lagi menahan baris lama. Baris dianggap selesai pada penanda kosong LRC, atau (jika jeda >9 dtk) sesudah perkiraan durasi menyanyikannya. Saat itu kapsul kembali ke robot + judul lagu, dan lirik muncul lagi begitu baris berikutnya mulai. Di tab Musik area lirik menampilkan animasi not + judul/artis (juga untuk "memuat" dan "lirik tidak ditemukan"), tidak lagi kosong.
- **#7 Volume**: akar masalah: tiap perubahan membuka PowerShell baru yang mengompilasi ulang C#. Sekarang ada SATU proses audio (`aud.ps1`, stdin) yang kompilasi sekali; perintah dikirim lewat antrean (hanya nilai terbaru, maks ~28/dtk) dan sama untuk mute speaker/mic. Proses itu juga memantau volume/mute tiap 150 ms dan melapor saat berubah (tombol keras, aplikasi lain), sehingga slider tab Musik, slider tab Kontrol, dan kapsul sinkron dua arah. UI diperbarui seketika (optimistic) dan nilai basi dari sistem diabaikan ~0,9 dtk, jadi slider tidak lompat saat digeser. Menaikkan volume saat mute otomatis membuka mute. Scroll di kapsul kini mengakumulasi (touchpad tidak terlalu cepat). Bila perintah gagal, pesan kesalahan ditulis ke `aud.log` di folder data Luti'o (`%APPDATA%\\Luti'o` atau sejenisnya).
- **#8 Saturasi**: akar masalah: slider ditimpa `ctl.sat` lama (nilai saat tab dibuka) tiap detik oleh data sistem, sehingga kembali ke 100 padahal efek sudah berubah; ditambah `ctl:get` menunggu pembacaan radio yang lambat sehingga nilai tersimpan baru muncul beberapa detik kemudian. Sekarang nilai slider diperbarui lokal saat digeser, nilai awal diambil cepat lewat `ctl:base`, dan nilai yang baru digeser dipertahankan 2 dtk terhadap data basi. Proses efek warna (`fx.ps1`) kini satu proses terus hidup: di 100/0 efek dipulihkan dengan matriks identitas lalu proses ditutup bersih setelah 15 dtk diam; permintaan baru menunggu proses lama selesai (tanpa balapan yang bisa mereset efek). Nilai tersimpan di `S.sat/S.warm` dan diterapkan ulang 2,5 dtk setelah Luti'o dimulai.

## Yang perlu dicoba sendiri (Tahap 2)
- Putar lagu berlirik: baris aktif besar di tengah; saat intro/jeda muncul animasi not dan kapsul menampilkan robot + judul; lirik kembali saat bait mulai. Coba ukuran lirik 70% dan 160%, dan ukuran pulau 200%.
- Volume: geser slider di tab Musik dan Kontrol, scroll di kapsul, tombol keras laptop: angka dan suara harus ikut seketika. Jika masih tidak berpengaruh, kirim isi `aud.log`.
- Saturasi: geser ke 40, tutup dan buka lagi tab Kontrol: slider harus tetap 40 dan layar sesuai. Kembalikan ke 100: warna layar normal. Mulai ulang Luti'o: nilai tetap.

## Belum dikerjakan (Tahap 3)
OSD volume/kecerahan di pulau + sembunyikan OSD Windows (#9), animasi charger (#10), notifikasi WhatsApp Web (#11).
