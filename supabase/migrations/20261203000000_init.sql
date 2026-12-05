-- =====================================================================
-- Web Absensi Satpam BPMP — skema awal (Fase 1)
-- Jalankan di Supabase: SQL Editor, atau `supabase db push`.
--
-- Prinsip:
--   1. Jam absen SELALU dari server (now()), bukan dari HP.
--   2. Satpam tidak bisa insert/update tabel absensi langsung.
--      Satu-satunya jalan absen adalah RPC public.absen() (security definer).
--   3. Status (terlambat, pulang cepat) dihitung trigger di database,
--      jadi absen lewat RPC maupun koreksi admin memakai rumus yang sama.
--   4. Hari dinas = tanggal jam MULAI shift. Shift 19.00–07.00 yang
--      dimulai 5 Des tercatat sebagai satu baris tanggal 5 Des.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

create table public.shifts (
  id                  smallint generated always as identity primary key,
  nama                text not null,
  jam_mulai           time not null,
  jam_selesai         time not null,
  -- true bila shift melewati tengah malam (mis. 19:00–07:00)
  lintas_hari         boolean generated always as (jam_selesai <= jam_mulai) stored,
  toleransi_menit     int not null default 15 check (toleransi_menit >= 0),
  -- absen datang dibuka sekian menit sebelum shift mulai
  buka_sebelum_menit  int not null default 60 check (buka_sebelum_menit >= 0),
  -- absen pulang masih diterima sampai sekian menit setelah shift selesai
  tutup_setelah_menit int not null default 240 check (tutup_setelah_menit >= 0),
  aktif               boolean not null default true,
  created_at          timestamptz not null default now()
);

create table public.lokasi (
  id                  smallint generated always as identity primary key,
  nama                text not null,
  latitude            double precision not null check (latitude between -90 and 90),
  longitude           double precision not null check (longitude between -180 and 180),
  radius_meter        int not null default 150 check (radius_meter > 0),
  -- GPS dengan akurasi lebih buruk dari ini ditolak (minta coba lagi)
  akurasi_maks_meter  int not null default 100 check (akurasi_maks_meter > 0),
  -- 'tolak' = absen di luar radius ditolak; 'tandai' = diterima tapi ditandai
  mode_luar_radius    text not null default 'tolak' check (mode_luar_radius in ('tolak', 'tandai')),
  zona_waktu          text not null default 'Asia/Jakarta',
  aktif               boolean not null default true,
  created_at          timestamptz not null default now()
);

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  nama        text not null,
  nip         text,
  username    text not null unique,
  role        text not null default 'satpam' check (role in ('satpam', 'admin')),
  shift_id    smallint references public.shifts (id),
  lokasi_id   smallint references public.lokasi (id),
  no_hp       text,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.absensi (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references public.profiles (id) on delete cascade,
  shift_id             smallint not null references public.shifts (id),
  lokasi_id            smallint references public.lokasi (id),
  tanggal_dinas        date not null,
  jadwal_mulai         timestamptz not null,
  jadwal_selesai       timestamptz not null,

  jam_datang           timestamptz,
  foto_datang          text,             -- path di bucket 'absensi-foto'
  lat_datang           double precision,
  lng_datang           double precision,
  akurasi_datang       double precision, -- meter
  jarak_datang         double precision, -- meter dari titik kantor
  luar_radius_datang   boolean not null default false,

  jam_pulang           timestamptz,
  foto_pulang          text,
  lat_pulang           double precision,
  lng_pulang           double precision,
  akurasi_pulang       double precision,
  jarak_pulang         double precision,
  luar_radius_pulang   boolean not null default false,

  -- diisi trigger hitung_status_absensi()
  status_datang        text check (status_datang in ('tepat_waktu', 'terlambat')),
  menit_terlambat      int not null default 0,
  status_pulang        text check (status_pulang in ('tepat_waktu', 'pulang_cepat')),
  menit_pulang_cepat   int not null default 0,

  catatan              text,
  dikoreksi            boolean not null default false,
  alasan_koreksi       text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),

  unique (user_id, tanggal_dinas)
);

create index absensi_tanggal_idx on public.absensi (tanggal_dinas);
create index absensi_user_tanggal_idx on public.absensi (user_id, tanggal_dinas desc);

create table public.audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid,
  aksi       text not null,          -- INSERT / UPDATE / DELETE
  tabel      text not null,
  record_id  uuid,
  data_lama  jsonb,
  data_baru  jsonb,
  waktu      timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. FUNGSI BANTU
-- ---------------------------------------------------------------------

-- Jarak dua titik dalam meter (rumus haversine)
create or replace function public.jarak_meter(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns float8
language sql immutable
as $$
  select 2 * 6371000 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2)
    + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  ));
$$;

-- Apakah user yang sedang login adalah admin aktif
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and aktif
  );
$$;

-- Jadwal mulai & selesai (timestamptz) untuk satu shift di satu hari dinas
create or replace function public.jadwal_shift(p_shift_id smallint, p_tanggal date, p_tz text default 'Asia/Jakarta')
returns table (mulai timestamptz, selesai timestamptz)
language sql stable
set search_path = public
as $$
  select
    (p_tanggal + s.jam_mulai) at time zone p_tz,
    (p_tanggal + s.jam_selesai + case when s.lintas_hari then interval '1 day' else interval '0' end) at time zone p_tz
  from public.shifts s
  where s.id = p_shift_id;
$$;

-- ---------------------------------------------------------------------
-- 3. TRIGGER: status otomatis, tanda koreksi, audit
-- ---------------------------------------------------------------------

create or replace function public.hitung_status_absensi()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_shift public.shifts;
  v_tz    text;
begin
  select * into v_shift from public.shifts where id = new.shift_id;

  -- Isi jadwal otomatis (dipakai saat admin menambah absensi manual)
  if new.jadwal_mulai is null or new.jadwal_selesai is null then
    select coalesce((select zona_waktu from public.lokasi where id = new.lokasi_id), 'Asia/Jakarta') into v_tz;
    select j.mulai, j.selesai into new.jadwal_mulai, new.jadwal_selesai
    from public.jadwal_shift(new.shift_id, new.tanggal_dinas, v_tz) j;
  end if;

  -- Status datang
  if new.jam_datang is null then
    new.status_datang := null;
    new.menit_terlambat := 0;
  elsif new.jam_datang > new.jadwal_mulai + make_interval(mins => v_shift.toleransi_menit) then
    new.status_datang := 'terlambat';
    new.menit_terlambat := ceil(extract(epoch from new.jam_datang - new.jadwal_mulai) / 60)::int;
  else
    new.status_datang := 'tepat_waktu';
    new.menit_terlambat := 0;
  end if;

  -- Status pulang
  if new.jam_pulang is null then
    new.status_pulang := null;
    new.menit_pulang_cepat := 0;
  elsif new.jam_pulang < new.jadwal_selesai then
    new.status_pulang := 'pulang_cepat';
    new.menit_pulang_cepat := ceil(extract(epoch from new.jadwal_selesai - new.jam_pulang) / 60)::int;
  else
    new.status_pulang := 'tepat_waktu';
    new.menit_pulang_cepat := 0;
  end if;

  -- Perubahan di luar RPC absen() oleh user yang login (admin) = koreksi.
  -- Script seed/service role (auth.uid() kosong) tidak ditandai.
  if coalesce(current_setting('app.via_rpc', true), '') <> 'on' and auth.uid() is not null then
    new.dikoreksi := true;
  end if;

  new.updated_at := now();
  return new;
end;
$$;

create trigger absensi_hitung_status
before insert or update on public.absensi
for each row execute function public.hitung_status_absensi();

create or replace function public.catat_audit()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  -- Absen biasa lewat RPC tidak dicatat (sudah tercatat di tabel absensi itu sendiri)
  if coalesce(current_setting('app.via_rpc', true), '') = 'on' then
    return coalesce(new, old);
  end if;

  insert into public.audit_log (actor_id, aksi, tabel, record_id, data_lama, data_baru)
  values (
    auth.uid(),
    tg_op,
    tg_table_name,
    coalesce(new.id, old.id),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) end
  );
  return coalesce(new, old);
end;
$$;

create trigger absensi_audit
after insert or update or delete on public.absensi
for each row execute function public.catat_audit();

-- Profil dibuat otomatis saat akun auth dibuat.
-- role & shift diambil dari app_metadata (hanya bisa diisi service role / Edge Function),
-- BUKAN dari user_metadata, supaya orang tidak bisa mendaftar sebagai admin.
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nama, nip, username, role, shift_id, no_hp)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nama', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'nip',
    coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_app_meta_data ->> 'role', 'satpam'),
    nullif(new.raw_app_meta_data ->> 'shift_id', '')::smallint,
    new.raw_user_meta_data ->> 'no_hp'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.buat_profil_baru();

-- ---------------------------------------------------------------------
-- 4. RPC: absen() — satu-satunya jalan satpam mencatat absensi
-- ---------------------------------------------------------------------

create or replace function public.absen(
  p_jenis     text,              -- 'datang' | 'pulang'
  p_lat       float8,
  p_lng       float8,
  p_akurasi   float8,            -- meter, dari coords.accuracy
  p_foto_path text,              -- path yang baru diupload ke bucket 'absensi-foto'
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
  v_shift  public.shifts;
  v_lok    public.lokasi;
  v_hari   date;
  v_d      date;
  v_mulai  timestamptz;
  v_selesai timestamptz;
  v_jarak  float8;
  v_luar   boolean;
  v_row    public.absensi;
begin
  if v_uid is null then
    raise exception 'Sesi login habis, silakan login ulang';
  end if;

  select * into v_profil from public.profiles where id = v_uid;
  if not found or not v_profil.aktif then
    raise exception 'Akun tidak aktif, hubungi admin';
  end if;
  if v_profil.role <> 'satpam' then
    raise exception 'Hanya akun satpam yang bisa absen';
  end if;
  if p_jenis not in ('datang', 'pulang') then
    raise exception 'Jenis absen tidak dikenal';
  end if;
  if p_lat is null or p_lng is null then
    raise exception 'Lokasi GPS tidak terbaca';
  end if;

  -- Foto: harus di folder milik user, baru diupload (maks 10 menit), belum pernah dipakai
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
  if exists (select 1 from public.absensi where foto_datang = p_foto_path or foto_pulang = p_foto_path) then
    raise exception 'Foto ini sudah dipakai, ambil foto baru';
  end if;

  select * into v_shift from public.shifts where id = v_profil.shift_id and aktif;
  if not found then
    raise exception 'Shift belum diatur untuk akun ini, hubungi admin';
  end if;

  select * into v_lok from public.lokasi
  where id = coalesce(v_profil.lokasi_id, (select id from public.lokasi where aktif order by id limit 1));
  if not found then
    raise exception 'Lokasi kantor belum diatur, hubungi admin';
  end if;

  -- Akurasi & radius
  if p_akurasi is null or p_akurasi > v_lok.akurasi_maks_meter then
    raise exception 'Sinyal GPS kurang akurat (± % m). Pindah ke area terbuka lalu coba lagi.',
      round(coalesce(p_akurasi, 0));
  end if;

  v_jarak := public.jarak_meter(p_lat, p_lng, v_lok.latitude, v_lok.longitude);
  v_luar  := v_jarak > v_lok.radius_meter;
  if v_luar and v_lok.mode_luar_radius = 'tolak' then
    raise exception 'Anda di luar area kantor (% m dari titik, batas % m)',
      round(v_jarak), v_lok.radius_meter;
  end if;

  -- Tandai bahwa perubahan berikut berasal dari RPC (bukan koreksi admin)
  perform set_config('app.via_rpc', 'on', true);

  v_hari := (v_now at time zone v_lok.zona_waktu)::date;

  if p_jenis = 'datang' then
    -- Cari hari dinas yang jendela absennya memuat waktu sekarang.
    -- Kemarin dicek duluan supaya shift malam yang telat parah tetap masuk hari dinas yang benar.
    v_mulai := null;
    foreach v_d in array array[v_hari - 1, v_hari, v_hari + 1] loop
      select j.mulai, j.selesai into v_mulai, v_selesai
      from public.jadwal_shift(v_shift.id, v_d, v_lok.zona_waktu) j;

      exit when v_now between v_mulai - make_interval(mins => v_shift.buka_sebelum_menit) and v_selesai;
      v_mulai := null;
    end loop;

    if v_mulai is null then
      raise exception 'Belum waktunya absen datang. Shift % mulai pukul %',
        v_shift.nama, to_char(v_shift.jam_mulai, 'HH24:MI');
    end if;

    insert into public.absensi (
      user_id, shift_id, lokasi_id, tanggal_dinas, jadwal_mulai, jadwal_selesai,
      jam_datang, foto_datang, lat_datang, lng_datang, akurasi_datang, jarak_datang, luar_radius_datang,
      catatan
    ) values (
      v_uid, v_shift.id, v_lok.id, v_d, v_mulai, v_selesai,
      v_now, p_foto_path, p_lat, p_lng, p_akurasi, v_jarak, v_luar,
      nullif(trim(p_catatan), '')
    )
    on conflict (user_id, tanggal_dinas) do nothing
    returning * into v_row;

    if v_row.id is null then
      raise exception 'Anda sudah absen datang untuk hari dinas %', to_char(v_d, 'DD-MM-YYYY');
    end if;

  else -- pulang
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
      raise exception 'Tidak ada absen datang yang bisa ditutup. Absen datang dulu, atau hubungi admin.';
    end if;

    update public.absensi set
      jam_pulang         = v_now,
      foto_pulang        = p_foto_path,
      lat_pulang         = p_lat,
      lng_pulang         = p_lng,
      akurasi_pulang     = p_akurasi,
      jarak_pulang       = v_jarak,
      luar_radius_pulang = v_luar,
      catatan            = coalesce(nullif(trim(p_catatan), ''), catatan)
    where id = v_row.id
    returning * into v_row;
  end if;

  return v_row;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. RPC: status_saya() — untuk layar Beranda satpam
--    Mengembalikan aksi berikutnya ('datang' | 'pulang'), absensi terbuka,
--    shift, lokasi kantor, dan jam server.
-- ---------------------------------------------------------------------

create or replace function public.status_saya()
returns json
language plpgsql stable security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_profil public.profiles;
  v_shift  public.shifts;
  v_lok    public.lokasi;
  v_buka   public.absensi;
  v_akhir  public.absensi;
begin
  select * into v_profil from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profil tidak ditemukan';
  end if;

  select * into v_shift from public.shifts where id = v_profil.shift_id;
  select * into v_lok from public.lokasi
  where id = coalesce(v_profil.lokasi_id, (select id from public.lokasi where aktif order by id limit 1));

  -- absensi yang sudah datang tapi belum pulang dan masih dalam jendela pulang
  select a.* into v_buka
  from public.absensi a join public.shifts s on s.id = a.shift_id
  where a.user_id = v_uid and a.jam_datang is not null and a.jam_pulang is null
    and now() <= a.jadwal_selesai + make_interval(mins => s.tutup_setelah_menit)
  order by a.jadwal_mulai desc limit 1;

  select * into v_akhir from public.absensi
  where user_id = v_uid order by jadwal_mulai desc limit 1;

  return json_build_object(
    'aksi',            case when v_buka.id is not null then 'pulang' else 'datang' end,
    'absensi_terbuka', case when v_buka.id is not null then row_to_json(v_buka) end,
    'absensi_terakhir',case when v_akhir.id is not null then row_to_json(v_akhir) end,
    'profil',          json_build_object('nama', v_profil.nama, 'username', v_profil.username),
    'shift',           case when v_shift.id is not null then row_to_json(v_shift) end,
    'lokasi',          case when v_lok.id is not null then json_build_object(
                         'nama', v_lok.nama, 'latitude', v_lok.latitude, 'longitude', v_lok.longitude,
                         'radius_meter', v_lok.radius_meter, 'akurasi_maks_meter', v_lok.akurasi_maks_meter,
                         'mode_luar_radius', v_lok.mode_luar_radius, 'zona_waktu', v_lok.zona_waktu) end,
    'waktu_server',    now()
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 6. VIEW laporan (security_invoker: tetap tunduk pada RLS pemanggil)
-- ---------------------------------------------------------------------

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
-- 7. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------

alter table public.shifts    enable row level security;
alter table public.lokasi    enable row level security;
alter table public.profiles  enable row level security;
alter table public.absensi   enable row level security;
alter table public.audit_log enable row level security;

-- shifts & lokasi: semua user login boleh baca, hanya admin yang mengubah
create policy "shift: baca" on public.shifts
  for select to authenticated using (true);
create policy "shift: admin kelola" on public.shifts
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "lokasi: baca" on public.lokasi
  for select to authenticated using (true);
create policy "lokasi: admin kelola" on public.lokasi
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- profiles: lihat diri sendiri; admin lihat & ubah semua.
-- Pembuatan akun lewat Edge Function admin-users (service role).
create policy "profil: lihat sendiri atau admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "profil: admin ubah" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- absensi: satpam hanya MEMBACA miliknya; menulis hanya lewat RPC absen().
-- Admin boleh membaca semua dan mengoreksi (tercatat di audit_log).
create policy "absensi: lihat sendiri atau admin" on public.absensi
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "absensi: admin tambah" on public.absensi
  for insert to authenticated with check (public.is_admin());
create policy "absensi: admin koreksi" on public.absensi
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "absensi: admin hapus" on public.absensi
  for delete to authenticated using (public.is_admin());

create policy "audit: admin baca" on public.audit_log
  for select to authenticated using (public.is_admin());

-- Hak eksekusi fungsi
revoke execute on function public.absen(text, float8, float8, float8, text, text) from public, anon;
revoke execute on function public.status_saya() from public, anon;
grant  execute on function public.absen(text, float8, float8, float8, text, text) to authenticated;
grant  execute on function public.status_saya() to authenticated;

-- ---------------------------------------------------------------------
-- 8. STORAGE: bucket foto absensi (privat)
--    Path foto: <user_id>/<tanggal>-<jenis>-<random>.jpg
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('absensi-foto', 'absensi-foto', false, 1048576, array['image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "foto: satpam upload ke folder sendiri" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'absensi-foto' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "foto: lihat milik sendiri atau admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'absensi-foto'
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

create policy "foto: admin hapus" on storage.objects
  for delete to authenticated
  using (bucket_id = 'absensi-foto' and public.is_admin());
