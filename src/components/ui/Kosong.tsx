import type { Icon } from '@phosphor-icons/react'

/** Keadaan kosong di dalam kartu putih: ikon, judul, keterangan singkat */
export function Kosong({ ikon: Ikon, judul, keterangan }: { ikon: Icon; judul: string; keterangan?: string }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] bg-white px-6 py-12 text-center shadow-halus ring-1 ring-garis">
      <span className="grid size-12 place-items-center rounded-2xl bg-kertas text-redup">
        <Ikon size={24} />
      </span>
      <p className="mt-4 text-[15px] font-semibold text-dinas">{judul}</p>
      {keterangan && <p className="mt-1 max-w-[42ch] text-[14px] text-redup">{keterangan}</p>}
    </div>
  )
}
