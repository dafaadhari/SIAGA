import { addMonths, addWeeks, addYears, endOfMonth, endOfWeek, endOfYear, format, startOfMonth, startOfWeek, startOfYear } from 'date-fns'
import { supabase } from './supabase'
import { formatBulan, formatRentang } from './periode'
import { tanggalWib } from './waktu'
import type { HasilPenilaian, JenisPeriodePenilaian, Penilaian } from '../types/database'
import type { RekapSatpam } from './status'

export type JenisPeriode = JenisPeriodePenilaian

export const NAMA_JENIS: Record<JenisPeriode, string> = { minggu: 'Mingguan', bulan: 'Bulanan', tahun: 'Tahunan' }

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
const tgl = (t: string) => new Date(`${t}T12:00:00`)

/** Periode (minggu mulai Senin / bulan / tahun) yang memuat tanggal acuan */
export function periodeDari(jenis: JenisPeriode, acuan: string): { dari: string; sampai: string; label: string } {
  const d = tgl(acuan)
  if (jenis === 'minggu') {
    const dari = iso(startOfWeek(d, { weekStartsOn: 1 }))
    const sampai = iso(endOfWeek(d, { weekStartsOn: 1 }))
    return { dari, sampai, label: formatRentang(dari, sampai) }
  }
  if (jenis === 'bulan') {
    return { dari: iso(startOfMonth(d)), sampai: iso(endOfMonth(d)), label: formatBulan(acuan.slice(0, 7)) }
  }
  return { dari: iso(startOfYear(d)), sampai: iso(endOfYear(d)), label: `Tahun ${acuan.slice(0, 4)}` }
}

/** Geser tanggal acuan satu periode ke depan (n = 1) atau ke belakang (n = -1) */
export function geserPeriode(jenis: JenisPeriode, acuan: string, n: number): string {
  const d = tgl(acuan)
  const baru = jenis === 'minggu' ? addWeeks(d, n) : jenis === 'bulan' ? addMonths(d, n) : addYears(d, n)
  return iso(baru)
}

/** Periode yang memuat hari ini (tidak boleh digeser melewatinya) */
export const periodeIniDari = (jenis: JenisPeriode) => periodeDari(jenis, tanggalWib()).dari

/** Ringkasan semua satpam dalam satu periode (dijumlah dari rekap per satpam) */
export function totalRekap(rekap: RekapSatpam[]) {
  const t = { hari_dinas: 0, hadir: 0, tepat_waktu: 0, terlambat_kali: 0, terlambat_menit: 0, pulang_cepat: 0, tidak_absen_pulang: 0, tidak_hadir: 0, kegiatan: 0 }
  for (const r of rekap) for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += r[k]
  return t
}

// ---------- Penilaian kualifikasi (admin) ----------

/** Penilaian semua satpam untuk satu periode */
export async function ambilPenilaian(jenis: JenisPeriode, dari: string): Promise<Penilaian[]> {
  const { data, error } = await supabase.from('penilaian').select('*').eq('jenis_periode', jenis).eq('dari', dari)
  if (error) throw new Error(pesanTabel(error.message))
  return (data ?? []) as Penilaian[]
}

/** Simpan atau ganti penilaian satu satpam untuk satu periode */
export async function simpanPenilaian(p: {
  user_id: string
  jenis_periode: JenisPeriode
  dari: string
  sampai: string
  hasil: HasilPenilaian
  catatan: string
}): Promise<Penilaian> {
  const { data, error } = await supabase
    .from('penilaian')
    .upsert(
      { ...p, catatan: p.catatan.trim() || null }, // dinilai_pada & dinilai_oleh diisi trigger
      { onConflict: 'user_id,jenis_periode,dari' },
    )
    .select()
    .single()
  if (error) throw new Error(pesanTabel(error.message))
  return data as Penilaian
}

/** Tabel penilaian belum dibuat = migration belum dijalankan */
function pesanTabel(pesan: string) {
  return /penilaian/.test(pesan) && /(does not exist|schema cache)/.test(pesan)
    ? 'Tabel penilaian belum ada. Jalankan migration 20261213000000_kegiatan_penilaian.sql di Supabase.'
    : pesan
}

/** Rata-rata satu desimal, mis. '4,8' */
export const rataRata = (jumlah: number, hari: number) => (hari ? (jumlah / hari).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '-')

/** '94,4%' atau '-' bila tidak ada data */
export const formatPersen = (n: number | null) => (n == null ? '-' : `${n.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`)
