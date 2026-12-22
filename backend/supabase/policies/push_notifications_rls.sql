-- Row Level Security (RLS) untuk fitur Push Notification & Transaksi TendaKu
-- Jalankan setelah migration 20261222_push_notifications.sql.

-- Helper function untuk memeriksa apakah user saat ini adalah admin (pemilik).
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- =========================
-- 1. Kebijakan public.push_tokens
-- =========================
drop policy if exists "User dapat melihat token miliknya" on public.push_tokens;
create policy "User dapat melihat token miliknya"
  on public.push_tokens
  for select
  using (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "User dapat mendaftarkan token miliknya" on public.push_tokens;
create policy "User dapat mendaftarkan token miliknya"
  on public.push_tokens
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "User dapat memperbarui token miliknya" on public.push_tokens;
create policy "User dapat memperbarui token miliknya"
  on public.push_tokens
  for update
  using (auth.uid() = user_id or public.is_admin_user())
  with check (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "User dapat menghapus token miliknya" on public.push_tokens;
create policy "User dapat menghapus token miliknya"
  on public.push_tokens
  for delete
  using (auth.uid() = user_id);

-- =========================
-- 2. Kebijakan public.transaksi
-- =========================
drop policy if exists "User melihat transaksi sendiri dan admin melihat semua" on public.transaksi;
create policy "User melihat transaksi sendiri dan admin melihat semua"
  on public.transaksi
  for select
  using (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "User dapat membuat transaksi penyewaan" on public.transaksi;
create policy "User dapat membuat transaksi penyewaan"
  on public.transaksi
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admin dapat mengubah status transaksi" on public.transaksi;
create policy "Admin dapat mengubah status transaksi"
  on public.transaksi
  for update
  using (public.is_admin_user())
  with check (public.is_admin_user());

-- =========================
-- 3. Kebijakan public.push_notification_logs
-- =========================
drop policy if exists "User melihat log notifikasi miliknya dan admin melihat semua" on public.push_notification_logs;
create policy "User melihat log notifikasi miliknya dan admin melihat semua"
  on public.push_notification_logs
  for select
  using (auth.uid() = user_id or public.is_admin_user());

drop policy if exists "Admin dapat mencatat log pengiriman notifikasi" on public.push_notification_logs;
create policy "Admin dapat mencatat log pengiriman notifikasi"
  on public.push_notification_logs
  for insert
  with check (public.is_admin_user() or auth.uid() = user_id);
