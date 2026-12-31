import { useState } from 'react'
import { ArrowCounterClockwise, Broom, CaretLeft, PaperPlaneTilt, X } from '@phosphor-icons/react'
import { LihatFoto } from '../../../components/ui/LihatFoto'
import { kirimFotoArea } from '../../../lib/area'
import { formatJam, formatTanggalPanjang } from '../../../lib/waktu'
import type { AreaKerja, LangkahArea, PekerjaanArea, StatusSaya } from '../../../types/database'
import { judulLayar, LayarKamera, type HasilJepret } from './LayarKamera'

/**
 * Satu area kerja (Cleaning Service), layar penuh:
 *   sebelum : kamera → tinjau → "Mulai bersihkan"
 *   sesudah : kamera (foto sebelum tampil kecil) → bandingkan + catatan → "Kirim hasil"
 *   detail  : semua pembersihan area ini hari ini
 */
export function LayarArea(props: {
  area: AreaKerja
  tampilan: LangkahArea | 'detail'
  nama: string
  lokasi: NonNullable<StatusSaya['lokasi']>
  pekerjaan: PekerjaanArea[]
  urlFoto: Record<string, string>
  bisaBersihkanLagi: boolean
  onBersihkanLagi: () => void
  onKembali: () => void
  onTerkirim: () => Promise<void>
}) {
  const { area, tampilan, pekerjaan, urlFoto } = props
  const [foto, setFoto] = useState<HasilJepret | null>(null)
  const [catatan, setCatatan] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (tampilan === 'detail') return <DetailArea {...props} />

  const berjalan = pekerjaan.find((k) => !k.jam_selesai)
  const fotoSebelum = tampilan === 'sesudah' && berjalan ? (urlFoto[berjalan.foto_sebelum] ?? null) : null

  if (!foto) {
    return <LayarKamera jenis={tampilan} nama={props.nama} lokasi={props.lokasi} area={{ nama: area.nama, fotoSebelum }} onBatal={props.onKembali} onJepret={setFoto} />
  }

  async function kirim() {
    if (!foto || tampilan === 'detail') return
    setMengirim(true)
    setError(null)
    try {
      await kirimFotoArea({ langkah: tampilan, areaId: area.id, foto: foto.blob, posisi: foto.posisi, catatan })
      await props.onTerkirim()
    } catch (e) {
      setError((e as Error).message)
      setMengirim(false)
    }
  }

  const sesudah = tampilan === 'sesudah'
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-dinas">
      <header className="flex items-center justify-between px-4 py-3 text-white">
        <button onClick={props.onKembali} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] text-white/80 hover:bg-white/10 hover:text-white">
          <X size={18} weight="bold" /> Batal
        </button>
        <h1 className="text-[15px] font-semibold">{judulLayar(tampilan)}</h1>
        <span className="w-[70px]" aria-hidden="true" />
      </header>

      <div className="px-4">
        {sesudah && fotoSebelum ? (
          <Banding sebelum={{ src: fotoSebelum, jam: formatJam(berjalan!.jam_mulai) }} sesudah={{ src: foto.dataUrl, jam: null }} judul={area.nama} terang />
        ) : (
          <img src={foto.dataUrl} alt={`${area.nama} ${tampilan} dibersihkan`} className="h-auto w-full rounded-[22px]" />
        )}
      </div>

      <section className="mt-4 flex-1 rounded-t-[28px] bg-white px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <p className="text-[17px] font-semibold text-dinas">{area.nama}</p>
        <p className="angka text-[13px] text-redup">
          {Math.round(foto.jarak)} m dari titik kantor, akurasi GPS ±{Math.round(foto.posisi.akurasi)} m
        </p>
        {sesudah && (
          <label className="mt-4 block">
            <span className="text-[13px] font-medium text-redup">Catatan (boleh dikosongkan)</span>
            <input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: keran bocor, sabun habis"
              className="mt-1.5 w-full rounded-xl border-0 bg-kertas px-4 py-3 text-[15px] placeholder:text-redup/60"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
            {error}
          </p>
        )}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-3">
          <button
            onClick={() => {
              setError(null)
              setFoto(null)
            }}
            disabled={mengirim}
            className="flex h-14 items-center gap-2 rounded-2xl bg-kertas px-5 text-[15px] font-semibold text-dinas enabled:hover:bg-[#e9ecf1] enabled:active:scale-[0.98] disabled:opacity-60"
          >
            <ArrowCounterClockwise size={18} weight="bold" /> Ulangi
          </button>
          <button
            onClick={kirim}
            disabled={mengirim}
            className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white enabled:hover:bg-dinas-2 enabled:active:scale-[0.98] disabled:opacity-60"
          >
            <PaperPlaneTilt size={18} weight="fill" /> {mengirim ? 'Mengirim…' : error ? 'Coba lagi' : sesudah ? 'Kirim hasil' : 'Mulai bersihkan'}
          </button>
        </div>
      </section>
    </div>
  )
}

interface FotoBanding {
  src: string | null
  jam: string | null
}

/** Foto sebelum & sesudah berdampingan; ketuk untuk melihat utuh */
function Banding(props: { sebelum: FotoBanding; sesudah: FotoBanding; judul: string; terang?: boolean }) {
  const [lihat, setLihat] = useState<number | null>(null)
  const pasangan = [
    { label: 'Sebelum', ...props.sebelum },
    { label: 'Sesudah', ...props.sesudah },
  ]
  const ada = pasangan.filter((f): f is { label: string; src: string; jam: string | null } => !!f.src)
  return (
    <div className="grid grid-cols-2 gap-2">
      {pasangan.map((f) => (
        <figure key={f.label}>
          {f.src ? (
            <button type="button" onClick={() => setLihat(ada.findIndex((x) => x.label === f.label))} className="block w-full" aria-label={`Perbesar foto ${f.label.toLowerCase()}`}>
              <img src={f.src} alt={`${props.judul} ${f.label.toLowerCase()} dibersihkan`} className="aspect-[3/4] w-full rounded-2xl object-cover" />
            </button>
          ) : (
            <div className="grid aspect-[3/4] place-items-center rounded-2xl bg-white px-3 text-center text-[13px] text-redup ring-1 ring-garis">
              Belum ada foto {f.label.toLowerCase()}
            </div>
          )}
          <figcaption className={`mt-1.5 text-center text-[13px] font-medium ${props.terang ? 'text-white/80' : 'text-redup'}`}>{f.label}</figcaption>
        </figure>
      ))}
      {lihat != null && <LihatFoto judul={props.judul} foto={ada} awal={lihat} onTutup={() => setLihat(null)} />}
    </div>
  )
}

function DetailArea(props: Parameters<typeof LayarArea>[0]) {
  const { area, pekerjaan, urlFoto } = props
  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pt-4 pb-8">
      <button onClick={props.onKembali} className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] font-medium text-dinas">
        <CaretLeft size={18} /> Beranda
      </button>
      <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-dinas">{area.nama}</h1>
      {pekerjaan[0] && <p className="text-[14px] text-redup">{formatTanggalPanjang(pekerjaan[0].jam_mulai)}</p>}
      <div className="mt-5 space-y-6">
        {pekerjaan.map((k) => (
          <section key={k.id}>
            <p className="angka flex items-baseline justify-between text-[15px] font-semibold text-dinas">
              {formatJam(k.jam_mulai)}–{k.jam_selesai ? formatJam(k.jam_selesai) : 'belum selesai'}
            </p>
            <div className="mt-2">
              <Banding
                judul={area.nama}
                sebelum={{ src: urlFoto[k.foto_sebelum] ?? null, jam: formatJam(k.jam_mulai) }}
                sesudah={{ src: k.foto_sesudah ? (urlFoto[k.foto_sesudah] ?? null) : null, jam: k.jam_selesai ? formatJam(k.jam_selesai) : null }}
              />
            </div>
            {k.catatan && <p className="mt-2 text-[14px] text-redup">Catatan: {k.catatan}</p>}
          </section>
        ))}
      </div>
      {props.bisaBersihkanLagi && (
        <button
          onClick={props.onBersihkanLagi}
          className="mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white hover:bg-dinas-2 active:scale-[0.98]"
        >
          <Broom size={20} weight="fill" className="text-[#e6c27a]" /> Bersihkan lagi
        </button>
      )}
    </div>
  )
}
