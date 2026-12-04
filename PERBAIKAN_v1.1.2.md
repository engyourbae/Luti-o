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
