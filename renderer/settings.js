// Luti'o — jendela pengaturan (kode & tampilan sendiri). Halaman dirakit dari skema; perubahan langsung tersimpan & diterapkan ke pulau.
(() => {
  "use strict";
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const CITY = { Jakarta: [-6.2088, 106.8456], Bandung: [-6.9175, 107.6191], Surabaya: [-7.2575, 112.7521], Semarang: [-6.9667, 110.4167], Yogyakarta: [-7.7956, 110.3695], Medan: [3.5952, 98.6722], Palembang: [-2.9761, 104.7754], Makassar: [-5.1477, 119.4327], Pontianak: [-0.0263, 109.3425], Banjarmasin: [-3.3186, 114.5944], Balikpapan: [-1.2379, 116.8529], Denpasar: [-8.6705, 115.2126], Manado: [1.4748, 124.8421], Padang: [-0.9471, 100.4172], Pekanbaru: [0.5071, 101.4478], Batam: [1.0456, 104.0305], Bandar_Lampung: [-5.3971, 105.2668], Malang: [-7.9666, 112.6326], Aceh: [5.5483, 95.3238], Jayapura: [-2.5337, 140.7181], Kuala_Lumpur: [3.139, 101.6869], Mataram: [-8.5833, 116.1167], Kupang: [-10.1772, 123.607], Ambon: [-3.6954, 128.1814], Samarinda: [-0.5022, 117.1536] };
  const PRESET = [["Word", "winword"], ["Excel", "excel"], ["PowerPoint", "powerpnt"], ["Outlook", "outlook"], ["OneNote", "onenote"], ["Photoshop", "photoshop"]];
  const THEMES = LTHEMES.list.map(t => [t.id, t.n, t.g ? `linear-gradient(135deg,rgba(255,255,255,.65),${t.isl} 68%)` : t.isl, t.acc]);
  const ACCS = [["", "Bawaan tema", "linear-gradient(135deg,#888,#ddd)"], ["#ffffff", "Putih", "#ffffff"], ["#3d8bff", "Biru", "#3d8bff"], ["#7cf7ff", "Cyan Stark", "#7cf7ff"], ["#4ade80", "Hijau", "#4ade80"], ["#ff4d4d", "Merah", "#ff4d4d"], ["#ffc83d", "Emas", "#ffc83d"], ["#ff9f43", "Oranye", "#ff9f43"], ["#ff9ec4", "Pink", "#ff9ec4"], ["#c4a1ff", "Ungu", "#c4a1ff"]];
  const accCards = ACCS.map(([v, n, c]) => [v, n, `<span class="sw2"><i style="background:${c};width:34px"></i></span>`]);
  const prevPos = p => `<span class="scr"><i class="pl ${p}"></i></span>`;

  /* skema: t = jenis kontrol */
  const PAGES = [
    { id: "umum", ic: "sliders", name: "Umum", sub: "Bahasa, layar, dan akun layanan.", items: [
      { t: "select", k: "lang", label: "Bahasa", desc: "Bahasa tampilan pulau.", opts: [["id", "Indonesia"], ["en", "English"]] },
      { t: "toggle", k: "autostart", label: "Mulai bersama Windows", desc: "Pulau langsung muncul setelah masuk Windows." },
      { t: "monitor", k: "monitor", label: "Monitor", desc: "Layar tempat pulau dan dock tampil." },
      { t: "toggle", k: "sysLight", label: "Pantau sistem ringan", desc: "Mengurangi seringnya Luti'o memeriksa baterai dan kecerahan lewat WMI. Membantu jika suara speaker terdengar pecah saat Luti'o berjalan. Berlaku setelah Luti'o dimulai ulang." },
      { t: "toggle", k: "clipOn", label: "Riwayat clipboard", desc: "Simpan 30 salinan terakhir di tab Klip. Hanya di komputer ini." },
      { t: "password", k: "geminiKey", label: "Kunci Gemini", desc: "Untuk tab Tanya & Terjemah. Gratis di aistudio.google.com. Disimpan lokal.", ph: "AIza…", stack: true },
      { t: "select", k: "geminiMode", label: "Gaya Gemini", desc: "Cepat: model ringan dengan berpikir singkat, jawaban dalam hitungan detik. Pintar: model besar dengan berpikir penuh, jawaban lebih dalam tetapi bisa lambat.", opts: [["fast", "Cepat (disarankan)"], ["smart", "Pintar"]] },
      { t: "password", k: "groqKey", label: "Kunci Groq (opsional)", desc: "Sangat cepat dan gratis tanpa kartu kredit: console.groq.com/keys. Dipakai lebih dulu bila diisi, Gemini jadi cadangan.", ph: "gsk_…", stack: true },
      { t: "password", k: "cerebrasKey", label: "Kunci Cerebras (opsional)", desc: "Gratis dan cepat: cloud.cerebras.ai.", ph: "csk-…", stack: true },
      { t: "password", k: "mistralKey", label: "Kunci Mistral (opsional)", desc: "Paket gratis: console.mistral.ai.", ph: "kunci Mistral", stack: true },
      { t: "password", k: "openrouterKey", label: "Kunci OpenRouter (opsional)", desc: "Hanya model berlabel gratis (:free); kuota harian kecil: openrouter.ai/keys.", ph: "sk-or-…", stack: true },
      { t: "select", k: "aiPrimary", label: "Penyedia AI utama", desc: "Otomatis: Groq, Cerebras, Gemini, Mistral, OpenRouter (yang kuncinya diisi). Bila satu gagal atau habis kuota, Luti'o pindah ke berikutnya.", opts: [["auto", "Otomatis (tercepat dulu)"], ["gemini", "Gemini"], ["groq", "Groq"], ["cerebras", "Cerebras"], ["mistral", "Mistral"], ["openrouter", "OpenRouter"]] },
      { t: "aitest" },
      { t: "text", k: "aiName", label: "Nama AI", desc: "Nama yang dipakai AI di tab Tanya, mis. \"Luti\". Kosong = bawaan model. Tersimpan permanen, tidak hilang saat update.", ph: "mis. Luti", stack: true },
      { t: "text", k: "aiUser", label: "Namamu", desc: "AI akan menjawab ini bila ditanya \"siapa namaku?\" dan menyapamu dengan nama itu.", ph: "nama panggilanmu", stack: true },
      { t: "textarea", k: "aiIdentity", label: "Identitas dan kepribadian", desc: "Siapa AI itu dan gayanya, mis. \"Asisten pribadi Daeng di Luti'o, ramah, santai, jawab singkat.\"", ph: "Identitas, peran, gaya bicara…", stack: true },
      { t: "textarea", k: "aiRules", label: "Aturan dan perintah tetap", desc: "Apa yang harus dilakukan AI, mis. \"Jika ditanya namaku, jawab Daeng. Selalu jawab dalam bahasa Indonesia.\" Berlaku untuk Tanya (bukan Terjemah).", ph: "Satu aturan per baris…", stack: true },
      { t: "toggle", k: "trSpell", label: "Pengejaan terjemahan", desc: "Terjemah ke Jepang, Mandarin, Arab, Korea, Rusia, Thai, atau Hindi ikut menampilkan pengejaan huruf Latin (Romaji/Pinyin dll) dan lafal ala Indonesia." },
      { t: "buttons", label: "Keluar", desc: "Menutup Luti'o dan mengembalikan taskbar.", btns: [["quit", "Keluar dari Luti'o", "danger"]] }
    ] },
    { id: "tampilan", ic: "palette", name: "Tampilan", sub: "Warna, bentuk, ukuran, dan letak pulau.", items: [
      { t: "cards", k: "theme", label: "Tema", desc: "Warna pulau, tombol, dan dock ikut berubah. Ada gaya Luti'O, Matcha, Arc Reactor, J.A.R.V.I.S, putih, biru, hijau, dan lainnya.", cols: 4, opts: THEMES.map(([v, n, a, b]) => [v, n, `<span class="sw2"><i style="background:${a}"></i><i style="background:${b}"></i></span>`]) },
      { t: "toggle", k: "glass", label: "Efek kaca (Liquid Glass)", desc: "Tampilan kaca ala Apple di pulau: isi tembus pandang, kilau di tepi, permukaan bening di tombol dan kartu. Otomatis aktif pada tema Kaca; di sini bisa dinyalakan untuk tema apa pun." },
      { t: "range", k: "glassLvl", label: "Kebeningan kaca", desc: "Makin tinggi makin tembus pandang. Isi pulau tidak pernah kurang dari 55% pekat agar teks tetap terbaca.", min: 20, max: 90, step: 5, unit: "%" },
      { t: "range", k: "glassFrost", label: "Keburaman kaca (gel)", desc: "Makin tinggi makin buram dan susu seperti kaca gel: warna lebih pekat, kabut putih di dalam, pendar lembut di tepi. Berlaku di pulau, dock, panel, dan jam layar.", min: 0, max: 100, step: 5, unit: "%" },
      { t: "range", k: "glassGel", label: "Kekentalan gel", desc: "Kuat-lemahnya pendar dalam di tepi atas dan bawah yang membuat kaca terasa kenyal seperti gel.", min: 0, max: 100, step: 5, unit: "%" },
      { t: "select", k: "glassEco", label: "Hemat performa kaca", desc: "Mematikan cahaya bergerak, kilau kursor, dan sapuan kilau. Otomatis: aktif saat layar penuh, baterai 20% ke bawah tanpa charger, atau mode mini. Selalu: tanpa efek bergerak. Efek bergerak juga mati bila Windows meminta animasi dikurangi.", opts: [["auto", "Otomatis"], ["always", "Selalu hemat"], ["never", "Jangan hemat"]] },
      { t: "cards", k: "accent", label: "Warna aksen", desc: "Menimpa warna tombol dan mata robot dari tema.", cols: 5, opts: accCards },
      { t: "color", k: "accent", label: "Warna aksen kustom", desc: "Pilih warna sendiri.", def: "#f5e9d7" },
      { t: "color", k: "eyeColor", label: "Warna mata robot", desc: "Mata Luti'o. Kosongkan lewat tombol di samping untuk ikut tema.", def: "#f5e9d7" },
      { t: "buttons", label: "Kembalikan warna", desc: "Hapus aksen dan warna mata kustom.", btns: [["accReset", "Ikut tema"]] },
      { t: "cards", k: "pillMode", label: "Isi kapsul", desc: "Apa yang tampil saat pulau kecil. Mode Otomatis berganti sesuai aktivitas. Pada semua pilihan, musik dan lirik tetap tampil di kapsul saat lagu diputar, selama Tampilkan lirik dan Lirik di kapsul aktif.", cols: 4, opts: [["auto", "Otomatis", "<small>Musik, lirik, timer, sholat, jam.</small>"], ["robot", "Luti'o saja", "<small>Robot Luti'o; berganti ke musik dan lirik saat lagu diputar.</small>"], ["robotclock", "Luti'o + jam", "<small>Robot dan jam; berganti ke musik dan lirik saat lagu diputar.</small>"], ["clock", "Jam saja", "<small>Jam; berganti ke musik dan lirik saat lagu diputar.</small>"]] },
      { t: "cards", k: "shape", label: "Bentuk", desc: "Notch meniru takik Apple: rata di tepi atas dengan lengkung cekung di kedua sisi.", cols: 2, opts: [["notch", "Notch", '<span class="shp notch"></span>'], ["pill", "Kapsul", '<span class="shp pill"></span>']] },
      { t: "cards", k: "bgImg", label: "Latar pulau", desc: "Gambar lembut di belakang panel yang terbuka.", cols: 4, opts: LTHEMES.BGN.map(([v, n]) => [v, n, `<span class="sw2" style="height:26px;border-radius:8px;background:${(LTHEMES.BG[v] || "#333").replace("url(wp-nusa.webp) center/cover", "linear-gradient(135deg,#2a6,#36c)")},#222"></span>`]) },
      { t: "toggle", k: "sizeAuto", label: "Ukuran otomatis sesuai layar", desc: "Luti'o menghitung ukuran dari resolusi dan skala layar (DPI). Layar besar atau resolusi tinggi otomatis mendapat pulau lebih besar. Nilai yang dipakai tampil di bawah." },
      { t: "range", k: "size", label: "Ukuran pulau", desc: "Skala seluruh pulau, 75–200%. Dipakai bila ukuran otomatis mati.", min: 75, max: 200, step: 5, unit: "%" },
      { t: "cards", k: "pos", label: "Letak pulau", desc: "Kiri atau kanan membantu menjauh dari judul dokumen dan tab.", cols: 3, opts: [["left", "Kiri atas", prevPos("l")], ["center", "Tengah", prevPos("c")], ["right", "Kanan atas", prevPos("r")]] }
    ] },
    { id: "perilaku", ic: "pointer", name: "Perilaku", sub: "Kapan pulau tampil dan bagaimana ia bersikap.", items: [
      { t: "cards", k: "openMode", label: "Cara membuka pulau", cols: 2, opts: [["hover", "Sentuh", '<small>Pulau terbuka saat kursor menyentuhnya.</small>'], ["click", "Klik", '<small>Saat disentuh pulau hanya membesar sedikit; klik baru membuka penuh. Tidak salah sentuh tab atau tombol tutup di bawahnya.</small>']] },
      { t: "cards", k: "vis", label: "Kapan pulau tampil", cols: 4, opts: [["always", "Selalu tampil", '<small>Pulau selalu ada di layar.</small>'], ["activity", "Saat ada aktivitas", '<small>Muncul saat ada musik, timer, atau notifikasi.</small>'], ["mini", "Diperkecil", '<small>Pulau selalu tampil sebagai kapsul mata kecil. Ukurannya diatur di bawah.</small>'], ["hidden", "Sembunyikan", '<small>Pulau hilang. Buka lewat ikon tray.</small>']] },
      { t: "range", k: "miniSize", label: "Ukuran mode kecil", desc: "Ukuran kapsul mata untuk mode Diperkecil dan aturan per aplikasi \"Kecil\". 100% = ukuran bawaan; turunkan agar lebih kecil lagi. Disentuh tetap membuka pulau seperti biasa.", min: 40, max: 150, step: 5, unit: "%" },
      { t: "toggle", k: "hideFs", label: "Sembunyi saat layar penuh", desc: "Pulau dan dock hilang saat game atau video layar penuh." },
      { t: "toggle", k: "fsMusic", label: "Musik saat layar penuh", desc: "Saat layar penuh dan ada musik, pulau tetap menampilkan lirik atau judul lagu. Tidak bisa diklik, jadi game tidak terganggu. Game perlu mode borderless." },
      { t: "toggle", k: "hideTaskbar", label: "Sembunyikan taskbar Windows", desc: "Taskbar benar-benar hilang dan tidak muncul lagi saat kursor ke tepi bawah. Dikembalikan otomatis saat Luti'o ditutup." }
    ] },
    { id: "aplikasi", ic: "apps", name: "Aplikasi", sub: "Perkecil atau sembunyikan pulau saat aplikasi tertentu aktif.", items: [
      { t: "toggle", k: "appRulesOn", label: "Aktifkan aturan per aplikasi", desc: "Pulau mengecil atau sembunyi saat jendela aplikasi di bawah sedang aktif, agar tidak mengganggu pekerjaan. Ukuran mode Kecil diatur di Perilaku > Ukuran mode kecil." },
      { t: "rules" }
    ] },
    { id: "robot", ic: "robot", name: "Robot", sub: "Robot kecil di pulau yang berubah suasana.", items: [
      { t: "toggle", k: "robotOn", label: "Tampilkan robot", desc: "Matanya berkedip, melompat saat musik, marah saat baterai lemah, dan mengantuk larut malam." },
      { t: "select", k: "robotMusic", label: "Gaya robot saat musik", desc: "Otomatis memilih gaya berbeda untuk tiap lagu.", opts: [["auto", "Otomatis"], ["dance", "Menari"], ["eq", "Equalizer"], ["phones", "Headphone"], ["happy", "Mata senang"], ["pulse", "Berdenyut"], ["calm", "Santai"], ["off", "Tanpa gaya"]] },
      { t: "toggle", k: "eyeFollow", label: "Mata mengikuti kursor", desc: "Mata robot dan mata mode mini melirik ke arah kursor. Mati: mata kembali berekspresi acak (lihat kiri-kanan, senang, lelah, dll.)." },
      { t: "number", k: "eyeMin", label: "Istirahat mata", desc: "Pengingat setiap sekian menit. 0 untuk mati.", min: 0, max: 180, unit: "mnt" },
      { t: "toggle", k: "eyeSnd", label: "Bunyi pengingat mata", desc: "Bunyi bip saat pengingat istirahat mata muncul." },
      { t: "number", k: "sitMin", label: "Pengingat duduk terlalu lama", desc: "Setiap sekian menit, pulau menyuruh berdiri dan jalan dulu. Dijeda saat Fokus/Pomodoro dan rapat. 0 untuk mati.", min: 0, max: 240, unit: "mnt" },
      { t: "toggle", k: "sitSnd", label: "Bunyi pengingat duduk", desc: "Bunyi bip saat pengingat duduk muncul." }
    ] },
    { id: "dock", ic: "dock", name: "Dock", sub: "Dock aplikasi di tepi bawah layar.", items: [
      { t: "toggle", k: "dockOn", label: "Tampilkan dock", desc: "Ikon membesar saat didekati, titik untuk aplikasi yang terbuka, dan pratinjau jendela." },
      { t: "toggle", k: "dockSync", label: "Ikuti taskbar Windows", desc: "Semua aplikasi yang disematkan di taskbar otomatis masuk ke dock. Aplikasi yang sedang terbuka dan belum ada di dock muncul sementara, lalu hilang saat ditutup." },
      { t: "toggle", k: "dockReserve", label: "Dock tidak menimpa jendela", desc: "Menyisihkan ruang di bawah layar, jadi jendela yang dimaksimalkan (Spotify, browser, dll.) berhenti di atas dock seperti dock desktop asli. Skala layar (DPI) dihitung otomatis." },
      { t: "range", k: "reservePx", label: "Tinggi ruang yang disisihkan", desc: "Batas atas dock. Naikkan jika tombol kontrol aplikasi (mis. play di Spotify) masih tertutup dock; turunkan jika terlalu banyak ruang kosong. Minimal 72 (tinggi dock + celah). Satuan piksel layar sebelum skala DPI.", min: 72, max: 200, step: 2, unit: "px" },
      { t: "info", label: "Dock menggantikan taskbar", desc: "Dock menyisihkan ruang di bawah layar seperti taskbar: jendela yang dimaksimalkan berhenti di atas dock, jadi tombol di bagian bawah aplikasi tidak tertutup. Bila \"Sembunyikan taskbar Windows\" (halaman Perilaku) aktif, dock menempel di tepi bawah layar dan menjadi satu-satunya bar. Ikon yang membesar saat disentuh boleh naik sementara di atas batas. Semuanya dikembalikan otomatis saat Luti'o ditutup." },
      { t: "info", label: "Pencarian aplikasi", desc: "Klik ikon kaca pembesar di dock, ketik nama aplikasi, lalu Enter. Klik kanan ikon untuk menyematkan atau menyembunyikan." },
      { t: "pins" }
    ] },
    { id: "musik", ic: "music", name: "Musik & Lirik", sub: "Lirik sinkron dari LRCLIB untuk lagu yang sedang diputar.", items: [
      { t: "toggle", k: "lyrOn", label: "Tampilkan lirik", desc: "Matikan untuk menyembunyikan lirik sepenuhnya: kapsul hanya menampilkan robot yang ikut bermain musik dan judul lagu, tab Musik tanpa area lirik, dan lirik tidak diunduh (hemat jaringan). Hidupkan lagi, lirik lagu yang sedang diputar dimuat." },
      { t: "range", k: "lyrSize", label: "Ukuran lirik", desc: "Ukuran huruf lirik di tab Musik (70–160%). Area lirik ikut menyesuaikan dan tetap muat pada ukuran pulau sampai 200%.", min: 70, max: 160, step: 5, unit: "%" },
      { t: "toggle", k: "lyrPill", label: "Lirik di kapsul", desc: "Baris lirik tampil di kapsul dan ukuran pulau menyesuaikan panjang barisnya, seperti ReyLand. Berlaku bila \"Tampilkan lirik\" aktif." },
      { t: "buttons", label: "Pergeseran lirik", desc: "Geser waktu lirik per lagu lewat tombol − dan + di tab Musik. Hapus semua pergeseran yang tersimpan.", btns: [["lyr", "Hapus semua pergeseran"]] },
      { t: "info", label: "Gestur di pulau", desc: "Scroll di kapsul untuk volume. Klik dua kali untuk putar atau jeda. Klik baris lirik untuk loncat ke bagian itu." }
    ] },
    { id: "rapat", ic: "bell", name: "Rapat & Notifikasi", sub: "Apa saja yang boleh tampil di pulau.", items: [
      { t: "toggle", k: "notifOn", label: "Notifikasi Windows di pulau", desc: "Tampil di pulau dengan tombol Buka ke aplikasinya." },
      { t: "select", k: "notifPriv", label: "Isi notifikasi", desc: "Tampilkan pesan lengkap, hanya nama pengirim, atau hanya nama aplikasi (isi chat disembunyikan).", opts: [["full", "Tampilkan pesan"], ["sender", "Sembunyikan isi, tampilkan pengirim"], ["app", "Hanya nama aplikasi"]] },
      { t: "toggle", k: "notifOpen", label: "Klik notifikasi membuka aplikasi", desc: "Klik notifikasi langsung membuka atau memfokuskan aplikasinya (mis. WhatsApp)." },
      { t: "toggle", k: "otpOn", label: "Kode OTP satu klik", desc: "Kode verifikasi dari notifikasi bisa disalin dengan satu klik." },
      { t: "toggle", k: "meetOn", label: "Mode rapat", desc: "Deteksi Zoom, Teams, dan Meet, dengan tombol mic di kapsul." },
      { t: "toggle", k: "dotsOn", label: "Titik mikrofon dan kamera", desc: "Penanda saat mikrofon atau kamera sedang dipakai." },
      { t: "toggle", k: "osdOn", label: "Tanda Caps Lock, volume, kecerahan", desc: "Caps Lock berupa pemberitahuan singkat; volume dan kecerahan berupa ikon dengan bar persen di pulau." },
      { t: "toggle", k: "hideWinOsd", label: "Sembunyikan OSD volume/kecerahan Windows", desc: "Menyembunyikan kotak volume/kecerahan bawaan Windows agar hanya pulau yang tampil. Berhenti otomatis saat Luti'o ditutup atau crash. Aktif hanya bila tanda di atas menyala." },
      { t: "toggle", k: "osdPre", label: "Sembunyikan OSD Windows lebih cepat (pra-sembunyi)", desc: "Menyembunyikan kotak volume/kecerahan Windows begitu tampil, tanpa menunggu sinyal tombol, sehingga tidak sempat berkedip. Efek samping: indikator Windows lain yang memakai jendela yang sama (mis. Caps Lock) ikut tersembunyi selama Luti'o berjalan. Matikan bila itu mengganggu. Berlaku bila pengaturan di atas menyala." },
      { t: "toggle", k: "chargeAnim", label: "Animasi saat charger dicolokkan", desc: "Pulau menampilkan persen baterai dan efek isi daya saat kabel charger dipasang dan saat baterai penuh." },
      { t: "toggle", k: "batOn", label: "Peringatan baterai lemah", desc: "Muncul di 20% dan 10% saat tidak mengisi daya." }
    ] },
    { id: "hariini", ic: "sun", name: "Hari ini", sub: "Kota, sholat, minum, dan agenda.", items: [
      { t: "city", k: "city", label: "Kota", desc: "Untuk jadwal sholat dan cuaca." },
      { t: "toggle", k: "prayOn", label: "Hitung mundur sholat di kapsul", desc: "Satu jam sebelum waktu sholat, kapsul menampilkan sisa waktunya." },
      { t: "text", k: "cdName", label: "Hitung mundur: nama", desc: "Muncul sebagai widget di tab Hari.", ph: "mis. Sidang skripsi" },
      { t: "date", k: "cdDate", label: "Hitung mundur: tanggal", desc: "Tanggal acaranya." },
      { t: "adzan", label: "Suara adzan", desc: "Musik otomatis berhenti saat adzan. Tanpa file, hanya bunyi bip." },
      { t: "number", k: "waterGoal", label: "Target minum", desc: "Target harian.", min: 500, max: 6000, step: 250, unit: "ml" },
      { t: "number", k: "waterMin", label: "Ingatkan minum", desc: "Setiap sekian menit antara jam Mulai dan Sampai. 0 untuk mati.", min: 0, max: 240, unit: "mnt" },
      { t: "number", k: "waterFrom", label: "Minum: mulai jam", desc: "Pengingat minum mulai dari jam ini.", min: 0, max: 23, unit: "jam" },
      { t: "number", k: "waterTo", label: "Minum: sampai jam", desc: "Pengingat minum berhenti pada jam ini.", min: 1, max: 24, unit: "jam" },
      { t: "number", k: "waterCup", label: "Ukuran gelas", desc: "Jumlah air untuk satu ketukan tombol tambah di tab Minum dan notifikasi.", min: 50, max: 1000, step: 10, unit: "ml" },
      { t: "toggle", k: "waterSnd", label: "Bunyi pengingat minum", desc: "Bunyi bip saat pengingat minum muncul." },
      { t: "text", k: "icalUrl", label: "Tautan iCal", desc: "Google Calendar → Setelan → Alamat rahasia dalam format iCal. Agenda tampil di tab Hari.", ph: "https://calendar.google.com/…/basic.ics", stack: true }
    ] },
    { id: "jam", ic: "timer", name: "Jam layar", sub: "Widget jam liquid glass di layar laptop.", items: [
      { t: "toggle", k: "clockOn", label: "Tampilkan jam di layar", desc: "Jam tembus pandang di atas wallpaper. Seret jamnya untuk memindahkan; tombol kecil di widget mengganti gaya, 12/24 jam, dan detik." },
      { t: "select", k: "clockStyle", label: "Gaya jam", desc: "Enam gaya: digital besar, analog, jam & menit bertumpuk, digital dengan bar hari, kartu kalender, dan cincin.", opts: [["0", "Digital besar"], ["1", "Analog"], ["2", "Jam & menit bertumpuk"], ["3", "Digital + bar hari"], ["4", "Kartu kalender"], ["5", "Cincin"]] },
      { t: "toggle", k: "clock24", label: "Format 24 jam", desc: "Matikan untuk format 12 jam (AM/PM)." },
      { t: "toggle", k: "clockSec", label: "Tampilkan detik", desc: "Menambah detik pada jam; jam analog dan cincin bergerak halus." },
      { t: "range", k: "clockScale", label: "Ukuran jam", desc: "Besar widget jam di layar.", min: 60, max: 180, step: 5, unit: "%" }
    ] },
    { id: "tentang", ic: "info", name: "Tentang", sub: "Versi dan pemeliharaan.", items: [
      { t: "about" },
      { t: "update" },
      { t: "toggle", k: "autoCheck", label: "Cek pembaruan otomatis", desc: "Memeriksa rilis terbaru saat Luti'o dibuka, lalu setiap 6 jam." },
      { t: "toggle", k: "autoUpdate", label: "Unduh pembaruan otomatis", desc: "Pembaruan diunduh di latar belakang dan dipasang saat Anda memilih mulai ulang atau menutup Luti'o. Tidak berlaku untuk versi portable." },
      { t: "info", label: "Pintasan", desc: "Ctrl + Alt + Spasi membuka tab Tanya dari mana saja." },
      { t: "buttons", label: "Proyek", desc: "Kode dan rilis ada di GitHub.", btns: [["gh", "Buka GitHub"], ["web", "Buka situs"]] },
      { t: "buttons", label: "Atur ulang", desc: "Mengembalikan semua pengaturan ke bawaan. Tugas, shelf, dan kunci AI tetap ada.", btns: [["reset", "Atur ulang pengaturan", "danger"]] }
    ] }
  ];

  let S = {}, cur = "umum", saveT = {};
  const tint = () => { const t = LTHEMES.apply(S, document.createElement("i")); document.documentElement.dataset.glass = S.glass || t.g ? "1" : "0"; const  acc = /^#[\da-f]{6}$/i.test(S.accent || "") ? S.accent : t.acc, dark = LTHEMES.lum(acc) < .2; const r = document.documentElement.style; r.setProperty("--acc", dark || LTHEMES.lum(acc) > .72 ? (t.lt ? t.acc : (LTHEMES.lum(t.rb) < .5 ? t.rb : "#ff7a59")) : acc); r.setProperty("--acc2", `color-mix(in srgb, ${getComputedStyle(document.documentElement).getPropertyValue("--acc") || acc} 16%, #fff)`); };
  const val = k => S[k];
  const toast = t => { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 1300); };
  const put = (k, v, quiet) => { S[k] = v; if (k === "theme" || k === "accent" || k === "glass" || k === "glassLvl" || k === "glassFrost" || k === "glassGel") tint(); window.lset.set({ [k]: v }); if (!quiet) toast("Tersimpan"); };
  const putSoon = (k, v) => { S[k] = v; clearTimeout(saveT[k]); saveT[k] = setTimeout(() => { window.lset.set({ [k]: v }); toast("Tersimpan"); }, 450); };

  const lab = (it, key) => `<div class="lab"><b>${esc(it.label)}</b>${it.desc ? `<small>${esc(it.desc + (it.k === "sizeAuto" && S.sizeEff ? " Sekarang: " + S.sizeEff + "%." : ""))}</small>` : ""}</div>`;
  const row = (it, ctl, extra = "") => `<div class="row${it.stack ? " stack" : ""}${extra}" data-s="${esc((it.label + " " + (it.desc || "")).toLowerCase())}">${lab(it)}<div class="ctl">${ctl}</div></div>`;

  function render(it) {
    const k = it.k, v = val(k);
    switch (it.t) {
      case "toggle": return row(it, `<label class="sw"><input type="checkbox" data-k="${k}" ${v ? "checked" : ""}><i></i></label>`);
      case "select": return row(it, `<select class="in" data-k="${k}">${it.opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`);
      case "city": return row(it, `<select class="in" data-k="city">${Object.keys(CITY).map(c => `<option value="${c}" ${c === v ? "selected" : ""}>${c.replace("_", " ")}</option>`).join("")}</select>`);
      case "monitor": return row(it, `<select class="in" data-k="monitor" id="mon"></select>`);
      case "range": return row(it, `<div class="rg"><input type="range" data-k="${k}" min="${it.min}" max="${it.max}" step="${it.step}" value="${v}"><output>${v}${it.unit}</output></div>`);
      case "number": return row(it, `<div class="num"><input class="in" type="number" data-k="${k}" min="${it.min}" max="${it.max}" step="${it.step || 1}" value="${v}"><span>${it.unit}</span></div>`);
      case "color": return row(it, `<input type="color" class="clr" data-k="${k}" value="${/^#[\da-f]{6}$/i.test(v || "") ? v : it.def}"><button class="btn" data-act="${k === "eyeColor" ? "eyeReset" : "accReset"}">Ikut tema</button>`);
      case "date": return row(it, `<input class="in" type="date" data-k="${k}" value="${esc(v || "")}">`);
      case "textarea": return row(it, `<textarea class="in ta" data-k="${k}" rows="4" maxlength="1500" placeholder="${esc(it.ph || "")}" spellcheck="false">${esc(v || "")}</textarea>`);
      case "text": case "password": return row(it, `<input class="in" type="${it.t}" data-k="${k}" value="${esc(v || "")}" placeholder="${esc(it.ph || "")}" autocomplete="off" spellcheck="false">`);
      case "cards": return `<div class="row stack" data-s="${esc((it.label + " " + (it.desc || "") + " " + it.opts.map(o => o[1]).join(" ")).toLowerCase())}">${lab(it)}<div class="cards c${it.cols}">${it.opts.map(([a, b, pv]) => `<button class="card${a === v ? " on" : ""}" data-card="${k}" data-v="${a}">${pv.startsWith("<small") ? `<b>${esc(b)}</b>${pv}` : `${pv}<b>${esc(b)}</b>`}<i class="tick">${IC("check", 13)}</i></button>`).join("")}</div></div>`;
      case "buttons": return row(it, it.btns.map(([id, t, c]) => `<button class="btn ${c || ""}" data-act="${id}">${esc(t)}</button>`).join(""));
      case "info": return `<div class="row" data-s="${esc((it.label + " " + it.desc).toLowerCase())}">${lab(it)}</div>`;
      case "adzan": return row(it, `<div class="adz"><span id="adzN"></span><button class="btn" data-act="adzPick">Pilih file…</button><button class="btn ghost" data-act="adzTest">Uji</button><button class="btn ghost" data-act="adzX">Hapus</button></div>`);
      case "about": return `<div class="row about" data-s="versi tentang luti'o"><div class="logo"><span class="mark big"><i></i><i></i></span></div><div class="lab"><b>Luti'o</b><small id="aboutV">Versi …</small></div></div>`;
      case "aitest": return `<div class="row" data-s="tes koneksi ai gemini groq cerebras mistral openrouter kecepatan"><div class="lab"><b>Tes koneksi AI</b><small id="aiS">Periksa kunci dan kecepatan tiap penyedia yang sudah diisi.</small></div><div class="ctl"><button class="btn" id="aiB" data-act="aiTest">Tes sekarang</button></div></div>`;
      case "update": return `<div class="row upd" data-s="pembaruan update versi terbaru cek unduh pasang"><div class="lab"><b>Pembaruan</b><small id="updS">Memuat…</small><div class="pbar" id="updP" hidden><i></i></div></div><div class="ctl"><button class="btn" id="updB" data-act="updCheck">Cek pembaruan</button></div></div>`;
      case "rules": return `<div class="row stack" data-s="aplikasi aturan word excel powerpoint exe kecil sembunyi">${`<div class="lab"><b>Daftar aplikasi</b><small>Tulis nama proses, misalnya winword atau excel (tanpa .exe boleh). Kecil = kapsul mengecil, hover tetap membuka pulau. Sembunyi = pulau hilang total.</small></div>`}
        <div id="rules" class="list"></div>
        <div class="add"><input class="in" id="ruleExe" placeholder="nama proses, mis. winword" autocomplete="off" spellcheck="false"><select class="in" id="ruleMode"><option value="mini">Kecil</option><option value="hide">Sembunyi</option></select><button class="btn" data-act="ruleAdd">Tambah</button></div>
        <div class="chips">${PRESET.map(([n, e]) => `<button class="chip" data-act="rulePre" data-exe="${e}">${IC("plus", 12)}${n}</button>`).join("")}</div></div>`;
      case "pins": return `<div class="row stack" data-s="aplikasi dock sematkan ikon"><div class="lab"><b>Aplikasi di dock</b><small>Ikon yang selalu tampil di dock.</small></div><div id="pins" class="list"></div><div class="add"><button class="btn" data-act="pinAdd">${IC("plus", 14)} Tambah aplikasi…</button></div></div>`;
    }
    return "";
  }

  function build() {
    $("#nav").innerHTML = PAGES.map(p => `<button data-p="${p.id}">${IC(p.ic, 18)}<span>${p.name}</span></button>`).join("");
    $("#pages").innerHTML = PAGES.map(p => `<section data-p="${p.id}"><header><h1>${p.name}</h1><p>${p.sub}</p></header><div class="grp">${p.items.map(render).join("")}</div></section>`).join("");
    $$("[data-ic]").forEach(e => (e.innerHTML = IC(e.dataset.ic, 17)));
    show(cur); fill();
  }
  function show(id) { cur = id; $$("#nav button").forEach(b => b.classList.toggle("on", b.dataset.p === id)); $$("#pages section").forEach(s => (s.hidden = s.dataset.p !== id)); $("main").scrollTop = 0; }

  async function fill() {
    const mon = $("#mon"); if (mon) { mon.innerHTML = (await window.lset.monitors()).map((m, i) => `<option value="${i}">${esc(m)}</option>`).join(""); mon.value = S.monitor; }
    drawRules(); drawPins(); drawAdz(); drawUpd(await window.lset.updGet());
    const i = await window.lset.info(); $("#aboutV") && ($("#aboutV").textContent = `Versi ${i.version} · Electron ${i.electron}`); $("#ver").textContent = `Versi ${i.version}`;
  }
  function drawUpd(u) {
    const s = $("#updS"), b = $("#updB"), p = $("#updP"); if (!s) return; u = u || {}; let t = "", bt = "Cek pembaruan", act = "updCheck", dis = false, pc = null;
    const cur = `Versi terpasang ${u.current || ""}`;
    switch (u.state) {
      case "checking": t = "Memeriksa rilis terbaru…"; bt = "Memeriksa…"; dis = true; break;
      case "none": t = `${cur}. Sudah yang terbaru.`; break;
      case "available": t = `Versi ${u.version} tersedia.`; bt = "Unduh sekarang"; act = "updDownload"; break;
      case "downloading": t = `Mengunduh versi ${u.version || ""}… ${u.percent || 0}%`; bt = "Mengunduh…"; dis = true; pc = u.percent || 0; break;
      case "ready": t = `Versi ${u.version} siap dipasang. Luti'o akan mulai ulang.`; bt = "Pasang & mulai ulang"; act = "updInstall"; break;
      case "manual": t = `Versi ${u.version} tersedia. Versi portable perlu diunduh manual.`; bt = "Buka halaman rilis"; act = "updWeb"; break;
      case "error": t = `Gagal memeriksa: ${u.err || "tidak diketahui"}`; break;
      case "dev": t = `${cur}. Mode pengembangan: pembaruan nonaktif.`; dis = true; break;
      default: t = `${cur}. ${u.portable ? "Versi portable: pembaruan harus diunduh manual." : "Belum diperiksa."}`;
    }
    s.textContent = t; b.textContent = bt; b.dataset.act = act; b.disabled = dis; b.classList.toggle("off", dis);
    p.hidden = pc === null; if (pc !== null) p.firstElementChild.style.width = pc + "%";
  }
  const exeOf = x => String(x || "").trim().toLowerCase().replace(/\.exe$/, "");
  function drawRules() {
    const l = $("#rules"); if (!l) return; const rs = S.appRules || [];
    l.innerHTML = rs.length ? rs.map((r, i) => `<div class="li"><span class="ex">${IC("apps", 15)}<b>${esc(r.exe)}</b><em>.exe</em></span><select class="in sm" data-rule="${i}"><option value="mini" ${r.mode === "mini" ? "selected" : ""}>Kecil</option><option value="hide" ${r.mode === "hide" ? "selected" : ""}>Sembunyi</option></select><button class="ix" data-act="ruleDel" data-i="${i}" title="Hapus">${IC("trash", 15)}</button></div>`).join("") : `<div class="empty">Belum ada aturan.</div>`;
  }
  async function drawPins() { const l = $("#pins"); if (!l) return; const p = await window.lset.pinList(); l.innerHTML = p.length ? p.map((x, i) => `<div class="li"><span class="ex">${IC("apps", 15)}<b>${esc(x.name)}</b></span><button class="ix" data-act="pinDel" data-i="${i}" title="Hapus">${IC("trash", 15)}</button></div>`).join("") : `<div class="empty">Dock kosong.</div>`; }
  const base = p => String(p || "").split(/[\\/]/).pop();
  const drawAdz = () => { const e = $("#adzN"); if (e) e.textContent = S.adzanFile ? base(S.adzanFile) : S.adzanDefault ? "Bawaan" : "Belum ada"; };
  const saveRules = r => { S.appRules = r; window.lset.set({ appRules: r }); drawRules(); toast("Tersimpan"); };

  /* ---- peristiwa ---- */
  $("#nav").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { $("#q").value = ""; search(); show(b.dataset.p); } });
  const pg = $("#pages");
  pg.addEventListener("change", e => {
    const t = e.target, k = t.dataset.k, r = t.dataset.rule; if (r !== undefined) { const rs = S.appRules.map(x => ({ ...x })); rs[+r].mode = t.value; return saveRules(rs); } if (!k) return;
    if (t.type === "checkbox") return put(k, t.checked);
    if (t.type === "range") return put(k, +t.value);
    if (t.type === "number") { const n = Math.min(+t.max, Math.max(+t.min, +t.value || 0)); t.value = n; return put(k, n); }
    if (k === "monitor" || k === "clockStyle") return put(k, +t.value);
    if (k === "city") { const c = CITY[t.value]; S.city = t.value; S.lat = c[0]; S.lng = c[1]; window.lset.set({ city: t.value, lat: c[0], lng: c[1] }); return toast("Tersimpan"); }
    put(k, t.value);
  });
  pg.addEventListener("input", e => { const t = e.target; if (t.type === "range") { t.nextElementSibling.textContent = t.value + (t.dataset.k === "reservePx" ? "px" : "%"); S[t.dataset.k] = +t.value; window.lset.set({ [t.dataset.k]: +t.value }); } else if (t.type === "text" || t.type === "password" || t.type === "textarea") putSoon(t.dataset.k, t.value.trim()); });
  pg.addEventListener("click", async e => {
    const c = e.target.closest("[data-card]"); if (c) { $$(`[data-card="${c.dataset.card}"]`).forEach(x => x.classList.toggle("on", x === c)); return put(c.dataset.card, c.dataset.v); }
    const b = e.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, L = window.lset;
    if (a === "aiTest") { const bt = $("#aiB"), st = $("#aiS"); bt.disabled = true; st.textContent = "Menguji…"; try { const r = await L.aiTest(); st.textContent = r.length ? r.map(x => x.name + ": " + (x.ok ? (x.ms / 1000).toFixed(1) + " dtk" : "gagal, " + x.err)).join(" · ") : "Belum ada kunci yang diisi."; } catch { st.textContent = "Tes gagal."; } bt.disabled = false; return; }
    if (a === "updCheck") L.updCheck(); else if (a === "updDownload") L.updDownload(); else if (a === "updInstall") L.updInstall(); else if (a === "updWeb") L.openUrl("https://github.com/engyourbae/Luti-o/releases/latest");
    else if (a === "accReset") { put("accent", ""); put("eyeColor", ""); build(); }
    else if (a === "eyeReset") { put("eyeColor", ""); build(); }
    else if (a === "quit") L.quit(); else if (a === "lyr") { L.lyrReset(); toast("Pergeseran lirik dihapus"); }
    else if (a === "gh") L.openUrl("https://github.com/engyourbae/Luti-o"); else if (a === "web") L.openUrl("https://engyourbae.github.io/Luti-o/");
    else if (a === "reset") { if (confirm("Kembalikan semua pengaturan ke bawaan?")) { S = await L.reset(); build(); toast("Pengaturan dikembalikan"); } }
    else if (a === "adzPick") { const f = await L.pickAdzan(); if (f) { put("adzanFile", f); drawAdz(); } } else if (a === "adzX") { put("adzanFile", ""); drawAdz(); } else if (a === "adzTest") L.adzanTest();
    else if (a === "pinAdd") { await L.pinAdd(); drawPins(); } else if (a === "pinDel") { await L.pinRemove(+b.dataset.i); drawPins(); }
    else if (a === "ruleDel") saveRules((S.appRules || []).filter((_, i) => i !== +b.dataset.i));
    else if (a === "ruleAdd" || a === "rulePre") {
      const exe = exeOf(a === "rulePre" ? b.dataset.exe : $("#ruleExe").value), mode = a === "rulePre" ? "mini" : $("#ruleMode").value;
      if (!/^[\w.\- ]{1,60}$/.test(exe)) return toast("Nama proses tidak valid");
      const rs = (S.appRules || []).filter(r => exeOf(r.exe) !== exe).concat({ exe, mode }); $("#ruleExe") && ($("#ruleExe").value = ""); saveRules(rs);
    }
  });
  pg.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.id === "ruleExe") $('[data-act="ruleAdd"]').click(); });

  /* ---- cari ---- */
  function search() {
    const q = $("#q").value.trim().toLowerCase(); let any = false;
    if (!q) { $$(".row").forEach(r => (r.hidden = false)); $$("#pages section").forEach(s => { s.hidden = s.dataset.p !== cur; s.classList.remove("srch"); }); $("#none").hidden = true; return; }
    $$("#pages section").forEach(s => { let n = 0; $$(".row", s).forEach(r => { const m = (r.dataset.s || "").includes(q); r.hidden = !m; if (m) n++; }); s.hidden = !n; s.classList.add("srch"); if (n) any = true; });
    $$("#nav button").forEach(b => b.classList.remove("on")); $("#none").hidden = any;
  }
  $("#q").addEventListener("input", search);
  document.addEventListener("keydown", e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); $("#q").focus(); $("#q").select(); } if (e.key === "Escape" && $("#q").value) { $("#q").value = ""; search(); } });

  window.lset.onUpdate(drawUpd);
  window.lset.onChanged(d => { const was = JSON.stringify(S); S = d; if (was !== JSON.stringify(S)) { tint(); drawRules(); drawAdz(); } });
  window.lset.onGoto(p => { if (PAGES.some(x => x.id === p)) { $("#q").value = ""; search(); show(p); } });
  (async () => { S = await window.lset.get(); const h = location.hash.slice(1); if (PAGES.some(x => x.id === h)) cur = h; tint(); build(); $$("[data-ic]").forEach(e => (e.innerHTML = IC(e.dataset.ic, 17))); })();
})();
