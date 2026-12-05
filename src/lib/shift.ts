import { supabase } from './supabase'
import type { Shift } from '../types/database'

export type IsianShift = Pick<Shift, 'nama' | 'jam_mulai' | 'jam_selesai' | 'toleransi_menit' | 'buka_sebelum_menit' | 'tutup_setelah_menit'>

/**
 * F-17: ubah jam & toleransi shift. Langsung ke tabel (RLS: admin).
 * lintas_hari dihitung database. Absensi yang sudah tercatat menyimpan jadwalnya sendiri,
 * jadi perubahan berlaku untuk absen berikutnya.
 */
export async function simpanShift(id: number, p: IsianShift): Promise<void> {
  const nama = p.nama.trim()
  if (!nama) throw new Error('Nama shift wajib diisi.')
  if (!p.jam_mulai || !p.jam_selesai) throw new Error('Jam mulai dan jam selesai wajib diisi.')
  if (p.jam_mulai.slice(0, 5) === p.jam_selesai.slice(0, 5)) throw new Error('Jam mulai dan jam selesai tidak boleh sama.')
  for (const [label, v] of [
    ['Toleransi', p.toleransi_menit],
    ['Absen dibuka', p.buka_sebelum_menit],
    ['Batas absen pulang', p.tutup_setelah_menit],
  ] as const) {
    if (!Number.isInteger(v) || v < 0) throw new Error(`${label} harus angka menit, 0 atau lebih.`)
  }
  const { data, error } = await supabase
    .from('shifts')
    .update({ ...p, nama })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Shift tidak ditemukan atau akun ini tidak berhak mengubahnya.')
}
