import { StatusBadge, type NadaStatus } from '../../../components/ui/StatusBadge'

export interface BarisTabel {
  id: string
  nama: string
  shift: string
  jamDatang: string | null
  fotoDatang: string | null
  jamPulang: string | null
  fotoPulang: string | null
  status: string
  nada: NadaStatus
}

export interface KelompokShift {
  judul: string // 'Shift Pagi'
  keterangan: string // '07.00–19.00, hari ini'
  baris: BarisTabel[]
}

function Jam({ jam }: { jam: string | null }) {
  return <span className={`angka text-[15px] ${jam ? 'font-semibold text-tinta' : 'text-[#c9ced8]'}`}>{jam ?? '--.--'}</span>
}

/** Absensi dikelompokkan per shift, karena admin membaca "siapa yang jaga sekarang" */
export function TabelAbsensi({
  kelompok,
  dipilih,
  onPilih,
}: {
  kelompok: KelompokShift[]
  dipilih?: string
  onPilih?: (id: string) => void
}) {
  return (
    <div className="h-full overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
      <table className="w-full text-left">
        <thead className="text-[13px] text-redup">
          <tr>
            <th className="px-4 pt-4 pb-3 font-medium sm:px-6">Satpam</th>
            <th className="px-3 pt-4 pb-3 font-medium">Datang</th>
            <th className="px-3 pt-4 pb-3 font-medium">Pulang</th>
            <th className="hidden px-6 pt-4 pb-3 font-medium sm:table-cell">Status</th>
          </tr>
        </thead>
        {kelompok.map((k) => (
          <tbody key={`${k.judul}|${k.keterangan}`}>
            <tr className="border-t border-garis bg-kertas/70">
              <th colSpan={4} scope="rowgroup" className="px-4 py-2 text-[13px] font-semibold text-dinas sm:px-6">
                {k.judul}
                <span className="ml-2 inline-block font-normal text-redup">{k.keterangan}</span>
              </th>
            </tr>
            {k.baris.length === 0 && (
              <tr className="border-t border-garis">
                <td colSpan={4} className="px-4 py-4 text-[14px] text-redup sm:px-6">
                  Belum ada yang absen di shift ini
                </td>
              </tr>
            )}
            {k.baris.map((b) => {
              const pilih = dipilih === b.id
              return (
                <tr
                  key={b.id}
                  onClick={() => onPilih?.(b.id)}
                  aria-selected={pilih}
                  className={`cursor-pointer border-t border-garis ${pilih ? 'bg-[#eef2f9]' : 'hover:bg-kertas'}`}
                >
                  <td className="py-3 pr-2 pl-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      {b.fotoDatang ? (
                        <img src={b.fotoDatang} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="size-9 shrink-0 rounded-full bg-kertas" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-[15px] font-semibold">{b.nama}</p>
                        {/* HP: kolom status disembunyikan, badge pindah ke bawah nama */}
                        <div className="mt-1 sm:hidden">
                          <StatusBadge nada={b.nada}>{b.status}</StatusBadge>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 sm:px-3">
                    <Jam jam={b.jamDatang} />
                  </td>
                  <td className="px-2 py-3 sm:px-3">
                    <Jam jam={b.jamPulang} />
                  </td>
                  <td className="hidden px-6 py-3 sm:table-cell">
                    <StatusBadge nada={b.nada}>{b.status}</StatusBadge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        ))}
      </table>
    </div>
  )
}
