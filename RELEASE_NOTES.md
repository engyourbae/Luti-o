## Luti'o v1.3.2 — Tahap 1 dari 3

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
