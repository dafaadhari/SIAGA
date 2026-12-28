-- Hanya untuk skema awal (20261203000000_init.sql). Setelah 20261228000000_tiga_shift.sql,
-- shift dipilih satpam dan absen dibuka 24 jam, jadi T12 dan T14 tidak berlaku lagi.
\set QUIET on
\pset footer off
-- ===== SETUP (postgres) =====
create temp table jam as
select (now() at time zone 'Asia/Jakarta')::time as t;

insert into shifts (nama, jam_mulai, jam_selesai)
select 'T_telat',   (t - interval '30 min')::time, (t + interval '7 hours 30 min')::time from jam;   -- id 3
insert into shifts (nama, jam_mulai, jam_selesai)
select 'T_kemarin', (t + interval '2 hours')::time, (t + interval '1 hour')::time from jam;          -- id 4 (lintas, mulai kemarin)
insert into shifts (nama, jam_mulai, jam_selesai)
select 'T_belum',   (t + interval '3 hours')::time, (t + interval '3 hours 10 min')::time from jam; -- id 5
select id, nama, jam_mulai, jam_selesai, lintas_hari from shifts order by id;

insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values
 ('11111111-1111-1111-1111-111111111111','andi@absensi.internal','{"nama":"Andi","username":"andi"}','{"role":"satpam","shift_id":"3"}'),
 ('22222222-2222-2222-2222-222222222222','budi@absensi.internal','{"nama":"Budi","username":"budi"}','{"role":"satpam","shift_id":"4"}'),
 ('33333333-3333-3333-3333-333333333333','cici@absensi.internal','{"nama":"Cici","username":"cici"}','{"role":"satpam","shift_id":"5"}'),
 ('44444444-4444-4444-4444-444444444444','dodi@absensi.internal','{"nama":"Dodi","username":"dodi","role":"admin"}','{"shift_id":"3"}'),
 ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','admin@absensi.internal','{}','{"role":"admin"}');
\echo '--- profil (dodi mencoba role admin lewat user_metadata -> harus tetap satpam)'
select username, nama, role, shift_id from profiles order by username;

-- ===== SATPAM ANDI =====
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

\echo '--- T1: absen tanpa foto terupload (harus gagal)'
select tanggal_dinas from absen('datang', -6.175392, 106.827153, 10, '11111111-1111-1111-1111-111111111111/a.jpg');

\echo '--- T2: upload ke folder orang lain (harus gagal RLS)'
insert into storage.objects (bucket_id, name) values ('absensi-foto', '22222222-2222-2222-2222-222222222222/x.jpg');

\echo '--- upload foto sendiri (ok)'
insert into storage.objects (bucket_id, name) values
 ('absensi-foto', '11111111-1111-1111-1111-111111111111/a.jpg'),
 ('absensi-foto', '11111111-1111-1111-1111-111111111111/b.jpg');

\echo '--- T3: di luar radius ~2,7 km (harus gagal)'
select tanggal_dinas from absen('datang', -6.20, 106.827153, 10, '11111111-1111-1111-1111-111111111111/a.jpg');

\echo '--- T4: akurasi 300 m (harus gagal)'
select tanggal_dinas from absen('datang', -6.175392, 106.827153, 300, '11111111-1111-1111-1111-111111111111/a.jpg');

\echo '--- T5: absen datang 80 m dari titik (ok, terlambat ~30 menit)'
select tanggal_dinas, status_datang, menit_terlambat, round(jarak_datang) jarak, dikoreksi
from absen('datang', -6.1747, 106.8272, 12, '11111111-1111-1111-1111-111111111111/a.jpg', 'macet');

\echo '--- T6: absen datang lagi (harus gagal: sudah absen / foto dipakai)'
select tanggal_dinas from absen('datang', -6.175392, 106.827153, 10, '11111111-1111-1111-1111-111111111111/a.jpg');

\echo '--- T7: insert langsung ke absensi (harus gagal RLS)'
insert into absensi (user_id, shift_id, tanggal_dinas, jadwal_mulai, jadwal_selesai)
values ('11111111-1111-1111-1111-111111111111', 3, current_date, now(), now());

\echo '--- T8: update langsung (harus 0 baris)'
update absensi set menit_terlambat = 0;

\echo '--- T9: status_saya -> aksi pulang'
select status_saya() ->> 'aksi' as aksi;

\echo '--- T10: absen pulang (ok, pulang cepat)'
select status_pulang, menit_pulang_cepat > 400 as lebih_400_menit from absen('pulang', -6.175392, 106.827153, 10, '11111111-1111-1111-1111-111111111111/b.jpg');

\echo '--- T11: status_saya -> aksi datang lagi'
select status_saya() ->> 'aksi' as aksi;

-- ===== SATPAM BUDI (shift lintas hari, mulai kemarin) =====
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into storage.objects (bucket_id, name) values ('absensi-foto', '22222222-2222-2222-2222-222222222222/a.jpg');
\echo '--- T12: Budi absen datang -> tanggal_dinas harus KEMARIN'
select tanggal_dinas = (now() at time zone 'Asia/Jakarta')::date - 1 as tanggal_kemarin, status_datang, nama_hari from (
  select *, to_char(tanggal_dinas, 'DD-MM') nama_hari from absen('datang', -6.175392, 106.827153, 10, '22222222-2222-2222-2222-222222222222/a.jpg')) x;

\echo '--- T13: Budi hanya melihat absensinya sendiri (1 baris)'
select count(*) from absensi;

-- ===== SATPAM CICI (shift belum dibuka) =====
set request.jwt.claim.sub = '33333333-3333-3333-3333-333333333333';
insert into storage.objects (bucket_id, name) values ('absensi-foto', '33333333-3333-3333-3333-333333333333/a.jpg');
\echo '--- T14: Cici absen terlalu awal (harus gagal)'
select tanggal_dinas from absen('datang', -6.175392, 106.827153, 10, '33333333-3333-3333-3333-333333333333/a.jpg');

\echo '--- T15: Dodi (role admin via user_metadata ditolak) -> bisa lihat semua? harus 0'
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
select count(*) from absensi;

-- ===== ADMIN =====
set request.jwt.claim.sub = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
\echo '--- T16: admin melihat semua (2 baris)'
select username, tanggal_dinas, status_datang, status_pulang, status_kehadiran from v_laporan_absensi order by username;

\echo '--- T17: admin tidak bisa absen'
select tanggal_dinas from absen('datang', -6.175392, 106.827153, 10, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa/a.jpg');

\echo '--- T18: koreksi admin: jam datang Andi = jadwal_mulai -> tepat_waktu, dikoreksi, ada audit'
update absensi set jam_datang = jadwal_mulai, alasan_koreksi = 'Lupa absen, dikonfirmasi danru'
where user_id = '11111111-1111-1111-1111-111111111111';
select status_datang, menit_terlambat, dikoreksi from absensi where user_id = '11111111-1111-1111-1111-111111111111';
select aksi, tabel, actor_id is not null as ada_actor, data_lama ->> 'status_datang' lama, data_baru ->> 'status_datang' baru from audit_log;

\echo '--- T19: admin tambah absensi manual untuk Cici (jadwal terisi otomatis)'
insert into absensi (user_id, shift_id, tanggal_dinas, jam_datang, catatan)
select '33333333-3333-3333-3333-333333333333', 5, current_date - 1, null, 'Sakit' ;
select username, status_kehadiran, jadwal_mulai is not null as jadwal_terisi from v_laporan_absensi where username='cici';

-- ===== MODE TANDAI =====
reset role;
update lokasi set mode_luar_radius = 'tandai';
insert into storage.objects (bucket_id, name) values ('absensi-foto', '44444444-4444-4444-4444-444444444444/a.jpg');
set role authenticated;
set request.jwt.claim.sub = '44444444-4444-4444-4444-444444444444';
\echo '--- T20: mode tandai, Dodi 2,7 km jauhnya -> diterima, luar_radius = true'
select luar_radius_datang, round(jarak_datang) jarak from absen('datang', -6.20, 106.827153, 10, '44444444-4444-4444-4444-444444444444/a.jpg');

\echo '--- T21: anon tidak boleh panggil absen'
set role anon;
select absen('datang', 0, 0, 1, 'x/y.jpg');
