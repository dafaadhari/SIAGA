import { useEffect, useState } from 'react'
import { waktuServerSekarang } from './waktu'

/** Perkiraan jam server yang berjalan tiap detik (untuk tampilan saja, bukan untuk disimpan) */
export function useJamServer(): Date {
  const [sekarang, setSekarang] = useState(waktuServerSekarang)
  useEffect(() => {
    const id = setInterval(() => setSekarang(waktuServerSekarang()), 1000)
    return () => clearInterval(id)
  }, [])
  return sekarang
}
