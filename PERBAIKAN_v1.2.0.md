# Luti'O v1.2.0 — dikerjakan dalam 3 bagian

## STATUS: SELESAI (3 dari 3)
- [x] Bagian 1: animasi kapsul/notch mulus tanpa glitch + alas dock berwarna sesuai tema
- [x] Bagian 2: kedipan mata atas+bawah menuju tengah + mesin ekspresi (kiri/kanan, senang, marah, diam, lelah, senyum, terkejut, berpikir, menguap)
- [x] Bagian 3: tombol ON/OFF "Mata mengikuti kursor" (Pengaturan) + sambungan i18n + integrasi mata mini/robot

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

## Bagian 2 — yang diubah (mata hidup)
Satu modul `Eyes` di `renderer/renderer.js` menggerakkan DUA kumpulan mata sekaligus: robot `#rb` (kapsul) dan `#miniEyes` (mode mini). Status dikirim lewat atribut `data-ex` / `data-bl` / `data-slow` (tidak tertimpa `className` milik `robot()`), gaya ada di `renderer/style.css`.

1. Kedipan realistis: kedipan = `scale: 1 .08` dari TENGAH (kelopak atas dan bawah bertemu di tengah), menutup ~65 ms lalu membuka ~100 ms (total ~160 ms). Interval ACAK 2-6 dtk diatur JS (`setTimeout`, bukan keyframe tetap); 16% kemungkinan kedip ganda. Keyframe lama `blinkE/blinkM/blinkM2/lookM` (kedip dari bawah ke atas) dihapus.
2. Ekspresi (bobot acak; diam/netral paling sering, 36%): netral, lihat kiri, lihat kanan (40% berlanjut kiri-kanan), berpikir (melirik atas-samping), senyum (mata menyipit, bawah naik), senang (mata melengkung ^ ^), marah (alis miring + merah), lelah (setengah tertutup, kedip lambat ~190 ms, 45% menguap: mata terpejam + badan robot sedikit membesar), terkejut (mata membesar). Tiap ekspresi bertahan 0,9-5,5 dtk lalu kembali netral; jeda antar ekspresi 2,5-8 dtk.
3. Prioritas: kondisi `rec`, `angry` (baterai <20%), `hot` (CPU >85%), `sleepy` (jam <05) dan musik bergaya `ms-*` MENGUNCI ekspresi acak (`Eyes.lock`). Musik dengan gaya "off" tidak mengunci. Tidak berkedip saat `sleepy`, `ms-happy`, `ms-eq` dan saat ^ ^/menguap.
4. Semua gerak hanya `transform`, `scale`, `opacity` (+ warna); tidak ada animasi layout. `Spr`, `snap`, `goto` tidak disentuh. Alis marah dan lengkung ^ memakai pseudo-elemen `i::after` / `i::before`.
5. API yang sudah disiapkan untuk Bagian 3: `Eyes.set(nama, ms)`, `Eyes.lock(bool)`, `Eyes.follow(bool)` (bila true, acak lihat kiri/kanan/berpikir dilewati), `Eyes.gaze(x, y)` (menggeser pupil lewat variabel CSS `--fx/--fy`, sudah ikut dalam `transform`).

File berubah (Bagian 2): renderer/renderer.js, renderer/style.css, PERBAIKAN_v1.2.0.md.

Teruji di sini: `node --check` semua JS lolos; Playwright dengan jam palsu 15 menit: 0 galat konsol, ~245 kedipan (interval minimum 2 dtk, ~16% ganda), seluruh 9 ekspresi + menguap muncul sesuai bobot; tangkapan layar tiap ekspresi pada robot dan mata mini benar; `hot` dan `music ms-pulse` mengunci (0 ekspresi acak selama 5 menit simulasi) dan ekspresi acak kembali setelah dilepas.
Belum teruji: tampilan nyata di Electron/Windows (hanya Chromium headless).

## Bagian 3 — yang diubah (mata mengikuti kursor + integrasi)
- Opsi baru `eyeFollow` (default ON): Pengaturan -> bagian robot, tepat di bawah "Gaya robot saat musik" (`renderer/settings.js`), nilai bawaan di `DEF` (`main.js`), terkirim ke renderer lewat `settings:changed`. Terjemahan EN ditambahkan di `renderer/i18n.js` (halaman Pengaturan sendiri memang berbahasa Indonesia).
- `main.js`: interval 40 ms membaca `screen.getCursorScreenPoint()`, mengirim `cursor {x,y}` (koordinat jendela, DIP) HANYA bila posisi berubah, opsi ON, dan jendela terlihat. `preload.js`: `A.onCursor`.
- `renderer/renderer.js`, modul `Follow`: menghitung arah kursor terhadap pusat mata aktif (robot, atau mata mini bila `body.mini`; memperhitungkan zoom), pergeseran dibatasi +-3 px (vertikal x0,8) dan makin kecil saat kursor dekat (penuh pada jarak >=140 px). Di-smooth dengan rAF (EMA 0,2), berhenti sendiri saat mata sudah diam, dibulatkan 0,25 px.
- `renderer/style.css`: pergeseran pupil memakai properti `translate` (tanpa transisi CSS, jadi tidak ada dobel-smoothing); ekspresi dan kedip tetap lewat `transform`/`scale`. Tetap hanya transform/opacity.
- ON: `Eyes.follow(true)` -> acak lihat kiri/kanan/berpikir dilewati (ekspresi lain, kedip, menguap tetap jalan). OFF: `Eyes.follow(false)`, mata kembali ke tengah dengan halus dan ekspresi acak lengkap lanjut. Kondisi terkunci (`hot`, `rec`, `angry`, musik) tetap mengikuti kursor; `sleepy` dan `ms-eq` tidak (mata kembali ke tengah).
- Integrasi: robot dan mata mini memakai mesin `Eyes` + `Follow` yang sama.

File berubah (Bagian 3): main.js, preload.js, renderer/renderer.js, renderer/style.css, renderer/settings.js, renderer/i18n.js, PERBAIKAN_v1.2.0.md, README_v1.2.0.md.

Teruji (Chromium headless, jam palsu, stub `window.atol`): 0 galat konsol; kursor kanan -> +3 px; kursor sangat jauh tetap dalam +-3 px; kursor di tengah -> 0; saat ON selama 5 menit simulasi tidak ada lihat-kiri/kanan/berpikir acak; `hot` tetap mengikuti; OFF -> gaze 0 dan semua ekspresi acak kembali; `node --check` semua JS lolos; pemeriksaan regresi (semua `A.*`, handler `H("...")`, kunci pengaturan, dan `$("#id")` dari versi dasar masih ada).
Belum teruji: Electron/Windows sungguhan (kehalusan 120 Hz, beban polling kursor pada multi-monitor).

## Urutan menumpuk ZIP
Luti-o-main.zip -> Luti-o-bagian1.zip -> Luti-o-bagian2.zip -> Luti-o-bagian3.zip (file sama diambil dari yang terbaru). Versi di package.json: 1.2.0.
