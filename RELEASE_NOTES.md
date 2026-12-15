## Luti'o v1.6.4 — Klik notifikasi/adzan dan lensa dock

### Perbaikan
- **Klik "Buka" / hentikan adzan malah mengganti tema:** tab terakhir yang tersembunyi masih menerima klik di atas notifikasi. Halaman tersembunyi kini tidak bisa diklik.
- **Lensa di belakang ikon dock** mengikuti kursor, dan tidak lagi hilang saat tidak ada aplikasi aktif.
- **Panel semua jendela dan widget jam tidak lagi terpotong:** jendela dock lebih tinggi, tinggi daftar menyesuaikan, dan ukuran jendela jam dihitung dari tata letak kartunya.

## Luti'o v1.6.3 — Perbaikan pulau kosong dan tidak bisa diklik

### Perbaikan
- **Pulau tampil kosong dan tidak bisa dibuka:** `renderer/index.html` tidak memuat tombol rapat yang dicari `renderer.js`, sehingga skrip berhenti saat awal dijalankan.
- **`preload.js` dilengkapi** dengan `alertLive`, `onAlertStop`, `meetCtl`, dan `vmuteSet`.

## Luti'o v1.6.2 — Lensa gel yang bisa ditahan, notifikasi bisa diklik lagi, seret file ke dock, dock ngebut

### Baru
- **Lensa kaca cair "mendarat" di tombol** (tab pulau dan dock): tidak lagi mengikuti kursor saat sekadar disentuh. Lensa pindah saat tombol diklik 1x, atau saat **ditahan lalu digeser**: selama ditahan lensa membesar seperti gel kaca (pegas membal, pendar tepi) dan ikut kursor; saat dilepas ia mengempis, mendarat di tombol terdekat, dan di situlah tab/tombol berpindah atau dijalankan. Di dock, lensa mendarat di aplikasi yang sedang aktif.
- **Matahari dan bulan terbit** di tab Hari (matahari) dan tab Sholat (bulan): ikonnya meluncur dari sisi timur-bawah ke posisinya setiap tab dibuka. Animasi langit di tab Sholat tetap ada.
- **Kaca lebih buram seperti gel dan bisa diatur:** Setelan > Tampilan: *Keburaman kaca (gel)* dan *Kekentalan gel* (0-100%). Memengaruhi pulau, dock, panel, dan alas dock.
- **Seret file ke ikon aplikasi di dock** untuk membuka file itu dengan aplikasi tersebut (aplikasi Store/UWP yang tak menerima argumen file membuka file dengan aplikasi bawaannya).
- **Setelan > Jam layar:** hidup/mati, gaya (6), format 24 jam, detik, dan ukuran jam widget.
- **Mata Lutio baru:** lebih besar, bulat, berkilau (mode robot besar), dan pose pejam **titik** kembali sebagai ekspresi, selain pejam lengkung ^.

### Perbaikan
- **Notifikasi dan adzan bisa diklik lagi:** pengecekan kursor pulau kini 16 ms (sebelumnya 33), zona sentuh notifikasi lebih lega dan dilaporkan ulang tepat saat notifikasi tampil, pulau dinaikkan ke atas saat notifikasi bertombol muncul. Kartu adzan bisa diklik di mana saja untuk menghentikan. Tombol "Buka" memakai cadangan: bila notifikasi tak punya ID aplikasi, aplikasinya dicari lewat nama di daftar Menu Mulai. Cadangan lama tetap ada: menu tray dan Ctrl+Alt+X.
- **Klik dock ngebut:** perintah fokus, minimize, dan tutup jendela kini lewat satu proses PowerShell yang hidup terus (dulu memulai PowerShell baru tiap klik, 300-800 ms). Daftar jendela di panel tampil seketika, miniatur menyusul. Pembaruan titik aktif dipercepat.
- **Panel tidak bertumpuk:** mengklik tombol/aplikasi lain langsung menutup pratinjau jendela, panel semua jendela, dan pencarian; panel jendela juga menutup saat aplikasi di depan berganti atau kursor menjauh. Kolom pencarian tidak lagi butuh klik 2x.
- **Panel "Semua jendela terbuka" di tengah layar** (dulu terpotong di sisi kanan).
- **Dock menerima file yang diseret:** tembus-klik dock kini ditentukan proses utama dari posisi kursor, sehingga drop dari Explorer sampai ke ikon.

### Catatan
- Diuji dengan `node --check` dan uji asap di browser tiruan; belum dijalankan di Electron/Windows asli. Penyebab pasti notifikasi tak bisa diklik di 1.6.0 tidak bisa direproduksi tanpa Windows, jadi perbaikannya berlapis (lihat di atas).

## Luti'o v1.6.0 — Perbaikan galat buka aplikasi + dock liquid glass, kontrol rapat, notifikasi bisa diklik, widget jam (termasuk 1.5.6–1.5.9)

### Perbaikan 1.6.0
- **Aplikasi gagal dibuka di 1.5.9** dengan pesan "ReferenceError: Cannot access 'H' before initialization" (main.js): dua pendaftaran IPC widget memakai `H` sebelum `H` didefinisikan. Kini memakai `ipcMain.handle` langsung. Seluruh `main.js` sudah diuji dimuat dari awal sampai siap tanpa galat.

### Baru di 1.5.9 (ikut dalam 1.6.0)
- **Notifikasi dan adzan bisa diklik di atas aplikasi layar penuh:** sebelumnya pulau disembunyikan/dikunci saat ada aplikasi layar penuh (Zoom, video, game), sehingga tombol Hentikan tidak terjangkau. Kini notifikasi bertombol memaksa pulau tampil dan interaktif selama muncul. Cadangan: menu tray "Hentikan adzan / tutup notifikasi" dan pintasan **Ctrl+Alt+X** (aktif hanya selama notifikasi tampil). Adzan yang selesai memutar menutup notifikasinya sendiri.
- **Kontrol rapat dari Luti'o:** tombol mikrofon, video, dan audio (speaker) di pil saat rapat dan di tab Kontrol. Zoom dikendalikan lewat UI Automation tanpa merebut fokus (cadangan: pintasan Alt+A / Alt+V); Teams dan Google Meet lewat pintasan ke jendela rapat, fokus dikembalikan. Audio = bisukan suara sistem. Bila kontrol aplikasi gagal, mic jatuh ke bisu mikrofon sistem.
- **Dock dirombak (liquid glass, 3 kolom):** (1) Windows + Cari asli Windows (Shift/klik kanan Cari = pencarian aplikasi Luti'o); (2) ikon aplikasi diam (tanpa gelombang), hanya memantul kecil seperti cairan, lensa kaca meluncur dan melar mengikuti kursor; (3) Wi-Fi, suara, baterai, indikator mic/kamera, semua jendela, dan pengaturan.
- **Dock diperbaiki:** daftar jendela kini dari EnumWindows (per jendela, bukan per proses) tiap 2 dtk, jadi titik aktif muncul saat aplikasi dibuka dan hilang saat ditutup; aplikasi Store/UWP dicocokkan lewat AUMID (bukan tebakan nama); pembukaan aplikasi berantai (pintasan, AppID, jalur, cari di Menu Mulai) dan ikon bergetar bila semua gagal.
- **Multi-jendela per aplikasi:** hitungan jendela, pratinjau saat disorot, klik ikon berjendela banyak membuka daftar, tutup satu atau semua, jendela baru; klik ikon aktif memperkecil seperti taskbar. Tombol "semua jendela" menampilkan seluruh jendela terbuka per aplikasi.
- **Widget jam liquid glass** di layar (6 gaya, seret untuk memindahkan, 12/24 jam, detik, ukuran), tembus pandang sehingga wallpaper tetap terlihat. Hidup/mati dari tray atau tombol ✕ di widget.
- **Semua kaca diganti liquid glass:** tepi prisma pelangi yang berputar mengikuti kursor, sheen iridesen, lensa tab yang membal dan melar saat bergeser, kontrol memantul seperti cairan.
- **Tampilan Sholat baru:** matahari garis solid di atas horizon (terbit sampai maghrib), bulan garis putus-putus di bawah (maghrib sampai terbit), hanya satu benda tampil sesuai waktu (tidak lagi bertumpuk), titik di tiap waktu sholat, animasi benda langit meluncur dari titik awal ke posisi sekarang saat tab dibuka.
- **Latar dock (pembatas desktop) kini kaca cair** tembus pandang dengan tepi atas pelangi dan kilau bergeser, bukan lagi warna gelap polos.
- **Warna tema:** swatch tema kini berwarna (gradien + titik aksen) dan palet tema gelap diberi rona sehingga tidak hitam semua.

### Perbaikan 1.5.6–1.5.8
- **Mode buka Klik tidak membuka:** klik kini ditangkap di tingkat dokumen (pointerdown), bukan hanya pada elemen kapsul, sehingga tidak terhalang lapisan latar/telinga notch.
- **Animasi pindah tab dirombak:** (1) isi tab dirender sebelum ditampilkan, bukan 24 ms sesudahnya, jadi tidak ada isi yang muncul/bergeser setelah pulau berhenti; (2) bar tab bergeser lewat tween 180 ms sendiri, bukan `scroll-behavior: smooth` yang masih bergerak setelah pulau berhenti; (3) pegas ukuran sedikit lebih kencang dan berhenti pada sisa < 1 px; (4) fade halaman dan transisi tombol dipersingkat agar selesai bersama pulau.
- **Robot bereaksi** (membesar dan menggoyang) saat kursor menyentuh kapsul pada mode Klik, juga pada mata mode mini.
- **Animasi pindah tab:** pegas ukuran pulau kini berhenti saat sisa gerak < 0,4 px (sebelumnya ekor eksponensial membuat tepi bawah pulau merayap turun pelan setelah tab tampak berhenti) dan langkah waktu per frame tidak lagi diperlambat saat frame rendah (batas 34 ms jadi 50 ms), sehingga animasi tidak terasa tertinggal. Perilaku pegas lainnya tidak berubah. (`renderer.js` `Spr.step`, `tick`)

- **Ringan saat bergerak (notch):** selama pulau beranimasi, potongan isi memakai border-radius saja dan path penuh dipasang saat berhenti; lapisan potongan diberi `will-change: clip-path`. Dugaan mitigasi biaya gambar per frame; efeknya belum terukur di GPU/Windows asli.

### Baru
- **Cara membuka pulau (Setelan > Perilaku):** pilihan *Sentuh* (seperti sebelumnya, bawaan) atau *Klik*. Pada *Klik*, saat kursor menyentuh pulau ia hanya membesar sedikit sebagai reaksi, dan baru terbuka penuh saat diklik, jadi tab atau tombol tutup di bawahnya tidak tertutup tak sengaja. Setelan `openMode`. (`renderer.js` `peek`/`pillGo`, `settings.js`)
- **Tab HP: hapus riwayat kirim.** Tombol × di tiap file yang diterima dari HP (hanya dari riwayat; file asli di folder Unduhan\Lutio tidak dihapus), tombol "Hapus riwayat" (klik dua kali) yang mengosongkan file diterima, teks dari HP, dan daftar "Tersedia di HP" (terkirim). Hitungan diterima/terkirim ditampilkan. (`main.js` `phone:logdel/logclear/outclear`)

### Catatan
- Diuji di browser headless dengan stub dan `node --check`; belum dijalankan di Electron/Windows, dan gerak animasi di perangkat aslinya belum dinilai langsung.

## Luti'o v1.5.5 — Tampilan terbaru Luti'o

Pembaruan tampilan mengikuti aplikasi referensi (pulau di notch, bar navigasi bawah dengan pil berlabel warna), fitur Luti'o yang lebih lengkap tetap dipertahankan.

### Baru
- **Bar navigasi bawah berpil**, panel mulai dari atas, tinggi per tab (`TH`), notch satu siluet, mode kaca dan mini.
- **Sholat:** langit siang-malam dengan busur matahari dan bulan, 5 waktu sholat di bawahnya.
- **Tangkap layar:** kartu besar Layar penuh, Area, **Jendela (baru)**, Salin teks, Rekam layar. Jendela menampilkan daftar jendela terbuka (miniatur) lalu menyimpan dan menyalin tangkapan yang dipilih. Jendela yang diminimalkan bisa muncul kosong atau tidak tampil (batasan Windows).
- **Gaya:** tema, latar pulau, dan efek kaca langsung dari panel.
- **Kalender "Hari ini":** kartu tanggal terpilih, acara/libur, tugas.
- **Timer bercincin:** Timer, Pomodoro, Fokus, Stopwatch.
- **Pengingat:** istirahat mata (Mati/20/30/45/60 menit) dan **pengingat duduk terlalu lama (baru**, Mati/30/45/60/90 menit, dijeda saat Fokus/rapat**)**, tombol bel dan "Coba sekarang".
- **Minum:** gelas visual, tombol +ukuran gelas, Target/Mulai/Sampai/Setiap dengan − dan +, Tes dan Bunyi; tersambung ke ringkasan tab Hari dan notifikasi.
- **Riwayat Tanya-jawab (baru):** tombol Riwayat di tab Tanya menyimpan tiap pertanyaan dan jawaban (maks 200, berkas `asklog.json` di folder data aplikasi; kunci API tidak disimpan), ada kolom cari, buka ulang, Salin, hapus per item, dan Hapus semua (klik dua kali sebagai konfirmasi). Alur Tanya dan persona AI tidak berubah.
- **Terjemahan Inggris** dilengkapi untuk teks statis dan dinamis baru.

### Catatan
- Diuji di browser headless dengan stub `window.atol` (riwayat: simpan, cari, buka ulang, hapus, hapus semua; pemilih Jendela; tanpa galat skrip) dan `node --check`. Belum dijalankan di Electron/Windows; tangkap Jendela dan tampilan visual di mode kaca, notch, dan mini belum dilihat langsung.

## Luti'o v1.5.5 — Latar Pulau Menyatu dengan Telinga Notch

### Diperbaiki
- **Tepi notch tidak seragam saat Latar pulau (Aurora, Nusa, Senja, dll) aktif.** Penyebab: gambar latar (`#bgimg`) berada di dalam `#clip` yang hanya memotong bentuk badan, sehingga telinga kiri-kanan hanya berwarna dasar tema (lebih gelap) sedangkan badan bergradien. Kini `#bgimg` dipindah keluar dari `#clip` (`index.html`), kotaknya diperlebar ke area telinga, dan dipotong dengan path siluet yang sama dengan isi (`renderer.js` `notchFit`, satu generator path `sil()` untuk isi, latar, dan potongan isi). Hasilnya latar mengalir mulus dari badan ke kedua telinga. Non-notch tetap memakai radius biasa (`border-radius:inherit`).
- **Pemeriksaan lapisan lain pada notch:** isi dasar (path), latar pulau (diperbaiki), kilau dan noda warna kaca (sudah memudar sebelum dinding), sapuan kilau (sudah dimask), bingkai/cahaya dalam (dimatikan di notch), dan bayangan (hanya di bawah, tidak menyentuh telinga). Tidak ada lapisan lain yang digambar hanya pada badan.

## Luti'o v1.5.4 — Perintah Identitas AI Diperbaiki + Lengkung Notch Lebih Jelas

### Diperbaiki
- **Identitas AI tidak terpakai (AI menjawab "Saya tidak mengetahui namamu").** Penyebab: renderer mengirim penanda `true` sebagai argumen kedua `A.ai`, sedangkan `main.js` memeriksa `o.persona`, jadi persona tidak pernah ikut terkirim. Kini `main.js` menerima keduanya dan persona dikirim lewat saluran **instruksi sistem** asli (`systemInstruction` untuk Gemini, pesan `system` untuk Groq/Cerebras/Mistral/OpenRouter) di `lib/net.js`, bukan lagi disisipkan di pesan pengguna. Isi persona juga dipertegas sebagai fakta yang harus dipakai.
- Riwayat percakapan di tab Tanya dikosongkan otomatis saat salah satu kolom identitas AI diubah, supaya jawaban lama ("tidak tahu namamu") tidak ditiru model.

### Baru
- **Lengkung sisi atas notch lebih jelas.** Telinga cekung kini ikut membesar mengikuti tinggi pulau (sampai 34px) dan dibuat 1,45x lebih lebar daripada tinggi, dengan kurva lebih landai. Tetap satu siluet dan menempel rapat di tepi layar. (`renderer.js` `notchFit`)

## Luti'o v1.5.3 — Notch Satu Siluet Menempel Sempurna, Dropdown di Dalam Pulau, Musik di Semua Isi Kapsul (gabungan 1.5.2 bagian 1–3 + perbaikan notch)

### Baru
- **Identitas AI di Pengaturan (Umum > Penyedia AI).** Isi *Nama AI*, *Namamu*, *Identitas dan kepribadian*, dan *Aturan dan perintah tetap* (mis. "jika ditanya namaku, jawab Daeng"). Teks itu disisipkan otomatis ke setiap pertanyaan di tab Tanya, jadi AI tidak lupa walau percakapan baru atau Luti'o diperbarui: tersimpan di berkas setelan, ikut dipertahankan saat "Atur ulang". Tidak dipakai untuk Terjemah. (`main.js` `persona()`/`withPersona()`, `settings.js`)
- **Pengejaan terjemahan.** Terjemah ke Jepang, Mandarin, Arab, Korea, Rusia, Thai, atau Hindi kini membalas tiga baris: terjemahan, pengejaan Latin (Romaji, Pinyin bertanda nada, dll), dan lafal ala Indonesia. Bisa dimatikan lewat sakelar *Pengejaan terjemahan*. Pilihan bahasa ditambah Korea, Rusia, Thai, Hindi. (`renderer.js` `trPrompt`)
- **"Luti'o saja", "Luti'o + jam", dan "Jam saja" kini juga menampilkan musik dan lirik** saat lagu diputar dan aturan lirik hidup, seperti Otomatis. Otomatis tidak berubah; Perekaman (REC) tetap paling utama. Robot "besar" hanya dipakai saat kapsul benar-benar hanya robot. (Bagian 2: `renderPill` memakai fungsi `mus()` bersama.)

### Diperbaiki
- **Dropdown "Tanya / Terjemah ke" dan bahasa muncul sebentar lalu hilang.** `<select>` bawaan membuka daftar sebagai jendela sistem di luar kotak pulau, sehingga pulau dianggap ditinggalkan dan menutup. Kini dropdown buatan berada **di dalam** pulau (`ddMake`, `.dd/.ddl`); `<select>` asli tetap jadi sumber nilai. Daftar menutup saat klik di luar, Esc, fokus hilang, atau pulau menutup. (Bagian 1)
- **Notch kini SATU siluet (badan + kedua telinga), bukan lagi tiga potongan.** Dulu telinga adalah dua elemen terpisah yang ditempel di samping badan, sehingga bisa muncul garis pembatas, beda warna/tepi saat efek kaca, dan telinga 14px menonjol di bawah kapsul mini (garis bocor). Kini satu path SVG (`#nsh`) menggambar seluruh bentuk: telinga cekung yang menyatu mulus dengan tepi layar, dinding samping, dan sudut bawah melengkung halus ala Apple (kurva kubik, sedikit lebih besar dari radius biasa). Path dihitung ulang tiap frame dari pegas ukuran yang sama dengan pulau, jadi selalu ikut animasi buka/tutup, ukuran mini (telinga mengecil otomatis), zoom, dan posisi kiri/kanan (telinga di sisi layar dihilangkan). Isi pulau (`#clip`) dipotong dengan bentuk badan yang sama. Pada efek kaca, seluruh siluet berwarna sama (`--islg`); bingkai tepi dan cahaya dalam khusus notch dimatikan, kilau memudar sebelum dinding. Tampilan non-notch, tema, dan animasi tidak diubah. (Bagian 3)

- **Celah di atas notch (tidak menempel bezel).** Telinga berupa lengkung yang bersinggungan datar dengan tepi layar, sehingga ujungnya menipis menjadi celah. Kini siluet menembus 3px ke atas tepi layar (dipotong jendela) dan lengkungnya sedikit lebih curam di tepi, jadi menempel rapat di semua resolusi/skala. Telinga dan sudut bawah juga dibuat lebih besar dan lebih melengkung (telinga maks 18px, sudut bawah 1,3x radius). (1.5.3)

### Teknis
- `renderer.js`: `notchFit()` (path siluet + clip-path `#clip`), dipanggil di `tick` dan `apply`. `style.css`: `#nsh`; elemen `.ear` dihapus dari `index.html` dan CSS. `glass.css`: blok "v1.5.2 bagian 3". `settings.js`/`i18n.js`: deskripsi pilihan Isi kapsul dan teks baru.

### Catatan
- Versi 1.5.2 tidak dirilis terpisah; seluruh isinya digabung ke 1.5.3.
- Belum dijalankan di Electron/Windows sungguhan; hanya dicek sintaks. Penyebab pasti garis di foto hanya bisa dipastikan di Windows (render kaca dan DPI bisa memberi sisa antialias 1 piksel).

## Luti'o v1.5.0 — Laptop ke HP & Selalu di Atas

### Ditambah
- **Kirim dari laptop ke HP.** Sebelumnya tab HP hanya menerima kiriman dari HP. Kini di tab HP ada kolom teks + tombol **Kirim teks** (Ctrl+Enter), tombol **Kirim file** (pilih beberapa file), dan **seret file** langsung ke tab HP. Bila Sambung HP belum menyala, otomatis dinyalakan dan QR muncul.
- Halaman di HP bagian **Dari laptop** memperbarui diri tiap 3 detik: file bisa diunduh, teks punya tombol **Salin**. File di Shelf tetap muncul di sana.
- Di laptop, deretan "Tersedia di HP" menampilkan kiriman terakhir (klik × untuk menarik kembali), dan muncul pemberitahuan saat HP selesai mengunduh file.
- **Pemberitahuan versi:** setelah Luti'o diperbarui, muncul satu pemberitahuan "Luti'o v1.5.0" berisi ringkasan yang baru (hanya sekali per versi).

### Diperbaiki
- **Pulau dan dock selalu di atas.** Windows bisa menurunkan jendela topmost bila ada jendela topmost lain, taskbar, atau menu Start naik. Luti'o kini menegaskan posisi teratas tiap 0,7 detik, seketika bila status topmost dicabut, setelah jendela tampil, dan saat layar berubah — tanpa merebut fokus dari aplikasi yang sedang dipakai. Pulau selalu di atas dock.

### Catatan
- Kiriman laptop ke HP hanya tersedia selama Sambung HP menyala dan dihapus saat dimatikan; HP dan laptop harus satu Wi-Fi.
- Fungsi lain tidak diubah.

## Luti'o v1.4.1 — Perbaikan Tanya & Terjemah (Gemini)

### Diperbaiki
- **Tanya dan Terjemah gagal walau kunci Gemini benar.** Penyebabnya model bawaan `gemini-2.0-flash` yang dimatikan Google pada 1 Juni 2026. Model bawaan kini `gemini-4-hydrogen` (satu-satunya Gemini 4 dengan kunci gratis).
- **Cadangan model otomatis.** Urutan coba: model yang terakhir berhasil, model di pengaturan, lalu `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`, `gemini-3.6-flash`. Model `gemini-2.0-*` dilewati, jadi pengaturan lama yang masih menyimpan model itu tidak perlu diubah. Galat 404 (model dimatikan), 403, dan 429 (model berbayar atau kuotanya habis) lanjut ke model berikutnya.
- **Pesan galat jelas:** kunci tidak valid, kunci ditolak, kuota habis/terlalu cepat, server sibuk, waktu habis, permintaan diblokir.
- Kunci Gemini dikirim lewat header (bukan di alamat URL); batas waktu 25 detik.

### Catatan
- Neon, Carbon, dan Argon hanya untuk kunci berbayar; bila mau memakainya, isi nama modelnya di `settings.json` (`model`).
- Fungsi lain tidak diubah.

## Luti'o v1.4.0 — Liquid Glass

### Ditambah
- **Tema Kaca:** Kaca Malam, Kaca Embun (terang), Kaca Senja, Kaca Giok. Efek kaca juga bisa dinyalakan untuk tema apa pun di Pengaturan > Tampilan > Efek kaca; Kebeningan kaca 20–90% (isi pulau tidak pernah kurang dari 55% pekat).
- **Pulau:** isi tembus pandang, tepi bias cahaya, kilau permukaan, cahaya lembut dari warna aksen yang bergeser pelan hanya saat panel terbuka; tab, tombol, kartu, input, slider, bar, ikon, dan robot bergaya kaca dengan animasi tekan memantul.
- **Dock, kotak cari, pratinjau jendela:** panel kaca dengan bingkai bias cahaya dan kilau (`glass-dock.css`).
- **Jendela Pengaturan:** mode kaca dengan latar gradien beraksen dan blur sungguhan, saklar bola mengilap, kartu dan tombol kaca (`glass-settings.css`). Petunjuk "Pilih area" juga berbentuk kaca.
- **Cair (bagian 3):** kilau mengikuti kursor di pulau dan dock; sapuan kilau satu kali setiap halaman pulau berganti; panel dan tab masuk dengan pegas kecil; OSD volume/kecerahan, animasi charger, dan alert bergaya kaca (`glass-fx.js`).
- **Hemat performa kaca** (Pengaturan > Tampilan): Otomatis (layar penuh, baterai 20% ke bawah tanpa charger, atau mode mini), Selalu hemat, atau Jangan hemat. Efek bergerak juga mati bila Windows meminta animasi dikurangi.

### Catatan
- Jendela Electron transparan tidak bisa mengaburkan desktop di belakangnya, jadi kaca pada pulau dan dock ditiru dengan tembus pandang + kilau; hanya jendela Pengaturan yang memakai blur sungguhan.
- Fungsi lain tidak diubah.

## Luti'o v1.3.3

### Diagnosis dari osd.log tahap 2 (v1.3.2-t2, build 22621)
- Kompilasi OH + UI Automation **berhasil** (`uia=True`), hook jendela aktif, `wmi=True`; pemicu WMI dan arm sampai. Tidak ada `GAGAL`/`GALAT`.
- Namun **tidak satu pun** baris `disembunyikan`, dan UIA mencatat `tidak ada kandidat dalam 1.5 dtk`. Artinya saat pil tampil tidak ada jendela `explorer`/`ShellHost`/`ShellExperienceHost` yang berubah menjadi terlihat. Inventaris diam juga tidak memuat jendela pil apa pun.
- Satu-satunya jendela layar-penuh yang dicloak shell dan bisa memuat pil adalah `Windows.UI.Core.CoreWindow [TextInputHost] 'Windows Input Experience' 1920x1080` (`cloaked=2` saat diam). Jendela itu **selalu diabaikan** (`Keep` memuat `TextInputHost`) di pemindai, hook, dan UIA. Ini kesimpulan dari eliminasi, bukan bukti langsung: pil belum pernah tertangkap sebagai jendela.
- Penyaring Why/Bad/Keep dan ukuran tidak diubah karena log tidak menunjukkan satu pun penolakan yang salah.

### Diperbaiki / ditambah
- **Jalur TextInputHost (baru).** Hanya dalam masa siaga (setelah pemicu kecerahan/volume), bila jendela itu di-uncloak: (1) digeser ke luar layar seketika oleh hook/pemindai (tanpa `Kill`/sembunyikan, sehingga bisa dipulihkan), (2) diverifikasi lewat UI Automation: harus memuat slider atau elemen bernama Brightness/Kecerahan/Volume; bila tidak, posisinya langsung dipulihkan (jadi panel emoji/keyboard sentuh tidak terganggu), (3) dipulihkan ke posisi asli saat jendela di-cloak lagi, saat siaga habis (+1,5 dtk), setelah maks. 15 dtk, atau saat skrip berhenti (`quit` dari Luti'o; fallback kill setelah 1,5 dtk). Pra-sembunyi **tidak** berlaku untuk jendela ini.
- **Bukti lebih lengkap saat gagal:** baris `tanpa-hasil: ... kandidat ditolak: ...` kini memuat hingga 8 kandidat dan juga mencatat TextInputHost yang di-uncloak. Baris baru: `tih-digeser(...)`, `disembunyikan (tih-uia ...)`, `tih-bukan-OSD ...`.
- Dari tahap 3 sebelumnya (ikut dalam patch ini): pengaturan `osdPre` (pra-sembunyi, default menyala), log ringkas, mode debug lewat berkas kosong `osd-debug.txt`.
- Versi 1.3.3. Fungsi kecerahan/volume, OSD pulau, dan `hideWinOsd` tidak diubah.

### Situs web (index.html, assets/style.css, assets/app.js, assets/og.png)
- **Tampilan situs dirancang ulang** dengan konsep "lembar spesifikasi": garis tipis, kolom bernomor (01-05), tabel fitur bergaris, tombol persegi. **Tanpa gradasi, tanpa efek blur/kaca, tanpa glow, tanpa teks berwarna-warni.** Wallpaper peraga kini bentuk datar warna solid; swatch tema dua warna solid; ikon dock warna solid.
- **Warna terstruktur:** 3 netral (kertas `#F3F1EC`, tinta `#161616`, abu `#5E5B54`) + 1 aksen (`#C93600`) hanya untuk tombol utama, penanda nomor, bullet, dan garis bawah judul.
- **Huruf:** judul Archivo, isi IBM Plex Sans, label IBM Plex Mono (menggantikan Fraunces/Instrument Sans/DM Mono).
- **Meta tag:** description, keywords, robots, canonical, hreflang, theme-color, color-scheme, Open Graph (`og:*` lengkap), Twitter Card, apple-touch-icon, dan JSON-LD `SoftwareApplication`. Gambar bagikan `assets/og.png` (1200x630, datar). URL kanonis memakai `https://engyourbae.github.io/Luti-o/`; ubah bila domain situs berbeda.
- Fungsi situs (demo pulau, bahasa ID/EN, tautan unduh) tidak diubah.

### Catatan jujur
- **Belum teruji di Windows.** Hipotesis TextInputHost belum terbukti; bila salah, log akan menampilkan `tanpa-hasil` dengan daftar kandidat (aktifkan `osd-debug.txt` untuk rinci) dan tidak ada yang rusak. Belum diketahui apakah Windows membiarkan jendela itu digeser atau memposisikannya ulang sendiri. Bila TextInputHost terlihat macet/emoji panel salah tempat, matikan lewat mematikan "Sembunyikan OSD" atau mulai ulang `TextInputHost.exe`.
- Lulus `node --check`, render skrip ASCII murni, keseimbangan kurung C#, dan pemeriksaan C# 5 manual; tidak bisa dikompilasi di sini.

## Luti'o v1.3.2 — Tahap 3 dari 3 (isi sebelumnya)

### Catatan jujur
- **Tahap ini dikerjakan TANPA `osd.log`/`osd-host.txt` hasil tahap 2** (log yang tersedia masih dari v1.3.1). Karena itu penyaring (Why/Bad/Keep, ukuran, pita vertikal) dan nama elemen UIA **sengaja tidak diubah**: tidak ada bukti untuk mengubahnya. Tahap 2 sudah menyimpan semua bukti yang dibutuhkan; bila pil masih muncul, kirim `osd.log` (aktifkan mode debug di bawah) dan `osd-host.txt`.
- Belum teruji di Windows sungguhan. Hanya lulus `node --check`, render skrip PowerShell (ASCII murni, tanpa sisa `${}`), dan pemeriksaan C# 5 manual.

### Ditambah
- **Pengaturan baru `osdPre` ("pra-sembunyi", default menyala)** di Pengaturan, tepat di bawah "Sembunyikan OSD volume/kecerahan Windows". Mematikannya menghentikan penyembunyian dini; penyembunyian saat siaga (pemicu tombol/WMI) dan hook tetap bekerja. Efek samping bila menyala: indikator Windows lain yang memakai jendela yang sama (mis. Caps Lock) ikut tersembunyi. Pengaturan `hideWinOsd` tidak diubah.
- **Log ringkas (default).** `osd.log` hanya memuat baris awal, setiap `disembunyikan (...)`, `GAGAL/GALAT`, dan satu baris `tanpa-hasil: ... kandidat ditolak: ...` bila sebuah pemicu selesai tanpa ada jendela yang disembunyikan (berisi maks. 4 kandidat beserta alasan penolakannya). Inventaris, dump anak-jendela, baris `abaikan`/`uia-lewati`/`pemicu ... diterima` tidak ditulis lagi.
- **Mode debug:** buat berkas kosong `osd-debug.txt` di folder data Luti'o (folder yang sama dengan `osd.log`), lalu mulai ulang Luti'o untuk log rinci seperti tahap 2. Hapus berkasnya untuk kembali ke mode ringkas.
- Reset pembelajaran: hapus `osd-host.txt` bila host yang tersimpan salah.

### Tidak diubah
- Fungsi kecerahan/volume, OSD pulau, pengaturan `hideWinOsd`.

## Luti'o v1.3.2 — Tahap 2 dari 3 (isi sebelumnya)

### Diperbaiki / ditambah (tahap 2, di atas tahap 1)
- **Celah balapan ditutup: pil tidak lagi sempat tampil sebelum pemicu WMI/arm sampai.** Tiga lapis, dari yang paling aman:
  1. *Pelacak perubahan* (tahap 1) tetap melihat ke belakang 1,5 dtk, jadi pil yang muncul sebelum pemicu tetap ketahuan begitu pemicu tiba. Kelemahannya: pil tetap terlihat selama jeda pemicu (puluhan-ratusan ms).
  2. **Hook peristiwa jendela** (baru): `SetWinEventHook` (SHOW + UNCLOAKED) di thread C# sendiri dengan pompa pesan. Jendela OSD yang dikenal disembunyikan dalam hitungan milidetik setelah ditampilkan Windows, tanpa menunggu putaran pemindai atau pemicu.
  3. **Pra-sembunyi** (baru): host OSD yang pernah dikenali (HWND sama, atau jendela baru dengan tanda tangan `kelas|proses|ukuran` sama dan bentuk OSD) disembunyikan saat tampil walau belum ada pemicu. Tanda tangan disimpan di `osd-host.txt` (folder data Luti'o) sehingga berlaku sejak penekanan tombol pertama pada peluncuran berikutnya.
  - Opsi yang **tidak** dipilih: memindai tiap 1-2 ms terus-menerus (boros CPU, tetap ada celah) dan menyembunyikan semua jendela explorer baru tanpa syarat (berisiko menyentuh menu/flyout lain).
  - Konsekuensi pra-sembunyi: flyout lain yang memakai host yang sama (mis. indikator Caps Lock/mode pesawat bila Windows memakai host itu) ikut tersembunyi selama OSD Luti'o aktif. Penekanan pertama setelah instalasi baru (belum ada tanda tangan) tetap bergantung pada lapis 1-2.
- **Deteksi cadangan lewat UI Automation** (baru): dijalankan sekali per pemicu baru (bukan tiap "arm"), di thread terpisah sehingga pemindai tidak tertahan, dan hanya bila belum ada jendela yang disembunyikan pada pemicu itu. Mencari elemen bernama/AutomationId `Brightness`/`Kecerahan`/`Volume` di dalam jendela tingkat-atas milik `explorer`/`ShellHost`/`ShellExperienceHost` yang terlihat, di tengah layar, tanpa bilah judul, dan baru muncul; jendela itu disembunyikan (`Kill`) dan dicatat. Jendela Luti'o, Mulai, Pencarian, Pengaturan, taskbar, menu, File Explorer, dan Quick Settings (di kanan, bukan tengah) tidak disentuh. Bila UI Automation gagal dikompilasi, penyembunyi tetap jalan tanpa cadangan ini.
- **Tinjauan tahap 1:** semua skrip kini ASCII murni. Tahap 1 memuat tanda kutip pintar (`'`) di string PowerShell; skrip ditulis UTF-8 tanpa BOM sehingga PowerShell 5.1 membacanya sebagai ANSI dan kebetulan lolos, tetapi akan rusak bila BOM ditambahkan. Kode C# dipindah ke `String.raw` sehingga tidak ada lagi escape `"` yang rawan salah; tidak ada konstruksi C# 6 (`?.`, interpolasi, `out var`). Daftar log kini aman antar-thread (`Drain()`), dan kegagalan kompilasi dicatat lengkap di `osd.log` (`GAGAL kompilasi OH: ...`) alih-alih diam.
- Fungsi kecerahan/volume, OSD pulau, dan pengaturan `hideWinOsd` tidak diubah.

### Diagnosis
- `osd.log` diawali `OSD v1.3.2-t2 mulai ... uia=True pre=True tanda-tangan=N`, lalu `hook-jendela aktif`, `inventaris ...`, lalu per kejadian: `disembunyikan (perubahan|host-ulang|hook|hook-baru|tanda-tangan|uia ...)`, `abaikan[alasan] ...`, `uia-lewati[alasan] ...`, `uia-tanpa-kecocokan ...`.
- Bila pil masih muncul, kirim `osd.log` dan `osd-host.txt`.

### Catatan
- **Belum teruji di Windows sungguhan.** Hanya lulus `node --check`, render skrip (tanpa sisa `${}`/non-ASCII, tanda kurung seimbang), dan pemeriksaan C# 5 manual. Kompilasi C# oleh PowerShell 5.1, perilaku hook, dan nama elemen UI Automation (bahasa Windows bisa memengaruhi) hanya bisa dibuktikan di PC Anda lewat `osd.log`.

## Luti'o v1.3.2 — Tahap 1 dari 3 (isi sebelumnya)

### Diperbaiki
- **Akar masalah pil kecerahan/volume Windows 11 yang tetap muncul.** `osd.log` v1.3.1 membuktikan kode "overlay WorkerW" (v1.3.0/v1.3.1) tidak pernah berjalan: ia mencari gaya jendela `0x08000020`, sedangkan WorkerW asli di PC ini `ex=0x80` (itu jendela wallpaper/desktop, bukan pil). Kode mati itu dihapus.
- Penyembunyi OSD ditulis ulang berbasis **perubahan keadaan jendela**: semua jendela tingkat-atas dilacak (terlihat/tersembunyi, cloaked, posisi); jendela tanpa bilah judul yang muncul, di-uncloak, atau berpindah sekitar saat kecerahan/volume berubah, berada di tengah layar, dan bukan taskbar/menu/Mulai/Pencarian/Luti'o, disembunyikan. Host yang sudah dikenali disembunyikan lagi setiap tampil selama siaga. Fungsi kecerahan/volume dan OSD pulau tidak diubah.
- Pemindai anak-jendela (v1.2.9) dihapus karena tidak pernah menemukan apa pun; diganti dump anak-jendela pada jendela shell yang diabaikan.

### Diagnosis
- `osd.log` diawali `OSD v1.3.2-t1 mulai`, lalu `inventaris ...` (jendela shell, termasuk yang tersembunyi), `disembunyikan (perubahan|host-ulang) ...`, dan `abaikan[alasan] ...` untuk jendela yang berubah tetapi tidak disembunyikan. Bila pil masih muncul, kirim `osd.log` (tahap 2 memakainya untuk menargetkan jendela yang tepat).

### Catatan
- Belum teruji di Windows sungguhan; hanya lulus `node --check` dan pemeriksaan sintaks C# manual (C# 5, kompiler PowerShell 5.1).

## Luti'o v1.3.1

### Diperbaiki
- **Pil kecerahan/volume Windows 11 (kapsul putih di atas taskbar) masih sempat tampil.** Overlay layar penuh `explorer` (`WorkerW`) sebelumnya baru disembunyikan setelah pemicu kecerahan masuk, sehingga pil sempat terlihat (~1 dtk), lalu overlay dipulihkan dan disembunyikan lagi sehingga berkedip. Kini overlay disembunyikan terus selama OSD Luti'o aktif dan tidak dipulihkan selama skrip hidup (Explorer menampilkannya kembali sendiri saat Luti'o berhenti). Fungsi kecerahan/volume tetap berjalan.

### Diagnosis
- `osd.log` diawali `OSD v1.3.1 mulai ...` dan mencatat baris `diagnostik-shell ...` untuk jendela shell lain saat siaga. Bila pil masih muncul, kirim `osd.log` terbaru.

### Catatan
- Belum teruji di Windows sungguhan; lulus `node --check`.

## Luti'o v1.3.0

### Diperbaiki
- **Kedipan mata kini mulus, tidak lagi langsung berubah jadi lengkung gelap.** Kedip lama hanya cross-fade mata ke bentuk lengkung (~100 ms) sehingga terlihat seperti "klik". Kini kelopak atas turun dan kelopak bawah naik menuju tengah sampai bertemu, tertutup sesaat, lalu membuka lagi sedikit lebih pelan (kedip normal ~260 ms, kedip ngantuk ~440 ms). Berlaku untuk mata robot dan mata mode mini. Kedip ganda diberi jeda lebih lega, dan satu kedip tidak bisa menimpa kedip yang sedang berjalan.
- **Pil kecerahan/volume Windows 11 (kapsul putih di atas taskbar) masih muncul di samping OSD pulau.** `osd.log` v1.2.11 menunjukkan pil tidak pernah ditemukan sebagai jendela baru: satu-satunya kandidat adalah jendela overlay layar penuh milik `explorer` (kelas `WorkerW`, gaya NOACTIVATE + TRANSPARENT, tidak aktif) yang sejak awal dikecualikan (kelas `WorkerW` ada di daftar pengecualian dan ukurannya melebihi batas 95%). Kini, selama masa siaga setelah kecerahan/volume berubah, overlay itu disembunyikan, lalu dipulihkan otomatis (`SW_SHOWNOACTIVATE`) begitu masa siaga habis sehingga keadaan semula (terlihat, transparan, tembus klik) kembali.
- Pemindai OSD kini membungkus setiap pemindaian dengan `try/catch`; galat dicatat di `osd.log` (`GALAT Scan: ...`, maks. 5 baris) alih-alih berhenti diam-diam.

### Diagnosis
- `osd.log` kini diawali `OSD v1.3.0 mulai ...`. Saat overlay disembunyikan tercatat satu baris `overlay-OSD disembunyikan ...` beserta daftar jendela anaknya (`anak=kelas:ukuran`). Bila pil putih masih muncul, kirim isi `osd.log` terbaru.

### Catatan
- Belum teruji di Windows sungguhan (tidak ada Windows di lingkungan pengembangan); lulus `node --check`. Perbaikan OSD bergantung pada dugaan bahwa pil digambar di dalam overlay `WorkerW` tersebut, dugaan yang didasarkan pada `osd.log` dari ASUS Vivobook Windows 11 build 22621.
- Versi lengkap sebelumnya ada di bawah.

## Luti'o v1.2.12

### Diperbaiki
- **Pil kecerahan/volume Windows (kapsul di atas taskbar) kini disembunyikan dengan cara baru, tidak lagi menebak ukuran/kelas jendela.** Penyembunyi OSD dibangun ulang: (1) host OSD pasti (`NativeHWNDHost` / `XamlExplorerHostIslandWindow` milik `explorer` di tengah-bawah layar, sampai 70% layar) langsung disembunyikan; (2) berbasis pemicu: begitu kecerahan/volume berubah (peristiwa WMI `WmiMonitorBrightnessEvent`, perubahan yang dilaporkan proses audio, atau tombol volume Luti'o), jendela BARU tanpa bilah judul di area tengah-bawah selama 3 dtk disembunyikan, apa pun kelas, proses, ukuran, atau judulnya (termasuk OSD buatan ASUS/OEM). Jendela aplikasi biasa, jendela Luti'o sendiri, Menu Mulai/Pencarian/Pengaturan, dan menu/taskbar tidak disentuh. Pemindaian 8 ms saat siaga (sebelumnya 12-40 ms).
- **Dock: aplikasi yang disematkan lewat pencarian kadang tidak bisa dibuka dan hanya berupa huruf.** Aplikasi Win32 dari Menu Mulai punya AppID `{GUID}\...\app.exe` (bukan `paket!app`) sehingga tidak dikenali sebagai target buka maupun sumber ikon. Kini AppID diubah ke jalur nyata bila ada; bila tidak, aplikasi dibuka lewat `shell:AppsFolder` dan ikonnya diambil dari shell.
- **Dock: ikon kini sama dengan taskbar.** Pembantu ikon baru memakai shell Windows (`IShellItemImageFactory`) untuk petak aplikasi Store/UWP dan jalur file, serta mengekstrak ikon khusus pada pintasan (mis. avatar profil Chrome). Urutan: petak UWP -> ikon khusus pintasan -> ikon exe -> item AppsFolder -> pintasan itu sendiri; huruf hanya muncul bila semuanya gagal.
- **Dock: semua pin taskbar ikut tampil.** Beberapa pin dengan exe yang sama (mis. beberapa profil Chrome) tidak lagi digabung menjadi satu. Pin Store/UWP (yang tidak punya file pintasan, hanya ada di registri `Taskband`) kini ikut ditarik, dan urutan dock mengikuti urutan taskbar bila terbaca.
- **Dock: klik pada aplikasi yang sudah terbuka lebih andal.** Fokus jendela memakai `AttachThreadInput` (tidak menjadi sekadar kedip di taskbar); bila jendelanya sudah tidak ada atau gagal difokuskan, aplikasi dibuka ulang lewat pintasannya.

### Catatan
- `osd.log` kini diawali baris `OSD v1.2.2 mulai ...` (bukti versi baru yang berjalan), mencatat setiap penyembunyian (`disembunyikan (host|pemicu) ...`) dan jendela baru yang tidak disembunyikan (`kandidat ...`).
- Belum teruji di Windows sungguhan (tidak ada Windows di lingkungan pengembangan); lulus `node --check` dan uji logika dock/AUMID di Node.

## Luti'o v1.2.1

### Diperbaiki
- **Pil kecerahan/volume Windows tampil ganda** (muncul di bawah, di samping OSD Luti'o di atas): host OSD Windows ternyata berukuran 628x461, lebih besar dari kapsul yang tampak, sehingga selalu dibuang filter ukuran penyembunyi OSD (tinggi maks. 400). Kini jendela host OSD (`NativeHWNDHost` / `XamlExplorerHostIslandWindow`) milik `explorer` yang berada di tengah-bawah layar disembunyikan sampai ukuran 1400x700. Quick Settings dan Notification Center (di kanan) tidak terpengaruh.
- Jendela kecil berjudul di tengah-bawah milik proses shell Windows (`explorer`, `ShellExperienceHost`, `ShellHost`, `StartMenuExperienceHost`, `SearchHost`, `SystemSettings`) kini ikut disembunyikan; jendela File Explorer biasa dikecualikan. Jendela aplikasi pengguna tidak disentuh.
- Pemindaian dipercepat menjadi 12 ms selama 1,5 dtk setelah OSD terdeteksi, sehingga pil tidak sempat berkedip.

### Diagnosis
- `osd.log` kini mencatat semua jendela yang dilewati (kelas, proses, judul, ukuran, posisi; maks. 80 baris tanpa duplikat) dan jendela besar di tengah-bawah yang mungkin OSD (`kandidat-besar`). Bila pil Windows masih muncul, kirim isi `osd.log`.

## Luti'o v1.2.0

### Baru
- Animasi kapsul/notch mulus (pegas critically-damped, ukuran dibulatkan ke piksel perangkat, render tab ditunda 24 ms).
- Alas dock/taskbar berwarna sesuai tema, selebar layar.
- Mata hidup: kedipan nyata dari tengah dengan interval acak, ekspresi acak (lihat kiri/kanan, berpikir, senyum, senang, marah, lelah/menguap, terkejut) untuk robot dan mata mode mini.
- Opsi "Mata mengikuti kursor" (Pengaturan, default hidup).

## Luti'o v1.1.10

### Diperbaiki
- **Pil kecerahan Windows tampil ganda**: pil kecerahan ternyata berupa jendela `NativeHWNDHost` yang punya judul sehingga selalu dilewati. Kini jendela berjudul juga disembunyikan bila berbentuk pil OSD (kecil, tengah-bawah layar utama); judulnya dicatat di `osd.log`.

## Luti'o v1.1.9

### Diperbaiki
- **Pil kecerahan Windows tampil ganda**: penyembunyi OSD kini juga menyembunyikan jendela kecil tanpa judul di tengah-bawah layar milik explorer/ShellExperienceHost (pil kecerahan). Jendela serupa dari program lain hanya dicatat di `osd.log` ("OSD kandidat").

## Luti'o v1.1.8

### Diperbaiki
- **Volume**: ID komponen audio Windows (CLSID MMDeviceEnumerator) salah sejak awal sehingga volume tidak bisa dibaca maupun diatur (galat "Class not registered" di aud.log). Sudah dibetulkan: slider, scroll, dan tombol volume fisik mengatur volume asli, taskbar ikut berubah, dan OSD tampil di pulau.
- Tombol volume fisik kembali ditangkap Luti'o agar pil volume Windows tidak muncul.

## Luti'o v1.1.7

### Diperbaiki
- **OSD volume Windows tidak tersembunyi**: skrip penyembunyi memakai variabel `Skip` yang tidak dideklarasikan, sehingga kompilasi C# gagal diam-diam dan penyembunyian tidak pernah berjalan. Sekarang dideklarasikan.

## Luti'o v1.1.6

### Diperbaiki
- **OSD volume Windows (pil di bawah)**: kini dipindahkan keluar layar lalu disembunyikan, dan batas ukuran jendela dilonggarkan. OSD volume ditampilkan di pulau Luti'o (ikon, bar, angka), tampil sedikit lebih lama (2,2 dtk).

## Luti'o v1.1.5

### Diperbaiki
- **Tombol volume fisik**: Luti'o tidak lagi menangkap tombol volume. Windows yang mengubah volume (volume asli dan slider taskbar ikut naik/turun), Luti'o hanya membaca perubahannya dan menampilkan OSD di pulau. Sebelumnya angka di pulau berubah tetapi volume Windows tidak.

## Luti'o v1.1.4

### Diperbaiki
- **Glitter (kedip)**: kapsul, ikon, tab, dan dock tidak lagi menulis ulang isi yang sama; perpindahan isi hanya memudar.
- **Volume**: proses audio kini membaca perintah tanpa menunggu, sehingga slider, scroll kapsul, dan tombol volume laptop berfungsi; OSD volume tampil di pulau. Bila proses audio tidak menerapkan volume, ada cadangan otomatis. Diagnosis di `aud.log`.
- **Dock menggantikan taskbar**: ruang kerja Windows disisihkan seperti taskbar, jadi jendela maksimal berhenti di atas dock (tombol bawah aplikasi tidak tertutup). Dengan "Sembunyikan taskbar Windows", dock rata dengan tepi bawah layar. Pemulihan saat Luti'o keluar atau crash.

### Baru
- **Tampilkan lirik** (Pengaturan → Musik & Lirik): matikan agar kapsul hanya menampilkan robot yang ikut bermain musik dan judul lagu, tanpa mengunduh lirik.

### Catatan
- Pembaruan otomatis untuk versi installer; versi portable hanya memberi tahu.
- Aplikasi belum bertanda tangan kode: SmartScreen bisa muncul. Klik **Info lebih lanjut → Tetap jalankan**.
