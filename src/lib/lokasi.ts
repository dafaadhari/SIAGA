import { supabase } from './supabase'
import type { Lokasi } from '../types/database'

/** Titik kantor yang aktif (aplikasi ini memakai satu lokasi) */
export async function ambilLokasiAktif(): Promise<Lokasi | null> {
  const { data, error } = await supabase.from('lokasi').select('*').eq('aktif', true).order('id').limit(1).maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Lokasi) ?? null
}

export type IsianLokasi = Pick<Lokasi, 'nama' | 'latitude' | 'longitude' | 'radius_meter' | 'akurasi_maks_meter' | 'mode_luar_radius'>

/** F-16: simpan titik kantor, radius, akurasi, mode luar radius. Langsung ke tabel (RLS: admin). */
export async function simpanLokasi(id: number, p: IsianLokasi): Promise<void> {
  const nama = p.nama.trim()
  if (!nama) throw new Error('Nama lokasi wajib diisi.')
  if (!(Math.abs(p.latitude) <= 90 && Math.abs(p.longitude) <= 180)) throw new Error('Koordinat tidak valid.')
  if (!Number.isInteger(p.radius_meter) || p.radius_meter < 10) throw new Error('Radius minimal 10 meter.')
  if (!Number.isInteger(p.akurasi_maks_meter) || p.akurasi_maks_meter < 5) throw new Error('Akurasi maksimum minimal 5 meter.')
  const { data, error } = await supabase
    .from('lokasi')
    .update({ ...p, nama })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Lokasi tidak ditemukan atau akun ini tidak berhak mengubahnya.')
}

/** Baca '-6.175392, 106.827153' (format tempel dari Google Maps). null bila tidak valid. */
export function bacaKoordinat(teks: string): { lat: number; lng: number } | null {
  const m = teks.trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)
  if (!m) return null
  const lat = Number(m[1])
  const lng = Number(m[2])
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng }
}
