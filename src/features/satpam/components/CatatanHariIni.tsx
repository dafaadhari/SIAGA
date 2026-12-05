import { SignIn, SignOut } from '@phosphor-icons/react'

export interface EntriCatatan {
  label: 'Datang' | 'Pulang'
  jam: string | null // '06.52' atau null bila belum
  foto?: string | null // URL thumbnail
  keterangan?: string // 'Tepat waktu', 'Terlambat 18 menit'
}

/** Dua petak berdampingan: absen datang & pulang di hari dinas ini */
export function CatatanHariIni({ entri }: { entri: EntriCatatan[] }) {
  return (
    <section className="grid grid-cols-2 gap-3">
      {entri.map((e) => {
        const Ikon = e.label === 'Datang' ? SignIn : SignOut
        return (
          <div key={e.label} className="rounded-2xl bg-white p-4 shadow-halus ring-1 ring-garis">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[13px] font-medium text-redup">
                <Ikon size={15} weight="bold" /> {e.label}
              </span>
              {e.foto && <img src={e.foto} alt={`Foto absen ${e.label.toLowerCase()}`} className="size-7 rounded-full object-cover" />}
            </div>
            <p className={`angka mt-3 text-[28px] leading-none font-semibold tracking-[-0.03em] ${e.jam ? 'text-dinas' : 'text-[#c9ced8]'}`}>
              {e.jam ?? '--.--'}
            </p>
            <p className="mt-1.5 text-[13px] text-redup">{e.keterangan ?? 'Belum absen'}</p>
          </div>
        )
      })}
    </section>
  )
}
