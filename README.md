# Gantian

Giliran tugas rumah tangga untuk berdua. Satu selesai, partner konfirmasi, giliran pindah.

## Setup

1. Buat project di Supabase. Di SQL Editor, jalankan `supabase/schema.sql`.
2. Authentication > Providers > Email: matikan "Confirm email" supaya daftar langsung masuk.
3. Salin `.env.example` ke `.env`, isi URL dan anon key dari Project Settings > API.
4. `npm install && npm run dev`

## Deploy di Vercel

Import repo, framework Vite. Tambah env `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
Setelah dapat domain, ganti `https://cleaning-partner-claude.vercel.app` di `index.html`, `public/robots.txt`, dan `public/sitemap.xml`.
Di Supabase, Authentication > URL Configuration: isi Site URL dengan domain itu.

## Tes

`npm run test:e2e` (backend Supabase dimock).
