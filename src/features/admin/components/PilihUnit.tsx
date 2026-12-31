import { NAMA_PERAN } from '../../../lib/peran'
import type { Peran } from '../../../types/database'

/** Pilihan unit yang dilihat admin, di atas panel biru setiap halaman */
export function PilihUnit({ unit, onUnit }: { unit: Peran; onUnit: (p: Peran) => void }) {
  return (
    <div className="mb-5 inline-flex rounded-2xl bg-[#e9ecf1] p-1" role="radiogroup" aria-label="Petugas yang ditampilkan">
      {(Object.keys(NAMA_PERAN) as Peran[]).map((p) => (
        <button
          key={p}
          role="radio"
          aria-checked={unit === p}
          onClick={() => onUnit(p)}
          className={`h-10 rounded-xl px-5 text-[14px] ${unit === p ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup hover:text-dinas'}`}
        >
          {NAMA_PERAN[p]}
        </button>
      ))}
    </div>
  )
}
