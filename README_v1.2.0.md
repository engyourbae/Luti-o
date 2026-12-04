# Luti'O v1.2.0 — ringkas

## Cara pasang pembaruan
1. Ekstrak `Luti-o-main.zip` (proyek dasar).
2. Ekstrak berurutan ZIP `bagian1`, `bagian2`, `bagian3` ke folder yang sama dan timpa file yang sama.
3. `npm install` lalu `npm start` (uji) atau `npm run dist` (build). Atau kirim ke GitHub; workflow `build.yml` akan membangunnya.

## Yang baru di v1.2.0
- Animasi kapsul/notch mulus: membesar, mengecil, dan mengikuti tinggi lirik tanpa goyang/glitch; teks di dalamnya stabil.
- Alas dock/taskbar berwarna sesuai tema (terang/gelap), selebar layar, tanpa garis pembatas.
- Kedipan mata nyata: kelopak atas dan bawah menutup ke tengah, interval acak, kadang kedip ganda.
- Mata hidup: diam, lihat kiri/kanan, berpikir, senyum, senang (^ ^), marah, lelah (menguap), terkejut; berganti acak lalu kembali netral. Mode musik, rekaman, CPU panas, baterai lemah, dan tidur tetap mengalahkan ekspresi acak.
- Tombol "Mata mengikuti kursor" (Pengaturan, bawah "Gaya robot saat musik"), default ON. OFF = ekspresi acak penuh.

## Bila ada masalah
- Alas dock menutupi tombol bawah aplikasi: kecilkan "Tinggi ruang yang disisihkan" atau matikan "Dock menggantikan taskbar".
- Mata terasa berat di PC lemah: matikan "Mata mengikuti kursor".
Rincian teknis: `PERBAIKAN_v1.2.0.md`.
