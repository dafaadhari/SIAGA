import { Broom, Check } from '@phosphor-icons/react'
import { Tulang } from '../../../components/ui/Kerangka'
import { jumlahAreaSelesai } from '../../../lib/area'
import { formatJam } from '../../../lib/waktu'
import type { TahapDinas } from '../../../lib/jadwal'
import type { AreaKerja, LangkahArea, PekerjaanArea } from '../../../types/database'
import type { DataPekerjaan } from '../usePekerjaanArea'

/** Daftar area kerja Cleaning Service hari ini: Mulai (foto sebelum), Foto sesudah, atau lihat hasil */
export function DaftarArea(props: {
  data: DataPekerjaan
  tahap: TahapDinas
  onFoto: (area: AreaKerja, langkah: LangkahArea) => void
  onLihat: (area: AreaKerja) => void
}) {
  const { areas, pekerjaan, urlFoto, error, muat } = props.data
  const selesai = jumlahAreaSelesai(pekerjaan)

  return (
    <section className="overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
      <div className="px-4 pt-4 pb-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">Area kerja</h2>
          {areas && (
            <p className="angka text-[13px] text-redup">
              {selesai} dari {areas.length} selesai
            </p>
          )}
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-garis">
          <div
            className="h-full rounded-full bg-kuningan transition-[width] motion-reduce:transition-none"
            style={{ width: `${areas?.length ? (selesai / areas.length) * 100 : 0}%` }}
          />
        </div>
        {props.tahap === 'belum_datang' && <p className="mt-3 text-[13px] text-redup">Absen datang dulu untuk mulai mencatat pekerjaan.</p>}
        {areas?.length === 0 && <p className="mt-3 text-[13px] text-redup">Belum ada area kerja. Hubungi admin.</p>}
        {error && (
          <div role="alert" className="mt-3 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] text-bahaya">
            Area kerja belum termuat: {error}
            <button onClick={muat} className="mt-2 block h-11 rounded-xl bg-white px-4 font-semibold text-dinas">
              Coba lagi
            </button>
          </div>
        )}
      </div>
      {!areas && !error && (
        <div aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex min-h-[68px] items-center gap-3 border-t border-garis px-4">
              <Tulang className="h-12 w-16 rounded-xl" />
              <Tulang className="h-4 w-32" />
            </div>
          ))}
        </div>
      )}
      <ul>
        {areas?.map((a) => (
          <BarisArea
            key={a.id}
            area={a}
            pekerjaan={pekerjaan.filter((k) => k.area_id === a.id)}
            urlFoto={urlFoto}
            bertugas={props.tahap === 'bertugas'}
            onFoto={(l) => props.onFoto(a, l)}
            onLihat={() => props.onLihat(a)}
          />
        ))}
      </ul>
    </section>
  )
}

function FotoKecil({ src, className }: { src?: string; className: string }) {
  return src ? <img src={src} alt="" className={`object-cover ${className}`} /> : <Tulang className={`rounded-none ${className}`} />
}

function BarisArea(props: {
  area: AreaKerja
  pekerjaan: PekerjaanArea[]
  urlFoto: Record<string, string>
  bertugas: boolean
  onFoto: (langkah: LangkahArea) => void
  onLihat: () => void
}) {
  const { area, pekerjaan, urlFoto } = props
  const k = pekerjaan.at(-1)

  if (k?.jam_selesai) {
    return (
      <li className="border-t border-garis">
        <button onClick={props.onLihat} className="flex min-h-[68px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-kertas">
          <span className="flex shrink-0 gap-0.5 overflow-hidden rounded-xl">
            <FotoKecil src={urlFoto[k.foto_sebelum]} className="h-12 w-[31px]" />
            <FotoKecil src={urlFoto[k.foto_sesudah!]} className="h-12 w-[31px]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-tinta">{area.nama}</span>
            <span className="angka block text-[13px] text-redup">
              {formatJam(k.jam_mulai)}–{formatJam(k.jam_selesai)}
              {pekerjaan.length > 1 && `, ${pekerjaan.length} kali hari ini`}
            </span>
          </span>
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-aman-muda text-aman" role="img" aria-label="Selesai">
            <Check size={15} weight="bold" />
          </span>
        </button>
      </li>
    )
  }

  return (
    <li className={`flex min-h-[68px] items-center gap-3 border-t border-garis px-4 py-2.5 ${k ? 'bg-awas-muda/60' : ''}`}>
      {k ? (
        <FotoKecil src={urlFoto[k.foto_sebelum]} className="h-12 w-16 shrink-0 !rounded-xl" />
      ) : (
        <span className="grid h-12 w-16 shrink-0 place-items-center rounded-xl bg-kertas text-redup" aria-hidden="true">
          <Broom size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-tinta">{area.nama}</span>
        <span className={`angka block text-[13px] ${k ? 'text-awas' : 'text-redup'}`}>
          {k ? `Mulai ${formatJam(k.jam_mulai)}${props.bertugas ? '' : ', belum selesai'}` : 'Belum dikerjakan'}
        </span>
      </span>
      {props.bertugas && (
        <button
          onClick={() => props.onFoto(k ? 'sesudah' : 'sebelum')}
          aria-label={k ? `Foto sesudah ${area.nama}` : `Mulai ${area.nama}`}
          className={`h-11 shrink-0 rounded-xl px-4 text-[14px] font-semibold ${k ? 'bg-dinas text-white hover:bg-dinas-2' : 'bg-kertas text-dinas hover:bg-[#e9ecf1]'}`}
        >
          {k ? 'Foto sesudah' : 'Mulai'}
        </button>
      )}
    </li>
  )
}
