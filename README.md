# Parallel Earth Template

Mesin video "What If" otomatis. Setiap hari GitHub Actions:
1. meminta Gemini (gratis) menulis naskah dengan topik baru,
2. membuat suara (Kokoro), visual 3D/motion graphic, dan musik,
3. mengirim video MP4 + judul, deskripsi, hashtag ke Telegram.

Dibuat lewat **Pabrik Mesin Video** (otomatis). Untuk pasang manual:

## Pengaturan manual
1. Klik **Use this template**, buat repo **Public** (menit Actions gratis tanpa batas).
2. Edit `channel.json`: `brand` (nama channel), `videos_per_day`.
   Niche bebas: isi `"niche_mode": "custom"`, `"niche"` (topik channel), dan opsional `categories`, `tags`,
   `cta_comment`, `subscribe_line`. Memakai `prompt_niche.txt`. Mode `whatif` memakai format asli Parallel Earth (3D).
   Gaya visual niche bebas: `"visual": "cartoon"` (karakter kepala besar, `daily_cartoon.py`) atau `"event"` (ilustrasi + footage stok).
   Gaya karikatur paling bagus dengan `CF_ACCOUNT_ID` + `CF_API_TOKEN` (latar kartun AI sesuai cerita).
3. Settings > Secrets and variables > Actions, isi:
   - `GEMINI_API_KEY` (aistudio.google.com)
   - `TELEGRAM_BOT_TOKEN` (@BotFather; kirim /start ke botmu)
   - `TELEGRAM_CHAT_ID`
   - opsional: `PIXABAY_API_KEY`, `CF_ACCOUNT_ID`, `CF_API_TOKEN`
4. Tab Actions > Daily Videos > Run workflow.

Jadwal ada di `.github/workflows/daily.yml` (waktu UTC; WIB = UTC+7).

## Karakter utama (gaya karikatur)

Tambahkan blok `character` di `channel.json` (semua kolom opsional, bawaan = tampilan standar):

```json
"character": {
  "skin": "brown",          // light | fair | tan | brown | dark | #RRGGBB
  "shirt": "#E53935",
  "pants": "#263238",
  "hair": "short",          // spiky | short | long | bun | beanie | cap | bald
  "hair_color": "#2B1B12",
  "glasses": true,
  "beard": false,
  "beard_color": "#2B1B12"
}
```
Hanya tokoh utama yang bisa diubah. Tokoh pendukung (bos, teman, ibu, kucing) tetap bawaan.

## Tema dan durasi (gaya karikatur)

```json
"theme": "humor",        // humor | edu | ad | story
"duration": 30,          // detik: 20 sampai 90
"product": {             // hanya untuk theme "ad"
  "name": "Kopi Gayo 250g", "about": "biji kopi arabika sangrai medium",
  "benefits": ["aroma kuat", "tidak pahit"], "audience": "pecinta kopi rumahan",
  "price": "Rp75.000", "cta": "Klik link di bio"
}
```
- `humor`: relatable dan lucu (bawaan). `edu`: fakta dan penjelasan. `story`: cerita pendek beralur. `ad`: iklan produk.
- Iklan memakai hanya fakta dari `product`. Naskah dilarang membuat ulasan, angka, diskon, atau klaim kesehatan yang tidak ada di sana.
- Video makin panjang, makin lama render di GitHub Actions.

## Bahasa video (Inggris atau Indonesia)

`channel.json` punya `"language": "en"` (bawaan) atau `"id"`, plus `"tts_voice"` untuk bahasa Indonesia.

- **Inggris:** suara Kokoro, gratis, jalan di runner GitHub.
- **Indonesia:** naskah, caption, dan subtitle ditulis Gemini dalam bahasa Indonesia, suara dari **Gemini TTS** memakai
  `GEMINI_API_KEY` yang sama (`tts_gemini.py`). Kokoro tidak punya suara Indonesia, dan model Kokoro tidak diunduh untuk mode ini.
- Hanya untuk gaya karikatur dan animasi 3D. Format What If dan gaya "ilustrasi AI + footage" tetap Inggris.
- Model TTS Gemini masih berstatus preview. Nama model dan kuota gratisnya bisa berubah. Untuk memaksa model tertentu isi
  `"tts_model"` di `channel.json`. Kalau kuota habis, run berhenti dengan pesan di Telegram, bukan diam-diam pindah ke suara Inggris.
- Suara Indonesia dari Piper/MMS sengaja tidak dipakai: lisensi datasetnya non-komersial (CC BY-NC-SA / CC BY-NC).
