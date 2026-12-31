import { useEffect, useState } from 'react'
import { Check } from '@phosphor-icons/react'
import type { RingkasSatpam } from '../../../lib/satpam'

/** Kartu putih melayang untuk isi popover filter (di atas panel biru) */
export const kartuPopover = 'rounded-2xl bg-white p-2 text-tinta shadow-[0_16px_40px_rgb(22_35_63/0.18)] ring-1 ring-garis'

/** Tutup popover saat klik di luar ([data-popover] / tombol pembuka [aria-expanded]) atau tekan Escape */
export function useTutupPopover(terbuka: boolean, tutup: () => void) {
  useEffect(() => {
    if (!terbuka) return
    const klik = (e: MouseEvent) => {
      const t = e.target as HTMLElement
      if (!t.closest('[data-popover]') && !t.closest('[aria-expanded]')) tutup()
    }
    const tombol = (e: KeyboardEvent) => e.key === 'Escape' && tutup()
    document.addEventListener('mousedown', klik)
    document.addEventListener('keydown', tombol)
    return () => {
      document.removeEventListener('mousedown', klik)
      document.removeEventListener('keydown', tombol)
    }
  }, [terbuka, tutup])
}

/** Dua input tanggal; diterapkan sekaligus supaya data tidak dimuat ulang tiap ketikan */
export function PopoverRentang(props: { dari: string; sampai: string; onTerapkan: (dari: string, sampai: string) => void }) {
  const [dari, setDari] = useState(props.dari)
  const [sampai, setSampai] = useState(props.sampai)
  const valid = !!dari && !!sampai && dari <= sampai
  const kolom = 'angka mt-1.5 h-11 w-full rounded-xl border-0 bg-kertas px-3 text-[15px] text-tinta'
  return (
    <div data-popover className={`${kartuPopover} w-[320px] max-w-[calc(100vw-2.5rem)] p-4`}>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-[13px] font-medium text-redup">Dari</span>
          <input type="date" value={dari} max={sampai || undefined} onChange={(e) => setDari(e.target.value)} className={kolom} />
        </label>
        <label className="block">
          <span className="text-[13px] font-medium text-redup">Sampai</span>
          <input type="date" value={sampai} min={dari || undefined} onChange={(e) => setSampai(e.target.value)} className={kolom} />
        </label>
      </div>
      {!valid && dari && sampai && <p className="mt-2 text-[12.5px] text-bahaya">Tanggal "dari" harus sebelum "sampai".</p>}
      <button
        onClick={() => valid && props.onTerapkan(dari, sampai)}
        disabled={!valid}
        className="mt-4 h-11 w-full rounded-xl bg-dinas text-[14px] font-semibold text-white enabled:hover:bg-dinas-2 disabled:opacity-50"
      >
        Terapkan
      </button>
    </div>
  )
}

/** Daftar pilihan petugas, "Semua …" di atas */
export function PopoverSatpam(props: { labelSemua: string; daftar: RingkasSatpam[]; dipilih: string | null; onPilih: (id: string | null) => void }) {
  return (
    <div data-popover role="listbox" aria-label="Pilih petugas" className={`${kartuPopover} max-h-80 w-[300px] max-w-[calc(100vw-2.5rem)] overflow-y-auto`}>
      {[{ id: null, nama: props.labelSemua, nip: null, aktif: true } as const, ...props.daftar].map((s) => {
        const aktif = s.id === props.dipilih
        return (
          <button
            key={s.id ?? 'semua'}
            role="option"
            aria-selected={aktif}
            onClick={() => props.onPilih(s.id)}
            className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-kertas ${aktif ? 'bg-kertas' : ''}`}
          >
            <span className="min-w-0">
              <span className={`block truncate text-[14px] ${aktif ? 'font-semibold text-dinas' : ''}`}>{s.nama}</span>
              {(s.nip || !s.aktif) && (
                <span className="angka block text-[12.5px] text-redup">{[s.nip, !s.aktif ? 'nonaktif' : null].filter(Boolean).join(', ')}</span>
              )}
            </span>
            {aktif && <Check size={16} weight="bold" className="shrink-0 text-dinas" />}
          </button>
        )
      })}
    </div>
  )
}
