import { useState } from 'react'
import { Camera, MagnifyingGlassPlus, PencilSimple } from '@phosphor-icons/react'
import { DiagramRadius } from '../../../components/ui/DiagramRadius'
import { LihatFoto, type FotoDilihat } from '../../../components/ui/LihatFoto'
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
  /** Foto kegiatan (sekali per hari dinas) */
  kegiatan?: { jam: string | null; foto: string | null; catatan: string | null }
  onKoreksi?: () => void
  /** Di dalam pop-up (Lembar): tanpa bingkai kartu, beri ruang untuk tombol tutup */
  dalamPopup?: boolean
}) {
  const [lihat, setLihat] = useState<number | null>(null)
  const fotoAda: FotoDilihat[] = (['datang', 'pulang'] as const)
    .filter((k) => props[k].foto)
    .map((k) => ({ label: k === 'datang' ? 'Datang' : 'Pulang', jam: props[k].jam, src: props[k].foto! }))
  const keg = props.kegiatan
  if (keg?.foto) fotoAda.push({ label: 'Kegiatan', jam: keg.jam, src: keg.foto })

  return (
    <aside
      className={
        props.dalamPopup
          ? 'flex flex-col px-5 pt-3 pb-5 sm:pt-5'
          : 'flex h-full flex-col rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis'
      }
    >
      <div className={props.dalamPopup ? 'pr-10' : undefined}>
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
                <button
                  type="button"
                  onClick={() => setLihat(fotoAda.findIndex((f) => f.src === m.foto))}
                  className="group block w-full cursor-zoom-in"
                  aria-label={`Perbesar foto absen ${k}`}
                  title="Klik untuk memperbesar"
                >
                  <img src={m.foto} alt={`Foto absen ${k}`} className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]" />
                  <span className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-[#0a1224]/55 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-100">
                    <MagnifyingGlassPlus size={16} weight="bold" />
                  </span>
                </button>
              ) : (
                <div className="grid aspect-[3/4] w-full place-items-center bg-kertas text-[12.5px] text-redup">Belum absen</div>
              )}
              <figcaption
                className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-baseline justify-between px-2.5 pt-6 pb-2 text-[12px] ${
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

      {keg && (
        <div className="mt-2.5">
          {keg.jam ? (
            <button
              type="button"
              disabled={!keg.foto}
              onClick={() => setLihat(fotoAda.findIndex((f) => f.label === 'Kegiatan'))}
              className="group flex w-full items-center gap-3 rounded-2xl bg-kertas p-2 pr-3 text-left enabled:cursor-zoom-in enabled:hover:bg-[#eceff4]"
              aria-label="Perbesar foto kegiatan"
            >
              {keg.foto ? (
                <img src={keg.foto} alt="" className="size-11 shrink-0 rounded-xl object-cover" />
              ) : (
                <span className="size-11 shrink-0 animate-pulse rounded-xl bg-[#e9ecf1]" />
              )}
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[12.5px] text-redup">Foto kegiatan</span>
                <span className="block truncate text-[13px] font-medium">{keg.catatan || 'Tanpa keterangan'}</span>
              </span>
              <span className="angka text-[14px] font-semibold text-dinas">{keg.jam}</span>
            </button>
          ) : (
            <p className="flex items-center gap-2 rounded-2xl bg-kertas px-3 py-2.5 text-[12.5px] text-redup">
              <Camera size={16} /> Belum ada foto kegiatan
            </p>
          )}
        </div>
      )}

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
        <p className="text-redup">Catatan petugas</p>
        <p className="mt-0.5">{props.catatan || 'Tidak ada catatan'}</p>
      </div>

      <button
        onClick={props.onKoreksi}
        className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-kertas py-2.5 text-[14px] font-semibold text-dinas hover:bg-[#eceff4]"
      >
        <PencilSimple size={16} /> Koreksi absensi
      </button>

      {lihat != null && fotoAda.length > 0 && (
        <LihatFoto judul={`${props.nama}, ${props.tanggal}`} foto={fotoAda} awal={lihat} onTutup={() => setLihat(null)} />
      )}
    </aside>
  )
}
