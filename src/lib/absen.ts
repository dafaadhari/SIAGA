import { BUCKET_FOTO, supabase } from './supabase'
import type { Absensi, JenisAbsen, StatusSaya } from '../types/database'
import type { Posisi } from './geo'
import { sinkronWaktuServer, tanggalWib } from './waktu'

/** Data untuk layar Beranda satpam. Sekalian menyinkronkan jam tampilan dengan server. */
export async function ambilStatusSaya(): Promise<StatusSaya> {
  const { data, error } = await supabase.rpc('status_saya')
  if (error) throw new Error(error.message)
  const status = data as StatusSaya
  sinkronWaktuServer(status.waktu_server)
  return status
}

/**
 * Alur absen:
 * 1. Upload foto ke folder milik user: <user_id>/<tanggal>-<jenis>-<acak>.jpg
 * 2. Panggil RPC absen(): server yang mencatat jam, cek radius, cek jendela shift,
 *    dan menghitung status. Pesan error dari server sudah berbahasa Indonesia.
 */
export async function kirimAbsen(params: {
  jenis: JenisAbsen
  foto: Blob
  posisi: Posisi
  catatan?: string
}): Promise<Absensi> {
  const { data: sesi } = await supabase.auth.getUser()
  const uid = sesi.user?.id
  if (!uid) throw new Error('Sesi login habis, silakan login ulang')

  const path = `${uid}/${tanggalWib()}-${params.jenis}-${crypto.randomUUID().slice(0, 8)}.jpg`

  const upload = await supabase.storage.from(BUCKET_FOTO).upload(path, params.foto, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (upload.error) throw new Error(`Gagal mengunggah foto: ${upload.error.message}`)

  const { data, error } = await supabase.rpc('absen', {
    p_jenis: params.jenis,
    p_lat: params.posisi.lat,
    p_lng: params.posisi.lng,
    p_akurasi: params.posisi.akurasi,
    p_foto_path: path,
    p_catatan: params.catatan ?? null,
  })
  if (error) throw new Error(error.message)
  return data as Absensi
}

/** URL sementara untuk menampilkan foto (bucket privat) */
export async function urlFoto(path: string, detik = 60 * 60): Promise<string | null> {
  const { data, error } = await supabase.storage.from(BUCKET_FOTO).createSignedUrl(path, detik)
  if (error) return null
  return data.signedUrl
}

/** Banyak URL sekaligus (untuk tabel admin) */
export async function urlFotoBanyak(paths: string[], detik = 60 * 60): Promise<Record<string, string>> {
  const unik = [...new Set(paths.filter(Boolean))]
  if (unik.length === 0) return {}
  const { data, error } = await supabase.storage.from(BUCKET_FOTO).createSignedUrls(unik, detik)
  if (error || !data) return {}
  const hasil: Record<string, string> = {}
  for (const item of data) if (item.path && item.signedUrl) hasil[item.path] = item.signedUrl
  return hasil
}
