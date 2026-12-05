// Edge Function: kelola akun satpam (butuh service role, jadi tidak bisa dari browser langsung).
// Deploy (fungsi ini memeriksa sendiri bahwa pemanggil adalah admin, jadi gerbang JWT bawaan dimatikan
// agar tetap jalan dengan kunci API model baru / JWT signing keys):
//   npx supabase functions deploy admin-users --no-verify-jwt
// Panggil dari frontend lewat src/lib/satpam.ts.
//
// Aksi:
//   buat            { username, password, nama, nip?, no_hp?, shift_id?, role? }
//   reset_password  { user_id, password }
//   set_aktif       { user_id, aktif }

import { createClient } from 'npm:@supabase/supabase-js@2'

const DOMAIN_EMAIL = 'absensi.internal'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

/** Service key: model lama (SUPABASE_SERVICE_ROLE_KEY) atau model baru (SUPABASE_SECRET_KEYS = {"default": "sb_secret_..."}) */
function kunciServis(): string | null {
  const lama = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (lama) return lama
  try {
    const baru = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>
    return baru.default ?? Object.values(baru)[0] ?? null
  } catch {
    return null
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method tidak didukung' }, 405)

  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const serviceKey = kunciServis()
    if (!serviceKey) return json({ error: 'Service key tidak tersedia di Edge Function' }, 500)
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })

    // 1. Pastikan pemanggil adalah admin aktif (token pemanggil diperiksa ke server Auth)
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data: sesi, error: eSesi } = await admin.auth.getUser(token)
    if (eSesi || !sesi.user) return json({ error: 'Sesi login habis, silakan login ulang' }, 401)
    const { data: pemanggil } = await admin.from('profiles').select('role, aktif').eq('id', sesi.user.id).maybeSingle()
    if (pemanggil?.role !== 'admin' || !pemanggil.aktif) return json({ error: 'Hanya admin yang boleh mengelola akun' }, 403)

    const body = await req.json()

    switch (body.aksi) {
      case 'buat': {
        const username = String(body.username ?? '').trim().toLowerCase()
        const password = String(body.password ?? '')
        const nama = String(body.nama ?? '').trim()
        if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
          return json({ error: 'Username 3–32 karakter: huruf kecil, angka, titik, minus, garis bawah' }, 400)
        }
        if (password.length < 8) return json({ error: 'Password minimal 8 karakter' }, 400)
        if (!nama) return json({ error: 'Nama wajib diisi' }, 400)
        const role = body.role === 'admin' ? 'admin' : 'satpam'
        const nip = body.nip ? String(body.nip).trim() : null
        const noHp = body.no_hp ? String(body.no_hp).trim() : null

        const { data, error } = await admin.auth.admin.createUser({
          email: `${username}@${DOMAIN_EMAIL}`,
          password,
          email_confirm: true,
          user_metadata: { nama, username, nip, no_hp: noHp },
          app_metadata: { role, shift_id: body.shift_id ? String(body.shift_id) : '' },
        })
        if (error) {
          const pesan = /already|registered|exists/i.test(error.message) ? 'Username sudah dipakai akun lain' : error.message
          return json({ error: pesan }, 400)
        }
        // Supabase mengisi app_metadata SETELAH baris auth.users dibuat, jadi trigger pembuat profil
        // belum melihat role & shift. Isi langsung ke profiles supaya pasti benar.
        const { error: eProfil } = await admin
          .from('profiles')
          .update({ role, nama, nip, no_hp: noHp, shift_id: body.shift_id ? Number(body.shift_id) : null })
          .eq('id', data.user.id)
        if (eProfil) return json({ error: `Akun dibuat, tetapi profil gagal disimpan: ${eProfil.message}` }, 500)
        return json({ ok: true, user_id: data.user.id })
      }

      case 'reset_password': {
        const password = String(body.password ?? '')
        if (password.length < 8) return json({ error: 'Password minimal 8 karakter' }, 400)
        const { error } = await admin.auth.admin.updateUserById(String(body.user_id), { password })
        if (error) return json({ error: error.message }, 400)
        return json({ ok: true })
      }

      case 'set_aktif': {
        const aktif = Boolean(body.aktif)
        const userId = String(body.user_id)
        if (!aktif && userId === sesi.user.id) return json({ error: 'Akun yang sedang dipakai tidak bisa dinonaktifkan' }, 400)
        const { error: e1 } = await admin.from('profiles').update({ aktif }).eq('id', userId)
        if (e1) return json({ error: e1.message }, 400)
        // akun nonaktif juga diblokir login
        const { error: e2 } = await admin.auth.admin.updateUserById(userId, { ban_duration: aktif ? 'none' : '876000h' })
        if (e2) return json({ error: e2.message }, 400)
        return json({ ok: true })
      }

      default:
        return json({ error: 'Aksi tidak dikenal' }, 400)
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
