# Web Absensi Satpam BPMP

Starter project: skema database + aturan akses + fungsi inti sudah jadi; halaman satpam & admin tinggal dibangun
(lihat `CLAUDE.md` bagian "Urutan kerja").

## Desain

Desain "Kartu Dinas" sudah disetujui. Lihat pratinjaunya tanpa Supabase:

```bash
npm install
npm run dev
# buka http://localhost:5173/preview.html?layar=beranda   (juga: kamera, dashboard, laporan)
```

Aturan desainnya ada di `.claude/skills/desain-kartu-dinas/SKILL.md` (otomatis terbaca Claude Code di proyek ini).
Skill tambahan yang disarankan ada di `CLAUDE.md` bagian "Desain".

## Setup (±20 menit)

1. **Buat project Supabase** di https://supabase.com — region **Southeast Asia (Singapore)**.
2. **Jalankan SQL** di Dashboard > SQL Editor, berurutan:
   1. `supabase/migrations/20261203000000_init.sql`
   2. `supabase/seed.sql`
3. **Matikan pendaftaran publik**: Authentication > Sign In / Providers > matikan *Allow new users to sign up*.
   (Akun hanya dibuat admin.)
4. **Isi `.env.local`**: salin `.env.example`, isi dari Project Settings > API.
5. **Install & isi data demo**
   ```bash
   npm install
   npm run seed:demo
   ```
   Hasilnya: `admin / admin12345`, `demo / satpam123` (untuk dicoba klien), dan 8 satpam fiktif berisi riwayat 30 hari.
6. **Jalankan**: `npm run dev` lalu buka http://localhost:5173
7. **Edge Function** (untuk menu Kelola Satpam):
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-id>
   npx supabase functions deploy admin-users
   ```

## Sebelum demo

- Ganti titik kantor di tabel `lokasi` ke **lokasi pertemuan** (atau kantor BPMP), radius mis. 150 m.
- Pastikan shift akun `demo` sedang "buka" pada jam pertemuan. Absen datang dibuka 60 menit sebelum jam mulai shift
  dan ditutup saat shift selesai. Kalau perlu, buat shift "Demo" dengan jam yang pas lalu pasang ke akun `demo`.
- Jalankan ulang `npm run seed:demo` pagi harinya supaya riwayat demo bersih dan akun `demo` belum absen.
- Deploy ke Vercel (HTTPS wajib untuk kamera & GPS di HP). Isi env `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` di Vercel.
- Uji di Android dan iPhone: izin kamera, izin lokasi, kirim absen, cek muncul di dashboard, unduh Excel.

## Uji SQL (opsional, Postgres lokal)

`supabase/tests/00_stub_supabase_lokal.sql` meniru skema `auth` & `storage` Supabase, lalu
`01_uji_skenario.sql` menguji 21 skenario: radius, akurasi, foto, shift lintas hari, RLS, koreksi admin, audit.

```bash
createdb uji && psql -d uji -f supabase/tests/00_stub_supabase_lokal.sql \
  -f supabase/migrations/20261203000000_init.sql -f supabase/seed.sql -f supabase/tests/01_uji_skenario.sql
```
