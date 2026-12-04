Luti'o v1.2.8 — PATCH CHILD OSD BAWAH

File yang diubah:
- lib/sys.js
- package.json

Perbaikan:
- Mempertahankan deteksi top-level OSD yang sudah ada.
- Menambahkan penanganan child-window khusus kapsul OSD kecil di tengah-bawah layar.
- Penyembunyian hanya dilakukan saat pemicu brightness/volume aktif, hanya pada child milik host Explorer yang dikenali, dan hanya jika posisi serta ukurannya sesuai kapsul kecil.
- Parent window, taskbar, ReBarWindow32, MSTaskSwWClass, dan OSD milik Luti'o tidak disembunyikan.
- Tombol brightness dan perubahan brightness WMI tidak diubah.

Pemasangan:
1. Cadangkan folder source saat ini.
2. Ekstrak ZIP patch ke folder proyek, timpa file sesuai struktur.
3. Jalankan `npm install`, lalu `npm run dist`.
4. Pasang build v1.2.8.
5. Tekan F5/F6 beberapa kali. Pastikan nilai kecerahan berubah dan taskbar tetap normal.

Pemeriksaan:
- Jika kapsul putih kecil di bawah hilang dan kapsul Luti'o tetap tampil, perbaikan berhasil.
- Jika masih muncul, kirim `osd.log` terbaru yang memuat `OSD v1.2.8 mulai` dan setiap baris `disembunyikan-child` atau `kandidat-area-OSD`.

Catatan:
Patch ini menargetkan child-window kecil di area bawah berdasarkan temuan bahwa v1.2.7 hanya menemukan child taskbar berukuran besar. Kode belum dapat diuji pada perangkat Windows pengguna dari lingkungan ini; karena itu hasil akhirnya perlu dikonfirmasi setelah build di laptop.
