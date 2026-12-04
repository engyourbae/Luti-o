# Luti’o v1.2.9 — Actual OSD Hide Patch

Patch ini mengubah perilaku, bukan hanya diagnostik.

## Perubahan
- Pemindaian child HWND dilakukan pada seluruh parent window yang terlihat selama masa pemicu brightness/volume.
- Child window baru di area tengah-bawah dengan ukuran kapsul dan gaya popup/tool-window disembunyikan.
- Parent window, taskbar, proses Luti’o, Start/Search/Settings, dan kontrol anak umum dikecualikan.
- Top-level OSD handling yang sudah ada tetap dipertahankan.

## Pemasangan
1. Cadangkan source v1.2.8.
2. Ekstrak ZIP ini ke folder proyek dan izinkan timpa file.
3. Jalankan `npm install`, lalu `npm run dist`.
4. Instal build v1.2.9 dan uji F5/F6.

Catatan: target child-window dibuat lebih luas, tetapi tetap dibatasi pada child yang baru muncul ketika pemicu aktif, berposisi tengah-bawah, berukuran kapsul, dan memiliki style popup/tool-window. Uji pada perangkat diperlukan untuk memastikan class/style OSD ASUS cocok dengan filter ini.
