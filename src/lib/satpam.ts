import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Peran, Profile, Shift } from '../types/database'

export type RingkasSatpam = Pick<Profile, 'id' | 'nama' | 'nip' | 'username' | 'aktif' | 'no_hp'>

/** Daftar akun petugas satu peran (RLS: hanya admin yang melihat semua), urut nama. Kolom nip = No. REG/KTA. */
export async function ambilDaftarSatpam(peran: Peran = 'satpam'): Promise<RingkasSatpam[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nama, nip, username, aktif, no_hp')
    .eq('role', peran)
    .order('nama')
  if (error) throw new Error(error.message)
  return (data ?? []) as RingkasSatpam[]
}

/** Shift yang dipakai sekarang (shift lama yang nonaktif hanya untuk riwayat) */
export async function ambilDaftarShift(peran: Peran = 'satpam'): Promise<Shift[]> {
  const { data, error } = await supabase.from('shifts').select('*').eq('aktif', true).eq('peran', peran).order('jam_mulai')
  if (error) throw new Error(error.message)
  return (data ?? []) as Shift[]
}

/** Ubah data profil (nama, No. REG/KTA, no HP). Langsung ke tabel, RLS: admin. */
export async function ubahProfilSatpam(
  id: string,
  p: { nama: string; nip: string; no_hp: string },
): Promise<void> {
  const nama = p.nama.trim()
  if (!nama) throw new Error('Nama wajib diisi.')
  const { data, error } = await supabase
    .from('profiles')
    .update({ nama, nip: p.nip.trim() || null, no_hp: p.no_hp.trim() || null })
    .eq('id', id)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('Akun tidak ditemukan atau akun ini tidak berhak mengubahnya.')
}

// ---------- lewat Edge Function admin-users (butuh service role di server) ----------

async function panggilAdminUsers(body: Record<string, unknown>): Promise<{ user_id?: string }> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (!error) return data
  if (error instanceof FunctionsHttpError) {
    const res = error.context as Response
    const isi = await res.json().catch(() => ({}))
    if (res.status === 404 && !isi.error) {
      throw new Error('Layanan akun belum aktif. Deploy dulu: npx supabase functions deploy admin-users --no-verify-jwt')
    }
    throw new Error(isi.error ?? isi.message ?? `Gagal (${res.status})`)
  }
  if (error instanceof FunctionsRelayError || error instanceof FunctionsFetchError) {
    throw new Error('Layanan akun tidak bisa dihubungi. Periksa koneksi, atau pastikan Edge Function admin-users sudah di-deploy.')
  }
  throw new Error(error.message)
}

export async function buatSatpam(
  peran: Peran,
  p: {
  username: string
  password: string
  nama: string
  nip?: string
  no_hp?: string
}): Promise<void> {
  const { user_id } = await panggilAdminUsers({ aksi: 'buat', role: 'satpam', ...p })
  if (peran === 'satpam') return
  // admin-users selalu membuat akun satpam; perannya diganti di sini (RLS: admin)
  const { data, error } = await supabase.from('profiles').update({ role: peran }).eq('id', user_id).select('id')
  if (error || !data?.length) {
    throw new Error(`Akun sudah dibuat, tetapi masih tercatat sebagai satpam. ${error?.message ?? 'Hubungi pengelola aplikasi.'}`)
  }
}

export async function resetPasswordSatpam(userId: string, password: string): Promise<void> {
  await panggilAdminUsers({ aksi: 'reset_password', user_id: userId, password })
}

export async function setAktifSatpam(userId: string, aktif: boolean): Promise<void> {
  await panggilAdminUsers({ aksi: 'set_aktif', user_id: userId, aktif })
}

/** Password acak 10 karakter tanpa huruf yang mirip (0/O, 1/l/I), mudah didiktekan ke satpam */
export function buatPasswordAcak(): string {
  const huruf = 'abcdefghjkmnpqrstuvwxyz'
  const angka = '23456789'
  const acak = (s: string) => s[crypto.getRandomValues(new Uint32Array(1))[0] % s.length]
  const bagian = (n: number) => Array.from({ length: n }, () => acak(huruf)).join('')
  return `${bagian(4)}-${bagian(3)}${acak(angka)}${acak(angka)}`
}
