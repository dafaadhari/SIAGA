import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import { MagnifyingGlass, PencilSimple, UserPlus } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { DialogTambahSatpam, DialogUbahSatpam } from './components/DialogSatpam'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Tulang } from '../../components/ui/Kerangka'
import {
  ambilDaftarSatpam,
  ambilDaftarShift,
  buatSatpam,
  resetPasswordSatpam,
  setAktifSatpam,
  ubahProfilSatpam,
  type RingkasSatpam,
} from '../../lib/satpam'
import { NAMA_INSTANSI, usernameLogin } from '../../lib/instansi'
import { formatJamShift } from '../../lib/waktu'
import type { Shift } from '../../types/database'

const inisial = (nama: string) =>
  nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/** F-15: daftar akun satpam, tambah akun, ubah data/shift, reset password, aktif/nonaktif */
export default function KelolaSatpamPage() {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()

  const [daftar, setDaftar] = useState<RingkasSatpam[] | null>(null)
  const [shifts, setShifts] = useState<Shift[]>([])
  const [error, setError] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [tambah, setTambah] = useState(false)
  const [diubahId, setDiubahId] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const muat = useCallback(async () => {
    try {
      const [d, s] = await Promise.all([ambilDaftarSatpam(), ambilDaftarShift()])
      setDaftar(d)
      setShifts(s)
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    muat()
  }, [muat])

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  const namaShift = (id: number | null) => shifts.find((s) => s.id === id)
  const kata = cari.trim().toLowerCase()
  const tampil = (daftar ?? []).filter(
    (s) => !kata || s.nama.toLowerCase().includes(kata) || (s.nip ?? '').includes(kata) || s.username.includes(kata),
  )
  // Aktif dulu, lalu nama
  tampil.sort((a, b) => Number(b.aktif) - Number(a.aktif) || a.nama.localeCompare(b.nama))

  const aktif = (daftar ?? []).filter((s) => s.aktif)
  const nilai = (n: number) => (daftar ? String(n) : <Tulang gelap className="mt-0.5 h-6 w-10" />)
  const angka = [
    { label: 'Satpam aktif', nilai: nilai(aktif.length), warna: 'text-white' },
    ...shifts.map((sh) => ({ label: `Shift ${sh.nama}`, nilai: nilai(aktif.filter((s) => s.shift_id === sh.id).length), warna: 'text-white' })),
    { label: 'Belum diatur shift', nilai: nilai(aktif.filter((s) => !s.shift_id).length), warna: 'text-[#f2c06b]' },
    { label: 'Nonaktif', nilai: nilai((daftar ?? []).length - aktif.length), warna: 'text-white/70' },
  ]

  const diubah = daftar?.find((s) => s.id === diubahId) ?? null

  return (
    <AdminLayout aktif="satpam" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {/* Panel biru: judul, aksi utama, ringkasan */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas text-white">
        <div className="absolute -top-28 -left-24 -z-10 size-80 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
        <div className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" aria-hidden="true" />
        <div className="flex flex-col gap-4 px-5 pt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-6 sm:px-8 sm:pt-7">
          <div>
            <h1 className="text-[26px] leading-tight sm:text-[30px] font-semibold tracking-[-0.03em]">Satpam</h1>
            <p className="mt-1 text-[14px] text-white/60">Akun login, shift, dan password satpam.</p>
          </div>
          <button
            onClick={() => setTambah(true)}
            className="flex h-11 items-center justify-center gap-2 self-stretch rounded-2xl bg-white px-5 hover:bg-kertas active:scale-[0.98] sm:self-auto text-[15px] font-semibold text-dinas"
          >
            <UserPlus size={18} weight="bold" /> Tambah satpam
          </button>
        </div>
        <div
          className="mt-7 grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 lg:grid-cols-(--kolom)"
          // HP: dua kolom (sel ganjil terakhir selebar panel); laptop: semua angka satu baris
          style={{ '--kolom': `repeat(${angka.length}, minmax(0, 1fr))` } as CSSProperties}
        >
          {angka.map((a) => (
            <div key={a.label} className="bg-dinas/95 px-5 py-4 max-lg:last:odd:col-span-2 sm:px-8 sm:py-5">
              <p className="text-[13px] text-white/60">{a.label}</p>
              <p className={`angka mt-1 text-[24px] leading-none sm:text-[28px] font-semibold tracking-[-0.03em] ${a.warna}`}>{a.nilai}</p>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div role="alert" className="mt-4 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {error}</p>
          <button onClick={muat} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas hover:bg-kertas">
            Coba lagi
          </button>
        </div>
      )}
      {info && (
        <p role="status" className="mt-4 rounded-[20px] bg-aman-muda px-5 py-4 text-[14px] font-medium text-aman">
          {info}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Daftar satpam</h2>
        <label className="relative block w-full sm:w-[320px]">
          <span className="sr-only">Cari satpam</span>
          <MagnifyingGlass size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-redup" aria-hidden="true" />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama atau No. REG/KTA"
            className="h-11 w-full rounded-xl border-0 bg-white pr-4 pl-10 text-[14px] shadow-halus ring-1 ring-garis placeholder:text-redup/70"
          />
        </label>
      </div>

      <div className="relative mt-3 overflow-x-auto rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
        <table className="w-full min-w-[760px] text-left text-[14px]">
          <thead className="text-[13px] text-redup">
            <tr>
              <th className="px-6 pt-4 pb-3 font-medium">Satpam</th>
              <th className="px-4 pt-4 pb-3 font-medium">No. REG/KTA</th>
              <th className="px-4 pt-4 pb-3 font-medium">Shift</th>
              <th className="px-4 pt-4 pb-3 font-medium">No. HP</th>
              <th className="px-4 pt-4 pb-3 font-medium">Status</th>
              <th className="px-6 pt-4 pb-3 font-medium">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t [&>tr]:border-garis">
            {!daftar &&
              !error &&
              Array.from({ length: 7 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <Tulang className="size-9 shrink-0 rounded-full" />
                      <div>
                        <Tulang className="h-4 w-36" />
                        <Tulang className="mt-1.5 h-3 w-20" />
                      </div>
                    </div>
                  </td>
                  {['w-24', 'w-32', 'w-24', 'w-14 rounded-full', 'w-16 ml-auto'].map((w, k) => (
                    <td key={k} className="px-4 py-3">
                      <Tulang className={`h-4 ${w}`} />
                    </td>
                  ))}
                </tr>
              ))}
            {daftar && tampil.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-6 text-redup">
                  {kata ? `Tidak ada satpam yang cocok dengan "${cari}".` : 'Belum ada akun satpam.'}
                </td>
              </tr>
            )}
            {tampil.map((s) => {
              const sh = namaShift(s.shift_id)
              return (
                <tr key={s.id} className={s.aktif ? '' : 'text-redup'}>
                  <td className="px-6 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-kertas text-[13px] font-semibold text-dinas">
                        {inisial(s.nama)}
                      </span>
                      <div className="min-w-0">
                        <p className={`truncate text-[15px] font-semibold ${s.aktif ? 'text-tinta' : ''}`}>{s.nama}</p>
                        <p className="angka truncate text-[12.5px] text-redup">{usernameLogin(s.username)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="angka px-4 py-3">{s.nip ?? '-'}</td>
                  <td className="px-4 py-3">
                    {sh ? (
                      <>
                        {sh.nama}{' '}
                        <span className="angka text-redup">
                          {formatJamShift(sh.jam_mulai)}–{formatJamShift(sh.jam_selesai)}
                        </span>
                      </>
                    ) : (
                      <StatusBadge nada="awas">Belum diatur</StatusBadge>
                    )}
                  </td>
                  <td className="angka px-4 py-3">{s.no_hp ?? '-'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge nada={s.aktif ? 'aman' : 'netral'}>{s.aktif ? 'Aktif' : 'Nonaktif'}</StatusBadge>
                  </td>
                  <td className="px-6 py-3 text-right">
                    <button
                      onClick={() => {
                        setInfo(null)
                        setDiubahId(s.id)
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-kertas px-3.5 text-[13px] font-semibold text-dinas hover:bg-[#eceff4]"
                      aria-label={`Ubah ${s.nama}`}
                    >
                      <PencilSimple size={15} /> Ubah
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {tambah && (
        <DialogTambahSatpam
          shifts={shifts}
          onTutup={() => setTambah(false)}
          onSimpan={async (p) => {
            await buatSatpam(p)
            setTambah(false)
            setInfo(`Akun ${p.nama} sudah dibuat. Login dengan username ${usernameLogin(p.username)} dan password ${p.password}.`)
            await muat()
          }}
        />
      )}

      {diubah && (
        <DialogUbahSatpam
          key={diubah.id}
          satpam={diubah}
          shifts={shifts}
          onTutup={() => setDiubahId(null)}
          onSimpanProfil={async (p) => {
            await ubahProfilSatpam(diubah.id, p)
            await muat()
          }}
          onResetPassword={(password) => resetPasswordSatpam(diubah.id, password)}
          onSetAktif={async (a) => {
            await setAktifSatpam(diubah.id, a)
            await muat()
          }}
        />
      )}
    </AdminLayout>
  )
}
