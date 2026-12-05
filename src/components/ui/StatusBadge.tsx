import type { ReactNode } from 'react'

export type NadaStatus = 'aman' | 'awas' | 'bahaya' | 'netral'

const gaya: Record<NadaStatus, string> = {
  aman: 'bg-aman-muda text-aman',
  awas: 'bg-awas-muda text-awas',
  bahaya: 'bg-bahaya-muda text-bahaya',
  netral: 'bg-netral-muda text-redup',
}

const titik: Record<NadaStatus, string> = {
  aman: 'bg-aman',
  awas: 'bg-awas',
  bahaya: 'bg-bahaya',
  netral: 'bg-redup',
}

export function StatusBadge({ nada, children }: { nada: NadaStatus; children: ReactNode }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-semibold whitespace-nowrap ${gaya[nada]}`}
    >
      <span className={`size-1.5 rounded-full ${titik[nada]}`} aria-hidden="true" />
      {children}
    </span>
  )
}
