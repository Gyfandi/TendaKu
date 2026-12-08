# Backend Supabase

TendaKu menggunakan Supabase sebagai backend. Folder ini mengorganisasi artefak Supabase dalam repository monorepo, bukan menyediakan server aplikasi terpisah.

- `supabase/migrations/`: perubahan skema database yang dilacak melalui migration SQL.
- `supabase/policies/`: dokumentasi atau berkas SQL kebijakan Row Level Security (RLS).
- `supabase/functions/`: Supabase Edge Functions jika dibutuhkan.
- `supabase/seed/`: data awal untuk lingkungan pengembangan atau pengujian.

Jangan menyimpan secret key, access token, atau kredensial project di repository. Gunakan environment variable atau secret management Supabase.
