/**
 * Isi data contoh untuk demo: 1 admin, 8 satpam (nama fiktif), absensi 30 hari terakhir,
 * plus akun pegawai asli dari scripts/pegawai.ts (tanpa riwayat).
 * Jalankan SETELAH migration + seed.sql:
 *
 *   npx tsx --env-file=.env.local scripts/seed-demo.ts
 *
 * Butuh SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local.
 * Aman dijalankan ulang: akun yang sudah ada dipakai lagi, absensi demo dibuat ulang.
 * JANGAN jalankan di database produksi klien.
 */
import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { PEGAWAI } from './pegawai'

const URL_SB = process.env.SUPABASE_URL
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!URL_SB || !SERVICE) {
  console.error('Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di .env.local')
  process.exit(1)
}

const sb = createClient(URL_SB, SERVICE, { auth: { persistSession: false } })
const DOMAIN = 'absensi.internal'
const HARI = 30
const PASSWORD_SATPAM = process.env.DEMO_PASSWORD_SATPAM ?? 'satpam123'
const PASSWORD_ADMIN = process.env.DEMO_PASSWORD_ADMIN ?? 'admin12345'
const folderFoto = join(dirname(fileURLToPath(import.meta.url)), 'foto-demo')

// Nama fiktif
const SATPAM = [
  { username: 'ahmad', nama: 'Ahmad Fauzi', shift: 'Pagi' },
  { username: 'budi', nama: 'Budi Santoso', shift: 'Pagi' },
  { username: 'cecep', nama: 'Cecep Hidayat', shift: 'Pagi' },
  { username: 'dedi', nama: 'Dedi Kurniawan', shift: 'Pagi' },
  { username: 'eko', nama: 'Eko Prasetyo', shift: 'Malam' },
  { username: 'fajar', nama: 'Fajar Nugroho', shift: 'Malam' },
  { username: 'galih', nama: 'Galih Permana', shift: 'Malam' },
  { username: 'hendra', nama: 'Hendra Saputra', shift: 'Malam' },
]

// Angka acak yang bisa diulang (hasil sama tiap kali dijalankan)
let benih = 20261205
const acak = () => ((benih = (benih * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
const antara = (a: number, b: number) => a + acak() * (b - a)

async function pastikanUser(username: string, password: string, meta: Record<string, unknown>, app: Record<string, unknown>) {
  const ada = await sb.from('profiles').select('id').eq('username', username).maybeSingle()
  if (ada.data?.id) return ada.data.id as string
  const { data, error } = await sb.auth.admin.createUser({
    email: `${username}@${DOMAIN}`,
    password,
    email_confirm: true,
    user_metadata: { username, ...meta },
    app_metadata: app,
  })
  if (error) throw new Error(`Gagal membuat ${username}: ${error.message}`)
  return data.user.id
}

function tanggalWib(d: Date) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d)
}

async function main() {
  const { data: shifts, error: eS } = await sb.from('shifts').select('*')
  if (eS || !shifts?.length) throw new Error('Tabel shifts kosong. Jalankan supabase/seed.sql dulu.')
  const { data: lokasi } = await sb.from('lokasi').select('*').eq('aktif', true).order('id').limit(1).single()
  if (!lokasi) throw new Error('Tabel lokasi kosong. Jalankan supabase/seed.sql dulu.')

  // Admin
  // app_metadata belum terbaca trigger pembuat profil saat akun dibuat, jadi peran diisi langsung ke profiles
  const idAdmin = await pastikanUser('admin', PASSWORD_ADMIN, { nama: 'Admin BPMP' }, { role: 'admin' })
  const eAdmin = await sb.from('profiles').update({ role: 'admin', nama: 'Admin BPMP', shift_id: null }).eq('id', idAdmin)
  if (eAdmin.error) throw new Error(`Set peran admin: ${eAdmin.error.message}`)
  console.log('✓ admin')

  // Satpam + foto contoh
  const akun: { id: string; shift: (typeof shifts)[number]; foto: string }[] = []
  for (const [i, s] of SATPAM.entries()) {
    const shift = shifts.find((x) => x.nama === s.shift) ?? shifts[0]
    const id = await pastikanUser(
      s.username,
      PASSWORD_SATPAM,
      { nama: s.nama, nip: `DEMO-${String(i + 1).padStart(3, '0')}` },
      { role: 'satpam', shift_id: String(shift.id) },
    )
    await sb.from('profiles').update({ shift_id: shift.id, lokasi_id: lokasi.id, nama: s.nama }).eq('id', id)

    const foto = `${id}/demo-${i + 1}.jpg`
    const isi = readFileSync(join(folderFoto, `satpam-${i + 1}.jpg`))
    const up = await sb.storage.from('absensi-foto').upload(foto, isi, { contentType: 'image/jpeg', upsert: true })
    if (up.error) throw new Error(`Upload foto ${s.username}: ${up.error.message}`)
    akun.push({ id, shift, foto })
    console.log(`✓ ${s.username} (${shift.nama})`)
  }

  // Akun khusus untuk dicoba klien saat demo: TANPA riwayat, supaya tombol Absen Datang selalu tersedia
  const shiftPagi = shifts.find((x) => x.nama === 'Pagi') ?? shifts[0]
  const idDemo = await pastikanUser(
    'demo',
    PASSWORD_SATPAM,
    { nama: 'Satpam Demo', nip: 'DEMO-000' },
    { role: 'satpam', shift_id: String(shiftPagi.id) },
  )
  const eDemo = await sb.from('profiles').update({ shift_id: shiftPagi.id, lokasi_id: lokasi.id }).eq('id', idDemo)
  if (eDemo.error) throw new Error(`Set shift demo: ${eDemo.error.message}`)
  await sb.from('absensi').delete().eq('user_id', idDemo)
  console.log('✓ demo (tanpa riwayat)')

  // Pegawai asli: akun saja, TANPA riwayat palsu. Absen asli mereka tidak dihapus saat skrip dijalankan ulang.
  for (const p of PEGAWAI) {
    const shift = shifts.find((x) => x.nama === p.shift) ?? shifts[0]
    const id = await pastikanUser(p.noReg, PASSWORD_SATPAM, { nama: p.nama, nip: p.noReg }, { role: 'satpam', shift_id: String(shift.id) })
    const e = await sb
      .from('profiles')
      .update({ nama: p.nama, nip: p.noReg, role: 'satpam', shift_id: shift.id, lokasi_id: lokasi.id })
      .eq('id', id)
    if (e.error) throw new Error(`Profil ${p.nama}: ${e.error.message}`)
  }
  console.log(`✓ ${PEGAWAI.length} pegawai asli (tanpa riwayat)`)

  // Hapus absensi demo lama
  await sb.from('absensi').delete().in('user_id', akun.map((a) => a.id))

  // Buat absensi 30 hari terakhir, pola kerja 2 hari masuk 2 hari libur
  const sekarang = new Date()
  const baris: Record<string, unknown>[] = []
  for (let h = HARI - 1; h >= 0; h--) {
    const tgl = tanggalWib(new Date(sekarang.getTime() - h * 864e5))
    akun.forEach((a, i) => {
      if ((h + i) % 4 >= 2) return // libur

      const mulai = new Date(`${tgl}T${a.shift.jam_mulai.slice(0, 5)}:00+07:00`)
      const selesai = new Date(`${tgl}T${a.shift.jam_selesai.slice(0, 5)}:00+07:00`)
      if (a.shift.lintas_hari) selesai.setDate(selesai.getDate() + 1)

      const r = acak()
      // 3%: tidak hadir (dicatat admin)
      if (r < 0.03) {
        if (mulai > sekarang) return
        baris.push({ user_id: a.id, shift_id: a.shift.id, lokasi_id: lokasi.id, tanggal_dinas: tgl, catatan: 'Izin sakit (diinput admin)' })
        return
      }
      const telat = r < 0.18
      const datang = new Date(mulai.getTime() + (telat ? antara(16, 45) : antara(-40, 10)) * 60000)
      if (datang > sekarang) return

      const r2 = acak()
      let pulang: Date | null =
        r2 < 0.06 ? new Date(selesai.getTime() - antara(20, 75) * 60000) : new Date(selesai.getTime() + antara(0, 25) * 60000)
      if (r2 > 0.96) pulang = null // lupa absen pulang
      if (pulang && pulang > sekarang) pulang = null // masih bertugas

      const titik = () => ({
        lat: lokasi.latitude + antara(-0.0005, 0.0005),
        lng: lokasi.longitude + antara(-0.0005, 0.0005),
        akurasi: Math.round(antara(5, 25)),
      })
      const pd = titik()
      const pp = titik()
      const jarak = (p: { lat: number; lng: number }) => {
        const rad = (d: number) => (d * Math.PI) / 180
        const x = Math.sin(rad(p.lat - lokasi.latitude) / 2) ** 2 +
          Math.cos(rad(lokasi.latitude)) * Math.cos(rad(p.lat)) * Math.sin(rad(p.lng - lokasi.longitude) / 2) ** 2
        return Math.round(2 * 6371000 * Math.asin(Math.sqrt(x)))
      }

      baris.push({
        user_id: a.id,
        shift_id: a.shift.id,
        lokasi_id: lokasi.id,
        tanggal_dinas: tgl,
        jam_datang: datang.toISOString(),
        foto_datang: a.foto,
        lat_datang: pd.lat, lng_datang: pd.lng, akurasi_datang: pd.akurasi, jarak_datang: jarak(pd),
        jam_pulang: pulang?.toISOString() ?? null,
        foto_pulang: pulang ? a.foto : null,
        lat_pulang: pulang ? pp.lat : null, lng_pulang: pulang ? pp.lng : null,
        akurasi_pulang: pulang ? pp.akurasi : null, jarak_pulang: pulang ? jarak(pp) : null,
        catatan: telat && acak() < 0.4 ? 'Macet di jalan' : null,
      })
    })
  }

  const idBaru: string[] = []
  for (let i = 0; i < baris.length; i += 200) {
    const { data, error } = await sb.from('absensi').insert(baris.slice(i, i + 200)).select('id')
    if (error) throw new Error(`Insert absensi: ${error.message}`)
    idBaru.push(...(data ?? []).map((d) => d.id as string))
  }
  // Data demo tidak perlu tercatat sebagai koreksi di audit_log
  for (let i = 0; i < idBaru.length; i += 200) {
    await sb.from('audit_log').delete().in('record_id', idBaru.slice(i, i + 200))
  }

  console.log(`✓ ${idBaru.length} baris absensi (${HARI} hari)`)
  console.log('\nLogin demo:')
  console.log(`  admin  / ${PASSWORD_ADMIN}`)
  console.log(`  demo   / ${PASSWORD_SATPAM}  (untuk dicoba klien; shift Pagi, tanpa riwayat)`)
  console.log(`  ahmad  / ${PASSWORD_SATPAM}  (satpam fiktif berisi riwayat: budi, cecep, dedi, eko, fajar, galih, hendra)`)
  console.log(`  ${PEGAWAI[0].noReg} / ${PASSWORD_SATPAM}  (pegawai asli, username = No. REG/KTA: ${PEGAWAI.length} akun)`)
}

main().catch((e) => {
  console.error('✗', e.message)
  process.exit(1)
})
