import type { NadaStatus } from '../../../components/ui/StatusBadge'

const warnaTitik: Record<NadaStatus, string> = {
  aman: 'bg-[#5fd39a]',
  awas: 'bg-[#f2b54a]',
  bahaya: 'bg-[#ff7b84]',
  netral: 'bg-white/50',
}

/**
 * Elemen utama layar satpam: seperti kartu tanda dinas.
 * Jam besar = perkiraan jam server (waktuServerSekarang), bukan jam HP.
 */
export function KartuDinas(props: {
  namaShift: string
  jamShift: string // '07.00–19.00'
  jam: string // '06.52'
  detik: string // '14'
  tanggal: string // 'Sabtu, 5 Desember 2026'
  status: string
  nadaStatus: NadaStatus
  lokasi: string
}) {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas px-6 pt-5 pb-6 text-white">
      {/* cahaya kuningan samar, satu-satunya "dekorasi" */}
      <div className="absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
      <div className="absolute -bottom-28 -left-16 -z-10 size-56 rounded-full bg-[#3b5a99]/40 blur-3xl" aria-hidden="true" />

      <div className="flex items-center justify-between">
        <span className="rounded-full bg-white/10 px-3 py-1 text-[13px] font-semibold ring-1 ring-white/10">
          Shift {props.namaShift}
        </span>
        <span className="angka text-[14px] text-white/65">{props.jamShift}</span>
      </div>

      <p className="angka mt-7 leading-none font-semibold tracking-[-0.045em]">
        <span className="text-[80px]">{props.jam}</span>
        <span className="ml-1.5 text-[26px] tracking-normal text-white/40">{props.detik}</span>
      </p>
      <p className="mt-3 text-[15px] text-white/65">{props.tanggal}</p>

      <div className="mt-7 flex items-center justify-between gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 ring-1 ring-white/10">
        <div className="flex items-center gap-2.5">
          <span className={`size-2 rounded-full ${warnaTitik[props.nadaStatus]}`} aria-hidden="true" />
          <span className="text-[15px] font-medium">{props.status}</span>
        </div>
        <span className="shrink-0 text-[13px] whitespace-nowrap text-white/55">{props.lokasi}</span>
      </div>
    </section>
  )
}
