# Karakter 3D (beta)

Dipakai kalau `channel.json` berisi `"visual": "3d-smooth"` atau `"3d-lowpoly"` (dengan `niche_mode: custom`). Jalurnya: `run.py` -> `daily_3d.py`.

Alur: naskah Gemini (sama dengan mode karikatur) -> suara Kokoro per adegan -> amplitudo suara jadi gerak mulut -> `render3d.cjs` merender frame di Chrome tanpa layar (three.js, swiftshader) -> ffmpeg menggabungkan dengan suara dan musik -> Telegram.

- `char.js`: karakter kepala besar (dua gaya: `smooth` dengan garis tepi, `lowpoly`), tokoh lain (bos, teman, ibu, kucing). Pengaturan karakter sama dengan `character` di channel.json.
- `anim.js`: 10 ekspresi dan 15 aksi, sama dengan daftar di naskah (`EXPRESSIONS`, `ACTIONS` di mesin 2D).
- `world.js`: 8 jenis latar (dipilih dari kata kunci `setting`), prop (ponsel, kopi, dompet, uang, laptop, makanan, jam, alarm, kasur, papan tulisan), dan efek (impact, speed, sparkle, rain, idea, hearts, stars, fire).
- `render.html`: menyusun adegan, kamera, teks (nama channel, caption, subtitle kata demi kata).

Uji tanpa Gemini dan suara asli: `MOCK=1 python3 run.py` (butuh `npm install --prefix cartoon3d` dan Chrome; atur `CHROME` kalau bukan `/usr/bin/google-chrome`). Ukuran render default 720x1280 pada 30 fps (`W3D`, `H3D`).

Batasan: satu tokoh utama dengan satu tokoh lain per adegan, latar bangun-ruang sederhana, belum ada kompilasi mingguan.
