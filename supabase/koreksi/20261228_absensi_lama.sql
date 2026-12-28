-- Sekali jalan, SESUDAH migrations/20261228000000_tiga_shift.sql.
-- Absensi satpam asli sejak 23 Des 2026 yang masih memakai shift lama (Pagi/Malam) dipindah
-- ke shift 1/2/3 yang jam mulainya paling dekat dengan jam datang. Jam & foto tidak diubah;
-- terlambat/pulang cepat dihitung ulang trigger. Data sebelum diubah tersimpan di audit_log.
-- Aman dijalankan ulang (baris yang sudah pindah tidak tersentuh lagi).

begin;

update public.absensi a
set shift_id       = h.shift_id,
    tanggal_dinas  = h.tanggal,
    jadwal_mulai   = h.mulai,
    jadwal_selesai = h.selesai,
    dikoreksi      = true,
    alasan_koreksi = 'Disesuaikan ke jadwal tiga shift'
from (
  select x.id, t.shift_id, d.tanggal, d.mulai, d.selesai
  from public.absensi x
  join public.shifts s on s.id = x.shift_id and s.nama in ('Pagi', 'Malam')
  join public.profiles p on p.id = x.user_id and p.username ~ '^[0-9]+$' -- akun asli, bukan akun demo
  cross join lateral (select public.shift_terdekat(x.jam_datang) as shift_id) t
  cross join lateral public.hari_dinas_shift(t.shift_id, x.jam_datang) d
  where x.tanggal_dinas >= date '2026-12-23'
    and x.jam_datang is not null
    and not x.dikoreksi
    -- absen "datang" ini menurut catatannya adalah absen pulang shift 1; jam datangnya harus ditanyakan
    and x.id <> 'cb6ca85c-0738-46df-9106-1664938a5bf4'
) h
where a.id = h.id;

commit;

-- Hasil
select p.nama, 'Shift ' || s.nama as shift, a.tanggal_dinas,
       to_char(a.jam_datang at time zone 'Asia/Jakarta', 'DD Mon HH24.MI') as datang,
       to_char(a.jam_pulang at time zone 'Asia/Jakarta', 'DD Mon HH24.MI') as pulang,
       a.menit_terlambat, a.menit_pulang_cepat
from public.absensi a
join public.profiles p on p.id = a.user_id
join public.shifts s on s.id = a.shift_id
where p.username ~ '^[0-9]+$' and a.tanggal_dinas >= date '2026-12-23'
order by a.jam_datang;
