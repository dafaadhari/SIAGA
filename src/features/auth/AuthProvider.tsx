import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, usernameKeEmail } from '../../lib/supabase'
import { pisahKodeInstansi } from '../../lib/instansi'
import type { Profile } from '../../types/database'

interface AuthState {
  session: Session | null
  profil: Profile | null
  memuat: boolean
  masuk: (username: string, password: string) => Promise<void>
  keluar: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profil, setProfil] = useState<Profile | null>(null)
  const [memuat, setMemuat] = useState(true)

  useEffect(() => {
    let aktif = true

    async function muat(s: Session | null) {
      if (!aktif) return
      setSession(s)
      if (!s) {
        setProfil(null)
        setMemuat(false)
        return
      }
      const { data } = await supabase.from('profiles').select('*').eq('id', s.user.id).single()
      if (!aktif) return
      setProfil((data as Profile) ?? null)
      setMemuat(false)
    }

    supabase.auth.getSession().then(({ data }) => muat(data.session))
    // Jangan await panggilan supabase langsung di dalam callback ini (bisa deadlock); tunda dengan setTimeout
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setTimeout(() => muat(s), 0)
    })
    return () => {
      aktif = false
      sub.subscription.unsubscribe()
    }
  }, [])

  async function masuk(username: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email: usernameKeEmail(pisahKodeInstansi(username)), password })
    if (!error) return
    if (error.message === 'Invalid login credentials') {
      throw new Error('No. REG/KTA, username, atau password salah. Periksa lagi lalu coba ulang.')
    }
    // Akun dinonaktifkan admin (Edge Function admin-users memasang ban_duration)
    if (error.code === 'user_banned' || /banned/i.test(error.message)) {
      throw new Error('Akun ini sedang dinonaktifkan. Hubungi admin bila Anda masih bertugas.')
    }
    if (/fetch|network/i.test(error.message)) {
      throw new Error('Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.')
    }
    throw new Error(error.message)
  }

  async function keluar() {
    await supabase.auth.signOut()
  }

  return <AuthContext.Provider value={{ session, profil, memuat, masuk, keluar }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>')
  return ctx
}
