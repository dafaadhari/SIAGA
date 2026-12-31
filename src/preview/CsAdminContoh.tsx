import { useState } from 'react'
import { StatusBadge, type NadaStatus } from '../components/ui/StatusBadge'
import { AdminLayout } from '../features/admin/components/AdminLayout'
import { PanelLaporan } from '../features/admin/components/PanelLaporan'
import { RingkasanHariIni } from '../features/admin/components/RingkasanHariIni'
import { FotoArea, type JenisArea } from './FotoArea'

// Mockup admin untuk Cleaning Service: /preview.html?layar=cs-dashboard dan ?layar=cs-laporan

const kosong = () => {}

interface Kerja {
  id: string
  area: JenisArea
  nama: string
  mulai: string | null
  selesai: string | null
  durasi: string
  status: string
  nada: NadaStatus
  catatan?: string
}

const HARI_INI: Kerja[] = [
  { id: '1', area: 'lobi', nama: 'Lobi', mulai: '07.05', selesai: '07.32', durasi: '27 menit', status: 'Selesai', nada: 'aman' },
  { id: '2', area: 'rapat', nama: 'Ruang rapat', mulai: '07.40', selesai: '08.10', durasi: '30 menit', status: 'Selesai', nada: 'aman', catatan: 'Lampu dekat proyektor mati' },
  { id: '3', area: 'toilet', nama: 'Toilet lantai 1', mulai: '08.15', selesai: '08.41', durasi: '26 menit', status: 'Selesai', nada: 'aman' },
  { id: '4', area: 'musala', nama: 'Musala', mulai: '09.02', selesai: null, durasi: '', status: 'Dikerjakan', nada: 'awas' },
  { id: '5', area: 'halaman', nama: 'Halaman depan', mulai: null, selesai: null, durasi: '', status: 'Belum', nada: 'netral' },
]

function PilihUnit() {
  const [unit, setUnit] = useState('cs')
  return (
    <div className="mb-5 inline-flex rounded-2xl bg-[#e9ecf1] p-1" role="radiogroup" aria-label="Petugas yang ditampilkan">
      {[
        ['satpam', 'Satpam'],
        ['cs', 'Cleaning Service'],
      ].map(([id, label]) => (
        <button
          key={id}
          role="radio"
          aria-checked={unit === id}
          onClick={() => setUnit(id)}
          className={`h-10 rounded-xl px-5 text-[14px] ${unit === id ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup hover:text-dinas'}`}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function PasangFoto({ k, className }: { k: Kerja; className: string }) {
  if (!k.mulai) return <span className="text-redup">-</span>
  return (
    <span className="flex gap-1">
      <FotoArea area={k.area} bersih={false} className={`${className} rounded-lg`} />
      {k.selesai && <FotoArea area={k.area} bersih className={`${className} rounded-lg`} />}
    </span>
  )
}

export function CsDashboardContoh() {
  const [dipilih, setDipilih] = useState('2')
  const k = HARI_INI.find((x) => x.id === dipilih)!
  return (
    <AdminLayout aktif="ringkasan" namaAdmin="Admin BPMP" instansi="BPMP">
      <PilihUnit />
      <RingkasanHariIni
        tanggal="Senin, 4 Januari 2027"
        jam="09.24"
        namaShift="Pagi"
        jamShift="07.00–15.00"
        progres={0.3}
        sisa="Berakhir 5 jam 36 menit lagi"
        angka={[
          { label: 'Sedang bertugas', nilai: 1 },
          { label: 'Area selesai', nilai: 3 },
          { label: 'Sedang dikerjakan', nilai: 1, nada: 'awas' },
          { label: 'Belum dikerjakan', nilai: 1 },
        ]}
      />

      <h1 className="mt-8 text-[20px] leading-tight font-semibold tracking-[-0.025em] text-dinas sm:text-[24px]">Pekerjaan hari ini</h1>
      <div className="mt-4 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-[1fr_360px]">
        <div className="overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-dinas text-[14px] font-semibold text-white" aria-hidden="true">M</span>
              <div>
                <p className="text-[15px] font-semibold">Maryudi</p>
                <p className="angka text-[13px] text-redup">Datang 06.48, belum pulang</p>
              </div>
            </div>
            <StatusBadge nada="aman">Datang tepat waktu</StatusBadge>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-[14px]">
              <thead className="border-t border-garis bg-kertas/70 text-[13px] text-redup">
                <tr>
                  {['Area', 'Sebelum, sesudah', 'Waktu', 'Status'].map((h) => (
                    <th key={h} className="px-5 py-2.5 font-medium first:sm:pl-6">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HARI_INI.map((x) => (
                  <tr
                    key={x.id}
                    onClick={() => setDipilih(x.id)}
                    aria-selected={x.id === dipilih}
                    className={`cursor-pointer border-t border-garis ${x.id === dipilih ? 'bg-[#eef2f9]' : 'hover:bg-kertas'}`}
                  >
                    <td className="px-5 py-3 text-[15px] font-semibold sm:pl-6">{x.nama}</td>
                    <td className="px-5 py-3">
                      <PasangFoto k={x} className="h-11 w-9" />
                    </td>
                    <td className="angka px-5 py-3">
                      {x.mulai ? (
                        <>
                          {x.mulai}
                          {x.selesai && `–${x.selesai}`}
                          <span className="block text-[13px] text-redup">{x.durasi || 'berjalan'}</span>
                        </>
                      ) : (
                        <span className="text-redup">-</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge nada={x.nada}>{x.status}</StatusBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="flex h-full flex-col rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">{k.nama}</h2>
              <p className="mt-0.5 text-[13px] text-redup">Maryudi, 4 Jan 2027</p>
            </div>
            <StatusBadge nada={k.nada}>{k.status}</StatusBadge>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {(['Sebelum', 'Sesudah'] as const).map((label) => {
              const jam = label === 'Sebelum' ? k.mulai : k.selesai
              return jam ? (
                <FotoArea key={label} area={k.area} bersih={label === 'Sesudah'} cap={{ jam, label, area: k.nama }} className="aspect-[3/4] rounded-2xl" />
              ) : (
                <div key={label} className="grid aspect-[3/4] place-items-center rounded-2xl bg-kertas px-3 text-center text-[13px] text-redup">
                  Belum ada foto {label.toLowerCase()}
                </div>
              )
            })}
          </div>
          <dl className="angka mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-2xl bg-kertas p-3.5 text-[13px]">
            <dt className="text-redup">Lama pengerjaan</dt>
            <dd className="text-right font-medium">{k.durasi || '-'}</dd>
            <dt className="text-redup">Jarak dari titik kantor</dt>
            <dd className="text-right font-medium">{k.mulai ? '21 m' : '-'}</dd>
          </dl>
          <div className="mt-3 text-[13px]">
            <p className="text-redup">Catatan petugas</p>
            <p className="mt-0.5">{k.catatan ?? 'Tidak ada catatan'}</p>
          </div>
        </aside>
      </div>
    </AdminLayout>
  )
}

const ABSENSI = [
  ['04/01/2027', '06.48', '15.04', 'Tepat waktu', 'aman', '5 dari 5'],
  ['05/01/2027', '07.21', '15.02', 'Terlambat 21 menit', 'awas', '5 dari 5'],
  ['06/01/2027', '06.55', '15.10', 'Tepat waktu', 'aman', '4 dari 5'],
  ['07/01/2027', '06.51', '-', 'Tidak absen pulang', 'bahaya', '5 dari 5'],
] as const

export function CsLaporanContoh() {
  const [sheet, setSheet] = useState<'pekerjaan' | 'absensi'>('pekerjaan')
  const th = 'px-5 pt-4 pb-3 font-medium whitespace-nowrap'
  const td = 'px-5 py-2.5 whitespace-nowrap'
  const pekerjaan: Kerja[] = [
    ...HARI_INI.slice(0, 3),
    { ...HARI_INI[3], selesai: '09.24', durasi: '22 menit' },
    { ...HARI_INI[4], mulai: '09.40', selesai: '10.35', durasi: '55 menit' },
    { ...HARI_INI[2], id: '6', mulai: '12.50', selesai: '13.08', durasi: '18 menit', catatan: 'Sabun cuci tangan habis' },
  ]
  return (
    <AdminLayout aktif="laporan" namaAdmin="Admin BPMP" instansi="BPMP">
      <PilihUnit />
      <PanelLaporan
        preset="minggu"
        onPreset={kosong}
        rentang="4–10 Jan 2027"
        satpam="Semua petugas"
        modeFoto="gambar"
        onUnduh={kosong}
        angka={[
          { label: 'Hari kerja tercatat', nilai: '4' },
          { label: 'Terlambat', nilai: '1 kali', nada: 'awas' },
          { label: 'Pekerjaan selesai', nilai: '23' },
          { label: 'Rata-rata per area', nilai: '28 menit' },
        ]}
      />
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Pratinjau Excel</h2>
        <div className="inline-flex rounded-2xl bg-[#e9ecf1] p-1" role="radiogroup" aria-label="Lembar Excel">
          {(
            [
              ['pekerjaan', 'Pekerjaan area'],
              ['absensi', 'Absensi'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="radio"
              aria-checked={sheet === id}
              onClick={() => setSheet(id)}
              className={`h-9 rounded-xl px-4 text-[14px] ${sheet === id ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup hover:text-dinas'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-3 overflow-x-auto rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
        <table className="angka w-full text-left text-[14px]">
          <thead className="text-[13px] text-redup">
            <tr>
              {(sheet === 'pekerjaan'
                ? ['No', 'Nama', 'Tanggal', 'Area', 'Sebelum', 'Sesudah', 'Mulai', 'Selesai', 'Lama', 'Catatan']
                : ['No', 'Nama', 'Tanggal', 'Datang', 'Pulang', 'Status', 'Area selesai']
              ).map((h) => (
                <th key={h} className={th}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t [&>tr]:border-garis">
            {sheet === 'pekerjaan'
              ? pekerjaan.map((k, i) => (
                  <tr key={k.id}>
                    <td className={`${td} text-redup`}>{i + 1}</td>
                    <td className={`${td} font-medium`}>Maryudi</td>
                    <td className={td}>04/01/2027</td>
                    <td className={`${td} font-medium`}>{k.nama}</td>
                    <td className={td}><FotoArea area={k.area} bersih={false} className="h-14 w-11 rounded-lg" /></td>
                    <td className={td}><FotoArea area={k.area} bersih className="h-14 w-11 rounded-lg" /></td>
                    <td className={td}>{k.mulai}</td>
                    <td className={td}>{k.selesai}</td>
                    <td className={td}>{k.durasi}</td>
                    <td className="px-5 py-2.5 text-redup">{k.catatan ?? ''}</td>
                  </tr>
                ))
              : ABSENSI.map(([tgl, dtg, plg, st, nada, ar], i) => (
                  <tr key={tgl}>
                    <td className={`${td} text-redup`}>{i + 1}</td>
                    <td className={`${td} font-medium`}>Maryudi</td>
                    <td className={td}>{tgl}</td>
                    <td className={td}>{dtg}</td>
                    <td className={td}>{plg}</td>
                    <td className={td}><StatusBadge nada={nada}>{st}</StatusBadge></td>
                    <td className={td}>{ar}</td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  )
}
