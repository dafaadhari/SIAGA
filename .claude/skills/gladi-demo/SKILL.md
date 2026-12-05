---
name: gladi-demo
description: Persiapan dan gladi demo SIAGA (Absensi Satpam BPMP) ke klien. Pakai saat diminta menyiapkan demo, mengisi atau mereset data contoh, mengatur lokasi untuk tempat presentasi, menguji alur sebelum berangkat, atau menyusun urutan dan jawaban presentasi.
---

# Gladi demo SIAGA

Demo ke klien: **Sabtu, 5 Desember 2026**. Tujuannya satu: klien melihat alur utama berjalan mulus
di HP dan laptop, sama dengan urutan di video promo. QR pos **tidak** didemokan (fitur tahap lanjutan).

## Yang harus siap sebelum gladi

1. **Deploy ke Vercel** (kamera dan GPS butuh HTTPS; localhost hanya jalan di laptop).
   Variabel di Vercel hanya `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
   `SUPABASE_SERVICE_ROLE_KEY` hanya di `.env.local` laptop, tidak pernah di Vercel atau kode frontend.
2. **Realtime aktif** untuk tabel `absensi` (Supabase > Database > Publications), supaya absen dari HP
   langsung muncul di dashboard.
3. **Data demo**: `npm run seed:demo`. Hasilnya:

   | Akun | Peran | Kegunaan |
   | --- | --- | --- |
   | `admin` | admin | dashboard dan laporan |
   | `demo` | satpam, shift Pagi | dicoba langsung saat demo; **tanpa riwayat**, tombol Absen Datang selalu ada |
   | `ahmad` … `hendra` (8 akun) | satpam | riwayat 30 hari, mengisi tabel dan Excel |

   Kata sandi bawaan ada di `scripts/seed-demo.ts` (bisa diganti lewat `DEMO_PASSWORD_ADMIN` / `DEMO_PASSWORD_SATPAM`).
   Jangan tulis kata sandi di slide atau tampilkan `.env.local` di layar.
4. **Titik kantor = tempat presentasi.** Koordinat di `seed.sql` masih placeholder. Ambil titik tempat demo
   (Google Maps, klik kanan, salin koordinat), lalu jalankan di SQL Editor:

   ```sql
   update public.lokasi
   set latitude = -6.XXXXXX, longitude = 106.XXXXXX, radius_meter = 150, akurasi_maks_meter = 100
   where aktif;
   ```

   Akurasi GPS di dalam gedung sering 30–80 m. Bawaan `akurasi_maks_meter` sudah 100; jangan diperketat
   sebelum demo supaya tombol jepret tidak terkunci di dalam ruangan.

## Rencana cadangan

| Masalah di lokasi | Tindakan |
| --- | --- |
| GPS lambat atau akurasi buruk | Dekati jendela, tunggu 10–20 detik. Masih gagal: sementara `mode_luar_radius = 'tandai'` (absen tetap masuk, ditandai di luar radius) |
| Internet lokasi lemah | Pakai hotspot HP sendiri. Siapkan juga video promo dan kolase secara offline |
| Kamera tidak mau terbuka | Pastikan buka lewat alamat `https://`, izinkan kamera di pengaturan situs browser |
| Akun `demo` sudah absen saat gladi | Jalankan `npm run seed:demo` lagi; riwayat akun `demo` dikosongkan |

## Urutan presentasi (sama dengan video, tanpa QR)

Buka dashboard admin di laptop **sebelum** satpam mengirim absen, supaya klien melihat baris baru muncul sendiri.

1. **HP, akun `demo`**: beranda Kartu Dinas (jam server berjalan, shift, status "Belum absen datang").
2. Tekan **Absen Datang**: kamera terbuka bersama diagram radius dan jarak ke kantor.
3. Jepret: tunjukkan cap di foto (jam, tanggal, nama, koordinat, jarak). Tekan **Kirim absen**.
4. Layar berhasil: tekankan kalimat "Jam dari server, bukan dari HP".
5. (Opsional, bila waktu cukup) **Ditolak di luar radius**: ganti titik kantor sementara ke koordinat yang jauh
   (mis. kantor BPMP asli), coba absen dengan akun lain, pesan penolakan muncul dari server. Kembalikan titiknya.
6. **Laptop, akun `admin`**: absen tadi sudah muncul di "Absensi hari dinas ini". Klik barisnya, buka panel detail dan foto.
7. **Laporan**: pilih "Bulan ini", tekan **Unduh Excel**, buka filenya (kolom nomor, nama, jam datang + foto, jam pulang + foto).
8. Tutup dengan video promo atau kolase. Sebut QR pos sebagai **fitur tahap lanjutan**.

## Pertanyaan klien yang mungkin muncul

| Pertanyaan | Jawaban singkat dan jujur |
| --- | --- |
| Kalau jam HP diubah? | Jam absen diambil dari server (database), jam HP tidak dipakai |
| Kalau foto diambil dari galeri? | Tidak bisa, hanya kamera langsung dan foto langsung diberi cap |
| Titip absen ke teman? | Foto wajah bercap dan lokasi GPS menyulitkan. QR pos di tahap lanjutan membuatnya jauh lebih sulit |
| Kalau di luar area kantor? | Ditolak oleh server, atau ditandai bila admin memilih mode "tandai" |
| Internet mati? | Absen butuh internet (supaya jam dan lokasi sah). Mode tanpa internet belum ada |
| Laporan untuk periode lain? | Bisa pilih hari, minggu, bulan, kuartal, atau rentang tanggal bebas |
| Hosting di server BPMP? | Bisa dipindah. Logika utama ada di database, jadi aplikasinya tidak terikat Vercel |

Jangan menjanjikan tanggal selesai atau harga di depan klien tanpa persetujuan Dapa.

## Cek sebelum berangkat (jalankan, jangan dianggap beres)

1. `npm run build` lolos tanpa error, dan `npm run lint` bersih.
2. Uji alur di browser (pakai skill `webapp-testing` bila terpasang, Playwright headless):
   - login `admin`, dashboard tampil dengan data, tidak ada error di console;
   - halaman Laporan, **Unduh Excel** menghasilkan file `.xlsx` yang ukurannya wajar;
   - tampilan HP di lebar **390px**: beranda, kamera (izin kamera palsu boleh), layar berhasil. Ambil screenshot, lihat sendiri.
3. **RLS**: login sebagai `demo`, coba `select` absensi satpam lain lewat client; hasilnya harus kosong.
   Coba `insert` langsung ke `absensi`; harus ditolak.
4. Di HP asli lewat URL Vercel: satu kali absen datang penuh berhasil, lalu reset dengan `npm run seed:demo`.
5. Laporkan hasil tiap langkah: lolos atau gagal, dengan bukti (pesan error, screenshot). Jangan menulis
   "sudah dicek" tanpa menjalankannya.

## Jangan

- Jangan menjalankan `seed:demo` ke database produksi klien.
- Jangan membangun fitur baru (termasuk QR) di malam sebelum demo kecuali diminta. Utamakan alur di atas mulus.
- Jangan mengubah desain; ikuti `desain-kartu-dinas`.
