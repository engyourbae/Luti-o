# Luti’o v1.2.4 — Perbaikan deteksi OSD brightness

## File yang diperbarui
- `lib/sys.js`
- `package.json`

## Perubahan
- Deteksi area OSD mencakup kapsul tengah-atas (brightness Windows 11) dan tengah-bawah.
- Host OSD Explorer dikenali pada kedua area dengan batas ukuran jendela yang ketat.
- Batas tinggi kandidat dipersempit untuk menghindari panel besar seperti Snap Assist.
- Log versi OSD disinkronkan menjadi v1.2.4.
- Log diagnostik ditambahkan untuk membuktikan apakah pemicu WMI brightness atau perintah `arm` diterima, serta mencatat kandidat jendela pada area OSD.
- Fungsi pembacaan/pengaturan brightness WMI dan jalur volume tidak diubah.

## Catatan pengujian
Patch ini memperbaiki logika deteksi berdasarkan posisi OSD pada screenshot, tetapi perlu diuji pada Windows target. Jika kapsul masih muncul, kirim `osd.log` terbaru; entri `pemicu WMI brightness diterima` dan `kandidat-area-OSD` akan membantu mengidentifikasi kelas/proses jendela yang sebenarnya.
