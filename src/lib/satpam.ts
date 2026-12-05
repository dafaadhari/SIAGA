import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile, Shift } from '../types/database'

export type RingkasSatpam = Pick<Profile, 'id' | 'nama' | 'nip' | 'username' | 'aktif' | 'shift_id' | 'no_hp'>

/** Daftar akun satpam (RLS: hanya admin yang melihat semua), urut nama. Kolom nip = No. REG/KTA. */
export async function ambilDaftarSatpam(): Promise<RingkasSatpam[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nama, nip, username, aktif, shift_id, no_hp')
    .eq('role', 'satpam')
    .order('nama')
  if (error) throw new Error(error.message)
  return (data ?? []) as RingkasSatpam[]
}

export async function ambilDaftarShift(): Promise<Shift[]> {
  const { data, error } = await supabase.from('shifts').select('*').order('jam_mulai')
  if (error) throw new Error(error.message)
  return (data ?? []) as Shift[]
}

/** Ubah data profil (nama, No. REG/KTA, no HP, shift). Langsung ke tabel, RLS: admin. */
export async function ubahProfilSatpam(
  id: string,
  p: { nama: string; nip: string; no_hp: string; shift_id: number | null },
): Promise<void> {
  const nama = p.nama.trim()
  if (!nama) throw new Error('Nama wajib diisi.')
  const { data, error } = await supabase
    .from('profiles')
    .update({ nama, nip: p.nip.trim() || null, no_hp: p.no_hp.trim() || null, shift_id: p.shift_id })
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

export async function buatSatpam(p: {
  username: string
  password: string
  nama: string
  nip?: string
  no_hp?: string
  shift_id: number | null
}): Promise<string> {
  const hasil = await panggilAdminUsers({ aksi: 'buat', role: 'satpam', ...p })
  return hasil.user_id ?? ''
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
