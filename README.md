# Gantian

Giliran tugas rumah tangga untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.

## Setup

1. Buat project di Supabase. Di SQL Editor, jalankan `supabase/schema.sql`. Aman diulang, dan memigrasi data lama.
2. Authentication > Providers > Email: matikan "Confirm email". Atur juga Minimum password length = 12 dan aktifkan syarat huruf kecil, besar, angka, simbol. Aturan di aplikasi hanya cek sisi browser, aturan Supabase yang mengikat.
3. Authentication > Providers > Google (opsional): buat OAuth client (Web) di Google Cloud Console. Authorized redirect URI: `https://<ref>.supabase.co/auth/v1/callback`. Isi Client ID dan Secret di Supabase.
4. Authentication > URL Configuration: Site URL = domain Vercel. Redirect URLs: tambah `https://<domain>/**` dan `http://localhost:5173/**` (dipakai Google dan lupa kata sandi).
5. Salin `.env.example` ke `.env`, isi URL dan anon key dari Project Settings > API.
6. `npm install && npm run dev`

## Deploy di Vercel

Import repo, framework Vite. Tambah env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
Setelah dapat domain, ganti `https://cleaning-partner-claude.vercel.app` di `index.html`, `public/robots.txt`, dan `public/sitemap.xml`.
Di Supabase, Authentication > URL Configuration: isi Site URL dengan domain itu.

## Tes

`npm run test:e2e` (backend Supabase dimock).
