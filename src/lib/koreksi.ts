import { supabase } from './supabase'

/**
 * F-18: admin mengoreksi jam datang/pulang. Update langsung ke tabel (RLS: hanya admin).
 * Trigger hitung_status_absensi menghitung ulang status & menandai dikoreksi;
 * trigger catat_audit menyimpan data lama & baru di audit_log.
 */
export async function koreksiAbsensi(
  id: string,
  p: { jamDatang: string | null; jamPulang: string | null; alasan: string },
): Promise<void> {
  const alasan = p.alasan.trim()
  if (!alasan) throw new Error('Alasan koreksi wajib diisi.')
  if (!p.jamDatang && p.jamPulang) throw new Error('Jam pulang tidak bisa diisi tanpa jam datang.')
  if (p.jamDatang && p.jamPulang && new Date(p.jamPulang) <= new Date(p.jamDatang)) {
    throw new Error('Jam pulang harus setelah jam datang.')
  }

  const { data, error } = await supabase
    .from('absensi')
    .update({ jam_datang: p.jamDatang, jam_pulang: p.jamPulang, alasan_koreksi: alasan })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Absensi tidak ditemukan atau akun ini tidak berhak mengoreksinya.')
}
