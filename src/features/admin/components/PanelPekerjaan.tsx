import { useState } from 'react'
import { MagnifyingGlassPlus } from '@phosphor-icons/react'
import { LihatFoto, type FotoDilihat } from '../../../components/ui/LihatFoto'
import { StatusBadge, type NadaStatus } from '../../../components/ui/StatusBadge'
import { Tulang } from '../../../components/ui/Kerangka'
import { formatDurasi, formatJam, formatTanggalPendek } from '../../../lib/waktu'
import type { LaporanPekerjaan } from '../../../types/database'

/** Status satu pekerjaan area untuk admin. Belum difoto sesudah saat petugas sudah pulang = tidak selesai. */
export function statusPekerjaan(k: LaporanPekerjaan, masihBertugas: boolean): { teks: string; nada: NadaStatus } {
  if (k.jam_selesai) return { teks: 'Selesai', nada: 'aman' }
  return masihBertugas ? { teks: 'Dikerjakan', nada: 'awas' } : { teks: 'Tidak selesai', nada: 'bahaya' }
}

/** Detail satu pekerjaan area Cleaning Service: foto sebelum & sesudah, lama, jarak, catatan */
export function PanelPekerjaan(props: {
  pekerjaan: LaporanPekerjaan
  status: { teks: string; nada: NadaStatus }
  urlFoto: Record<string, string>
  dalamPopup?: boolean
}) {
  const { pekerjaan: k, urlFoto } = props
  const [lihat, setLihat] = useState<number | null>(null)
  const foto = [
    { label: 'Sebelum', path: k.foto_sebelum as string | null, jam: k.jam_mulai as string | null },
    { label: 'Sesudah', path: k.foto_sesudah, jam: k.jam_selesai },
  ].map((f) => ({ ...f, jam: f.jam ? formatJam(f.jam) : null, src: f.path ? (urlFoto[f.path] ?? null) : null }))
  const ada = foto.filter((f) => f.src) as FotoDilihat[]
  const jarak = k.jarak_sesudah ?? k.jarak_sebelum

  return (
    <aside className={props.dalamPopup ? 'flex flex-col px-5 pt-3 pb-5 sm:pt-5' : 'flex h-full flex-col rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis'}>
      <div className={`flex items-start justify-between gap-2 ${props.dalamPopup ? 'pr-10' : ''}`}>
        <div>
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">{k.nama_area}</h2>
          <p className="mt-0.5 text-[13px] text-redup">
            {k.nama}, {formatTanggalPendek(k.tanggal_dinas)}
          </p>
        </div>
        <StatusBadge nada={props.status.nada}>{props.status.teks}</StatusBadge>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        {foto.map((f) => (
          <figure key={f.label} className="relative overflow-hidden rounded-2xl">
            {f.src ? (
              <button
                type="button"
                onClick={() => setLihat(ada.findIndex((x) => x.label === f.label))}
                className="group block w-full cursor-zoom-in"
                aria-label={`Perbesar foto ${f.label.toLowerCase()}`}
                title="Klik untuk memperbesar"
              >
                <img src={f.src} alt={`${k.nama_area} ${f.label.toLowerCase()} dibersihkan`} className="aspect-[3/4] w-full object-cover" />
                <span className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-[#0a1224]/55 text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-lg:opacity-100">
                  <MagnifyingGlassPlus size={16} weight="bold" />
                </span>
              </button>
            ) : f.path ? (
              <Tulang className="aspect-[3/4] w-full rounded-2xl" />
            ) : (
              <div className="grid aspect-[3/4] place-items-center bg-kertas px-3 text-center text-[13px] text-redup">Belum ada foto {f.label.toLowerCase()}</div>
            )}
            {f.path && (
              <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-baseline justify-between bg-gradient-to-t from-[#0a1224]/80 to-transparent px-2.5 pt-6 pb-2 text-[12px] text-white">
                <span>{f.label}</span>
                <span className="angka text-[14px] font-semibold">{f.jam}</span>
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      <dl className="angka mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-2xl bg-kertas p-3.5 text-[13px]">
        <dt className="text-redup">Lama pengerjaan</dt>
        <dd className="text-right font-medium">{k.lama_menit != null ? formatDurasi(k.lama_menit * 60_000) : '-'}</dd>
        <dt className="text-redup">Jarak dari titik kantor</dt>
        <dd className="text-right font-medium">{jarak != null ? `${Math.round(jarak)} m` : '-'}</dd>
      </dl>
      <div className="mt-3 text-[13px]">
        <p className="text-redup">Catatan petugas</p>
        <p className="mt-0.5">{k.catatan || 'Tidak ada catatan'}</p>
      </div>

      {lihat != null && ada.length > 0 && <LihatFoto judul={`${k.nama_area}, ${formatTanggalPendek(k.tanggal_dinas)}`} foto={ada} awal={lihat} onTutup={() => setLihat(null)} />}
    </aside>
  )
}
