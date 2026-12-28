-- Data awal: satu titik kantor. Shift 1, 2, 3 dibuat migration 20261228000000_tiga_shift.sql.
-- GANTI koordinat di bawah dengan titik kantor BPMP yang sebenarnya
-- (bisa juga lewat menu Pengaturan di aplikasi setelah jadi).

insert into public.lokasi (nama, latitude, longitude, radius_meter, mode_luar_radius)
values
  -- Titik kantor BPMP (dari klien, 13 Des 2026)
  ('Kantor BPMP', -6.368911378633171, 106.2802235573514, 150, 'tolak');

-- Admin pertama:
-- 1. Supabase Dashboard > Authentication > Add user (email: admin@absensi.internal, centang Auto Confirm)
-- 2. Jalankan:
--    update public.profiles set role = 'admin', nama = 'Admin BPMP' where username = 'admin';
