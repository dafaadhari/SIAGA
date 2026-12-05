import {
  endOfMonth,
  endOfQuarter,
  endOfWeek,
  format,
  startOfMonth,
  startOfQuarter,
  startOfWeek,
} from 'date-fns'
import { tanggalWib } from './waktu'

export interface Periode {
  dari: string // 'YYYY-MM-DD'
  sampai: string
  label: string
}

export type PresetPeriode = 'hari' | 'minggu' | 'bulan' | 'kuartal'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const pecah = (t: string) => {
  const [y, m, d] = t.split('-').map(Number)
  return { y, m, d }
}

/** '1–31 Des 2026', '24 Nov – 5 Des 2026', '4 Des 2026', '28 Des 2026 – 3 Jan 2027' */
export function formatRentang(dari: string, sampai: string): string {
  const a = pecah(dari)
  const b = pecah(sampai)
  if (dari === sampai) return `${a.d} ${BULAN[a.m - 1]} ${a.y}`
  if (a.y === b.y && a.m === b.m) return `${a.d}–${b.d} ${BULAN[b.m - 1]} ${b.y}`
  if (a.y === b.y) return `${a.d} ${BULAN[a.m - 1]} – ${b.d} ${BULAN[b.m - 1]} ${b.y}`
  return `${a.d} ${BULAN[a.m - 1]} ${a.y} – ${b.d} ${BULAN[b.m - 1]} ${b.y}`
}

/** Satu bulan kalender dari 'YYYY-MM' */
export function periodeBulan(bulan: string): { dari: string; sampai: string } {
  const [y, m] = bulan.split('-').map(Number)
  const hariTerakhir = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return { dari: `${bulan}-01`, sampai: `${bulan}-${String(hariTerakhir).padStart(2, '0')}` }
}

/** '2026-12' digeser n bulan */
export function geserBulan(bulan: string, n: number): string {
  const [y, m] = bulan.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}

const NAMA_BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

/** '2026-12' → 'Desember 2026' */
export function formatBulan(bulan: string): string {
  const [y, m] = bulan.split('-').map(Number)
  return `${NAMA_BULAN[m - 1]} ${y}`
}

/** Jumlah hari kalender dalam rentang, termasuk ujungnya */
export function jumlahHari(dari: string, sampai: string): number {
  return Math.round((Date.parse(`${sampai}T00:00:00Z`) - Date.parse(`${dari}T00:00:00Z`)) / 86_400_000) + 1
}

/** Preset periode laporan, dihitung dari tanggal hari ini (WIB). Minggu mulai Senin. */
export function periodePreset(preset: PresetPeriode, acuan = tanggalWib()): Periode {
  const d = new Date(`${acuan}T12:00:00`)
  switch (preset) {
    case 'hari':
      return { dari: acuan, sampai: acuan, label: 'Hari ini' }
    case 'minggu':
      return {
        dari: iso(startOfWeek(d, { weekStartsOn: 1 })),
        sampai: iso(endOfWeek(d, { weekStartsOn: 1 })),
        label: 'Minggu ini',
      }
    case 'bulan':
      return { dari: iso(startOfMonth(d)), sampai: iso(endOfMonth(d)), label: 'Bulan ini' }
    case 'kuartal':
      return { dari: iso(startOfQuarter(d)), sampai: iso(endOfQuarter(d)), label: 'Kuartal ini' }
  }
}
