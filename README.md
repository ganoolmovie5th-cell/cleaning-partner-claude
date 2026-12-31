# Gantian

Giliran tugas rumah tangga untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.

## Setup

1. Buat project di Supabase. Di SQL Editor, jalankan `supabase/schema.sql`. Aman diulang, dan memigrasi data lama.
2. Authentication > Providers > Email: matikan "Confirm email". Atur juga Minimum password length = 12 dan aktifkan syarat huruf kecil, besar, angka, simbol. Aturan di aplikasi hanya cek sisi browser, aturan Supabase yang mengikat.
3. Authentication > URL Configuration: Site URL = domain Vercel. Redirect URLs: tambah `https://<domain>/**` dan `http://localhost:5173/**` (dipakai lupa kata sandi).
4. Salin `.env.example` ke `.env`, isi URL dan anon key dari Project Settings > API.
5. `npm install && npm run dev`

## Lupa kata sandi

Halaman `/lupa` mengirim link reset ke email akun, lalu `/reset` meminta kata sandi baru. Supaya emailnya sampai:
- Authentication > URL Configuration > Redirect URLs berisi `https://<domain>/**`.
- Email bawaan Supabase dibatasi beberapa email per jam dan bisa masuk spam. Untuk pemakaian nyata, isi Authentication > Emails > SMTP Settings (misalnya Resend atau Gmail SMTP).

## Deploy di Vercel

Import repo, framework Vite. Tambah env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
Domain produksi: `https://www.gantian.web.id`. URL ini dipakai di `index.html` (canonical, og:image), `public/robots.txt`, dan `public/sitemap.xml`.
Di Supabase, Authentication > URL Configuration: isi Site URL dengan domain itu.

## Tes

- `npm run test:e2e`: semua layar dengan backend Supabase dimock.
- `npm run test:live`: alur lengkap di situs asli dengan 2 akun tes. Salin `.env.test.example` ke `.env.test.local` dan isi akunnya. Tes membuat tugas `E2E ...`, menjalankan semua alur, lalu menghapusnya. Riwayat tes tetap tercatat, jadi pakai rumah khusus tes.

## Video demo landing

`public/demo.mp4` direkam dari aplikasi asli dengan data contoh. Rekam ulang setelah UI berubah:

1. `npm run build && npm run preview -- --port 4399`
2. Di terminal lain: `node scripts/record-demo.mjs` (hasil: `/tmp/demo-video/raw.webm`)
3. Ubah ke MP4 dengan ffmpeg: `ffmpeg -ss 0.8 -i /tmp/demo-video/raw.webm -an -c:v libx264 -pix_fmt yuv420p -crf 22 -movflags +faststart public/demo.mp4`

## QA

```bash
./node_modules/.bin/tsc --noEmit
npm run build
npm run test:e2e
```

Rute klien (`/`, `/masuk`, `/lupa`, `/reset`, `/privasi`) di-rewrite ke `index.html` lewat `vercel.json`. Rute lain jatuh ke `404.html` (salinan `index.html`, dibuat saat build), jadi status HTTP-nya 404 dan React Router tetap menampilkan halaman NotFound. Tambah rute baru di `App.tsx` berarti tambah juga di `vercel.json`.

Canonical per halaman diatur di `src/meta.ts` (`useMeta`), bukan statis di `index.html`. Halaman noindex tidak diubah.
