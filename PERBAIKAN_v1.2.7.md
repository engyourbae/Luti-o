Luti'o v1.2.7 — PATCH DIAGNOSTIK CHILD WINDOW

File:
- lib/sys.js
- package.json

Apa yang berubah:
- Menambahkan enumerasi child-window di sekitar area tengah-bawah layar ketika pemicu brightness/volume aktif.
- Mencatat class, proses, ukuran, posisi, style, extended style, status DWM cloaked, dan handle parent.
- Child-window hanya dicatat untuk diagnosis; tidak ada child-window yang disembunyikan.
- Tidak mengubah aturan hide yang sudah ada, tombol brightness, WMI, atau fitur volume.

Pemasangan:
1. Cadangkan source v1.2.6.
2. Ekstrak patch, timpa file sesuai struktur folder.
3. Jalankan npm install lalu npm run dist.
4. Pasang build v1.2.7, tekan F5/F6 beberapa kali.
5. Kirim log terbaru yang memuat "OSD v1.2.7 mulai" dan "diagnostik-child".

Catatan:
Patch ini diagnostik saja. Belum menghilangkan kapsul bawaan karena identitas window target belum terbukti.
