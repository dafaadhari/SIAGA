// Tipe ditulis tangan sesuai supabase/migrations/20261203000000_init.sql.
// Bisa diganti hasil generate: `npx supabase gen types typescript --project-id <id>`

/** Petugas yang absen dari HP: satpam atau Cleaning Service */
export type Peran = 'satpam' | 'cs'
export type Role = Peran | 'admin'
export type StatusDatang = 'tepat_waktu' | 'terlambat'
export type StatusPulang = 'tepat_waktu' | 'pulang_cepat'
export type StatusKehadiran = 'tidak_hadir' | 'tidak_absen_pulang' | 'sedang_bertugas' | 'selesai'
export type JenisAbsen = 'datang' | 'pulang'
/** Langkah pekerjaan area Cleaning Service = foto sebelum dan sesudah dibersihkan */
export type LangkahArea = 'sebelum' | 'sesudah'
/** Jenis foto: dua absen, foto kegiatan (satpam, sekali per hari dinas), foto area (Cleaning Service) */
export type JenisFoto = JenisAbsen | 'kegiatan' | LangkahArea

export interface Shift {
  id: number
  nama: string
  jam_mulai: string // 'HH:MM:SS'
  jam_selesai: string
  lintas_hari: boolean
  toleransi_menit: number
  buka_sebelum_menit: number
  tutup_setelah_menit: number
  aktif: boolean
  peran: Peran
}

export interface Lokasi {
  id: number
  nama: string
  latitude: number
  longitude: number
  radius_meter: number
  akurasi_maks_meter: number
  mode_luar_radius: 'tolak' | 'tandai'
  zona_waktu: string
  aktif: boolean
}

export interface Profile {
  id: string
  nama: string
  nip: string | null
  username: string
  role: Role
  shift_id: number | null
  lokasi_id: number | null
  no_hp: string | null
  aktif: boolean
}

export interface Absensi {
  id: string
  user_id: string
  shift_id: number
  lokasi_id: number | null
  tanggal_dinas: string // 'YYYY-MM-DD'
  jadwal_mulai: string // ISO
  jadwal_selesai: string
  jam_datang: string | null
  foto_datang: string | null
  lat_datang: number | null
  lng_datang: number | null
  akurasi_datang: number | null
  jarak_datang: number | null
  luar_radius_datang: boolean
  jam_pulang: string | null
  foto_pulang: string | null
  lat_pulang: number | null
  lng_pulang: number | null
  akurasi_pulang: number | null
  jarak_pulang: number | null
  luar_radius_pulang: boolean
  // Foto kegiatan (sekali per hari dinas, lewat RPC foto_kegiatan)
  jam_kegiatan: string | null
  foto_kegiatan: string | null
  lat_kegiatan: number | null
  lng_kegiatan: number | null
  akurasi_kegiatan: number | null
  jarak_kegiatan: number | null
  catatan_kegiatan: string | null
  status_datang: StatusDatang | null
  menit_terlambat: number
  status_pulang: StatusPulang | null
  menit_pulang_cepat: number
  catatan: string | null
  dikoreksi: boolean
  alasan_koreksi: string | null
  created_at: string
  updated_at: string
}

export type HasilPenilaian = 'layak' | 'tidak_layak'
export type JenisPeriodePenilaian = 'minggu' | 'bulan' | 'tahun'

/** Kualifikasi lanjut kontrak, dinilai admin per periode */
export interface Penilaian {
  id: string
  user_id: string
  jenis_periode: JenisPeriodePenilaian
  dari: string
  sampai: string
  hasil: HasilPenilaian
  catatan: string | null
  dinilai_oleh: string | null
  dinilai_pada: string
}

/** Baris dari view v_laporan_absensi */
export interface LaporanRow extends Absensi {
  nama: string
  nip: string | null
  username: string
  nama_shift: string
  status_kehadiran: StatusKehadiran
  peran: Role
}

/** Area yang dibersihkan Cleaning Service (diatur admin di Pengaturan) */
export interface AreaKerja {
  id: number
  nama: string
  urutan: number
  aktif: boolean
}

/** Satu kali pembersihan area, ditulis hanya lewat RPC catat_pekerjaan() */
export interface PekerjaanArea {
  id: string
  absensi_id: string
  user_id: string
  area_id: number
  jam_mulai: string
  foto_sebelum: string
  jarak_sebelum: number | null
  akurasi_sebelum: number | null
  jam_selesai: string | null
  foto_sesudah: string | null
  jarak_sesudah: number | null
  akurasi_sesudah: number | null
  catatan: string | null
}

/** Baris dari view v_laporan_pekerjaan */
export interface LaporanPekerjaan extends PekerjaanArea {
  tanggal_dinas: string
  jam_pulang: string | null
  nama: string
  nip: string | null
  nama_area: string
  lama_menit: number | null
}

/** Hasil RPC status_saya() */
export interface StatusSaya {
  aksi: JenisAbsen
  absensi_terbuka: Absensi | null
  absensi_terakhir: Absensi | null
  profil: { nama: string; username: string }
  /** Shift terdekat menurut jam server = pilihan awal di beranda */
  shift: Shift | null
  /** Semua shift; yang nonaktif ikut supaya absensi lama tetap punya nama shift */
  daftar_shift: Shift[]
  /** Absen terakhir yang lupa absen pulang dan masih bisa diisi */
  pulang_telat: Absensi | null
  lokasi: Pick<
    Lokasi,
    'nama' | 'latitude' | 'longitude' | 'radius_meter' | 'akurasi_maks_meter' | 'mode_luar_radius' | 'zona_waktu'
  > | null
  waktu_server: string
}
