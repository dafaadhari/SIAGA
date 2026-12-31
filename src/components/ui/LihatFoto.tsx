import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowSquareOut, CaretLeft, CaretRight, X } from '@phosphor-icons/react'

export interface FotoDilihat {
  /** 'Datang' / 'Pulang' / 'Kegiatan' / 'Sebelum' / 'Sesudah' */
  label: string
  jam: string | null
  src: string
}

const namaFoto = (label: string) => `${label === 'Datang' || label === 'Pulang' ? 'Absen' : 'Foto'} ${label.toLowerCase()}`

/**
 * Penampil foto layar penuh (elemen <dialog> asli). Dipasang = terbuka.
 * Foto tampil utuh (object-contain) supaya cap jam & lokasi terbaca.
 * Klik latar / Escape menutup; panah kiri-kanan berpindah foto.
 */
export function LihatFoto(props: { judul: string; foto: FotoDilihat[]; awal?: number; onTutup: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [i, setI] = useState(Math.min(props.awal ?? 0, props.foto.length - 1))
  const banyak = props.foto.length > 1
  const f = props.foto[i]

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])

  const tutup = () => ref.current?.close()
  const geser = (arah: number) => setI((x) => (x + arah + props.foto.length) % props.foto.length)

  function klik(e: MouseEvent<HTMLDialogElement>) {
    // klik pada latar gelap (bukan foto atau tombol) menutup
    if (e.target === e.currentTarget || (e.target as HTMLElement).dataset.latar !== undefined) tutup()
  }

  if (!f) return null

  return (
    <dialog
      ref={ref}
      // hanya penutupan dialog ini sendiri, bukan dialog lain yang bersarang di dalamnya
      onClose={(e) => e.target === e.currentTarget && props.onTutup()}
      onClick={klik}
      onKeyDown={(e) => {
        if (!banyak) return
        if (e.key === 'ArrowLeft') geser(-1)
        if (e.key === 'ArrowRight') geser(1)
      }}
      aria-label={`${namaFoto(f.label)}, ${props.judul}`}
      className="dialog-siaga m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 text-white backdrop:bg-[#0a1224]/90 backdrop:backdrop-blur-sm"
    >
      <div data-latar className="flex h-full flex-col">
        <header className="flex items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 sm:gap-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold">{props.judul}</p>
            <p className="angka text-[13px] text-white/60">
              {namaFoto(f.label)}
              {f.jam ? `, pukul ${f.jam}` : ''}
            </p>
          </div>
          <a
            href={f.src}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center gap-2 rounded-full bg-white/10 px-3 text-[13px] font-semibold hover:bg-white/20 sm:px-4"
            title="Buka ukuran asli di tab baru"
          >
            <ArrowSquareOut size={17} />
            <span className="hidden sm:inline">Buka ukuran asli</span>
          </a>
          <button type="button" onClick={tutup} className="grid size-10 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Tutup">
            <X size={20} />
          </button>
        </header>

        <div data-latar className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-4 sm:px-20">
          <img key={f.src} src={f.src} alt={`${namaFoto(f.label)} ${props.judul}`} className="max-h-full max-w-full rounded-2xl object-contain" />
          {banyak && (
            <>
              <button
                type="button"
                onClick={() => geser(-1)}
                className="absolute left-3 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:left-5"
                aria-label="Foto sebelumnya"
              >
                <CaretLeft size={20} weight="bold" />
              </button>
              <button
                type="button"
                onClick={() => geser(1)}
                className="absolute right-3 grid size-11 place-items-center rounded-full bg-white/10 hover:bg-white/20 sm:right-5"
                aria-label="Foto berikutnya"
              >
                <CaretRight size={20} weight="bold" />
              </button>
            </>
          )}
        </div>

        {banyak && (
          <div data-latar className="flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))]">
            <div className="flex gap-1 rounded-full bg-white/10 p-1" role="group" aria-label="Pilih foto">
              {props.foto.map((x, k) => (
                <button
                  key={x.label}
                  type="button"
                  onClick={() => setI(k)}
                  aria-pressed={k === i}
                  className={`angka h-9 rounded-full px-4 text-[13px] font-semibold ${k === i ? 'bg-white text-dinas' : 'text-white/75 hover:text-white'}`}
                >
                  {x.label}
                  {x.jam ? ` ${x.jam}` : ''}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </dialog>
  )
}
