import { unggahFoto } from './absen'
import { supabase } from './supabase'
import type { Posisi } from './geo'
import type { AreaKerja, LangkahArea, LaporanPekerjaan, PekerjaanArea } from '../types/database'

/** Area kerja Cleaning Service menurut urutan. Area nonaktif ikut bila diminta (untuk Pengaturan). */
export async function ambilArea(termasukNonaktif = false): Promise<AreaKerja[]> {
  let q = supabase.from('area_kerja').select('id, nama, urutan, aktif').order('urutan').order('id')
  if (!termasukNonaktif) q = q.eq('aktif', true)
  const { data, error } = await q
  if (error) throw new Error(error.message)
  return (data ?? []) as AreaKerja[]
}

/** Pekerjaan pada satu absensi, dari yang paling awal */
export async function ambilPekerjaan(absensiId: string): Promise<PekerjaanArea[]> {
  const { data, error } = await supabase.from('pekerjaan_area').select('*').eq('absensi_id', absensiId).order('jam_mulai')
  if (error) throw new Error(error.message)
  return (data ?? []) as PekerjaanArea[]
}

/**
 * Foto sebelum = pekerjaan dimulai, foto sesudah = pekerjaan selesai.
 * Jam dicatat server (RPC catat_pekerjaan); lokasi dicatat, bukan syarat radius.
 */
export async function kirimFotoArea(p: {
  langkah: LangkahArea
  areaId: number
  foto: Blob
  posisi: Posisi
  catatan?: string
}): Promise<PekerjaanArea> {
  const path = await unggahFoto(p.langkah, p.foto)
  const { data, error } = await supabase.rpc('catat_pekerjaan', {
    p_langkah: p.langkah === 'sebelum' ? 'mulai' : 'selesai',
    p_area_id: p.areaId,
    p_foto_path: path,
    p_lat: p.posisi.lat,
    p_lng: p.posisi.lng,
    p_akurasi: p.posisi.akurasi,
    p_catatan: p.catatan ?? null,
  })
  if (error) throw new Error(error.message)
  return data as PekerjaanArea
}

/** Pekerjaan area untuk laporan & dashboard (RLS: admin melihat semua, petugas hanya miliknya) */
export async function ambilLaporanPekerjaan(p: { dari: string; sampai: string; userId?: string | null }): Promise<LaporanPekerjaan[]> {
  let q = supabase
    .from('v_laporan_pekerjaan')
    .select('*')
    .gte('tanggal_dinas', p.dari)
    .lte('tanggal_dinas', p.sampai)
    .order('tanggal_dinas')
    .order('nama')
    .order('jam_mulai')
    .order('id')
  if (p.userId) q = q.eq('user_id', p.userId)

  // PostgREST membatasi 1000 baris per permintaan; ambil bertahap
  const hasil: LaporanPekerjaan[] = []
  const per = 1000
  for (let mulai = 0; ; mulai += per) {
    const { data, error } = await q.range(mulai, mulai + per - 1)
    if (error) throw new Error(error.message)
    hasil.push(...((data ?? []) as LaporanPekerjaan[]))
    if (!data || data.length < per) break
  }
  return hasil
}

/** Jumlah pekerjaan selesai per petugas */
export function selesaiPerPetugas(pekerjaan: LaporanPekerjaan[]): Map<string, number> {
  const peta = new Map<string, number>()
  for (const k of pekerjaan) if (k.jam_selesai) peta.set(k.user_id, (peta.get(k.user_id) ?? 0) + 1)
  return peta
}

/** Berapa area berbeda yang selesai (toilet dua kali tetap satu area) */
export const jumlahAreaSelesai = (pekerjaan: PekerjaanArea[]) =>
  new Set(pekerjaan.filter((k) => k.jam_selesai).map((k) => k.area_id)).size

/** Tambah area (id kosong) atau ubah nama / aktifkan / nonaktifkan. Langsung ke tabel (RLS: admin). */
export async function simpanArea(p: { id?: number; nama: string; aktif: boolean; urutan: number }): Promise<void> {
  const isian = { nama: p.nama.trim(), aktif: p.aktif, urutan: p.urutan }
  if (!isian.nama) throw new Error('Nama area wajib diisi.')
  const { data, error } = p.id
    ? await supabase.from('area_kerja').update(isian).eq('id', p.id).select('id')
    : await supabase.from('area_kerja').insert(isian).select('id')
  if (error?.code === '23505') throw new Error(`Area "${isian.nama}" sudah ada.`)
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Area tidak ditemukan atau akun ini tidak berhak mengubahnya.')
}
