import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { Prohibit } from '@phosphor-icons/react'
import { useAuth } from '../features/auth/AuthProvider'
import { KerangkaAdmin, KerangkaSatpam } from './ui/Kerangka'
import { rumahPeran } from '../lib/peran'
import type { Role } from '../types/database'

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { session, profil, memuat, keluar } = useAuth()
  if (memuat) return role === 'admin' ? <KerangkaAdmin /> : <KerangkaSatpam />
  if (!session || !profil) return <Navigate to="/login" replace />
  if (!profil.aktif) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-5">
        <div className="w-full max-w-[380px] rounded-[28px] bg-white p-6 text-center shadow-halus ring-1 ring-garis">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-bahaya-muda text-bahaya">
            <Prohibit size={26} weight="fill" />
          </span>
          <h1 className="mt-4 text-[17px] font-semibold text-dinas">Akun sedang dinonaktifkan</h1>
          <p className="mt-1.5 text-[14px] text-redup">Hubungi admin bila Anda masih bertugas.</p>
          <button
            onClick={keluar}
            className="mt-6 h-11 w-full rounded-xl bg-kertas text-[14px] font-semibold text-dinas hover:bg-[#e9ecf1]"
          >
            Kembali ke halaman masuk
          </button>
        </div>
      </main>
    )
  }
  if (profil.role !== role) return <Navigate to={rumahPeran(profil.role)} replace />
  return <>{children}</>
}
