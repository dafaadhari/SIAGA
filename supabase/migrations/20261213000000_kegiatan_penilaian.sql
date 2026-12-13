-- =====================================================================
-- Revisi klien 13 Des 2026
--   1. Foto kegiatan: satu kali per hari dinas, saat sedang bertugas
--      (sesudah absen datang, sebelum absen pulang). Hanya lewat RPC foto_kegiatan().
--   2. Penilaian (kualifikasi lanjut kontrak): admin menilai Layak / Tidak layak
--      per minggu, bulan, atau tahun, dengan catatan.
-- Aman dijalankan ulang.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Kolom foto kegiatan di absensi
-- ---------------------------------------------------------------------
alter table public.absensi
  add column if not exists jam_kegiatan      timestamptz,
  add column if not exists foto_kegiatan     text,
  add column if not exists lat_kegiatan      double precision,
  add column if not exists lng_kegiatan      double precision,
  add column if not exists akurasi_kegiatan  double precision,
  add column if not exists jarak_kegiatan    double precision,
  add column if not exists catatan_kegiatan  text;

-- View memakai a.*; kolom baru baru ikut setelah view dibuat ulang
drop view if exists public.v_laporan_absensi;
create view public.v_laporan_absensi
with (security_invoker = true)
as
select
  a.*,
  p.nama,
  p.nip,
  p.username,
  s.nama as nama_shift,
  case
    when a.jam_datang is null then 'tidak_hadir'
    when a.jam_pulang is null
         and now() > a.jadwal_selesai + make_interval(mins => s.tutup_setelah_menit) then 'tidak_absen_pulang'
    when a.jam_pulang is null then 'sedang_bertugas'
    else 'selesai'
  end as status_kehadiran
from public.absensi a
join public.profiles p on p.id = a.user_id
join public.shifts s on s.id = a.shift_id;

-- ---------------------------------------------------------------------
-- 2. RPC foto_kegiatan(): jam dari server, foto harus baru & milik sendiri
--    Lokasi dicatat (bukan syarat radius: kegiatan bisa di sekitar area kantor).
-- ---------------------------------------------------------------------
create or replace function public.foto_kegiatan(
  p_foto_path text,
  p_lat       float8 default null,
  p_lng       float8 default null,
  p_akurasi   float8 default null,
  p_catatan   text default null
)
returns public.absensi
language plpgsql security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_now    timestamptz := now();
  v_profil public.profiles;
  v_lok    public.lokasi;
  v_row    public.absensi;
  v_jarak  float8;
begin
  if v_uid is null then
    raise exception 'Sesi login habis, silakan login ulang';
  end if;

  select * into v_profil from public.profiles where id = v_uid;
  if not found or not v_profil.aktif then
    raise exception 'Akun tidak aktif, hubungi admin';
  end if;
  if v_profil.role <> 'satpam' then
    raise exception 'Hanya akun satpam yang bisa mengirim foto kegiatan';
  end if;

  if p_foto_path is null or split_part(p_foto_path, '/', 1) <> v_uid::text then
    raise exception 'Foto tidak valid';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'absensi-foto' and name = p_foto_path
      and created_at > v_now - interval '10 minutes'
  ) then
    raise exception 'Foto tidak ditemukan atau sudah kedaluwarsa, ambil foto ulang';
  end if;
  if exists (
    select 1 from public.absensi
    where foto_datang = p_foto_path or foto_pulang = p_foto_path or foto_kegiatan = p_foto_path
  ) then
    raise exception 'Foto ini sudah dipakai, ambil foto baru';
  end if;

  -- Hari dinas yang sedang berjalan (sudah datang, belum pulang, jendela pulang belum tutup)
  select a.* into v_row
  from public.absensi a
  join public.shifts s on s.id = a.shift_id
  where a.user_id = v_uid
    and a.jam_datang is not null
    and a.jam_pulang is null
    and v_now <= a.jadwal_selesai + make_interval(mins => s.tutup_setelah_menit)
  order by a.jadwal_mulai desc
  limit 1
  for update of a;

  if not found then
    raise exception 'Foto kegiatan bisa dikirim setelah absen datang dan sebelum absen pulang';
  end if;
  if v_row.foto_kegiatan is not null then
    raise exception 'Foto kegiatan untuk shift ini sudah dikirim pukul %',
      to_char(v_row.jam_kegiatan at time zone 'Asia/Jakarta', 'HH24.MI');
  end if;

  select * into v_lok from public.lokasi where id = v_row.lokasi_id;
  if p_lat is not null and p_lng is not null and v_lok.id is not null then
    v_jarak := public.jarak_meter(p_lat, p_lng, v_lok.latitude, v_lok.longitude);
  end if;

  perform set_config('app.via_rpc', 'on', true);

  update public.absensi set
    jam_kegiatan     = v_now,
    foto_kegiatan    = p_foto_path,
    lat_kegiatan     = p_lat,
    lng_kegiatan     = p_lng,
    akurasi_kegiatan = p_akurasi,
    jarak_kegiatan   = v_jarak,
    catatan_kegiatan = nullif(trim(p_catatan), '')
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.foto_kegiatan(text, float8, float8, float8, text) from public, anon;
grant  execute on function public.foto_kegiatan(text, float8, float8, float8, text) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Penilaian kualifikasi (lanjut kontrak) — diisi admin
-- ---------------------------------------------------------------------
create table if not exists public.penilaian (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles (id) on delete cascade,
  jenis_periode  text not null check (jenis_periode in ('minggu', 'bulan', 'tahun')),
  dari           date not null,
  sampai         date not null,
  hasil          text not null check (hasil in ('layak', 'tidak_layak')),
  catatan        text,
  dinilai_oleh   uuid references public.profiles (id) on delete set null default auth.uid(),
  dinilai_pada   timestamptz not null default now(),
  unique (user_id, jenis_periode, dari),
  check (sampai >= dari)
);

create index if not exists penilaian_periode_idx on public.penilaian (jenis_periode, dari);

alter table public.penilaian enable row level security;

drop policy if exists "penilaian: admin kelola" on public.penilaian;
create policy "penilaian: admin kelola" on public.penilaian
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Waktu & penilai selalu dari server, juga saat penilaian diganti
create or replace function public.cap_penilaian()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.dinilai_pada := now();
  new.dinilai_oleh := coalesce(auth.uid(), new.dinilai_oleh);
  return new;
end;
$$;

drop trigger if exists penilaian_cap on public.penilaian;
create trigger penilaian_cap
before insert or update on public.penilaian
for each row execute function public.cap_penilaian();
