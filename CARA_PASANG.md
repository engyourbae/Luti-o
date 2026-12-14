# Luti'o v1.5.9 — patch

Zip ini hanya berisi file yang berubah/baru, dengan struktur folder sama seperti proyek.

1. Ekstrak zip ke dalam folder proyek `Luti-o-main`, timpa file yang sama (jangan hapus folder lain).
2. Jalankan seperti biasa (`npm start` untuk uji, atau build installer). Nomor versi naik ke 1.5.9 (package.json).

File baru: `renderer/widget.html`, `renderer/widget.js`, `renderer/widget-preload.js`.

Catatan:
- Widget jam dan dock tidak bisa diuji di sandbox Windows; bila ada yang janggal, kabari saya dengan tangkapan layar.
- Kontrol Zoom memakai UI Automation; jika tombol Zoom tidak terbaca (bahasa/versi lain), otomatis memakai pintasan Alt+A / Alt+V.
- Hentikan adzan darurat: Ctrl+Alt+X atau menu tray.
