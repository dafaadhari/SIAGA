-- =====================================================================
-- Revisi klien 28 Des 2026
--   1. Tiga shift: 1 (07.00–15.00), 2 (15.00–23.00), 3 (23.00–07.00).
--      Shift lama (Pagi/Malam) dinonaktifkan, bukan dihapus, supaya riwayat tetap utuh.
--   2. Satpam bergantian shift: shift dipilih satpam saat absen datang, dan absen
--      dibuka 24 jam. Datang lewat toleransi tetap diterima, tercatat terlambat.
--   3. Absen pulang yang lupa masih bisa diisi sampai 24 jam setelah shift selesai.
-- Jalankan SEBELUM versi aplikasi yang baru di-deploy (aplikasi lama tetap jalan).
-- Aman dijalankan ulang.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Shift
-- ---------------------------------------------------------------------
update public.shifts set aktif = false where nama in ('Pagi', 'Malam');

insert into public.shifts (nama, jam_mulai, jam_selesai, toleransi_menit)
select v.nama, v.mulai::time, v.selesai::time, 15
from (values ('1', '07:00', '15:00'), ('2', '15:00', '23:00'), ('3', '23:00', '07:00')) as v (nama, mulai, selesai)
where not exists (select 1 from public.shifts s where s.nama = v.nama);

-- Satu baris per satpam per hari dinas PER SHIFT (shift 1 lalu shift 3 di tanggal yang sama itu mungkin)
alter table public.absensi drop constraint if exists absensi_user_id_tanggal_dinas_key;
alter table public.absensi drop constraint if exists absensi_user_tanggal_shift_key;
alter table public.absensi add constraint absensi_user_tanggal_shift_key unique (user_id, tanggal_dinas, shift_id);

-- ---------------------------------------------------------------------
-- 2. Fungsi bantu
-- ---------------------------------------------------------------------

-- Hari dinas sebuah shift untuk waktu tertentu. Selalu ada hasilnya (24 jam terbagi habis):
-- sisa waktu di luar shift dibagi dua, separuh pertama = telat, separuh kedua = datang lebih awal.
-- Shift 07.00–15.00: pukul 23.00 (malam sebelumnya) s.d. 23.00 masuk hari dinas itu.
create or replace function public.hari_dinas_shift(p_shift_id smallint, p_waktu timestamptz, p_tz text default 'Asia/Jakarta')
returns table (tanggal date, mulai timestamptz, selesai timestamptz)
language sql stable
set search_path = public
as $$
  select d.tgl, j.mulai, j.selesai
  from generate_series(-1, 1) n
  cross join lateral (select (p_waktu at time zone p_tz)::date + n as tgl) d
  cross join lateral public.jadwal_shift(p_shift_id, d.tgl, p_tz) j
  where p_waktu >= j.mulai - (interval '24 hours' - (j.selesai - j.mulai)) / 2
    and p_waktu <  j.mulai - (interval '24 hours' - (j.selesai - j.mulai)) / 2 + interval '24 hours'
  order by d.tgl
  limit 1;
$$;

-- Shift aktif yang jam mulainya paling dekat (pilihan awal di beranda satpam)
create or replace function public.shift_terdekat(p_waktu timestamptz, p_tz text default 'Asia/Jakarta')
returns smallint
language sql stable
set search_path = public
as $$
  select s.id
  from public.shifts s
  cross join generate_series(-1, 1) n
  cross join lateral public.jadwal_shift(s.id, (p_waktu at time zone p_tz)::date + n, p_tz) j
  where s.aktif
  order by abs(extract(epoch from p_waktu - j.mulai)), s.id
  limit 1;
$$;

-- Sampai kapan satpam dianggap masih bertugas bila belum absen pulang.
-- Datang sangat telat (setelah shift selesai) dihitung dari jam datangnya.
create or replace function public.batas_pulang(p_selesai timestamptz, p_datang timestamptz, p_menit int)
returns timestamptz
language sql stable
as $$
  select greatest(p_selesai, p_datang) + make_interval(mins => p_menit);
$$;

-- ---------------------------------------------------------------------
-- 3. RPC absen(): shift dipilih satpam, dibuka 24 jam
-- ---------------------------------------------------------------------
drop function if exists public.absen(text, float8, float8, float8, text, text);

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
  if v_profil.role <> 'satpam' then
    raise exception 'Hanya akun satpam yang bisa absen';
  end if;
  if p_jenis is null or p_jenis not in ('datang', 'pulang') then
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
  if exists (
    select 1 from public.absensi
    where foto_datang = p_foto_path or foto_pulang = p_foto_path or foto_kegiatan = p_foto_path
  ) then
    raise exception 'Foto ini sudah dipakai, ambil foto baru';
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

  if p_jenis = 'datang' then
    select * into v_shift from public.shifts
    where id = coalesce(p_shift_id, public.shift_terdekat(v_now, v_lok.zona_waktu)) and aktif;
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
-- 4. RPC status_saya()
--    shift        = shift terdekat menurut jam server (pilihan awal)
--    daftar_shift = semua shift (yang nonaktif ikut, untuk nama shift di riwayat)
--    pulang_telat = absen terakhir yang lupa ditutup dan masih bisa diisi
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
begin
  select * into v_profil from public.profiles where id = v_uid;
  if not found then
    raise exception 'Profil tidak ditemukan';
  end if;

  select * into v_lok from public.lokasi
  where id = coalesce(v_profil.lokasi_id, (select id from public.lokasi where aktif order by id limit 1));
  select * into v_shift from public.shifts
  where id = public.shift_terdekat(now(), coalesce(v_lok.zona_waktu, 'Asia/Jakarta'));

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
    'daftar_shift',    (select coalesce(json_agg(s order by s.jam_mulai), '[]'::json) from public.shifts s),
    'lokasi',          case when v_lok.id is not null then json_build_object(
                         'nama', v_lok.nama, 'latitude', v_lok.latitude, 'longitude', v_lok.longitude,
                         'radius_meter', v_lok.radius_meter, 'akurasi_maks_meter', v_lok.akurasi_maks_meter,
                         'mode_luar_radius', v_lok.mode_luar_radius, 'zona_waktu', v_lok.zona_waktu) end,
    'waktu_server',    now()
  );
end;
$$;

-- ---------------------------------------------------------------------
-- 5. View laporan & foto kegiatan: pakai batas_pulang() yang sama
-- ---------------------------------------------------------------------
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
  end as status_kehadiran
from public.absensi a
join public.profiles p on p.id = a.user_id
join public.shifts s on s.id = a.shift_id;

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
    and v_now <= public.batas_pulang(a.jadwal_selesai, a.jam_datang, s.tutup_setelah_menit)
  order by a.jam_datang desc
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

commit;

-- PostgREST membaca ulang daftar fungsi
notify pgrst, 'reload schema';
