import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Broom } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { RingkasanHariIni } from './components/RingkasanHariIni'
import { PanelPekerjaan, statusPekerjaan } from './components/PanelPekerjaan'
import { KerangkaPanel, KerangkaTabel, Tulang } from '../../components/ui/Kerangka'
import { Kosong } from '../../components/ui/Kosong'
import { Lembar } from '../../components/ui/Lembar'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useLayarLebar } from '../../components/ui/useLayarLebar'
import { ambilArea, ambilLaporanPekerjaan, jumlahAreaSelesai } from '../../lib/area'
import { urlFotoBanyak } from '../../lib/absen'
import { ambilDataDashboard, kelompokkanPerShift, pantauAbsensi, ringkasanShift, shiftBerjalan, type DataDashboard } from '../../lib/dashboard'
import { NAMA_INSTANSI } from '../../lib/instansi'
import { geserTanggal } from '../../lib/jadwal'
import { statusRingkas } from '../../lib/status'
import { useJamServer } from '../../lib/useJamServer'
import { formatDurasi, formatJam, formatTanggalHari, formatTanggalPanjang, tanggalWib } from '../../lib/waktu'
import type { AreaKerja, LaporanPekerjaan, LaporanRow } from '../../types/database'

interface Data extends DataDashboard {
  areas: AreaKerja[]
  pekerjaan: LaporanPekerjaan[]
}

async function ambilData(): Promise<Data> {
  const hari = tanggalWib()
  const [dasar, areas, pekerjaan] = await Promise.all([
    ambilDataDashboard('cs'),
    ambilArea(true),
    ambilLaporanPekerjaan({ dari: geserTanggal(hari, -1), sampai: geserTanggal(hari, 1) }),
  ])
  return { ...dasar, areas, pekerjaan }
}

/** "Hari ini" untuk Cleaning Service: tiap petugas dengan daftar area, foto sebelum & sesudah */
export function DashboardCs({ pilihUnit }: { pilihUnit: ReactNode }) {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()
  const sekarang = useJamServer()
  const lebar = useLayarLebar()

  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [dipilihId, setDipilihId] = useState<string | null>(null)
  const [popupId, setPopupId] = useState<string | null>(null)

  const muat = useCallback(async () => {
    try {
      setData(await ambilData())
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    }
  }, [])

  useEffect(() => {
    muat()
    const id = setInterval(muat, 60_000)
    const berhenti = pantauAbsensi(muat)
    return () => {
      clearInterval(id)
      berhenti()
    }
  }, [muat])

  const hadir = data ? kelompokkanPerShift(data, sekarang).flatMap((k) => k.rows) : []
  const petugas = hadir.map((r) => {
    const pekerjaan = data!.pekerjaan.filter((k) => k.absensi_id === r.id)
    // area nonaktif hanya tampil bila sudah dikerjakan
    const areas = data!.areas.filter((a) => a.aktif || pekerjaan.some((k) => k.area_id === a.id))
    return { r, pekerjaan, areas, bertugas: r.status_kehadiran === 'sedang_bertugas' }
  })
  const semua = petugas.flatMap((p) => p.pekerjaan.map((k) => ({ k, status: statusPekerjaan(k, p.bertugas) })))
  const dipilih = semua.find((x) => x.k.id === dipilihId) ?? semua.at(-1) ?? null
  const popup = semua.find((x) => x.k.id === popupId) ?? null

  // URL foto (bucket privat); yang sudah diminta tidak diminta lagi supaya gambar tidak dimuat ulang tiap menit
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})
  const sudahDiminta = useRef(new Set<string>())
  useEffect(() => {
    if (!data) return
    const perlu = [...data.pekerjaan.flatMap((k) => [k.foto_sebelum, k.foto_sesudah]), ...data.rows.map((r) => r.foto_datang)].filter(
      (p): p is string => !!p && !sudahDiminta.current.has(p),
    )
    if (perlu.length === 0) return
    perlu.forEach((p) => sudahDiminta.current.add(p))
    urlFotoBanyak(perlu).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [data])

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  const shift = ringkasanShift(data ? shiftBerjalan(data.shifts.filter((s) => s.aktif), sekarang) : null, sekarang)
  const jumlah = (fn: (p: (typeof petugas)[number]) => number) => petugas.reduce((n, p) => n + fn(p), 0)

  return (
    <AdminLayout aktif="ringkasan" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {pilihUnit}
      {!data && !error ? (
        <KerangkaPanel sel={4} filter={false} />
      ) : (
        <RingkasanHariIni
          tanggal={formatTanggalPanjang(sekarang)}
          jam={formatJam(sekarang)}
          namaShift={shift.nama}
          jamShift={shift.jam}
          progres={shift.progres}
          sisa={shift.sisa}
          judulShift={shift.judul}
          angka={[
            { label: 'Sedang bertugas', nilai: petugas.filter((p) => p.bertugas).length },
            { label: 'Area selesai', nilai: jumlah((p) => jumlahAreaSelesai(p.pekerjaan)) },
            { label: 'Sedang dikerjakan', nilai: jumlah((p) => (p.bertugas ? p.pekerjaan.filter((k) => !k.jam_selesai).length : 0)), nada: 'awas' },
            { label: 'Belum dikerjakan', nilai: jumlah((p) => p.areas.filter((a) => !p.pekerjaan.some((k) => k.area_id === a.id)).length) },
          ]}
        />
      )}

      <h1 className="mt-8 text-[20px] leading-tight font-semibold tracking-[-0.025em] text-dinas sm:text-[24px]">Pekerjaan hari ini</h1>

      {error && (
        <div role="alert" className="mt-4 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {error}</p>
          <button onClick={muat} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas hover:bg-kertas">
            Coba lagi
          </button>
        </div>
      )}
      {!data && !error && (
        <div className="mt-4">
          <KerangkaTabel baris={5} />
        </div>
      )}
      {data && petugas.length === 0 && (
        <div className="mt-4">
          <Kosong ikon={Broom} judul="Belum ada petugas yang absen" keterangan="Pekerjaan tiap area muncul di sini setelah petugas absen datang." />
        </div>
      )}

      {petugas.length > 0 && (
        <div className={`mt-4 grid grid-cols-1 items-start gap-6 ${lebar && dipilih ? 'lg:grid-cols-[1fr_360px]' : ''}`}>
          <div className="space-y-6">
            {petugas.map((p) => (
              <KartuPetugas
                key={p.r.id}
                {...p}
                fotoDatang={p.r.foto_datang ? (urlFoto[p.r.foto_datang] ?? null) : null}
                urlFoto={urlFoto}
                dipilihId={lebar ? (dipilih?.k.id ?? null) : null}
                onPilih={lebar ? setDipilihId : setPopupId}
              />
            ))}
          </div>
          {lebar && dipilih && (
            <div className="sticky top-24">
              <PanelPekerjaan key={dipilih.k.id} pekerjaan={dipilih.k} status={dipilih.status} urlFoto={urlFoto} />
            </div>
          )}
        </div>
      )}

      {!lebar && popup && (
        <Lembar label={`Detail pekerjaan ${popup.k.nama_area}`} onTutup={() => setPopupId(null)}>
          <PanelPekerjaan pekerjaan={popup.k} status={popup.status} urlFoto={urlFoto} dalamPopup />
        </Lembar>
      )}
    </AdminLayout>
  )
}

function FotoKecil({ path, urlFoto }: { path: string | null; urlFoto: Record<string, string> }) {
  if (!path) return null
  return urlFoto[path] ? <img src={urlFoto[path]} alt="" className="h-11 w-9 rounded-lg object-cover" /> : <Tulang className="h-11 w-9" />
}

function KartuPetugas(props: {
  r: LaporanRow
  areas: AreaKerja[]
  pekerjaan: LaporanPekerjaan[]
  bertugas: boolean
  fotoDatang: string | null
  urlFoto: Record<string, string>
  dipilihId: string | null
  onPilih: (id: string) => void
}) {
  const { r, urlFoto } = props
  const s = statusRingkas(r)
  // satu baris per pekerjaan; area yang belum dikerjakan tetap satu baris
  const baris = props.areas.flatMap((a) => {
    const k = props.pekerjaan.filter((x) => x.area_id === a.id)
    return k.length ? k.map((x) => ({ id: x.id, area: a, k: x as LaporanPekerjaan | null })) : [{ id: `kosong-${a.id}`, area: a, k: null }]
  })
  return (
    <section className="overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          {props.fotoDatang ? (
            <img src={props.fotoDatang} alt="" className="size-10 rounded-full object-cover" />
          ) : (
            <span className="grid size-10 place-items-center rounded-full bg-dinas text-[14px] font-semibold text-white" aria-hidden="true">
              {r.nama[0]}
            </span>
          )}
          <div>
            <h2 className="text-[15px] font-semibold">{r.nama}</h2>
            <p className="angka text-[13px] text-redup">
              {formatTanggalHari(r.tanggal_dinas)}, datang {formatJam(r.jam_datang)}, {r.jam_pulang ? `pulang ${formatJam(r.jam_pulang)}` : 'belum pulang'}
            </p>
          </div>
        </div>
        <StatusBadge nada={s.nada}>{s.teks}</StatusBadge>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-[14px]">
          <thead className="border-t border-garis bg-kertas/70 text-[13px] text-redup">
            <tr>
              {['Area', 'Sebelum, sesudah', 'Waktu', 'Status'].map((h) => (
                <th key={h} className="px-5 py-2.5 font-medium first:sm:pl-6">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map(({ id, area, k }) => {
              const st = k ? statusPekerjaan(k, props.bertugas) : { teks: props.bertugas ? 'Belum' : 'Tidak dikerjakan', nada: 'netral' as const }
              return (
                <tr
                  key={id}
                  onClick={k ? () => props.onPilih(k.id) : undefined}
                  className={`border-t border-garis ${k ? 'cursor-pointer' : ''} ${k && k.id === props.dipilihId ? 'bg-[#eef2f9]' : k ? 'hover:bg-kertas' : ''}`}
                >
                  <td className="px-5 py-3 text-[15px] font-semibold sm:pl-6">
                    {k ? (
                      <button type="button" className="text-left" aria-label={`Lihat ${area.nama}`}>
                        {area.nama}
                      </button>
                    ) : (
                      area.nama
                    )}
                  </td>
                  <td className="px-5 py-3">
                    {k ? (
                      <span className="flex gap-1">
                        <FotoKecil path={k.foto_sebelum} urlFoto={urlFoto} />
                        <FotoKecil path={k.foto_sesudah} urlFoto={urlFoto} />
                      </span>
                    ) : (
                      <span className="text-redup">-</span>
                    )}
                  </td>
                  <td className="angka px-5 py-3 whitespace-nowrap">
                    {k ? (
                      <>
                        {formatJam(k.jam_mulai)}
                        {k.jam_selesai && `–${formatJam(k.jam_selesai)}`}
                        {k.lama_menit != null && <span className="block text-[13px] text-redup">{formatDurasi(k.lama_menit * 60_000)}</span>}
                      </>
                    ) : (
                      <span className="text-redup">-</span>
                    )}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge nada={st.nada}>{st.teks}</StatusBadge>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
