-- Migration: Dukungan Push Notification (Anggota 2) & Sinkronisasi Transaksi TendaKu
-- Jalankan SQL ini di Supabase SQL Editor atau melalui Supabase CLI (`supabase db push`).

create extension if not exists pgcrypto;

-- 1. Tabel token push notification perangkat pengguna
create table if not exists public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  expo_push_token text not null,
  platform text not null check (platform in ('android', 'ios', 'web')),
  device_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_push_tokens_user_token unique (user_id, expo_push_token)
);

create index if not exists idx_push_tokens_user_id
  on public.push_tokens (user_id);

create index if not exists idx_push_tokens_active
  on public.push_tokens (user_id, is_active)
  where is_active = true;

-- 2. Tabel transaksi penyewaan untuk sinkronisasi lintas perangkat (penyewa & pemilik/admin)
create table if not exists public.transaksi (
  id text primary key,
  user_id uuid references auth.users(id) on delete set null,
  penyewa text not null,
  barang_id integer not null,
  jumlah integer not null check (jumlah > 0),
  tanggal_pinjam date not null,
  tanggal_kembali date not null,
  status text not null default 'menunggu' check (
    status in (
      'menunggu',
      'dikonfirmasi',
      'dipinjam',
      'dikembalikan',
      'terlambat',
      'dibatalkan'
    )
  ),
  push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_transaksi_tanggal check (tanggal_kembali >= tanggal_pinjam)
);

create index if not exists idx_transaksi_user_id
  on public.transaksi (user_id);

create index if not exists idx_transaksi_status
  on public.transaksi (status);

-- 3. Tabel log pengiriman push notification untuk audit & debugging
create table if not exists public.push_notification_logs (
  id uuid primary key default gen_random_uuid(),
  rental_id text,
  user_id uuid references auth.users(id) on delete set null,
  expo_push_token text not null,
  title text not null,
  body text not null,
  rental_status text,
  delivery_status text not null check (delivery_status in ('sent', 'failed')),
  expo_ticket_id text,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_logs_user_id
  on public.push_notification_logs (user_id, created_at desc);

create index if not exists idx_push_logs_rental_id
  on public.push_notification_logs (rental_id, created_at desc);

-- Trigger otomatis memperbarui kolom updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_push_tokens_updated_at on public.push_tokens;
create trigger trg_push_tokens_updated_at
  before update on public.push_tokens
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_transaksi_updated_at on public.transaksi;
create trigger trg_transaksi_updated_at
  before update on public.transaksi
  for each row
  execute function public.set_updated_at();

-- Aktifkan Row Level Security (kebijakan detail ada di policies/push_notifications_rls.sql)
alter table public.push_tokens enable row level security;
alter table public.transaksi enable row level security;
alter table public.push_notification_logs enable row level security;
