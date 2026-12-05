import { useSyncExternalStore } from 'react'

const KUERI = '(min-width: 1024px)'

function langganan(ubah: () => void) {
  const mq = window.matchMedia(KUERI)
  mq.addEventListener('change', ubah)
  return () => mq.removeEventListener('change', ubah)
}

/** true di layar laptop (≥ 1024px, breakpoint lg): tabel + panel detail berdampingan */
export function useLayarLebar(): boolean {
  return useSyncExternalStore(langganan, () => window.matchMedia(KUERI).matches)
}
