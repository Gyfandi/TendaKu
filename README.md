# TendaKu

TendaKu adalah aplikasi penyewaan perlengkapan camping dan outdoor. Repository ini menggunakan struktur monorepo dengan aplikasi Expo di `frontend/` dan aset pengelolaan Supabase di `backend/`.

## Struktur repository

```text
TendaKu/
├── backend/
│   └── supabase/
│       ├── migrations/
│       ├── policies/
│       ├── functions/
│       └── seed/
├── frontend/
│   ├── assets/
│   ├── scripts/
│   └── src/
│       ├── app/          # Route Expo Router
│       ├── features/     # Implementasi berdasarkan fitur
│       ├── providers/    # Provider/context lintas fitur
│       ├── shared/      # Komponen, hook, konstanta, utilitas bersama
│       └── lib/          # Inisialisasi library, termasuk Supabase
├── .gitignore
├── AGENTS.md
└── README.md
```

## Menjalankan frontend

Persyaratan: Node.js dan npm.

1. Masuk ke folder frontend:

   ```powershell
   cd frontend
   ```

2. Pasang dependency sesuai lockfile:

   ```powershell
   npm ci
   ```

3. Siapkan environment variable. Salin `.env.example` menjadi `.env`, kemudian isi URL dan publishable key dari project Supabase:

   ```powershell
   Copy-Item .env.example .env
   ```

4. Jalankan Expo:

   ```powershell
   npx expo start
   ```

Perintah lain:

```powershell
npm run android
npm run ios
npm run web
npm run lint
npx tsc --noEmit
```

## Arsitektur frontend

- `src/app/` hanya untuk route dan layout Expo Router. Pertahankan nama file dan struktur route di sini.
- `src/features/` berisi implementasi per domain fitur seperti autentikasi, barang, penyewaan, penyewa, dashboard, dan cuaca.
- `src/providers/` berisi provider yang digunakan lintas fitur.
- `src/shared/` berisi komponen, hook, konstanta, service, tipe, dan utilitas yang dipakai bersama.
- `src/lib/` berisi konfigurasi library eksternal, termasuk Supabase.

Alias TypeScript `@/*` mengarah ke `frontend/src/*`, sedangkan `@/assets/*` mengarah ke `frontend/assets/*`.

## Backend Supabase

Folder `backend/supabase/` digunakan untuk menyimpan artefak pengelolaan Supabase seperti migration SQL, kebijakan RLS, Edge Functions, dan seed data. Folder ini bukan server Laravel atau Express terpisah.

Lihat `backend/README.md` untuk pembagian folder.
