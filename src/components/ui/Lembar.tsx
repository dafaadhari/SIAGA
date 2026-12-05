import { useEffect, useRef, type ReactNode } from 'react'
import { X } from '@phosphor-icons/react'

/**
 * Pop-up untuk detail di layar sempit: di HP naik dari bawah (lembar), di tablet muncul di tengah.
 * Dipasang = terbuka; Escape, tombol X, atau klik latar memanggil onTutup.
 */
export function Lembar(props: { label: string; onTutup: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={props.label}
      // hanya penutupan dialog ini sendiri, bukan dialog lain yang bersarang di dalamnya
      onClose={(e) => e.target === e.currentTarget && props.onTutup()}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="lembar-siaga mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[28px] bg-white p-0 text-tinta shadow-[0_-12px_40px_rgb(22_35_63/0.18)] backdrop:bg-dinas/40 backdrop:backdrop-blur-sm sm:m-auto sm:w-[min(440px,calc(100vw-2rem))] sm:rounded-[28px] sm:shadow-[0_24px_60px_rgb(22_35_63/0.25)]"
    >
      {/* pegangan kecil di HP, tanda bahwa ini lembar yang bisa ditutup */}
      <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
        <span className="h-1 w-10 rounded-full bg-garis" />
      </div>
      <button
        type="button"
        onClick={() => ref.current?.close()}
        className="absolute top-3 right-3 z-10 grid size-9 place-items-center rounded-full bg-kertas text-redup hover:bg-[#e9ecf1] hover:text-tinta"
        aria-label="Tutup"
      >
        <X size={17} weight="bold" />
      </button>
      <div className="pb-[env(safe-area-inset-bottom)]">{props.children}</div>
    </dialog>
  )
}
