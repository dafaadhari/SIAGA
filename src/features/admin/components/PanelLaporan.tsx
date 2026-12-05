import type { ReactNode } from 'react'
import { CalendarBlank, CaretDown, DownloadSimple } from '@phosphor-icons/react'
import type { ModeFoto } from '../../../lib/laporan-excel'
import type { PresetPeriode } from '../../../lib/periode'

const PRESET: { id: PresetPeriode; label: string }[] = [
  { id: 'hari', label: 'Hari ini' },
  { id: 'minggu', label: 'Minggu ini' },
  { id: 'bulan', label: 'Bulan ini' },
  { id: 'kuartal', label: 'Kuartal ini' },
]

const LABEL_FOTO: Record<ModeFoto, string> = {
  gambar: 'Foto: gambar kecil',
  tautan: 'Foto: tautan',
  tanpa: 'Tanpa foto',
}

export interface AngkaPeriode {
  label: string
  nilai: ReactNode
  nada?: 'awas' | 'bahaya'
}

/**
 * Kepala halaman Laporan, satu bahasa dengan panel biru di "Hari ini":
 * judul + tombol unduh, satu baris filter, lalu ringkasan periode.
 * Pilihan foto ditempel ke tombol unduh karena hanya berlaku untuk file Excel.
 */
export function PanelLaporan(props: {
  preset: PresetPeriode | null
  onPreset: (p: PresetPeriode) => void
  rentang: string // '1 Des 2026 – 31 Des 2026'
  onRentang?: () => void
  satpam: string // 'Semua satpam'
  onSatpam?: () => void
  modeFoto: ModeFoto
  onModeFoto?: () => void
  onUnduh: () => void
  mengunduh?: boolean
  /** Teks tombol saat menyiapkan, mis. 'Menyiapkan foto 12/40…' */
  labelMengunduh?: string
  unduhNonaktif?: boolean
  /** Isi popover di bawah tombol rentang / satpam / pilihan foto (null = tertutup) */
  popover?: { rentang?: ReactNode; satpam?: ReactNode; foto?: ReactNode }
  angka: AngkaPeriode[]
}) {
  const warnaAngka = (n?: 'awas' | 'bahaya') => (n === 'awas' ? 'text-[#f2c06b]' : n === 'bahaya' ? 'text-[#ff9aa1]' : 'text-white')
  const pop = props.popover ?? {}
  return (
    // Tidak overflow-hidden supaya popover filter tidak terpotong; cahaya dipotong lapisan sendiri
    <section className="relative isolate z-10 rounded-[28px] bg-dinas text-white">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[28px]" aria-hidden="true">
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-kuningan/25 blur-3xl" />
        <div className="absolute -right-24 -bottom-32 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" />
      </div>

      <div className="px-5 pt-6 sm:px-8 sm:pt-7">
        <h1 className="text-[26px] leading-tight sm:text-[30px] font-semibold tracking-[-0.03em]">Laporan absensi</h1>
        <p className="mt-1 text-[14px] text-white/60">Pilih periode, lalu unduh sebagai file Excel.</p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div
            className="grid w-full grid-cols-4 rounded-2xl bg-white/[0.08] p-1 ring-1 ring-white/10 sm:inline-flex sm:w-auto"
            role="radiogroup"
            aria-label="Periode"
          >
            {PRESET.map((p) => {
              const aktif = p.id === props.preset
              return (
                <button
                  key={p.id}
                  role="radio"
                  aria-checked={aktif}
                  onClick={() => props.onPreset(p.id)}
                  className={`rounded-xl px-1 py-2 text-[13px] whitespace-nowrap sm:px-4 sm:text-[14px] ${aktif ? 'bg-white font-semibold text-dinas' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}
                >
                  {p.label}
                </button>
              )
            })}
          </div>

          <div className="relative w-full sm:w-auto">
            <button
              onClick={props.onRentang}
              aria-expanded={!!pop.rentang}
              className="angka flex h-11 w-full items-center gap-2 rounded-2xl bg-white/[0.08] px-4 text-[14px] font-medium ring-1 ring-white/10 hover:bg-white/[0.14]"
            >
              <CalendarBlank size={17} className="text-white/60" /> {props.rentang}
            </button>
            {pop.rentang && <div className="absolute top-full left-0 z-30 mt-2">{pop.rentang}</div>}
          </div>

          <div className="relative w-full sm:w-auto">
            <button
              onClick={props.onSatpam}
              aria-expanded={!!pop.satpam}
              className="flex h-11 w-full items-center justify-between gap-6 rounded-2xl bg-white/[0.08] px-4 text-[14px] font-medium ring-1 ring-white/10 hover:bg-white/[0.14]"
            >
              {props.satpam} <CaretDown size={14} className="text-white/60" />
            </button>
            {pop.satpam && <div className="absolute top-full left-0 z-30 mt-2">{pop.satpam}</div>}
          </div>

          <div className="relative w-full sm:ml-auto sm:w-auto">
            <div className="flex h-11 overflow-hidden rounded-2xl bg-kuningan text-dinas">
              <button
                onClick={props.onUnduh}
                disabled={props.mengunduh || props.unduhNonaktif}
                className="flex flex-1 items-center justify-center gap-2 pr-4 pl-4 text-[15px] font-semibold whitespace-nowrap enabled:hover:bg-white/15 disabled:opacity-70"
              >
                <DownloadSimple size={18} weight="bold" /> {props.mengunduh ? (props.labelMengunduh ?? 'Menyiapkan…') : 'Unduh Excel'}
              </button>
              <button
                onClick={props.onModeFoto}
                disabled={props.mengunduh}
                aria-expanded={!!pop.foto}
                className="flex items-center gap-1.5 border-l border-dinas/15 pr-3 pl-3 text-[13px] font-medium whitespace-nowrap enabled:hover:bg-white/15"
                aria-label="Pilih cara foto ditampilkan di Excel"
              >
                {LABEL_FOTO[props.modeFoto]} <CaretDown size={13} weight="bold" />
              </button>
            </div>
            {pop.foto && <div className="absolute top-full right-0 z-30 mt-2">{pop.foto}</div>}
          </div>
        </div>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-px lg:grid-cols-4 overflow-hidden rounded-b-[28px] border-t border-white/10 bg-white/10">
        {props.angka.map((a) => (
          <div key={a.label} className="bg-dinas/95 px-5 py-4 sm:px-8 sm:py-5">
            <p className="text-[13px] text-white/60">{a.label}</p>
            <p className={`angka mt-1 text-[24px] leading-none sm:text-[28px] font-semibold tracking-[-0.03em] ${warnaAngka(a.nada)}`}>{a.nilai}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
