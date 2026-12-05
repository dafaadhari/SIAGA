export interface AngkaRingkasan {
  label: string
  nilai: number
  nada?: 'awas' | 'bahaya'
}

/**
 * Panel utama dashboard, satu bahasa dengan Kartu Dinas di HP satpam:
 * shift yang sedang berjalan + progresnya, lalu angka hari ini.
 */
export function RingkasanHariIni(props: {
  tanggal: string // 'Sabtu, 5 Desember 2026'
  jam: string // '08.14'
  namaShift: string // 'Pagi'
  jamShift: string // '07.00–19.00'
  progres: number // 0..1 bagian shift yang sudah lewat
  sisa: string // 'Berakhir 10 jam 46 menit lagi'
  angka: AngkaRingkasan[]
  /** Ganti judul baris shift bila tidak ada shift berjalan, mis. 'Shift Pagi berikutnya' */
  judulShift?: string
}) {
  const warnaAngka = (n?: 'awas' | 'bahaya') => (n === 'awas' ? 'text-[#f2c06b]' : n === 'bahaya' ? 'text-[#ff9aa1]' : 'text-white')
  return (
    <section className="relative isolate grid grid-cols-1 overflow-hidden lg:grid-cols-[1.1fr_1.6fr] rounded-[28px] bg-dinas text-white">
      <div className="absolute -top-28 -left-24 -z-10 size-80 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
      <div className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" aria-hidden="true" />

      <div className="px-5 py-6 sm:px-8 sm:py-7">
        <p className="text-[14px] text-white/65">{props.tanggal}</p>
        <p className="angka mt-2 text-[48px] leading-none sm:text-[56px] font-semibold tracking-[-0.045em]">{props.jam}</p>

        <div className="mt-6">
          <div className="flex items-baseline justify-between text-[13px]">
            <span className="font-semibold">{props.judulShift ?? `Shift ${props.namaShift} berjalan`}</span>
            <span className="angka text-white/60">{props.jamShift}</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/12">
            <div className="h-full rounded-full bg-kuningan" style={{ width: `${Math.round(props.progres * 100)}%` }} />
          </div>
          <p className="mt-2 text-[12.5px] text-white/55">{props.sisa}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 lg:border-t-0 lg:border-l">
        {props.angka.map((a) => (
          <div key={a.label} className="bg-dinas/95 px-5 py-5 sm:px-7 sm:py-6">
            <p className="text-[13px] text-white/60">{a.label}</p>
            <p className={`angka mt-1.5 text-[32px] leading-none sm:text-[40px] font-semibold tracking-[-0.04em] ${warnaAngka(a.nada)}`}>{a.nilai}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
