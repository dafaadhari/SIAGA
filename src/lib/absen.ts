import { BUCKET_FOTO, supabase } from './supabase'
import type { Absensi, JenisAbsen, JenisFoto, StatusSaya } from '../types/database'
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
 * 2. Panggil RPC absen(): server yang mencatat jam, cek radius, menentukan hari dinas,
 *    dan menghitung status. Pesan error dari server sudah berbahasa Indonesia.
 */
export async function kirimAbsen(params: {
  jenis: JenisAbsen
  foto: Blob
  posisi: Posisi
  catatan?: string
  /** Shift yang dipilih satpam; hanya dipakai untuk absen datang */
  shiftId?: number
}): Promise<Absensi> {
  const path = await unggahFoto(params.jenis, params.foto)

  const { data, error } = await supabase.rpc('absen', {
    p_jenis: params.jenis,
    p_lat: params.posisi.lat,
    p_lng: params.posisi.lng,
    p_akurasi: params.posisi.akurasi,
    p_foto_path: path,
    p_catatan: params.catatan ?? null,
    p_shift_id: params.jenis === 'datang' ? (params.shiftId ?? null) : null,
  })
  if (error) throw new Error(error.message)
  return data as Absensi
}

/** Upload ke folder milik user: <user_id>/<tanggal>-<jenis>-<acak>.jpg */
export async function unggahFoto(jenis: JenisFoto, foto: Blob): Promise<string> {
  const { data: sesi } = await supabase.auth.getUser()
  const uid = sesi.user?.id
  if (!uid) throw new Error('Sesi login habis, silakan login ulang')

  const path = `${uid}/${tanggalWib()}-${jenis}-${crypto.randomUUID().slice(0, 8)}.jpg`
  const upload = await supabase.storage.from(BUCKET_FOTO).upload(path, foto, {
    contentType: 'image/jpeg',
    upsert: false,
  })
  if (upload.error) throw new Error(`Gagal mengunggah foto: ${upload.error.message}`)
  return path
}

/**
 * Foto kegiatan: sekali per hari dinas, saat sedang bertugas.
 * Jam dicatat server (RPC foto_kegiatan); lokasi dicatat, bukan syarat radius.
 */
export async function kirimFotoKegiatan(params: { foto: Blob; posisi: Posisi | null; catatan?: string }): Promise<Absensi> {
  const path = await unggahFoto('kegiatan', params.foto)
  const { data, error } = await supabase.rpc('foto_kegiatan', {
    p_foto_path: path,
    p_lat: params.posisi?.lat ?? null,
    p_lng: params.posisi?.lng ?? null,
    p_akurasi: params.posisi?.akurasi ?? null,
    p_catatan: params.catatan ?? null,
  })
  if (error) {
    // RPC belum ada = migration 20261213000000_kegiatan_penilaian.sql belum dijalankan
    if (/foto_kegiatan/.test(error.message) && /(schema cache|does not exist)/.test(error.message)) {
      throw new Error('Fitur foto kegiatan belum aktif di server. Hubungi admin.')
    }
    throw new Error(error.message)
  }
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
