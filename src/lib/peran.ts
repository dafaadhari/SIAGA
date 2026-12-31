import { useState } from 'react'
import type { Peran, Role } from '../types/database'

/** Halaman pertama setelah login */
export const rumahPeran = (role: Role) => (role === 'admin' ? '/admin' : role === 'cs' ? '/cs' : '/satpam')

export const NAMA_PERAN: Record<Peran, string> = { satpam: 'Satpam', cs: 'Cleaning Service' }

const KUNCI = 'siaga-unit'

/** Unit yang dilihat admin (Satpam / Cleaning Service); pilihannya ikut saat pindah menu */
export function useUnit(): [Peran, (p: Peran) => void] {
  const [unit, setUnit] = useState<Peran>(() => (sessionStorage.getItem(KUNCI) === 'cs' ? 'cs' : 'satpam'))
  return [
    unit,
    (p) => {
      sessionStorage.setItem(KUNCI, p)
      setUnit(p)
    },
  ]
}
