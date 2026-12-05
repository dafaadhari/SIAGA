import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { Eye, EyeSlash, SignIn } from '@phosphor-icons/react'
import { Emblem } from '../../components/ui/Emblem'
import { useAuth } from './AuthProvider'

export default function LoginPage() {
  const { profil, masuk } = useAuth()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [proses, setProses] = useState(false)

  if (profil) return <Navigate to={profil.role === 'admin' ? '/admin' : '/satpam'} replace />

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
    <main className="mx-auto flex min-h-dvh w-full max-w-[440px] flex-col justify-center px-5 py-8">
      {/* Panel biru dinas: identitas aplikasi */}
      <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas px-6 pt-6 pb-7 text-white">
        <div className="absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-28 -left-16 -z-10 size-56 rounded-full bg-[#3b5a99]/40 blur-3xl" aria-hidden="true" />

        <span className="inline-grid rounded-2xl bg-white p-2">
          <Emblem className="size-9" />
        </span>
        <h1 className="mt-6 text-[32px] leading-none font-semibold tracking-[-0.03em]">SIAGA</h1>
        <p className="mt-2 text-[15px] text-white/65">Absensi Satpam BPMP</p>
        <p className="mt-6 max-w-[30ch] text-[14px] leading-relaxed text-white/80">
          Absen datang dan pulang dengan foto, jam server, dan lokasi GPS.
        </p>
      </section>

      {/* Formulir masuk */}
      <form onSubmit={kirim} className="mt-4 rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis" noValidate>
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">Masuk ke akun Anda</h2>

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-redup">No. REG/KTA atau username</span>
          <input
            className="mt-1.5 h-11 w-full rounded-xl border-0 bg-kertas px-4 text-[16px] text-tinta placeholder:text-redup/60"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="Contoh: 2026020230"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </label>

        <label className="mt-4 block">
          <span className="text-[13px] font-medium text-redup">Password</span>
          <span className="relative mt-1.5 block">
            <input
              type={lihatPassword ? 'text' : 'password'}
              className="h-11 w-full rounded-xl border-0 bg-kertas pr-12 pl-4 text-[16px] text-tinta"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setLihatPassword((v) => !v)}
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-redup"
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
          className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white disabled:opacity-50"
        >
          <SignIn size={19} weight="bold" />
          {proses ? 'Memeriksa…' : 'Masuk'}
        </button>
      </form>

      <p className="mt-5 text-center text-[13px] text-redup">Lupa password? Hubungi admin untuk mengatur ulang.</p>
    </main>
  )
}
