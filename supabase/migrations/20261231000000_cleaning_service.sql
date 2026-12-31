-- =====================================================================
-- Cleaning Service (CS), disetujui 31 Des 2026
--   1. Peran baru 'cs'. Absensi, foto, radius, dan laporan memakai tabel yang sama dengan satpam.
--   2. shifts.peran: shift CS tidak muncul di HP satpam, dan sebaliknya.
--      CS punya satu shift, pagi sampai sore (jamnya bisa diubah admin di Pengaturan).
--   3. Catatan pekerjaan per area dengan foto SEBELUM dan SESUDAH dibersihkan,
--      hanya lewat RPC catat_pekerjaan(). Satu area boleh dibersihkan berkali-kali sehari.
-- Jalankan SEBELUM versi aplikasi yang baru di-deploy (aplikasi lama tetap jalan).
-- Tidak mengubah absensi, akun, atau shift satpam yang sudah ada. Aman dijalankan ulang.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Peran & shift
-- ---------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('satpam', 'cs', 'admin'));

alter table public.shifts add column if not exists peran text not null default 'satpam';
alter table public.shifts drop constraint if exists shifts_peran_check;
alter table public.shifts add constraint shifts_peran_check check (peran in ('satpam', 'cs'));

insert into public.shifts (nama, jam_mulai, jam_selesai, toleransi_menit, peran)
select 'Pagi', '07:00', '15:00', 15, 'cs'
where not exists (select 1 from public.shifts where peran = 'cs');

-- ---------------------------------------------------------------------
-- 2. Area kerja & pekerjaan
-- ---------------------------------------------------------------------
create table if not exists public.area_kerja (
  id          smallint generated always as identity primary key,
  nama        text not null check (trim(nama) <> ''),
  lokasi_id   smallint references public.lokasi (id),
  urutan      int not null default 0,
  aktif       boolean not null default true,
  created_at  timestamptz not null default now()
);
create unique index if not exists area_kerja_nama_idx on public.area_kerja (lower(nama));

insert into public.area_kerja (nama, lokasi_id, urutan)
select v.nama, (select id from public.lokasi where aktif order by id limit 1), v.urutan
from (values ('Lobi', 1), ('Ruang rapat', 2), ('Toilet lantai 1', 3), ('Musala', 4), ('Halaman depan', 5)) as v (nama, urutan)
where not exists (select 1 from public.area_kerja);

create table if not exists public.pekerjaan_area (
  id                uuid primary key default gen_random_uuid(),
  absensi_id        uuid not null references public.absensi (id) on delete cascade,
  user_id           uuid not null references public.profiles (id) on delete cascade,
  area_id           smallint not null references public.area_kerja (id),

  jam_mulai         timestamptz not null default now(),
  foto_sebelum      text not null,           -- path di bucket 'absensi-foto'
  lat_sebelum       double precision,
  lng_sebelum       double precision,
  akurasi_sebelum   double precision,
  jarak_sebelum     double precision,

  jam_selesai       timestamptz,             -- kosong = belum difoto sesudah
  foto_sesudah      text,
  lat_sesudah       double precision,
  lng_sesudah       double precision,
  akurasi_sesudah   double precision,
  jarak_sesudah     double precision,

  catatan           text,
  check ((jam_selesai is null) = (foto_sesudah is null))
);
create index if not exists pekerjaan_area_absensi_idx on public.pekerjaan_area (absensi_id);
create index if not exists pekerjaan_area_user_idx on public.pekerjaan_area (user_id);
-- satu area tidak bisa dimulai dua kali sebelum yang pertama selesai
create unique index if not exists pekerjaan_area_berjalan_idx
  on public.pekerjaan_area (absensi_id, area_id) where jam_selesai is null;

alter table public.area_kerja     enable row level security;
alter table public.pekerjaan_area enable row level security;

drop policy if exists "area: baca" on public.area_kerja;
create policy "area: baca" on public.area_kerja
  for select to authenticated using (true);
drop policy if exists "area: admin kelola" on public.area_kerja;
create policy "area: admin kelola" on public.area_kerja
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Tidak ada policy tulis: pekerjaan hanya dicatat lewat RPC catat_pekerjaan()
drop policy if exists "pekerjaan: lihat sendiri atau admin" on public.pekerjaan_area;
create policy "pekerjaan: lihat sendiri atau admin" on public.pekerjaan_area
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

revoke all on public.area_kerja, public.pekerjaan_area from anon, authenticated;
grant select, insert, update, delete on public.area_kerja to authenticated;
grant select on public.pekerjaan_area to authenticated;
grant all on public.area_kerja, public.pekerjaan_area to service_role;

-- ---------------------------------------------------------------------
-- 3. Fungsi bantu
-- ---------------------------------------------------------------------

-- Foto harus di folder milik user, baru diupload (maks 10 menit), belum pernah dipakai
create or replace function public.periksa_foto(p_uid uuid, p_foto_path text)
returns void
language plpgsql stable
set search_path = public
as $$
begin
  if p_foto_path is null or split_part(p_foto_path, '/', 1) <> p_uid::text then
    raise exception 'Foto tidak valid';
  end if;
  if not exists (
    select 1 from storage.objects
    where bucket_id = 'absensi-foto' and name = p_foto_path
      and created_at > now() - interval '10 minutes'
  ) then
    raise exception 'Foto tidak ditemukan atau sudah kedaluwarsa, ambil foto ulang';
  end if;
  if exists (
    select 1 from public.absensi
    where foto_datang = p_foto_path or foto_pulang = p_foto_path or foto_kegiatan = p_foto_path
  ) or exists (
    select 1 from public.pekerjaan_area
    where foto_sebelum = p_foto_path or foto_sesudah = p_foto_path
  ) then
    raise exception 'Foto ini sudah dipakai, ambil foto baru';
  end if;
end;
$$;
-- hanya dipanggil dari dalam RPC
revoke execute on function public.periksa_foto(uuid, text) from public, anon, authenticated;

-- Shift aktif milik peran ini yang jam mulainya paling dekat
drop function if exists public.shift_terdekat(timestamptz, text);
create or replace function public.shift_terdekat(p_waktu timestamptz, p_tz text default 'Asia/Jakarta', p_peran text default 'satpam')
returns smallint
language sql stable
set search_path = public
as $$
  select s.id
  from public.shifts s
  cross join generate_series(-1, 1) n
  cross join lateral public.jadwal_shift(s.id, (p_waktu at time zone p_tz)::date + n, p_tz) j
  where s.aktif and s.peran = p_peran
  order by abs(extract(epoch from p_waktu - j.mulai)), s.id
  limit 1;
$$;

-- ---------------------------------------------------------------------
-- 4. RPC absen(): sama seperti sebelumnya, kini juga untuk CS;
--    shift yang dipilih harus milik peran pemanggil
-- ---------------------------------------------------------------------
create or replace function public.absen(
  p_jenis     text,              -- 'datang' | 'pulang'
  p_lat       float8,
  p_lng       float8,
  p_akurasi   float8,            -- meter, dari coords.accuracy
  p_foto_path text,              -- path yang baru diupload ke bucket 'absensi-foto'
  p_catatan   text default null,
  p_shift_id  int default null   -- hanya untuk 'datang'; kosong = shift terdekat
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
  v_tgl    date;
  v_mulai  timestamptz;
  v_selesai timestamptz;
  v_jarak  float8;
  v_luar   boolean;
  v_nama_shift text;
  v_row    public.absensi;
begin
  if v_uid is null then
    raise exception 'Sesi login habis, silakan login ulang';
  end if;

  -- dikunci supaya dua kiriman bersamaan dari satu akun diproses bergantian
  select * into v_profil from public.profiles where id = v_uid for update;
  if not found or not v_profil.aktif then
    raise exception 'Akun tidak aktif, hubungi admin';
  end if;
  if v_profil.role not in ('satpam', 'cs') then
    raise exception 'Hanya akun petugas yang bisa absen';
  end if;
  if p_jenis is null or p_jenis not in ('datang', 'pulang') then
    raise exception 'Jenis absen tidak dikenal';
  end if;
  if p_lat is null or p_lng is null then
    raise exception 'Lokasi GPS tidak terbaca';
  end if;

  perform public.periksa_foto(v_uid, p_foto_path);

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

  if p_jenis = 'datang' then
    select * into v_shift from public.shifts
    where id = coalesce(p_shift_id, public.shift_terdekat(v_now, v_lok.zona_waktu, v_profil.role))
      and aktif and peran = v_profil.role;
    if not found then
      raise exception 'Shift tidak ditemukan, muat ulang aplikasi lalu pilih shift lagi';
    end if;

    select s.nama into v_nama_shift
    from public.absensi a join public.shifts s on s.id = a.shift_id
    where a.user_id = v_uid and a.jam_datang is not null and a.jam_pulang is null
      and v_now <= public.batas_pulang(a.jadwal_selesai, a.jam_datang, s.tutup_setelah_menit)
    limit 1;
    if found then
      raise exception 'Anda masih tercatat bertugas di Shift %. Absen pulang dulu.', v_nama_shift;
    end if;

    select h.tanggal, h.mulai, h.selesai into v_tgl, v_mulai, v_selesai
    from public.hari_dinas_shift(v_shift.id, v_now, v_lok.zona_waktu) h;

    insert into public.absensi (
      user_id, shift_id, lokasi_id, tanggal_dinas, jadwal_mulai, jadwal_selesai,
      jam_datang, foto_datang, lat_datang, lng_datang, akurasi_datang, jarak_datang, luar_radius_datang,
      catatan
    ) values (
      v_uid, v_shift.id, v_lok.id, v_tgl, v_mulai, v_selesai,
      v_now, p_foto_path, p_lat, p_lng, p_akurasi, v_jarak, v_luar,
      nullif(trim(p_catatan), '')
    )
    on conflict (user_id, tanggal_dinas, shift_id) do nothing
    returning * into v_row;

    if v_row.id is null then
      raise exception 'Anda sudah tercatat di Shift % untuk hari dinas %', v_shift.nama, to_char(v_tgl, 'DD-MM-YYYY');
    end if;

  else -- pulang: absen datang terakhir yang belum ditutup, paling lama 24 jam setelah shift selesai
    select a.* into v_row
    from public.absensi a
    where a.user_id = v_uid
      and a.jam_datang is not null
      and a.jam_pulang is null
      and v_now <= public.batas_pulang(a.jadwal_selesai, a.jam_datang, 24 * 60)
    order by a.jam_datang desc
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

revoke execute on function public.absen(text, float8, float8, float8, text, text, int) from public, anon;
grant  execute on function public.absen(text, float8, float8, float8, text, text, int) to authenticated;

-- ---------------------------------------------------------------------
-- 5. RPC status_saya(): shift & daftar_shift disaring menurut peran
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
  v_telat  boolean;
  v_peran  text;
begin
  select * into v_profil from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profil tidak ditemukan';
  end if;
  v_peran := case when v_profil.role = 'cs' then 'cs' else 'satpam' end;

  select * into v_lok from public.lokasi
  where id = coalesce(v_profil.lokasi_id, (select id from public.lokasi where aktif order by id limit 1));
  select * into v_shift from public.shifts
  where id = public.shift_terdekat(now(), coalesce(v_lok.zona_waktu, 'Asia/Jakarta'), v_peran);

  -- sudah datang, belum pulang, dan masih dianggap bertugas
  select a.* into v_buka
  from public.absensi a join public.shifts s on s.id = a.shift_id
  where a.user_id = v_uid and a.jam_datang is not null and a.jam_pulang is null
    and now() <= public.batas_pulang(a.jadwal_selesai, a.jam_datang, s.tutup_setelah_menit)
  order by a.jam_datang desc limit 1;

  select * into v_akhir from public.absensi
  where user_id = v_uid order by coalesce(jam_datang, jadwal_mulai) desc limit 1;

  v_telat := v_buka.id is null and v_akhir.jam_datang is not null and v_akhir.jam_pulang is null
    and now() <= public.batas_pulang(v_akhir.jadwal_selesai, v_akhir.jam_datang, 24 * 60);

  return json_build_object(
    'aksi',            case when v_buka.id is not null then 'pulang' else 'datang' end,
    'absensi_terbuka', case when v_buka.id is not null then row_to_json(v_buka) end,
    'absensi_terakhir',case when v_akhir.id is not null then row_to_json(v_akhir) end,
    'pulang_telat',    case when v_telat then row_to_json(v_akhir) end,
    'profil',          json_build_object('nama', v_profil.nama, 'username', v_profil.username),
    'shift',           case when v_shift.id is not null then row_to_json(v_shift) end,
    'daftar_shift',    (select coalesce(json_agg(s order by s.jam_mulai), '[]'::json) from public.shifts s where s.peran = v_peran),
    'lokasi',          case when v_lok.id is not null then json_build_object(
                         'nama', v_lok.nama, 'latitude', v_lok.latitude, 'longitude', v_lok.longitude,
                         'radius_meter', v_lok.radius_meter, 'akurasi_maks_meter', v_lok.akurasi_maks_meter,
                         'mode_luar_radius', v_lok.mode_luar_radius, 'zona_waktu', v_lok.zona_waktu) end,
    'waktu_server',    now()
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 6. RPC catat_pekerjaan(): foto sebelum (mulai) lalu foto sesudah (selesai)
--    Jam dari server. Lokasi dicatat, bukan syarat radius: GPS di dalam gedung sering meleset.
-- ---------------------------------------------------------------------
create or replace function public.catat_pekerjaan(
  p_langkah   text,              -- 'mulai' (foto sebelum) | 'selesai' (foto sesudah)
  p_area_id   int,
  p_foto_path text,
  p_lat       float8 default null,
  p_lng       float8 default null,
  p_akurasi   float8 default null,
  p_catatan   text default null  -- hanya dipakai saat 'selesai'
)
returns public.pekerjaan_area
language plpgsql security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_now     timestamptz := now();
  v_profil  public.profiles;
  v_absensi public.absensi;
  v_area    public.area_kerja;
  v_lok     public.lokasi;
  v_jarak   float8;
  v_row     public.pekerjaan_area;
begin
  if v_uid is null then
    raise exception 'Sesi login habis, silakan login ulang';
  end if;

  -- dikunci supaya dua kiriman bersamaan dari satu akun diproses bergantian
  select * into v_profil from public.profiles where id = v_uid for update;
  if not found or not v_profil.aktif then
    raise exception 'Akun tidak aktif, hubungi admin';
  end if;
  if v_profil.role <> 'cs' then
    raise exception 'Hanya akun Cleaning Service yang bisa mencatat pekerjaan area';
  end if;
  if p_langkah is null or p_langkah not in ('mulai', 'selesai') then
    raise exception 'Langkah pekerjaan tidak dikenal';
  end if;

  perform public.periksa_foto(v_uid, p_foto_path);

  select a.* into v_absensi
  from public.absensi a join public.shifts s on s.id = a.shift_id
  where a.user_id = v_uid and a.jam_datang is not null and a.jam_pulang is null
    and v_now <= public.batas_pulang(a.jadwal_selesai, a.jam_datang, s.tutup_setelah_menit)
  order by a.jam_datang desc
  limit 1;
  if not found then
    raise exception 'Pekerjaan bisa dicatat setelah absen datang dan sebelum absen pulang';
  end if;

  select * into v_area from public.area_kerja where id = p_area_id;
  if not found then
    raise exception 'Area tidak ditemukan, muat ulang aplikasi';
  end if;

  select * into v_lok from public.lokasi where id = v_absensi.lokasi_id;
  if p_lat is not null and p_lng is not null and v_lok.id is not null then
    v_jarak := public.jarak_meter(p_lat, p_lng, v_lok.latitude, v_lok.longitude);
  end if;

  if p_langkah = 'mulai' then
    if not v_area.aktif then
      raise exception 'Area % sudah tidak dipakai, muat ulang aplikasi', v_area.nama;
    end if;
    insert into public.pekerjaan_area (
      absensi_id, user_id, area_id, jam_mulai, foto_sebelum, lat_sebelum, lng_sebelum, akurasi_sebelum, jarak_sebelum
    ) values (
      v_absensi.id, v_uid, v_area.id, v_now, p_foto_path, p_lat, p_lng, p_akurasi, v_jarak
    )
    on conflict (absensi_id, area_id) where jam_selesai is null do nothing
    returning * into v_row;
    if v_row.id is null then
      raise exception '% masih dikerjakan. Kirim foto sesudah dulu.', v_area.nama;
    end if;
  else
    update public.pekerjaan_area set
      jam_selesai     = v_now,
      foto_sesudah    = p_foto_path,
      lat_sesudah     = p_lat,
      lng_sesudah     = p_lng,
      akurasi_sesudah = p_akurasi,
      jarak_sesudah   = v_jarak,
      catatan         = nullif(trim(p_catatan), '')
    where absensi_id = v_absensi.id and area_id = v_area.id and jam_selesai is null
    returning * into v_row;
    if v_row.id is null then
      raise exception '% belum dimulai. Ambil foto sebelum dulu.', v_area.nama;
    end if;
  end if;

  return v_row;
end;
$$;

revoke execute on function public.catat_pekerjaan(text, int, text, float8, float8, float8, text) from public, anon;
grant  execute on function public.catat_pekerjaan(text, int, text, float8, float8, float8, text) to authenticated;

-- ---------------------------------------------------------------------
-- 7. View laporan (tetap tunduk pada RLS pemanggil)
-- ---------------------------------------------------------------------
-- Sama seperti sebelumnya, ditambah kolom peran di akhir
create or replace view public.v_laporan_absensi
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
         and now() > public.batas_pulang(a.jadwal_selesai, a.jam_datang, s.tutup_setelah_menit) then 'tidak_absen_pulang'
    when a.jam_pulang is null then 'sedang_bertugas'
    else 'selesai'
  end as status_kehadiran,
  p.role as peran
from public.absensi a
join public.profiles p on p.id = a.user_id
join public.shifts s on s.id = a.shift_id;

create or replace view public.v_laporan_pekerjaan
with (security_invoker = true)
as
select
  k.*,
  a.tanggal_dinas,
  a.jam_pulang,
  p.nama,
  p.nip,
  ar.nama as nama_area,
  case when k.jam_selesai is not null
    then greatest(1, round(extract(epoch from k.jam_selesai - k.jam_mulai) / 60))::int end as lama_menit
from public.pekerjaan_area k
join public.absensi a on a.id = k.absensi_id
join public.profiles p on p.id = k.user_id
join public.area_kerja ar on ar.id = k.area_id;

revoke all on public.v_laporan_pekerjaan from anon, authenticated;
grant select on public.v_laporan_pekerjaan to authenticated, service_role;

-- ---------------------------------------------------------------------
-- 8. Dashboard admin ikut diperbarui langsung saat ada pekerjaan baru
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'pekerjaan_area') then
    alter publication supabase_realtime add table public.pekerjaan_area;
  end if;
end;
$$;

commit;

-- PostgREST membaca ulang daftar fungsi & tabel
notify pgrst, 'reload schema';

-- Hasil yang diharapkan: 1 shift CS dan 5 area
select 'Shift CS' as bagian, nama || ' ' || to_char(jam_mulai, 'HH24.MI') || '-' || to_char(jam_selesai, 'HH24.MI') as isi
from public.shifts where peran = 'cs' and aktif
union all
select 'Area', nama from public.area_kerja where aktif;
