import { supabase } from './supabase'
import { ambilLaporan } from './laporan'
import { geserTanggal, jadwalShift, jadwalTerakhirDibuka, shiftBerjalan, type Jadwal } from './jadwal'
import { formatDurasi, formatJamShift, sinkronWaktuServer, tanggalWib, waktuServerSekarang } from './waktu'
import type { LaporanRow, Lokasi, Peran, Shift } from '../types/database'

export interface DataDashboard {
  shifts: Shift[] // termasuk yang nonaktif (absensi lama)
  lokasi: Lokasi | null
  rows: LaporanRow[] // hari dinas kemarin s.d. besok, disaring per shift di kelompokkanPerShift()
}

/** Ambil semua yang dibutuhkan dashboard "Hari ini" sekaligus menyinkronkan jam tampilan dengan server */
export async function ambilDataDashboard(peran: Peran): Promise<DataDashboard> {
  const sinkron = supabase.rpc('status_saya').then(({ data }) => {
    if (data?.waktu_server) sinkronWaktuServer(data.waktu_server)
  })
  const hari = tanggalWib(waktuServerSekarang())
  const [rShift, rLokasi, rows] = await Promise.all([
    supabase.from('shifts').select('*').eq('peran', peran).order('jam_mulai'),
    supabase.from('lokasi').select('*').eq('aktif', true).order('id').limit(1).maybeSingle(),
    // sampai besok: satpam bisa absen lebih awal, mis. 23.10 untuk shift 1 besok
    ambilLaporan({ dari: geserTanggal(hari, -1), sampai: geserTanggal(hari, 1), peran }),
    sinkron,
  ])
  if (rShift.error) throw new Error(rShift.error.message)
  if (rLokasi.error) throw new Error(rLokasi.error.message)
  return { shifts: (rShift.data ?? []) as Shift[], lokasi: (rLokasi.data as Lokasi) ?? null, rows }
}

export interface KelompokDashboard {
  shift: Shift
  jadwal: Jadwal
  berjalan: boolean
  rows: LaporanRow[]
}

/**
 * Hari dinas yang relevan per shift = hari dinas terbaru yang jendela absennya sudah dibuka.
 * Jadi pukul 08.00 tampil Shift 1 hari ini DAN Shift 3 yang mulai kemarin (kelompok sendiri).
 * Hari dinas lain tetap ditampilkan selama masih ada yang bertugas di sana (datang lebih awal atau telat).
 * Shift nonaktif hanya muncul bila ada isinya.
 */
export function kelompokkanPerShift(data: DataDashboard, sekarang: Date): KelompokDashboard[] {
  const hasil: KelompokDashboard[] = []
  for (const shift of data.shifts) {
    const utama = jadwalTerakhirDibuka(shift, sekarang)
    for (const n of [-1, 0, 1]) {
      const jadwal = jadwalShift(shift, geserTanggal(tanggalWib(sekarang), n))
      const rows = data.rows
        .filter((r) => r.shift_id === shift.id && r.tanggal_dinas === jadwal.tanggal)
        .sort((a, b) => {
          if (a.jam_datang && b.jam_datang) return a.jam_datang.localeCompare(b.jam_datang)
          if (a.jam_datang !== b.jam_datang) return a.jam_datang ? -1 : 1
          return a.nama.localeCompare(b.nama)
        })
      const tampil =
        (jadwal.tanggal === utama?.tanggal && (shift.aktif || rows.length > 0)) || rows.some((r) => r.status_kehadiran === 'sedang_bertugas')
      if (tampil) hasil.push({ shift, jadwal, berjalan: jadwal.mulai <= sekarang && sekarang < jadwal.selesai, rows })
    }
  }
  // Shift yang sedang berjalan di atas, sisanya dari yang paling baru mulai
  return hasil.sort((a, b) => Number(b.berjalan) - Number(a.berjalan) || b.jadwal.mulai.getTime() - a.jadwal.mulai.getTime())
}

/** Empat angka panel ringkasan. Belum ada roster, jadi "belum hadir" sengaja tidak dihitung. */
export function hitungRingkasan(rows: LaporanRow[]) {
  return {
    sedangBertugas: rows.filter((r) => r.status_kehadiran === 'sedang_bertugas').length,
    sudahDatang: rows.filter((r) => r.jam_datang).length,
    terlambat: rows.filter((r) => r.status_datang === 'terlambat').length,
    tidakAbsenPulang: rows.filter((r) => r.status_kehadiran === 'tidak_absen_pulang').length,
  }
}

export { shiftBerjalan }

/** '07.00–15.00' */
export const jamShift = (s: Shift) => `${formatJamShift(s.jam_mulai)}–${formatJamShift(s.jam_selesai)}`

/** Shift yang berjalan (atau berikutnya) untuk panel ringkasan: progres 0..1 dan sisa waktu */
export function ringkasanShift(
  berjalan: ReturnType<typeof shiftBerjalan>,
  sekarang: Date,
): { nama: string; jam: string; progres: number; sisa: string; judul?: string } {
  if (!berjalan) return { nama: '-', jam: '', progres: 0, sisa: 'Belum ada shift aktif', judul: 'Belum ada shift aktif' }
  const { shift, jadwal } = berjalan
  const dasar = { nama: shift.nama, jam: jamShift(shift) }
  if (!berjalan.berjalan) {
    return { ...dasar, progres: 0, sisa: `Mulai ${formatDurasi(jadwal.mulai.getTime() - sekarang.getTime())} lagi`, judul: `Shift ${shift.nama} berikutnya` }
  }
  const total = jadwal.selesai.getTime() - jadwal.mulai.getTime()
  return {
    ...dasar,
    progres: Math.min(1, Math.max(0, (sekarang.getTime() - jadwal.mulai.getTime()) / total)),
    sisa: `Berakhir ${formatDurasi(jadwal.selesai.getTime() - sekarang.getTime())} lagi`,
  }
}

/**
 * Pantau perubahan tabel absensi & pekerjaan area secara langsung (Realtime).
 * Butuh kedua tabel terdaftar di publication supabase_realtime (lihat migration realtime).
 * Mengembalikan fungsi untuk berhenti.
 */
export function pantauAbsensi(onUbah: () => void, onStatus?: (tersambung: boolean) => void): () => void {
  let tunda: ReturnType<typeof setTimeout> | undefined
  // beberapa perubahan beruntun (mis. seed) cukup dimuat ulang sekali
  const ubah = () => {
    clearTimeout(tunda)
    tunda = setTimeout(onUbah, 400)
  }
  const kanal = supabase
    .channel('absensi-dashboard')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'absensi' }, ubah)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pekerjaan_area' }, ubah)
    .subscribe((status) => onStatus?.(status === 'SUBSCRIBED'))
  return () => {
    clearTimeout(tunda)
    supabase.removeChannel(kanal)
  }
}
