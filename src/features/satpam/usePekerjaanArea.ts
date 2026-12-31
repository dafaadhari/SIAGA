import { useCallback, useEffect, useState } from 'react'
import { ambilArea, ambilPekerjaan } from '../../lib/area'
import { urlFotoBanyak } from '../../lib/absen'
import type { AreaKerja, PekerjaanArea } from '../../types/database'

export interface DataPekerjaan {
  /** null = belum termuat */
  areas: AreaKerja[] | null
  pekerjaan: PekerjaanArea[]
  /** Area yang sudah difoto sebelum tetapi belum difoto sesudah */
  berjalan: AreaKerja[]
  urlFoto: Record<string, string>
  error: string | null
  muat: () => Promise<void>
}

/** Area kerja & pekerjaan Cleaning Service pada satu absensi (aktif = false untuk satpam: tidak memuat apa pun) */
export function usePekerjaanArea(aktif: boolean, absensiId: string | null): DataPekerjaan {
  const [areas, setAreas] = useState<AreaKerja[] | null>(null)
  const [pekerjaan, setPekerjaan] = useState<PekerjaanArea[]>([])
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const muat = useCallback(async () => {
    if (!aktif) return
    try {
      const [semua, k] = await Promise.all([ambilArea(true), absensiId ? ambilPekerjaan(absensiId) : []])
      // area yang dinonaktifkan tetap tampil bila hari ini sudah dikerjakan
      setAreas(semua.filter((a) => a.aktif || k.some((x) => x.area_id === a.id)))
      setPekerjaan(k)
      setError(null)
      const url = await urlFotoBanyak(k.flatMap((x) => [x.foto_sebelum, x.foto_sesudah]).filter((p): p is string => !!p))
      setUrlFoto((lama) => ({ ...url, ...lama })) // URL lama dipertahankan supaya gambar tidak dimuat ulang
    } catch (e) {
      setError((e as Error).message)
    }
  }, [aktif, absensiId])

  useEffect(() => {
    setPekerjaan([])
    muat()
  }, [muat])

  const berjalan = (areas ?? []).filter((a) => pekerjaan.some((k) => k.area_id === a.id && !k.jam_selesai))
  return { areas, pekerjaan, berjalan, urlFoto, error, muat }
}
