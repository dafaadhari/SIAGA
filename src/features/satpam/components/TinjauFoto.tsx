import { ArrowCounterClockwise, PaperPlaneTilt, X } from '@phosphor-icons/react'
import { DiagramRadius } from '../../../components/ui/DiagramRadius'
import type { JenisFoto } from '../../../types/database'
import { judulLayar } from './LayarKamera'

/**
 * Layar setelah satpam menjepret: foto bercap + posisi terhadap area kantor + catatan.
 * Untuk layar sebelum jepret, ganti <img> dengan <video> dan tombolnya dengan tombol jepret bulat.
 */
export function TinjauFoto(props: {
  jenis: JenisFoto
  fotoUrl: string
  jarak: number
  radius: number
  akurasi: number
  catatan: string
  onCatatan: (v: string) => void
  onUlangi: () => void
  onKirim: () => void
  onBatal: () => void
  mengirim?: boolean
  /** Pesan gagal kirim dari server, ditampilkan apa adanya */
  pesanError?: string | null
}) {
  const dalam = props.jarak <= props.radius
  const kegiatan = props.jenis === 'kegiatan'
  return (
    <div className="flex min-h-screen flex-col bg-dinas">
      <header className="flex items-center justify-between px-4 py-3 text-white">
        <button onClick={props.onBatal} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[15px] text-white/80 hover:bg-white/10 hover:text-white">
          <X size={18} weight="bold" /> Batal
        </button>
        <h1 className="text-[15px] font-semibold">{judulLayar(props.jenis)}</h1>
        <span className="w-[70px]" aria-hidden="true" />
      </header>

      <div className="px-4">
        <img src={props.fotoUrl} alt={`${kegiatan ? 'Foto kegiatan' : 'Foto absen'} dengan cap waktu dan lokasi`} className="h-auto w-full rounded-[22px]" />
      </div>

      <section className="mt-4 flex-1 rounded-t-[28px] bg-white px-5 pt-5 pb-6">
        <div className="flex items-center gap-4">
          <DiagramRadius jarak={props.jarak} radius={props.radius} ukuran={60} />
          <div>
            <p className={`text-[15px] font-semibold ${kegiatan ? 'text-dinas' : dalam ? 'text-aman' : 'text-bahaya'}`}>
              {kegiatan ? 'Lokasi kegiatan' : dalam ? 'Di dalam area kantor' : 'Di luar area kantor'}
            </p>
            <p className="angka text-[13px] text-redup">
              {Math.round(props.jarak)} m dari titik kantor, akurasi GPS ±{Math.round(props.akurasi)} m
            </p>
          </div>
        </div>

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-redup">{kegiatan ? 'Keterangan kegiatan (boleh dikosongkan)' : 'Catatan (boleh dikosongkan)'}</span>
          <input
            value={props.catatan}
            onChange={(e) => props.onCatatan(e.target.value)}
            placeholder={kegiatan ? 'Contoh: patroli area parkir' : 'Contoh: menggantikan rekan yang sakit'}
            className="mt-1.5 w-full rounded-xl border-0 bg-kertas px-4 py-3 text-[15px] placeholder:text-redup/60"
          />
        </label>

        {props.pesanError && (
          <p role="alert" className="mt-5 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
            {props.pesanError}
          </p>
        )}

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-3">
          <button
            onClick={props.onUlangi}
            className="flex h-14 items-center gap-2 rounded-2xl bg-kertas px-5 text-[15px] font-semibold text-dinas hover:bg-[#e9ecf1] active:scale-[0.98]"
          >
            <ArrowCounterClockwise size={18} weight="bold" /> Ulangi
          </button>
          <button
            onClick={props.onKirim}
            disabled={props.mengirim}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white enabled:hover:bg-dinas-2 enabled:active:scale-[0.98] disabled:opacity-60"
          >
            <PaperPlaneTilt size={18} weight="fill" /> {props.mengirim ? 'Mengirim…' : props.pesanError ? 'Coba lagi' : kegiatan ? 'Kirim foto' : 'Kirim absen'}
          </button>
        </div>
      </section>
    </div>
  )
}
