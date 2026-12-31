import { supabase } from './supabase'
import type { LaporanRow, Peran } from '../types/database'

/** Ambil baris laporan (RLS: admin melihat semua, satpam hanya miliknya) */
export async function ambilLaporan(params: {
  dari: string
  sampai: string
  userId?: string | null
  /** Kosong = semua peran */
  peran?: Peran
}): Promise<LaporanRow[]> {
  let q = supabase
    .from('v_laporan_absensi')
    .select('*')
    .gte('tanggal_dinas', params.dari)
    .lte('tanggal_dinas', params.sampai)
    .order('tanggal_dinas', { ascending: true })
    .order('nama', { ascending: true })
  if (params.userId) q = q.eq('user_id', params.userId)
  if (params.peran) q = q.eq('peran', params.peran)

  // PostgREST membatasi 1000 baris per permintaan; ambil bertahap
  const hasil: LaporanRow[] = []
  const per = 1000
  for (let mulai = 0; ; mulai += per) {
    const { data, error } = await q.range(mulai, mulai + per - 1)
    if (error) throw new Error(error.message)
    hasil.push(...((data ?? []) as LaporanRow[]))
    if (!data || data.length < per) break
  }
  return hasil
}
