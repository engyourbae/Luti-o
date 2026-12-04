# Luti'O v1.2.1 — perbaikan OSD Windows ganda

## Masalah
Saat tombol kecerahan (Fn) ditekan, pil OSD Luti'o muncul di atas, tetapi pil bawaan Windows 11 juga muncul di tengah-bawah layar.

## Akar penyebab (dari osd.log pengguna)
Satu-satunya catatan: `OSD dilewati: NativeHWNDHost ukuran 628x461`, tanpa satu pun "OSD disembunyikan". Jendela host OSD terdeteksi tetapi dibuang filter ukuran (tinggi maks. 400 px), padahal host OSD lebih besar dari kapsul yang tampak.

## Perubahan (hanya `lib/sys.js`, skrip penyembunyi OSD + versi di package.json)
1. Jendela host OSD (`NativeHWNDHost`, `XamlExplorerHostIslandWindow`): batas ukuran dinaikkan ke 1400x700 bila milik proses `explorer` dan berada di tengah-bawah layar utama (pusat +-12% lebar layar, tepi bawah >=70% tinggi layar). Jendela di luar syarat itu tetap dilewati.
2. Jendela lain (bukan kelas host) kini boleh berjudul bila milik proses shell Windows dan berbentuk kapsul; `CabinetWClass` / `ExploreWClass` (File Explorer) dikecualikan.
3. Setelah ada OSD tersembunyi, pemindaian 12 ms selama 1,5 dtk (normal 40 ms). Pengecekan "Luti'o masih hidup" berbasis waktu (tiap 1 dtk).
4. Diagnosis: semua jendela yang dilewati dicatat unik di `osd.log` (maks. 80 baris), termasuk `kandidat-besar` (jendela besar di tengah-bawah milik proses lain; jendela Luti'o sendiri dikecualikan lewat `[OH]::Me`).

## Tidak diubah
OSD kecerahan/volume Luti'o, penangkapan tombol volume, semua fitur v1.2.0 (animasi kapsul, alas dock, mata hidup, mata mengikuti kursor).

## Teruji / belum
Teruji: `node --check lib/sys.js`; kurung/kurawal blok C# seimbang. Belum teruji: kompilasi C# dan penyembunyian di Windows sungguhan (tidak ada Windows di lingkungan pengembangan). Cara cek: tekan tombol kecerahan, lihat `%APPDATA%\lutio\osd.log` untuk baris `OSD disembunyikan: NativeHWNDHost ...`.
Jika kapsul Windows masih muncul: kirim `osd.log`; baris `OSD dilewati ...` / `OSD kandidat-besar ...` menunjukkan kelas, proses, dan ukuran jendela yang sebenarnya.

File berubah: lib/sys.js, package.json, RELEASE_NOTES.md, PERBAIKAN_v1.2.1.md.
