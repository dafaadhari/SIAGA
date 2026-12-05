---
name: fitur-qr-pos
description: Rancangan fitur tahap lanjutan "QR dinamis di pos jaga" untuk SIAGA (Absensi Satpam BPMP), yaitu layar QR di pos yang berganti tiap 30 detik dan wajib dipindai satpam sebelum foto absen. Pakai hanya saat diminta membangun, merancang, atau memperkirakan fitur QR pos. Bukan untuk demo 5 Desember 2026.
---

# Fitur lanjutan: QR dinamis di pos jaga

> **Status: tahap lanjutan.** Jangan dikerjakan sebelum demo 5 Desember 2026 dan jangan dikerjakan tanpa diminta.
> Tampilannya sudah ada di pratinjau (`/preview.html?layar=qrpos` dan `?layar=scanqr`) dan di video promo.

## Tujuan

Membuktikan satpam benar-benar berdiri di pos, bukan sekadar berada di sekitar kantor atau memalsukan GPS.
Tablet di pos menampilkan QR yang berganti tiap 30 detik. Satpam memindainya dengan aplikasi sebelum mengambil foto.

Batas yang harus disampaikan jujur ke klien: QR mencegah tangkapan layar lama dan titip absen dari rumah,
tetapi tidak mencegah orang di pos memotret QR lalu mengirimnya **langsung** ke teman dalam beberapa detik.
Gabungan QR + foto wajah + GPS yang membuatnya sulit.

## Rancangan data (migration baru, jangan ubah `init.sql`)

- Aktifkan `pgcrypto` (`create extension if not exists pgcrypto with schema extensions;`).
- Tabel `pos_jaga`: `id`, `lokasi_id`, `nama` ("Pos Utama"), `keterangan` ("Gerbang depan"), `rahasia` (bytea acak 32 byte,
  dibuat server), `aktif`. **Kolom `rahasia` tidak boleh terbaca oleh siapa pun lewat RLS**, termasuk admin.
- `lokasi.wajib_qr boolean not null default false`. Selama `false`, alur absen sama seperti sekarang.
- `absensi`: tambah `pos_id_datang`, `pos_id_pulang` (nullable) agar laporan bisa menyebut pos.
- Peran baru `'pos'` di `profiles.role` untuk akun tablet. Satu akun per pos; hanya boleh memanggil RPC token.

## Token

- Periode = `floor(extract(epoch from now()) / 30)`. Semua dari jam server.
- Token = `<pos_id>.<periode>.<tanda>` dengan `tanda` = 16 karakter pertama base32/hex dari
  `hmac(pos_id || '.' || periode, rahasia, 'sha256')`.
- RPC `token_qr_pos()` (`security definer`, hanya peran `pos`): mengembalikan `{ token, berlaku_sampai, nama_pos }`
  untuk pos milik akun itu. Rahasia tidak pernah keluar dari database.
- `absen()` mendapat parameter baru `p_token_qr text default null`. Bila `lokasi.wajib_qr`:
  hitung ulang tanda untuk periode sekarang **dan satu periode sebelumnya** (toleransi maks. 60 detik),
  bandingkan, tolak dengan pesan siap tampil: "Kode QR sudah kedaluwarsa. Pindai ulang layar di pos."
  Simpan `pos_id` ke baris absensi.
- Uji di `supabase/tests/`: token sah, token periode lalu (diterima), token dua periode lalu (ditolak),
  tanda dipalsukan (ditolak), `wajib_qr = false` (tanpa token tetap diterima).

## Tampilan (ikuti `desain-kartu-dinas`, tiru pratinjau)

- **Halaman `/pos`** (tablet, layar penuh, tiru `QrPosContoh`): panel biru, nama pos, petunjuk singkat,
  cincin hitung mundur kuningan, QR putih besar (`QRCodeSVG` dari `qrcode.react`, sudah terpasang).
  Ambil token lewat `token_qr_pos()` saat periode berganti; hitung mundur memakai `waktuServerSekarang()`.
  Bila gagal mengambil token: tampilkan "Tidak tersambung. Periksa internet tablet." (jangan tampilkan QR lama).
- **Layar pindai** (HP, tiru `ScanQrContoh`): muncul setelah tekan Absen Datang/Pulang bila `wajib_qr`.
  Pakai `BarcodeDetector` bila tersedia di browser, dengan pustaka pemindai QR sebagai cadangan.
  Pilih pustaka yang masih aktif dirawat dan cek dulu ukurannya. Kamera ditutup setelah QR terbaca, lalu lanjut ke
  layar kamera foto yang sudah ada. Token hanya disimpan di memori; bila kedaluwarsa sebelum kirim, minta pindai ulang.
- **Pengaturan admin**: daftar pos (tambah, ganti nama, nonaktifkan, buat ulang rahasia), sakelar "Wajib pindai QR pos"
  per lokasi, dan tombol "Buka layar pos" untuk tablet.

## Urutan kerja yang disarankan

1. Migration + RPC + uji SQL.
2. Halaman `/pos` + akun peran `pos`.
3. Layar pindai di alur satpam (di balik `wajib_qr`, jadi alur lama tidak rusak).
4. Pengaturan admin + kolom pos di laporan Excel.
5. Uji di perangkat asli: tablet di pos + 2 HP berbeda, termasuk mencoba tangkapan layar QR lama (harus ditolak).
