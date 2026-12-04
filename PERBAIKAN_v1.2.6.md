PATCH DIAGNOSTIK Luti'o v1.2.6 — AREA ATAS + BAWAH

Tujuan:
Memperbaiki cakupan diagnostik v1.2.5. Versi sebelumnya hanya mencatat jendela
di pita atas, sehingga kandidat OSD di area bawah layar tidak tercatat.

Perubahan:
- lib/sys.js: catat jendela terlihat di area tengah-atas DAN tengah-bawah selama
  pemicu brightness aktif.
- Log akan memakai awalan "diagnostik-atas" atau "diagnostik-bawah".
- package.json: versi menjadi 1.2.6.
- Tidak mengubah aturan Kill/Hide. Patch ini murni diagnostik; tidak memaksa
  menyembunyikan jendela yang belum teridentifikasi.

Pemasangan:
1. Cadangkan folder proyek.
2. Ekstrak ZIP ini.
3. Salin isi folder Luti-o-main ke root proyek, timpa lib/sys.js dan package.json.
4. Jalankan npm install lalu npm run dist.
5. Pasang hasil build v1.2.6.
6. Tekan tombol brightness sekali atau dua kali, tunggu 3 detik, lalu kirim
   baris OSD v1.2.6 mulai, diagnostik-atas, diagnostik-bawah, kandidat-area-OSD,
   dan disembunyikan dari osd.log.

Penting:
Patch ini belum memperbaiki kapsul native secara langsung. Tujuannya menangkap
identitas jendela native yang belum ditemukan, agar aturan penyembunyian berikutnya
bisa dibuat spesifik dan aman.
