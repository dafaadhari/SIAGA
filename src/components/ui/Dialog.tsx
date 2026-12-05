import { useEffect, useId, useRef, type ReactNode } from 'react'
import { X } from '@phosphor-icons/react'

/**
 * Kerangka dialog modal (elemen <dialog> asli: fokus terkunci & Escape menutup).
 * Dipasang = terbuka; menutup memanggil onTutup supaya induk melepasnya.
 */
export function Dialog(props: { judul: string; keterangan?: string; onTutup: () => void; lebar?: number; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const idJudul = useId()

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      onClose={props.onTutup}
      aria-labelledby={idJudul}
      style={{ width: `min(${props.lebar ?? 480}px, calc(100vw - 2rem))` }}
      className="m-auto rounded-[20px] bg-white p-0 text-tinta shadow-[0_24px_60px_rgb(22_35_63/0.25)] backdrop:bg-dinas/40 backdrop:backdrop-blur-sm"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={idJudul} className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">
              {props.judul}
            </h2>
            {props.keterangan && <p className="mt-0.5 text-[13px] text-redup">{props.keterangan}</p>}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-redup hover:bg-kertas"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>
        {props.children}
      </div>
    </dialog>
  )
}

/** Gaya kolom isian & tombol yang dipakai di dalam dialog */
export const kelasKolom = 'mt-1.5 h-11 w-full rounded-xl border-0 bg-kertas px-4 text-[15px] text-tinta placeholder:text-redup/60'
export const kelasTombolUtama = 'h-11 rounded-xl bg-dinas px-5 text-[14px] font-semibold text-white disabled:opacity-50'
export const kelasTombolSekunder = 'h-11 rounded-xl bg-kertas px-5 text-[14px] font-semibold text-dinas disabled:opacity-50'
