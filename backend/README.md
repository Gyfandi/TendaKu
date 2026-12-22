# Backend Supabase

TendaKu menggunakan Supabase sebagai backend. Folder ini mengorganisasi artefak Supabase dalam repository monorepo, bukan menyediakan server aplikasi terpisah.

- `supabase/migrations/`: perubahan skema database yang dilacak melalui migration SQL.
- `supabase/policies/`: dokumentasi atau berkas SQL kebijakan Row Level Security (RLS).
- `supabase/functions/`: Supabase Edge Functions jika dibutuhkan.
- `supabase/seed/`: data awal untuk lingkungan pengembangan atau pengujian.

Jangan menyimpan secret key, access token, atau kredensial project di repository. Gunakan environment variable atau secret management Supabase.

## Setup Push Notification (Anggota 2)

Fitur push notification **Status Penyewaan Berubah** mendukung pengiriman melalui Supabase Edge Function `send-push-notification` (dan fallback langsung ke Expo Push API saat pengembangan lokal di perangkat fisik).

1. Jalankan migration SQL berikut di Supabase SQL Editor:
   - `supabase/migrations/20261222_push_notifications.sql`
   - `supabase/policies/push_notifications_rls.sql`
2. Deploy Edge Function `send-push-notification`:
   ```powershell
   supabase functions deploy send-push-notification
   ```
3. (Opsional, direkomendasikan untuk produksi) Jika **Enhanced Security for Push Notifications** diaktifkan di Expo dashboard, simpan Expo Access Token sebagai secret Supabase:
   ```powershell
   supabase secrets set EXPO_ACCESS_TOKEN=your_expo_access_token
   ```
4. Untuk Android Development Build / Production Build (Expo SDK 53+ tidak mendukung remote push di Expo Go Android), unggah FCM V1 Service Account Key melalui EAS Credentials (`npx eas-cli@latest credentials`) dan gunakan development build (`npx eas-cli@latest build --profile development --platform android`).
