import type { Absensi, LaporanRow, StatusKehadiran } from '../types/database'

/** Satu kalimat status untuk tabel & laporan, mis. "Terlambat 18 menit · Pulang cepat 30 menit" */
export function labelStatus(a: Pick<
  Absensi,
  'status_datang' | 'menit_terlambat' | 'status_pulang' | 'menit_pulang_cepat' | 'jam_datang' | 'jam_pulang'
> & { status_kehadiran?: StatusKehadiran }): string {
  if (!a.jam_datang) return 'Tidak hadir'
  const bagian: string[] = []
  bagian.push(a.status_datang === 'terlambat' ? `Terlambat ${a.menit_terlambat} menit` : 'Tepat waktu')
  if (a.status_pulang === 'pulang_cepat') bagian.push(`Pulang cepat ${a.menit_pulang_cepat} menit`)
  if (a.status_kehadiran === 'tidak_absen_pulang') bagian.push('Tidak absen pulang')
  if (a.status_kehadiran === 'sedang_bertugas') bagian.push('Sedang bertugas')
  return bagian.map((b, i) => (i === 0 ? b : b.charAt(0).toLowerCase() + b.slice(1))).join(', ')
}

/** Keterangan absen datang saja (status dari trigger, frontend hanya menampilkan) */
export function labelDatang(a: Pick<Absensi, 'jam_datang' | 'status_datang' | 'menit_terlambat'>): {
  teks: string
  nada: 'aman' | 'awas'
} | null {
  if (!a.jam_datang) return null
  return a.status_datang === 'terlambat'
    ? { teks: `Terlambat ${a.menit_terlambat} menit`, nada: 'awas' }
    : { teks: 'Tepat waktu', nada: 'aman' }
}

/** Keterangan absen pulang saja */
export function labelPulang(a: Pick<Absensi, 'jam_pulang' | 'status_pulang' | 'menit_pulang_cepat'>): {
  teks: string
  nada: 'aman' | 'awas'
} | null {
  if (!a.jam_pulang) return null
  return a.status_pulang === 'pulang_cepat'
    ? { teks: `Pulang cepat ${a.menit_pulang_cepat} menit`, nada: 'awas' }
    : { teks: 'Tepat waktu', nada: 'aman' }
}

/** Satu badge status untuk tabel admin: hal paling penting yang perlu dilihat admin lebih dulu */
export function statusRingkas(r: LaporanRow): { teks: string; nada: 'aman' | 'awas' | 'bahaya' | 'netral' } {
  if (r.status_kehadiran === 'tidak_hadir') return { teks: 'Tidak hadir', nada: 'bahaya' }
  if (r.status_kehadiran === 'tidak_absen_pulang') return { teks: 'Tidak absen pulang', nada: 'bahaya' }
  if (r.status_datang === 'terlambat') return { teks: `Terlambat ${r.menit_terlambat} menit`, nada: 'awas' }
  if (r.status_pulang === 'pulang_cepat') return { teks: `Pulang cepat ${r.menit_pulang_cepat} menit`, nada: 'awas' }
  if (r.status_kehadiran === 'sedang_bertugas') return { teks: 'Sedang bertugas', nada: 'netral' }
  return { teks: 'Tepat waktu', nada: 'aman' }
}

export type WarnaStatus = 'hijau' | 'kuning' | 'merah' | 'abu'

export function warnaStatus(r: LaporanRow): WarnaStatus {
  if (r.status_kehadiran === 'tidak_hadir' || r.status_kehadiran === 'tidak_absen_pulang') return 'merah'
  if (r.status_datang === 'terlambat' || r.status_pulang === 'pulang_cepat') return 'kuning'
  if (r.status_kehadiran === 'sedang_bertugas') return 'abu'
  return 'hijau'
}

export interface RekapSatpam {
  user_id: string
  nama: string
  nip: string | null
  hari_dinas: number
  hadir: number
  tepat_waktu: number
  terlambat_kali: number
  terlambat_menit: number
  pulang_cepat: number
  tidak_absen_pulang: number
  tidak_hadir: number
  /** Hari dinas yang ada foto kegiatannya */
  kegiatan: number
  persen_hadir: number
  /** Dari yang hadir, berapa persen datang tepat waktu */
  persen_tepat: number
}

/** Rekap per satpam dari baris laporan (dipakai dashboard & sheet Rekap Excel) */
export function rekapPerSatpam(rows: LaporanRow[]): RekapSatpam[] {
  const peta = new Map<string, RekapSatpam>()
  for (const r of rows) {
    const x =
      peta.get(r.user_id) ??
      {
        user_id: r.user_id, nama: r.nama, nip: r.nip, hari_dinas: 0, hadir: 0, tepat_waktu: 0,
        terlambat_kali: 0, terlambat_menit: 0, pulang_cepat: 0, tidak_absen_pulang: 0, tidak_hadir: 0, kegiatan: 0,
        persen_hadir: 0, persen_tepat: 0,
      }
    x.hari_dinas++
    if (r.jam_datang) {
      x.hadir++
      if (r.status_datang === 'terlambat') {
        x.terlambat_kali++
        x.terlambat_menit += r.menit_terlambat
      } else x.tepat_waktu++
    } else x.tidak_hadir++
    if (r.status_pulang === 'pulang_cepat') x.pulang_cepat++
    if (r.status_kehadiran === 'tidak_absen_pulang') x.tidak_absen_pulang++
    if (r.foto_kegiatan) x.kegiatan++
    peta.set(r.user_id, x)
  }
  return [...peta.values()]
    .map((x) => ({
      ...x,
      persen_hadir: persen(x.hadir, x.hari_dinas),
      persen_tepat: persen(x.tepat_waktu, x.hadir),
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama))
}

/** Persen satu desimal; 0 bila penyebut 0 */
export const persen = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0)
