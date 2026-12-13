import { Camera, CheckCircle } from '@phosphor-icons/react'

/**
 * Foto kegiatan: sekali per hari dinas, selama bertugas (sesudah absen datang, sebelum pulang).
 * Belum dikirim + sedang bertugas: ajakan + tombol. Sudah dikirim: foto kecil, jam, keterangan.
 */
export function KartuKegiatan(props: {
  /** Boleh mengambil foto sekarang (sedang bertugas & belum kirim) */
  bisaAmbil: boolean
  jam: string | null
  foto: string | null
  catatan: string | null
  onAmbil: () => void
}) {
  if (props.jam) {
    return (
      <section className="flex items-center gap-3.5 rounded-2xl bg-white p-3.5 shadow-halus ring-1 ring-garis">
        {props.foto ? (
          <img src={props.foto} alt="Foto kegiatan" className="size-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="size-14 shrink-0 animate-pulse rounded-xl bg-[#e9ecf1]" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-aman">
            <CheckCircle size={15} weight="fill" /> Foto kegiatan terkirim
          </p>
          <p className="angka mt-0.5 text-[15px] font-semibold text-dinas">Pukul {props.jam}</p>
          {props.catatan && <p className="truncate text-[13px] text-redup">{props.catatan}</p>}
        </div>
      </section>
    )
  }

  if (!props.bisaAmbil) return null

  return (
    <section className="rounded-2xl bg-white p-4 shadow-halus ring-1 ring-garis">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-kertas text-dinas">
          <Camera size={20} />
        </span>
        <div>
          <p className="text-[15px] font-semibold text-dinas">Foto kegiatan</p>
          <p className="mt-0.5 text-[13px] leading-relaxed text-redup">Kirim satu foto kegiatan selama shift ini, mis. saat patroli.</p>
        </div>
      </div>
      <button
        onClick={props.onAmbil}
        className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-kertas text-[15px] font-semibold text-dinas hover:bg-[#e9ecf1] active:scale-[0.98]"
      >
        <Camera size={18} weight="fill" className="text-kuningan" /> Ambil foto kegiatan
      </button>
    </section>
  )
}
