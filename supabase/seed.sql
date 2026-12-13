-- Data awal: dua shift dan satu titik kantor.
-- GANTI koordinat di bawah dengan titik kantor BPMP yang sebenarnya
-- (bisa juga lewat menu Pengaturan di aplikasi setelah jadi).

insert into public.shifts (nama, jam_mulai, jam_selesai, toleransi_menit)
values
  ('Pagi',  '07:00', '19:00', 15),
  ('Malam', '19:00', '07:00', 15);

insert into public.lokasi (nama, latitude, longitude, radius_meter, mode_luar_radius)
values
  -- Titik kantor BPMP (dari klien, 13 Des 2026)
  ('Kantor BPMP', -6.368911378633171, 106.2802235573514, 150, 'tolak');

-- Admin pertama:
-- 1. Supabase Dashboard > Authentication > Add user (email: admin@absensi.internal, centang Auto Confirm)
-- 2. Jalankan:
--    update public.profiles set role = 'admin', nama = 'Admin BPMP' where username = 'admin';
