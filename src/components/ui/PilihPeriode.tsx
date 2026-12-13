import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { geserPeriode, NAMA_JENIS, periodeDari, periodeIniDari, type JenisPeriode } from '../../lib/performa'

const JENIS: JenisPeriode[] = ['minggu', 'bulan', 'tahun']

/**
 * Pilihan periode di atas panel biru: Mingguan / Bulanan / Tahunan, lalu periode
 * yang bisa digeser mundur (tidak bisa melewati periode yang sedang berjalan).
 */
export function PilihPeriode(props: {
  jenis: JenisPeriode
  acuan: string
  onJenis: (j: JenisPeriode) => void
  onAcuan: (acuan: string) => void
}) {
  const p = periodeDari(props.jenis, props.acuan)
  const terakhir = p.dari >= periodeIniDari(props.jenis)
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div role="radiogroup" aria-label="Jenis periode" className="grid w-full grid-cols-3 rounded-2xl bg-white/[0.08] p-1 ring-1 ring-white/10 sm:w-auto">
        {JENIS.map((j) => (
          <button
            key={j}
            role="radio"
            aria-checked={props.jenis === j}
            onClick={() => props.onJenis(j)}
            className={`h-9 rounded-xl px-4 text-[14px] whitespace-nowrap ${
              props.jenis === j ? 'bg-white font-semibold text-dinas' : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            {NAMA_JENIS[j]}
          </button>
        ))}
      </div>
      <div className="flex h-11 w-full items-center justify-between rounded-2xl bg-white/[0.08] ring-1 ring-white/10 sm:w-auto sm:min-w-[260px]">
        <button
          onClick={() => props.onAcuan(geserPeriode(props.jenis, props.acuan, -1))}
          className="grid size-11 place-items-center rounded-2xl text-white/80 hover:bg-white/10 hover:text-white"
          aria-label="Periode sebelumnya"
        >
          <CaretLeft size={17} weight="bold" />
        </button>
        <span className="angka px-2 text-[15px] font-semibold" aria-live="polite">
          {p.label}
        </span>
        <button
          onClick={() => props.onAcuan(geserPeriode(props.jenis, props.acuan, 1))}
          disabled={terakhir}
          className="grid size-11 place-items-center rounded-2xl text-white/80 enabled:hover:bg-white/10 enabled:hover:text-white disabled:opacity-30"
          aria-label="Periode berikutnya"
        >
          <CaretRight size={17} weight="bold" />
        </button>
      </div>
    </div>
  )
}
