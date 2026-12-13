import { Check } from '@phosphor-icons/react'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { labelDatang, labelPulang } from '../../../lib/status'
import { formatJam, formatTanggalPanjang } from '../../../lib/waktu'
import type { Absensi, JenisFoto } from '../../../types/database'

/** Konfirmasi setelah absen tercatat. Jam diambil dari baris yang dikembalikan RPC (jam server). */
export function LayarBerhasil(props: {
  jenis: JenisFoto
  absensi: Absensi
  fotoUrl: string
  namaShift: string
  jamShift: string
  onKembali: () => void
}) {
  const a = props.absensi
  const j = props.jenis
  const jam = j === 'datang' ? a.jam_datang : j === 'pulang' ? a.jam_pulang : a.jam_kegiatan
  const label = j === 'datang' ? labelDatang(a) : j === 'pulang' ? labelPulang(a) : null
  const jarak = j === 'datang' ? a.jarak_datang : j === 'pulang' ? a.jarak_pulang : a.jarak_kegiatan
  const akurasi = j === 'datang' ? a.akurasi_datang : j === 'pulang' ? a.akurasi_pulang : a.akurasi_kegiatan
  const luarRadius = j === 'datang' ? a.luar_radius_datang : j === 'pulang' ? a.luar_radius_pulang : false
  const judul = j === 'kegiatan' ? 'Foto kegiatan tercatat' : `Absen ${j} tercatat`

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 pt-20 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-20 place-items-center rounded-full bg-aman-muda">
          <span className="grid size-14 place-items-center rounded-full bg-aman text-white">
            <Check size={30} weight="bold" />
          </span>
        </span>
        <h1 className="mt-6 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-dinas">
          {judul}
        </h1>
        {jam && <p className="mt-1 text-[15px] text-redup">{formatTanggalPanjang(jam)}</p>}
        <p className="angka mt-7 text-[72px] leading-none font-semibold tracking-[-0.045em] text-dinas">{formatJam(jam)}</p>
        <p className="mt-2 text-[13px] text-redup">Jam dari server, bukan dari HP</p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {label && <StatusBadge nada={label.nada}>{label.teks}</StatusBadge>}
          {luarRadius && <StatusBadge nada="bahaya">Di luar area kantor</StatusBadge>}
        </div>
      </div>

      <div className="mt-9 flex items-center gap-4 rounded-[20px] bg-white p-4 shadow-halus ring-1 ring-garis">
        <img src={props.fotoUrl} alt={j === 'kegiatan' ? 'Foto kegiatan' : `Foto absen ${j}`} className="size-16 rounded-2xl object-cover" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">
            Shift {props.namaShift}, {props.jamShift}
          </p>
          {jarak != null && (
            <p className="angka mt-0.5 text-[13px] text-redup">
              {Math.round(jarak)} m dari titik kantor
              {akurasi != null && `, akurasi GPS ±${Math.round(akurasi)} m`}
            </p>
          )}
        </div>
      </div>

      <button onClick={props.onKembali} className="mt-auto h-14 rounded-2xl bg-dinas text-[16px] font-semibold text-white hover:bg-dinas-2 active:scale-[0.98]">
        Kembali ke beranda
      </button>
    </div>
  )
}
