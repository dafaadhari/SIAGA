import { Camera } from '@phosphor-icons/react'

/** Tombol utama satpam, melayang di bawah layar (area jempol) */
export function TombolAbsen(props: {
  jenis: 'datang' | 'pulang'
  keterangan: string // 'Shift 1 mulai pukul 07.00'
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10">
      <div className="mx-auto max-w-md px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="rounded-[26px] bg-white/80 p-2 shadow-[0_8px_30px_rgb(22_35_63/0.12)] ring-1 ring-garis backdrop-blur-md">
          <button
            onClick={props.onClick}
            disabled={props.disabled}
            className="flex h-16 w-full items-center justify-between rounded-[20px] bg-dinas pr-2 pl-6 text-white enabled:hover:bg-dinas-2 enabled:active:scale-[0.99] disabled:opacity-50"
          >
            <span className="text-left">
              <span className="block text-[17px] font-semibold">Absen {props.jenis === 'datang' ? 'Datang' : 'Pulang'}</span>
              <span className="block text-[12.5px] text-white/60">{props.keterangan}</span>
            </span>
            <span className="grid size-12 place-items-center rounded-2xl bg-kuningan text-dinas">
              <Camera size={22} weight="fill" />
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}
