---
name: desain-kartu-dinas
description: Sistem desain "Kartu Dinas" untuk Web Absensi Satpam BPMP. Pakai setiap kali membuat atau mengubah halaman, komponen, warna, font, ikon, atau tata letak UI di proyek ini, termasuk halaman satpam (HP) dan admin (laptop).
---

# Sistem desain "Kartu Dinas"

Desain sudah disetujui klien lewat pratinjau (`/preview.html?layar=beranda|kamera|berhasil|dashboard|laporan`).
Layar `qrpos` dan `scanqr` di pratinjau adalah **fitur tahap lanjutan** (lihat skill `fitur-qr-pos`); jangan dibangun sebelum diminta.
Tugasmu **mengikuti** sistem ini, bukan merancang ulang. Kalau ragu, buka `src/preview/PreviewApp.tsx`
dan komponen di `src/features/*/components/`, lalu tiru polanya.

## Identitas

- Rasa: rapi, tenang, terpercaya (instansi pemerintah), tapi modern.
- Satu elemen yang diingat: **panel biru dinas** dengan jam besar dan cahaya kuningan samar
  (Kartu Dinas di HP, panel ringkasan di Hari ini, panel kepala di Laporan). Sisanya putih dan tenang.
- Biru dinas dari nuansa instansi; kuningan dari emblem seragam.

## Nama aplikasi: SIAGA

- Nama produk **SIAGA** (Sistem Absensi Garda), keterangan di bawahnya **Absensi Satpam BPMP**. Sama dengan video promo.
- Di dalam aplikasi, SIAGA ditulis dengan Plus Jakarta Sans `font-semibold` tracking rapat, warna `dinas`
  (atau putih di atas panel biru). Huruf tebal bergaya poster (Anton) hanya untuk video, **bukan** untuk aplikasi.
- Tempat nama muncul: `<title>` (`SIAGA - Absensi Satpam BPMP`),
  halaman login (Emblem + "SIAGA" + keterangan), `AdminLayout` (di samping Emblem), manifest PWA (`name`, `short_name: "SIAGA"`).
- Emblem tetap perisai aplikasi, bukan logo resmi instansi.

## Token (sudah ada di `src/index.css` sebagai `@theme`)

| Token | Nilai | Dipakai untuk |
| --- | --- | --- |
| `dinas` | #16233F | panel utama, tombol utama, judul, menu aktif |
| `kuningan` | #B8862B | aksen kecil saja: cahaya panel, ikon kamera di tombol absen, progres shift, tombol Unduh |
| `kertas` | #F5F6F8 | latar halaman, latar kolom isian, tombol sekunder |
| `garis` | #E9ECF1 | ring/border tipis |
| `tinta` | #1B2230 | teks utama |
| `redup` | #5B6475 | teks sekunder, label |
| `aman` / `awas` / `bahaya` (+ `-muda`) | hijau / oranye / merah | status saja, tidak untuk dekorasi |
| `shadow-halus` | bayangan sangat tipis | kartu putih |

Di atas panel biru: angka "awas" pakai `#f2c06b`, "bahaya" `#ff9aa1`; aksen ikon `#e6c27a`.

## Tipografi

- Satu keluarga: **Plus Jakarta Sans Variable** (`@fontsource-variable/plus-jakarta-sans`, sudah di-import).
  Jangan menambah font lain, jangan pakai Inter/Roboto.
- Angka (jam, menit, jumlah, tanggal di tabel) selalu kelas `angka` (tabular-nums).
- Skala: 12.5 · 13 · 14 · 15 · 17 · 24 · 30–32 (judul halaman) · 40–56 (angka panel) · 80 (jam Kartu Dinas).
- Judul & angka besar: `font-semibold` + tracking rapat (`tracking-[-0.03em]`, jam `-0.045em`).
- Kalimat biasa (sentence case). **Jangan** label HURUF KAPITAL, jangan eyebrow di atas judul,
  jangan titik tengah "·" sebagai pemisah, jangan panah "→" di tombol.

## Bentuk & ruang

- Radius: panel biru `rounded-[28px]`; kartu putih & tabel `rounded-[20px]`; kontrol `rounded-2xl`/`rounded-xl`;
  badge status `rounded-full`.
- Kartu putih: `bg-white shadow-halus ring-1 ring-garis` (bukan border tebal, bukan shadow-md/lg).
- Kolom isian: `bg-kertas` tanpa border, tinggi 44px (`h-11`).
- Pilihan sedikit (periode, mode) = segmented control: lintasan `bg-kertas p-1 rounded-2xl`,
  item aktif `bg-white shadow-halus ring-1 ring-garis font-semibold text-dinas`.
  Di atas panel biru: lintasan `bg-white/[0.08] ring-1 ring-white/10`, item aktif `bg-white text-dinas`.
- Jangan memecah konten jadi banyak kartu kembar. Angka ringkasan = satu panel dengan sel-sel.

## Ikon

`@phosphor-icons/react` saja. Ukuran 15–22, `weight="regular"` umum, `"fill"`/`"bold"` untuk aksi utama.
Jangan Lucide/Heroicons, jangan emoji.

## Komponen yang sudah ada (pakai, jangan buat ulang)

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| `Emblem` | components/ui | perisai aplikasi (bukan logo resmi instansi) |
| `StatusBadge` | components/ui | nada: aman, awas, bahaya, netral |
| `DiagramRadius` | components/ui | posisi absen terhadap radius kantor, tanpa peta online |
| `KartuDinas` | features/satpam/components | jam server besar, shift, status |
| `CatatanHariIni` | features/satpam/components | dua petak Datang/Pulang |
| `TombolAbsen` | features/satpam/components | tombol melayang di bawah, ikon kamera kuningan |
| `TinjauFoto` | features/satpam/components | setelah jepret: foto bercap, posisi, catatan, Ulangi/Kirim |
| Layar berhasil | tiru `BerhasilContoh` di pratinjau | lingkaran centang hijau (`bg-aman-muda` + `bg-aman`), "Absen datang tercatat", jam 72px dari baris RPC, "Jam dari server, bukan dari HP", `StatusBadge`, kartu foto + shift + jarak, tombol "Kembali ke beranda" |
| `AdminLayout` | features/admin/components | navigasi atas (bukan sidebar), konten max 1240px |
| `RingkasanHariIni` | features/admin/components | panel biru: jam, progres shift, 4 angka |
| `TabelAbsensi` | features/admin/components | dikelompokkan per shift, avatar = foto datang |
| `PanelDetail` | features/admin/components | detail di kanan tabel, sama tinggi (grid `items-stretch`) |
| `PanelLaporan` | features/admin/components | panel biru Laporan: filter satu baris, Unduh + pilihan foto, ringkasan periode |

Halaman baru (Data absensi, Satpam, Pengaturan, Riwayat) memakai pola yang sama:
panel biru di atas bila halaman punya ringkasan, lalu kartu putih/tabel di bawahnya.

## Cap geotag di foto

Digambar oleh `gambarCap()` di `src/lib/kamera.ts` dengan font aplikasi (tunggu `siapkanFontCap()`).
Susunan: jam besar + detik kecil, garis kuningan, tanggal dan "Absen datang/pulang"; lalu nama,
koordinat + akurasi, jarak ke kantor. Latar gradasi gelap transparan, bukan kotak hitam. Jangan diubah tanpa persetujuan.

## Tulisan di layar

Bahasa Indonesia sehari-hari, singkat, dari sudut pandang pengguna. Tombol menyebut aksinya
("Absen Datang", "Kirim absen", "Unduh Excel", "Koreksi absensi") dan nama aksi sama di seluruh alur.
Pesan error menjelaskan apa yang terjadi dan apa yang harus dilakukan (pesan dari RPC sudah begitu, tampilkan apa adanya).
Nama contoh selalu nama Indonesia yang wajar, bukan "John Doe".

## Kualitas minimum

- HP: lebar 360–430px nyaman, area sentuh ≥ 44px, teks ≥ 13px, tombol utama di jangkauan jempol.
- Admin: nyaman di 1280–1440px, tetap terbaca di tablet.
- Fokus keyboard terlihat (sudah global di index.css), `aria-label` untuk tombol ikon, gerak dihormati `prefers-reduced-motion`.
- Animasi hanya untuk menjawab aksi (kirim, buka panel). Satu-satunya animasi otomatis: titik "langsung muncul" di dashboard.
