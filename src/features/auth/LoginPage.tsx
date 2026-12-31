import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Camera, Clock, Eye, EyeSlash, MapPin, SignIn } from '@phosphor-icons/react'
import { LogoRcp } from '../../components/ui/LogoRcp'
import { KODE_INSTANSI, NAMA_INSTANSI, usernameLogin } from '../../lib/instansi'
import { rumahPeran } from '../../lib/peran'
import { useAuth } from './AuthProvider'

const KEUNGGULAN = [
  { ikon: Camera, teks: 'Foto langsung dari kamera HP' },
  { ikon: Clock, teks: 'Jam tercatat dari server, bukan dari HP' },
  { ikon: MapPin, teks: 'Lokasi GPS dicek terhadap area kantor' },
]

/**
 * Satu kartu: panel biru identitas + formulir masuk.
 * HP: biru di atas, form di bawah. Laptop/tablet lebar: biru di kiri, form di kanan.
 */
export default function LoginPage() {
  const { profil, masuk } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [proses, setProses] = useState(false)

  if (profil) return <Navigate to={rumahPeran(profil.role)} replace />

  async function kirim(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setProses(true)
    try {
      await masuk(username, password)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setProses(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="grid w-full max-w-[420px] overflow-hidden rounded-[28px] bg-white shadow-[0_24px_60px_rgb(22_35_63/0.10)] ring-1 ring-garis md:max-w-[920px] md:grid-cols-[1fr_1fr]">
        {/* Panel biru dinas: identitas aplikasi */}
        <section className="relative isolate overflow-hidden bg-dinas px-6 pt-6 pb-7 text-white sm:px-8 md:flex md:flex-col md:px-10 md:py-10">
          <div className="absolute -top-28 -left-24 -z-10 size-72 rounded-full bg-kuningan/20 blur-3xl" aria-hidden="true" />
          <div className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" aria-hidden="true" />

          <div className="flex items-center gap-3.5 md:block">
            <span className="inline-grid shrink-0 rounded-2xl bg-white p-2 md:p-2.5">
              <LogoRcp className="size-8 md:size-10" />
            </span>
            <div className="md:mt-8">
              <h1 className="text-[28px] leading-none font-semibold tracking-[-0.03em] md:text-[44px]">SIAGA</h1>
              <p className="mt-1.5 text-[14px] text-white/65 md:mt-3 md:text-[17px]">Absensi Satpam BPMP</p>
            </div>
          </div>

          <ul className="mt-auto hidden space-y-3.5 pt-10 md:block">
            {KEUNGGULAN.map(({ ikon: Ikon, teks }) => (
              <li key={teks} className="flex items-center gap-3 text-[14px] text-white/80">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/[0.08] ring-1 ring-white/10">
                  <Ikon size={18} className="text-[#e6c27a]" />
                </span>
                {teks}
              </li>
            ))}
          </ul>
        </section>

        {/* Formulir masuk */}
        <form onSubmit={kirim} className="px-6 pt-6 pb-7 sm:px-8 md:flex md:flex-col md:justify-center md:px-10 md:py-12" noValidate>
          <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-dinas">Masuk</h2>
          <p className="mt-1 text-[14px] text-redup">Pakai kode instansi, No. REG/KTA, dan password dari admin.</p>

          <label className="mt-6 block">
            <span className="text-[13px] font-medium text-redup">Username</span>
            <input
              className="angka mt-1.5 h-12 w-full rounded-xl border-0 bg-kertas px-4 text-[16px] text-tinta placeholder:text-redup/60"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={`Contoh: ${usernameLogin('2026020230')}`}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <span className="mt-1.5 block text-[12.5px] text-redup">
              Kode instansi, garis bawah, lalu No. REG/KTA. Kode {NAMA_INSTANSI}: <span className="angka font-semibold text-tinta">{KODE_INSTANSI}</span>
            </span>
          </label>

          <label className="mt-4 block">
            <span className="text-[13px] font-medium text-redup">Password</span>
            <span className="relative mt-1.5 block">
              <input
                type={lihatPassword ? 'text' : 'password'}
                className="h-12 w-full rounded-xl border-0 bg-kertas pr-12 pl-4 text-[16px] text-tinta"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setLihatPassword((v) => !v)}
                className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl text-redup hover:text-tinta"
                aria-label={lihatPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={lihatPassword}
              >
                {lihatPassword ? <EyeSlash size={19} /> : <Eye size={19} />}
              </button>
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-4 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={proses || !username.trim() || !password}
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white enabled:hover:bg-dinas-2 enabled:active:scale-[0.99] disabled:opacity-50"
          >
            <SignIn size={19} weight="bold" />
            {proses ? 'Memeriksa…' : 'Masuk'}
          </button>

          <p className="mt-5 text-center text-[13px] text-redup">Lupa password? Hubungi admin untuk mengatur ulang.</p>
        </form>
      </div>
    </main>
  )
}
