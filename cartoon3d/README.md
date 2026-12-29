# Karakter 3D (tahap 2, belum tersambung ke run.py)

- `char.js`: rangka karakter kepala besar. Dua gaya: `smooth` (halus, garis tepi) dan `lowpoly`. Pengaturan karakter sama dengan `character` di channel.json.
- `anim.js`: gerakan dasar (jalan, melambai, kaget, bicara, kedip, alis). `fakeTalk` adalah amplitudo tiruan; tahap 3 menggantinya dengan amplitudo audio asli.
- `clip.html`: contoh klip 6 detik. Render uji di CPU: sekitar 0,09 dtk/frame (halus) dan 0,05 dtk/frame (low-poly) pada 540x960, 15 fps.

Belum dipakai oleh `run.py`. Jangan aktifkan sebelum tahap 3 (naskah ke adegan, suara) dan tahap 5 (form dan backend) selesai.
