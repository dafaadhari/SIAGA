import { useCallback, useRef } from 'react'

/**
 * Di bawah lebar laptop, PanelDetail berada di bawah tabel. Setelah baris dipilih,
 * gulir ke panel supaya detailnya langsung terlihat. Di laptop tidak menggulir.
 */
export function useGulirKeDetail(setDipilih: (id: string) => void) {
  const ref = useRef<HTMLDivElement>(null)
  const pilih = useCallback(
    (id: string) => {
      setDipilih(id)
      if (!window.matchMedia('(max-width: 1023.98px)').matches) return
      const halus = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: halus ? 'smooth' : 'auto', block: 'start' }))
    },
    [setDipilih],
  )
  return { ref, pilih }
}
