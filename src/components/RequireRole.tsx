import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../features/auth/AuthProvider'
import type { Role } from '../types/database'

export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { session, profil, memuat } = useAuth()
  if (memuat) return <div className="p-6 text-[15px] text-redup">Memuat…</div>
  if (!session || !profil) return <Navigate to="/login" replace />
  if (!profil.aktif) return <div className="p-6">Akun tidak aktif. Hubungi admin.</div>
  if (profil.role !== role) return <Navigate to={profil.role === 'admin' ? '/admin' : '/satpam'} replace />
  return <>{children}</>
}
