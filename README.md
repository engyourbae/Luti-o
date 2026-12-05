# Luti'o

Luti'o adalah pulau kecil di atas layar Windows (gaya Dynamic Island) dengan dock, lirik musik, OSD kecerahan/volume, notifikasi, dan robot beranimasi yang matanya hidup.

**Versi saat ini: 1.3.3** — penyembunyi OSD Windows 11 kini menyembunyikan overlay terus-menerus; kedipan mata mulus (kelopak turun-naik ke tengah) dan penyembunyi OSD Windows 11 yang menarget overlay layar penuh `explorer`. Rincian: [RELEASE_NOTES.md](RELEASE_NOTES.md).

## Situs resmi
Situs statis (HTML/CSS/JS tanpa build). Taruh di GitHub Pages atau hosting statis mana pun.

- Isi `window.LUTIO.repo` di `index.html` (mis. `namaakun/lutio`) agar tombol unduh menuju GitHub Releases terbaru.
- Teks: `assets/i18n.js` (ID/EN). Perilaku: `assets/app.js`. Gaya: `assets/style.css`.

## Aplikasi (Electron, Windows)
- Jalankan: `npm install`, lalu `npm start`. Bangun installer: `npm run dist`.
- Berkas diagnosis OSD: `osd.log` di folder data aplikasi.

## Lisensi
MIT, lihat [LICENSE](LICENSE).
