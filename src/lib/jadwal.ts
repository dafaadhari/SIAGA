// Perhitungan jadwal shift untuk TAMPILAN beranda satpam (keterangan tombol & status).
// Aturan yang sah tetap di RPC absen(); fungsi di sini meniru aturannya supaya
// satpam tahu kapan tombol bisa dipakai, bukan untuk memutuskan apa pun yang disimpan.

import type { Absensi, Shift, StatusSaya } from '../types/database'
import { tanggalWib } from './waktu'

export interface Jadwal {
  tanggal: string // hari dinas 'YYYY-MM-DD' = tanggal jam mulai
  buka: Date // absen datang mulai boleh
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

/** Jendela absen datang yang sedang terbuka (kemarin dicek duluan, sama dengan RPC) dan jendela berikutnya */
export function jendelaDatang(shift: Shift, sekarang: Date): { aktif: Jadwal | null; berikutnya: Jadwal | null } {
  const hari = tanggalWib(sekarang)
  const daftar = [-1, 0, 1, 2].map((n) => jadwalShift(shift, geserTanggal(hari, n)))
  const aktif = daftar.slice(0, 3).find((j) => sekarang >= j.buka && sekarang <= j.selesai) ?? null
  const berikutnya = daftar.find((j) => j.buka > sekarang) ?? null
  return { aktif, berikutnya }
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

export type TahapDinas ='belum_datang' | 'bertugas' | 'selesai' | 'tidak_absen_pulang'

export interface KeadaanBeranda {
  tahap: TahapDinas
  /** Baris absensi hari dinas yang ditampilkan di beranda (null bila belum absen) */
  absensi: Absensi | null
  /** Absen datang bisa dilakukan sekarang */
  datangDibuka: boolean
  aktif: Jadwal | null
  berikutnya: Jadwal | null
}

/** Satpam masih melihat hasil shift yang baru selesai selama beberapa jam sebelum beranda kosong lagi */
const TAMPILKAN_SETELAH_SELESAI = 12 * 60 * 60 * 1000

export function keadaanBeranda(status: StatusSaya, sekarang: Date): KeadaanBeranda | null {
  if (!status.shift) return null
  const { aktif, berikutnya } = jendelaDatang(status.shift, sekarang)

  if (status.absensi_terbuka) {
    return { tahap: 'bertugas', absensi: status.absensi_terbuka, datangDibuka: false, aktif, berikutnya }
  }

  const t = status.absensi_terakhir
  if (t) {
    const jadwalSama = aktif != null && new Date(t.jadwal_mulai).getTime() === aktif.mulai.getTime()
    const baruSelesai = aktif == null && sekarang.getTime() - new Date(t.jadwal_selesai).getTime() < TAMPILKAN_SETELAH_SELESAI
    if (jadwalSama || baruSelesai) {
      const tahap: TahapDinas = t.jam_pulang ? 'selesai' : t.jam_datang ? 'tidak_absen_pulang' : 'belum_datang'
      return { tahap, absensi: t, datangDibuka: false, aktif, berikutnya }
    }
  }

  return { tahap: 'belum_datang', absensi: null, datangDibuka: aktif != null, aktif, berikutnya }
}
