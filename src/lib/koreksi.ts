import { supabase } from './supabase'
import { hariDinas } from './jadwal'
import type { Shift } from '../types/database'

export interface NilaiKoreksi {
  jamDatang: string | null
  jamPulang: string | null
  alasan: string
  /** Diisi hanya bila shift diganti */
  shiftBaru: Shift | null
}

/**
 * F-18: admin mengoreksi jam datang/pulang, atau shift yang salah dipilih satpam. Update langsung ke tabel (RLS: hanya admin).
 * Trigger hitung_status_absensi menghitung ulang status & menandai dikoreksi;
 * trigger catat_audit menyimpan data lama & baru di audit_log.
 */
export async function koreksiAbsensi(
  id: string,
  p: NilaiKoreksi,
): Promise<void> {
  const alasan = p.alasan.trim()
  if (!alasan) throw new Error('Alasan koreksi wajib diisi.')
  if (!p.jamDatang && p.jamPulang) throw new Error('Jam pulang tidak bisa diisi tanpa jam datang.')
  if (p.jamDatang && p.jamPulang && new Date(p.jamPulang) <= new Date(p.jamDatang)) {
    throw new Error('Jam pulang harus setelah jam datang.')
  }

  // Ganti shift: jadwal dikosongkan supaya trigger mengisinya lagi dari shift yang baru.
  // Hari dinas ikut jam datang (mis. datang 06.52 di shift 1, bukan shift malam kemarin).
  const gantiShift = p.shiftBaru && {
    shift_id: p.shiftBaru.id,
    jadwal_mulai: null,
    jadwal_selesai: null,
    ...(p.jamDatang ? { tanggal_dinas: hariDinas(p.shiftBaru, new Date(p.jamDatang)).tanggal } : {}),
  }

  const { data, error } = await supabase
    .from('absensi')
    .update({ jam_datang: p.jamDatang, jam_pulang: p.jamPulang, alasan_koreksi: alasan, ...gantiShift })
    .eq('id', id)
    .select('id')
  if (error?.code === '23505') throw new Error('Petugas ini sudah punya absensi lain di shift dan hari dinas itu.')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Absensi tidak ditemukan atau akun ini tidak berhak mengoreksinya.')
}
