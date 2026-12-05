# SIAGA - Web Absensi Satpam BPMP

Nama produk: **SIAGA** (Sistem Absensi Garda), keterangan "Absensi Satpam BPMP".

Aplikasi web absensi untuk satpam BPMP (Balai Penjaminan Mutu Pendidikan). Satpam absen datang dan pulang
dari HP dengan foto + jam server + lokasi GPS; admin (atasan satpam) memantau dan mengunduh laporan Excel.

- Dokumen kebutuhan lengkap (kode F-01 s.d. F-18, alur, format laporan):
  https://claude.ai/artifact/Lgb53DMvEdnm87hkP8iyaS
- **Target pertama: demo ke klien Sabtu, 5 Desember 2026.** Prioritaskan alur demo (lihat "Urutan kerja").
- Bahasa UI, pesan error, nama variabel domain: **Bahasa Indonesia**.

## Stack

React 19 + Vite + TypeScript + Tailwind CSS v4 · Supabase (Auth, Postgres, Storage, Edge Functions) · Vercel ·
ExcelJS (laporan) · react-leaflet + OpenStreetMap (peta) · date-fns · Plus Jakarta Sans (fontsource) ·
Phosphor Icons.

Bila klien nanti mewajibkan hosting di server BPMP, backend bisa dipindah ke Laravel + Inertia React.
Karena itu: **logika bisnis tinggal di database (RPC + trigger), komponen React hanya memanggil fungsi di `src/lib/`.**

## Desain (SUDAH DISETUJUI KLIEN — jangan dirancang ulang)

- **Selalu baca skill proyek `.claude/skills/desain-kartu-dinas/SKILL.md` sebelum menyentuh UI.**
- Acuan visual: `npm run dev` lalu buka `/preview.html?layar=beranda`, `kamera`, `berhasil`, `dashboard`, `laporan`.
  (`qrpos` dan `scanqr` = fitur tahap lanjutan, belum dibangun.)
  Kode pratinjau: `src/preview/PreviewApp.tsx` (data contoh di `src/preview/dataContoh.ts`).
- Komponen tampilan sudah jadi di `src/components/ui/` dan `src/features/*/components/`. Halaman asli tinggal
  merangkai komponen itu dengan data dari `src/lib/`. Jangan membuat versi baru dari komponen yang sudah ada.

## Skill

Skill proyek (sudah ada di `.claude/skills/`):

| Skill | Kapan dipakai |
| --- | --- |
| `desain-kartu-dinas` | setiap kerja UI |
| `gladi-demo` | menyiapkan, menguji, dan menyusun urutan demo ke klien |
| `fitur-qr-pos` | hanya saat diminta membangun fitur lanjutan QR pos |

Skill resmi untuk pengembangan (pasang sekali di folder proyek):

```bash
# Supabase: RLS, migration, Edge Functions, auth (pembuat: Supabase)
npx skills add supabase/agent-skills --skill supabase

# Uji aplikasi di browser dengan Playwright: screenshot, log console (pembuat: Anthropic)
npx skills add https://github.com/anthropics/skills --skill webapp-testing
```

Skill desain tambahan (opsional, skill proyek tetap yang utama):

```bash
# Anthropic frontend-design (arah estetika, anti tampilan "template AI")
git clone https://github.com/anthropics/skills.git /tmp/anthropic-skills
cp -r /tmp/anthropic-skills/skills/frontend-design ~/.claude/skills/

# minimalist-ui (rapi, minimalis; MIT)
npx skills add https://github.com/Leonxlnx/taste-skill --skill minimalist-ui

# Vercel web-design-guidelines (cek aksesibilitas, fokus, label; MIT)
git clone https://github.com/vercel-labs/agent-skills.git /tmp/vercel-skills
cp -r /tmp/vercel-skills/skills/web-design-guidelines ~/.claude/skills/
```

Bila skill luar bertentangan dengan `desain-kartu-dinas` (mis. menyarankan font atau warna lain), **ikuti `desain-kartu-dinas`**.

## Aturan yang TIDAK boleh dilanggar

1. **Jam absen resmi = `now()` di database.** Jangan pernah mengirim jam dari HP untuk disimpan.
   `src/lib/waktu.ts` hanya untuk tampilan (jam di layar & cap foto memakai perkiraan jam server).
2. **Satpam mencatat absen HANYA lewat RPC `absen()`** (`kirimAbsen()` di `src/lib/absen.ts`).
   RLS menolak insert/update langsung dari satpam ke tabel `absensi`.
3. **Status (terlambat, pulang cepat) dihitung trigger `hitung_status_absensi`.** Jangan hitung ulang di frontend
   untuk disimpan. Frontend cukup menampilkan (`labelStatus()` di `src/lib/status.ts`).
4. **Hari dinas = tanggal jam mulai shift.** Shift malam 19.00–07.00 mulai 5 Des = satu baris tanggal 5 Des.
5. **Foto hanya dari kamera live** (`bukaKamera` + `ambilFotoBercap` di `src/lib/kamera.ts`).
   Jangan pakai `<input type="file">` untuk absen.
6. **Validasi radius yang sah ada di server.** Jarak di frontend (`jarakMeter`) hanya pratinjau.
7. `SUPABASE_SERVICE_ROLE_KEY` tidak boleh masuk kode frontend atau variabel berawalan `VITE_`.
8. Kamera & GPS butuh **HTTPS** (localhost di laptop boleh). Uji di HP lewat deploy Vercel.

## Struktur

```
.claude/skills/desain-kartu-dinas/    sistem desain yang disetujui (WAJIB dibaca untuk kerja UI)
.claude/skills/gladi-demo/            persiapan, uji, dan urutan demo ke klien
.claude/skills/fitur-qr-pos/          rancangan fitur lanjutan QR pos (belum dibangun)
supabase/
  migrations/20261203000000_init.sql  skema, trigger, RPC absen() & status_saya(), view laporan, RLS, storage
  seed.sql                            shift Pagi/Malam + titik kantor (koordinat PLACEHOLDER)
  functions/admin-users/index.ts      Edge Function: buat akun, reset password, aktif/nonaktif
  tests/                              uji SQL di Postgres lokal (bukan untuk Supabase)
scripts/
  seed-demo.ts                        data demo: admin, 8 satpam fiktif, absensi 30 hari, akun "demo"
  foto-demo/                          8 ilustrasi contoh (berlabel FOTO CONTOH)
preview.html + src/preview/           pratinjau desain dengan data contoh (tidak tersambung Supabase)
src/
  lib/
    supabase.ts       client, usernameKeEmail(), BUCKET_FOTO
    waktu.ts          jam server untuk tampilan, format tanggal/jam WIB
    geo.ts            ambilPosisi(), pantauPosisi(), jarakMeter(), linkGoogleMaps()
    kamera.ts         bukaKamera(), tutupKamera(), ambilFotoBercap(), gambarCap(), siapkanFontCap()
    absen.ts          ambilStatusSaya(), kirimAbsen(), urlFoto(), urlFotoBanyak()
    status.ts         labelStatus(), warnaStatus(), rekapPerSatpam()
    periode.ts        periodePreset('hari'|'minggu'|'bulan'|'kuartal')
    laporan.ts        ambilLaporan({ dari, sampai, userId? }) dari view v_laporan_absensi
    laporan-excel.ts  buatLaporanExcel(), namaFileLaporan(), unduhBlob()
  types/database.ts   tipe tabel, view, dan hasil RPC
  components/
    ui/               Emblem, StatusBadge, DiagramRadius
    RequireRole, Placeholder
  features/
    auth/             AuthProvider (useAuth), LoginPage                          ← SUDAH JADI
    satpam/components KartuDinas, CatatanHariIni, TombolAbsen, TinjauFoto       ← SUDAH JADI (tampilan)
    satpam/           BerandaPage, RiwayatPage                                   ← placeholder
    admin/components  AdminLayout, RingkasanHariIni, TabelAbsensi, PanelDetail, PanelLaporan ← SUDAH JADI (tampilan)
    admin/            DashboardPage, DataAbsensiPage, LaporanPage, KelolaSatpamPage, PengaturanPage ← placeholder
```

Login memakai username; akun dibuat dengan email semu `<username>@absensi.internal`.
Pegawai asli (`scripts/pegawai.ts`, data pribadi) login dengan **No. REG/KTA** sebagai username; nomor itu disimpan
di `profiles.nip`, jadi di UI kolom `nip` diberi label "No. REG/KTA". Akun `admin`/`demo`/satpam fiktif tetap username huruf.
Trigger pembuat profil TIDAK melihat `app_metadata` (Supabase mengisinya setelah insert): selalu isi `role`/`shift_id`
langsung ke `profiles` setelah `createUser`.

## Data (ringkas)

- `shifts`: nama, jam_mulai, jam_selesai, lintas_hari (otomatis), toleransi_menit, buka_sebelum_menit, tutup_setelah_menit
- `lokasi`: titik kantor, radius_meter, akurasi_maks_meter, mode_luar_radius ('tolak' | 'tandai'), zona_waktu
- `profiles`: nama, nip, username, role ('satpam' | 'admin'), shift_id, lokasi_id, aktif
- `absensi`: satu baris per satpam per hari dinas; jam/foto/lat/lng/akurasi/jarak untuk datang & pulang;
  status_datang, menit_terlambat, status_pulang, menit_pulang_cepat, catatan, dikoreksi, alasan_koreksi
- `audit_log`: setiap koreksi admin (data lama & baru)
- View `v_laporan_absensi`: absensi + nama, nama_shift, status_kehadiran
  ('selesai' | 'sedang_bertugas' | 'tidak_absen_pulang' | 'tidak_hadir')
- RPC `status_saya()` → `{ aksi, absensi_terbuka, absensi_terakhir, profil, shift, lokasi, waktu_server }`
- RPC `absen(p_jenis, p_lat, p_lng, p_akurasi, p_foto_path, p_catatan)` → baris absensi; error = pesan siap tampil

## Urutan kerja (demo dulu)

- [x] Skema, RLS, RPC, storage, trigger (sudah diuji: `supabase/tests/`)
- [x] Login + guard peran (tampilan login masih perlu dirapikan)
- [x] Desain disetujui + komponen tampilan (`src/preview/`)
- [x] **Beranda satpam (F-02 s.d. F-06)** — diuji di browser (kamera palsu + GPS); masih perlu uji di HP asli lewat Vercel
- [x] **Dashboard admin (F-11, F-12)** + dialog koreksi (F-18) — Realtime butuh `supabase/migrations/20261204000000_realtime_absensi.sql`
- [x] **Laporan Excel (F-14)** — diuji: mode tautan (bulan) & gambar (minggu) terunduh dan terbaca ExcelJS
- [x] Rapikan tampilan LoginPage sesuai desain
- [x] Pengaturan lokasi & shift (F-16, F-17): peta (penanda divIcon, klik/geser), tempel koordinat Google Maps, "Pakai lokasi saya sekarang"; jam shift berlaku untuk absen berikutnya
- [x] Riwayat satpam (F-07)
- [x] Data absensi (F-13) + koreksi (F-18): saringan periode, satpam, status (sel panel biru); popover filter bersama di `admin/components/PopoverFilter.tsx`
- [x] Kelola satpam via Edge Function (F-15) — ubah data langsung ke tabel; tambah akun, reset password,
  aktif/nonaktif lewat `admin-users` (harus di-deploy dengan `--no-verify-jwt`, fungsi memeriksa admin sendiri)
- [x] Ganti nama tampilan ke SIAGA: `index.html` title, LoginPage, AdminLayout
- [x] PWA: manifest + ikon agar bisa "Tambahkan ke layar utama" (`short_name: "SIAGA"`); tanpa service worker
  (sengaja: jam & status harus selalu dari server). Halaman admin di-lazy-load agar HP satpam tidak mengunduh ExcelJS.
- [ ] Gladi demo: jalankan daftar cek di skill `gladi-demo`

Tahap lanjutan (setelah demo, hanya bila diminta):

- [ ] QR dinamis di pos jaga (skill `fitur-qr-pos`)

### Halaman Beranda satpam (`/satpam`) — tiru `BerandaContoh` & `KameraContoh` di pratinjau

1. Saat dibuka: `ambilStatusSaya()`. Header: `Emblem` + sapaan ("Selamat pagi/siang/sore/malam") + nama, tombol Keluar bulat.
2. `KartuDinas`: shift + jamnya, jam berjalan dari `waktuServerSekarang()` (update tiap detik), tanggal, status
   ("Belum absen datang" nada awas / "Sedang bertugas sejak 06.52" netral / "Selesai, pulang 19.04" aman),
   lokasi = `Area {radius_meter} m`.
3. `CatatanHariIni` untuk datang & pulang (jam, foto kecil via `urlFoto`, keterangan dari `labelStatus`).
4. `TombolAbsen` sesuai `aksi` dengan keterangan jendela waktu (mis. "Dibuka mulai pukul 06.00").
   Setelah absen pulang selesai, ganti dengan keterangan "Sampai jumpa di shift berikutnya" (tombol nonaktif).
5. Tekan tombol → layar kamera penuh (latar `bg-dinas`, sama dengan `TinjauFoto`): `<video>` + `bukaKamera(video)` +
   `pantauPosisi()` bersamaan. Di bawah video: `DiagramRadius` + teks posisi yang diperbarui langsung; tombol jepret bulat
   besar (putih, ring kuningan) nonaktif sampai akurasi ≤ `akurasi_maks_meter` dan (kecuali mode 'tandai') di dalam radius.
6. Jepret → `ambilFotoBercap(video, { nama, jenis, tanggal: 'Sabtu, 5 Des 2026', jam: 'HH.mm.ss' dari
   waktuServerSekarang(), lat, lng, akurasi, jarak, lokasi: nama lokasi })` → tampilkan `TinjauFoto`.
7. Kirim → `kirimAbsen()`. Sukses: layar konfirmasi, tiru `BerhasilContoh` di pratinjau (centang hijau, jam tercatat
   dari baris yang dikembalikan, "Jam dari server, bukan dari HP", `labelStatus`), tombol "Kembali ke beranda". Gagal: tampilkan `error.message` apa adanya + tombol coba lagi.
8. Selalu `tutupKamera()` & hentikan `pantauPosisi` saat keluar layar kamera.

### Dashboard admin (`/admin`) — tiru `DashboardContoh`

- `AdminLayout aktif="ringkasan"`.
- `RingkasanHariIni`: tanggal, jam berjalan, shift yang sedang berjalan + progres (0..1) + sisa waktu, lalu 4 angka:
  Sedang bertugas, Sudah absen datang, Terlambat (awas), Tidak absen pulang (bahaya).
  Belum ada roster, jadi jangan tampilkan "belum hadir" sebagai angka pasti.
- Judul "Absensi hari dinas ini" + indikator "Absen baru langsung muncul".
- Grid `grid-cols-[1fr_340px] items-stretch`: `TabelAbsensi` (kelompok per shift; shift malam yang dimulai kemarin
  masuk kelompoknya sendiri) + `PanelDetail` untuk baris terpilih (default baris pertama).
- Data: `ambilLaporan` untuk hari ini dan kemarin, saring yang relevan; foto via `urlFotoBanyak`.
- Realtime: `supabase.channel('absensi').on('postgres_changes', { event: '*', schema: 'public', table: 'absensi' }, muatUlang)`.
  Aktifkan Realtime untuk tabel `absensi` di Dashboard Supabase > Database > Publications.
- `PanelDetail.onKoreksi` → dialog koreksi (F-18): ubah jam datang/pulang + `alasan_koreksi` wajib, update langsung ke tabel.

### Laporan (`/admin/laporan`) — tiru `LaporanContoh`

- `PanelLaporan`: preset (`periodePreset`), rentang tanggal (popover dua input tanggal), satpam (select),
  `modeFoto` (menu kecil: Gambar kecil / Tautan / Tanpa foto; default gambar bila ≤ 7 hari, tautan bila lebih),
  ringkasan periode dari `rekapPerSatpam` (hari dinas, % hadir, terlambat, tidak hadir).
- Di bawahnya: judul "Pratinjau" + tabel 10–20 baris pertama (kolom seperti Excel).
- Unduh: `buatLaporanExcel({ rows, dari, sampai, namaInstansi, modeFoto, onProgress })` → `unduhBlob(blob, namaFileLaporan(dari, sampai))`.
  Selama proses, tombol menampilkan "Menyiapkan…" (+ progres foto).
- Mode 'gambar' memakai fetch + createImageBitmap di browser: **uji di browser** dengan data demo sebelum Sabtu.

### Pengaturan (`/admin/pengaturan`)

- Kartu putih: peta (react-leaflet, `import 'leaflet/dist/leaflet.css'`), marker bisa digeser = titik kantor,
  lingkaran = radius (warna `dinas`). Input radius (m), akurasi maksimum (m), mode luar radius (segmented: Tolak / Tandai).
  Tombol "Pakai lokasi saya sekarang".
- Kartu putih kedua: daftar shift (nama, jam mulai, jam selesai, toleransi menit). Simpan langsung ke tabel (RLS admin).
- Ikon marker Leaflet sering hilang di Vite: set `L.Icon.Default` dengan import gambar dari `leaflet/dist/images/`.

## Perintah

```bash
npm run dev          # http://localhost:5173 (kamera/GPS jalan di localhost laptop)
                     # pratinjau desain: http://localhost:5173/preview.html?layar=dashboard
npm run build        # cek tipe + build
npm run seed:demo    # isi data demo ke Supabase (butuh SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY di .env.local)
npx supabase login                                                   # sekali
npx supabase functions deploy admin-users --no-verify-jwt --project-ref gmgrmsqfmrfsgwskvdmo
```
