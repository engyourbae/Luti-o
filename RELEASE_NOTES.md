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
