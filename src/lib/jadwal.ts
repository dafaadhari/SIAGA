// Perhitungan jadwal shift untuk TAMPILAN beranda satpam (keterangan tombol & status).
// Aturan yang sah tetap di RPC absen(); fungsi di sini meniru aturannya supaya
// satpam tahu kapan tombol bisa dipakai, bukan untuk memutuskan apa pun yang disimpan.

import type { Absensi, Shift, StatusSaya } from '../types/database'
import { tanggalWib } from './waktu'

export interface Jadwal {
  tanggal: string // hari dinas 'YYYY-MM-DD' = tanggal jam mulai
  buka: Date // sejak kapan hari dinas ini tampil di dashboard admin
  mulai: Date
  selesai: Date
}

const SEHARI = 24 * 60 * 60 * 1000

export function geserTanggal(tgl: string, hari: number): string {
  return tanggalWib(new Date(new Date(`${tgl}T12:00:00+07:00`).getTime() + hari * SEHARI))
}

/** Sama dengan public.jadwal_shift() di database (zona WIB) */
export function jadwalShift(shift: Shift, tanggal: string): Jadwal {
  const mulai = new Date(`${tanggal}T${shift.jam_mulai}+07:00`)
  const tglSelesai = shift.lintas_hari ? geserTanggal(tanggal, 1) : tanggal
  const selesai = new Date(`${tglSelesai}T${shift.jam_selesai}+07:00`)
  const buka = new Date(mulai.getTime() - shift.buka_sebelum_menit * 60_000)
  return { tanggal, buka, mulai, selesai }
}

/**
 * Hari dinas sebuah shift untuk waktu tertentu, sama dengan public.hari_dinas_shift() di database.
 * Absen dibuka 24 jam: sisa waktu di luar shift dibagi dua, separuh pertama = telat, separuh kedua = lebih awal.
 */
export function hariDinas(shift: Shift, waktu: Date): Jadwal {
  const hari = tanggalWib(waktu)
  const daftar = [-1, 0, 1].map((n) => jadwalShift(shift, geserTanggal(hari, n)))
  const awal = (j: Jadwal) => j.mulai.getTime() - (SEHARI - (j.selesai.getTime() - j.mulai.getTime())) / 2
  return daftar.find((j) => waktu.getTime() >= awal(j) && waktu.getTime() < awal(j) + SEHARI) ?? daftar[1]
}

/** Shift aktif yang jam mulainya paling dekat, sama dengan public.shift_terdekat() */
export function shiftTerdekat(shifts: Shift[], waktu: Date): Shift | null {
  const hari = tanggalWib(waktu)
  const jarak = (s: Shift) =>
    Math.min(...[-1, 0, 1].map((n) => Math.abs(waktu.getTime() - jadwalShift(s, geserTanggal(hari, n)).mulai.getTime())))
  return shifts.reduce<Shift | null>((dekat, s) => (!dekat || jarak(s) < jarak(dekat) ? s : dekat), null)
}

/** Hari dinas terbaru shift ini yang jendela absennya sudah dibuka (untuk dashboard admin) */
export function jadwalTerakhirDibuka(shift: Shift, sekarang: Date): Jadwal | null {
  const hari = tanggalWib(sekarang)
  const dibuka = [-1, 0, 1].map((n) => jadwalShift(shift, geserTanggal(hari, n))).filter((j) => j.buka <= sekarang)
  return dibuka.at(-1) ?? null
}

/** Shift yang sedang berjalan; bila tidak ada, shift yang paling dekat akan mulai */
export function shiftBerjalan(
  shifts: Shift[],
  sekarang: Date,
): { shift: Shift; jadwal: Jadwal; berjalan: boolean } | null {
  const hari = tanggalWib(sekarang)
  let berikut: { shift: Shift; jadwal: Jadwal; berjalan: boolean } | null = null
  for (const shift of shifts) {
    for (const n of [-1, 0, 1]) {
      const j = jadwalShift(shift, geserTanggal(hari, n))
      if (j.mulai <= sekarang && sekarang < j.selesai) return { shift, jadwal: j, berjalan: true }
      if (j.mulai > sekarang && (!berikut || j.mulai < berikut.jadwal.mulai)) berikut = { shift, jadwal: j, berjalan: false }
    }
  }
  return berikut
}

export type TahapDinas = 'belum_datang' | 'bertugas' | 'selesai'

export interface KeadaanBeranda {
  tahap: TahapDinas
  /** Baris absensi yang ditampilkan di beranda (null bila belum absen) */
  absensi: Absensi | null
}

/** Hasil shift yang baru selesai tetap tampil beberapa jam sebelum beranda kembali ke pilihan shift */
const TAMPILKAN_SETELAH_PULANG = 4 * 60 * 60 * 1000

export function keadaanBeranda(status: StatusSaya, sekarang: Date): KeadaanBeranda {
  if (status.absensi_terbuka) return { tahap: 'bertugas', absensi: status.absensi_terbuka }
  const t = status.absensi_terakhir
  if (t?.jam_pulang && sekarang.getTime() - new Date(t.jam_pulang).getTime() < TAMPILKAN_SETELAH_PULANG) {
    return { tahap: 'selesai', absensi: t }
  }
  return { tahap: 'belum_datang', absensi: null }
}
