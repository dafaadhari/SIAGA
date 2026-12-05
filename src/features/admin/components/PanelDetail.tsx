import { PencilSimple } from '@phosphor-icons/react'
import { DiagramRadius } from '../../../components/ui/DiagramRadius'
import { StatusBadge, type NadaStatus } from '../../../components/ui/StatusBadge'

interface Momen {
  jam: string | null
  foto: string | null
  jarak: number | null
  akurasi: number | null
}

/**
 * Detail satu absensi di samping tabel. Dipakai di grid yang `items-stretch`,
 * jadi tingginya mengikuti tabel; tombol koreksi selalu menempel di bawah.
 */
export function PanelDetail(props: {
  nama: string
  shift: string
  tanggal: string
  status: string
  nada: NadaStatus
  datang: Momen
  pulang: Momen
  radius: number
  catatan?: string | null
  onKoreksi?: () => void
}) {
  return (
    <aside className="flex h-full flex-col rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis">
      <div>
        <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">{props.nama}</h2>
        <div className="mt-1.5 flex items-center justify-between gap-2">
          <p className="text-[13px] text-redup">
            Shift {props.shift}, {props.tanggal}
          </p>
          <StatusBadge nada={props.nada}>{props.status}</StatusBadge>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {(['datang', 'pulang'] as const).map((k) => {
          const m = props[k]
          return (
            <figure key={k} className="relative overflow-hidden rounded-2xl">
              {m.foto ? (
                <img src={m.foto} alt={`Foto absen ${k}`} className="aspect-[3/4] w-full object-cover" />
              ) : (
                <div className="grid aspect-[3/4] w-full place-items-center bg-kertas text-[12.5px] text-redup">Belum absen</div>
              )}
              <figcaption
                className={`absolute inset-x-0 bottom-0 flex items-baseline justify-between px-2.5 pt-6 pb-2 text-[12px] ${
                  m.foto ? 'bg-gradient-to-t from-[#0a1224]/80 to-transparent text-white' : 'text-redup'
                }`}
              >
                <span>{k === 'datang' ? 'Datang' : 'Pulang'}</span>
                <span className="angka text-[14px] font-semibold">{m.jam ?? '--.--'}</span>
              </figcaption>
            </figure>
          )
        })}
      </div>

      {props.datang.jarak != null && (
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-kertas p-3">
          <DiagramRadius jarak={props.datang.jarak} radius={props.radius} ukuran={48} />
          <dl className="angka grid flex-1 grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-[12.5px]">
            <dt className="text-redup">Jarak datang</dt>
            <dd className="text-right font-medium">{Math.round(props.datang.jarak)} m</dd>
            <dt className="text-redup">Akurasi GPS</dt>
            <dd className="text-right font-medium">±{Math.round(props.datang.akurasi ?? 0)} m</dd>
            <dt className="text-redup">Batas area</dt>
            <dd className="text-right font-medium">{props.radius} m</dd>
          </dl>
        </div>
      )}

      <div className="mt-3 mb-4 text-[13px]">
        <p className="text-redup">Catatan satpam</p>
        <p className="mt-0.5">{props.catatan || 'Tidak ada catatan'}</p>
      </div>

      <button
        onClick={props.onKoreksi}
        className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-kertas py-2.5 text-[14px] font-semibold text-dinas hover:bg-[#eceff4]"
      >
        <PencilSimple size={16} /> Koreksi absensi
      </button>
    </aside>
  )
}
