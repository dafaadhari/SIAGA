import { useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChartBar, Medal } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { PilihUnit } from './components/PilihUnit'
import { DialogPenilaian } from './components/DialogPenilaian'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { KerangkaPanel, KerangkaTabel } from '../../components/ui/Kerangka'
import { Kosong } from '../../components/ui/Kosong'
import { PilihPeriode } from '../../components/ui/PilihPeriode'
import { ambilLaporan } from '../../lib/laporan'
import { ambilDaftarSatpam, type RingkasSatpam } from '../../lib/satpam'
import { rekapPerSatpam, persen, type RekapSatpam } from '../../lib/status'
import {
  ambilPenilaian,
  formatPersen,
  NAMA_JENIS,
  periodeDari,
  rataRata,
  simpanPenilaian,
  totalRekap,
  type JenisPeriode,
} from '../../lib/performa'
import { ambilLaporanPekerjaan, selesaiPerPetugas } from '../../lib/area'
import { NAMA_PERAN, useUnit } from '../../lib/peran'
import { NAMA_INSTANSI } from '../../lib/instansi'
import { tanggalWib } from '../../lib/waktu'
import type { LaporanRow, Penilaian, Peran } from '../../types/database'

const inisial = (nama: string) =>
  nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

interface Baris {
  satpam: Pick<RingkasSatpam, 'id' | 'nama' | 'nip' | 'aktif'>
  rekap: RekapSatpam | null
  nilai: Penilaian | null
}

/**
 * Performa semua petugas satu unit per minggu / bulan / tahun, dan kualifikasi lanjut kontrak
 * (admin memilih Layak / Tidak layak per petugas per periode).
 */
export default function PerformaPage() {
  const [unit, setUnit] = useUnit()
  // key: saringan & pilihan kembali ke awal saat unit diganti
  return <Isi key={unit} peran={unit} pilihUnit={<PilihUnit unit={unit} onUnit={setUnit} />} />
}

function Isi({ peran, pilihUnit }: { peran: Peran; pilihUnit: ReactNode }) {
  const cs = peran === 'cs'
  const sebutan = cs ? 'petugas' : 'satpam'
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()

  const [jenis, setJenis] = useState<JenisPeriode>('bulan')
  const [acuan, setAcuan] = useState(tanggalWib())
  const periode = periodeDari(jenis, acuan)

  const [rows, setRows] = useState<LaporanRow[] | null>(null)
  /** Pekerjaan area selesai per petugas (Cleaning Service) */
  const [selesai, setSelesai] = useState<Map<string, number>>(new Map())
  const [satpam, setSatpam] = useState<RingkasSatpam[]>([])
  const [penilaian, setPenilaian] = useState<Penilaian[]>([])
  const [error, setError] = useState<string | null>(null)
  const [errorNilai, setErrorNilai] = useState<string | null>(null)
  const [dinilaiId, setDinilaiId] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    ambilDaftarSatpam(peran)
      .then(setSatpam)
      .catch((e: Error) => setError(e.message))
  }, [peran])

  const muatNilai = useCallback(() => {
    setErrorNilai(null)
    return ambilPenilaian(jenis, periode.dari)
      .then(setPenilaian)
      .catch((e: Error) => {
        setPenilaian([])
        setErrorNilai(e.message)
      })
  }, [jenis, periode.dari])

  useEffect(() => {
    let batal = false
    setRows(null)
    setError(null)
    setInfo(null)
    const rentang = { dari: periode.dari, sampai: periode.sampai }
    Promise.all([ambilLaporan({ ...rentang, peran }), cs ? ambilLaporanPekerjaan(rentang) : []])
      .then(([r, k]) => {
        if (batal) return
        setRows(r)
        setSelesai(selesaiPerPetugas(k))
      })
      .catch((e: Error) => !batal && setError(e.message))
    muatNilai()
    return () => {
      batal = true
    }
  }, [periode.dari, periode.sampai, peran, cs, muatNilai])

  // Satpam aktif selalu tampil (walau belum ada absensi); yang nonaktif hanya bila punya absensi di periode ini
  const daftar: Baris[] = useMemo(() => {
    const rekap = rekapPerSatpam(rows ?? [])
    const perId = new Map(rekap.map((r) => [r.user_id, r]))
    const hasil: Baris[] = satpam
      .filter((s) => s.aktif || perId.has(s.id))
      .map((s) => ({ satpam: s, rekap: perId.get(s.id) ?? null, nilai: penilaian.find((p) => p.user_id === s.id) ?? null }))
    for (const r of rekap) {
      if (!satpam.some((s) => s.id === r.user_id)) {
        hasil.push({ satpam: { id: r.user_id, nama: r.nama, nip: r.nip, aktif: true }, rekap: r, nilai: null })
      }
    }
    return hasil.sort((a, b) => a.satpam.nama.localeCompare(b.satpam.nama))
  }, [rows, satpam, penilaian])

  const siap = rows != null
  const t = totalRekap(daftar.flatMap((b) => (b.rekap ? [b.rekap] : [])))
  const layak = daftar.filter((b) => b.nilai?.hasil === 'layak').length
  const tidakLayak = daftar.filter((b) => b.nilai?.hasil === 'tidak_layak').length
  const dinilai = layak + tidakLayak

  const angka = [
    { label: 'Kehadiran', nilai: t.hari_dinas ? formatPersen(persen(t.hadir, t.hari_dinas)) : '-', warna: 'text-white' },
    { label: 'Tepat waktu', nilai: t.hadir ? formatPersen(persen(t.tepat_waktu, t.hadir)) : '-', warna: 'text-white' },
    { label: 'Terlambat', nilai: `${t.terlambat_kali} kali`, warna: t.terlambat_kali ? 'text-[#f2c06b]' : 'text-white' },
    { label: 'Tidak absen pulang', nilai: `${t.tidak_absen_pulang} kali`, warna: t.tidak_absen_pulang ? 'text-[#ff9aa1]' : 'text-white' },
    cs
      ? { label: 'Area dibersihkan', nilai: `${daftar.reduce((n, b) => n + (selesai.get(b.satpam.id) ?? 0), 0)} kali`, warna: 'text-white' }
      : { label: 'Foto kegiatan', nilai: t.hadir ? formatPersen(persen(t.kegiatan, t.hadir)) : '-', warna: 'text-white' },
    { label: 'Sudah dinilai', nilai: `${dinilai} dari ${daftar.length}`, warna: 'text-white' },
  ]

  const dinilaiBaris = daftar.find((b) => b.satpam.id === dinilaiId) ?? null

  return (
    <AdminLayout aktif="performa" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {pilihUnit}
      {!siap && !error ? (
        <KerangkaPanel sel={6} />
      ) : (
        <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas text-white">
          <div className="absolute -top-28 -left-24 -z-10 size-80 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
          <div className="absolute -right-24 -bottom-32 -z-10 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" aria-hidden="true" />
          <div className="px-5 pt-6 sm:px-8 sm:pt-7">
            <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] sm:text-[30px]">Performa {cs ? NAMA_PERAN.cs : 'satpam'}</h1>
            <div className="mt-6">
              <PilihPeriode jenis={jenis} acuan={acuan} onJenis={setJenis} onAcuan={setAcuan} />
            </div>
          </div>
          <div
            className="mt-7 grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 lg:grid-cols-(--kolom)"
            style={{ '--kolom': `repeat(${angka.length}, minmax(0, 1fr))` } as CSSProperties}
          >
            {angka.map((a) => (
              <div key={a.label} className="bg-dinas/95 px-5 py-4 sm:px-6 sm:py-5">
                <p className="text-[13px] text-white/60">{a.label}</p>
                <p className={`angka mt-1 text-[22px] leading-none font-semibold tracking-[-0.03em] sm:text-[26px] ${a.warna}`}>{a.nilai}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {error && (
        <p role="alert" className="mt-4 rounded-[20px] bg-bahaya-muda px-5 py-4 text-[14px] font-medium text-bahaya">
          Data gagal dimuat: {error}
        </p>
      )}
      {errorNilai && (
        <p role="alert" className="mt-4 rounded-[20px] bg-awas-muda px-5 py-4 text-[14px] font-medium text-awas">
          Penilaian belum bisa dimuat: {errorNilai}
        </p>
      )}
      {info && (
        <p role="status" className="mt-4 rounded-[20px] bg-aman-muda px-5 py-4 text-[14px] font-medium text-aman">
          {info}
        </p>
      )}

      <div className="mt-8 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">
          Per {sebutan} <span className="angka text-[14px] font-normal text-redup">{periode.label}</span>
        </h2>
        <p className="text-[13px] text-redup">
          {siap && dinilai > 0 ? `${layak} layak, ${tidakLayak} tidak layak. ` : ''}Penilaian dipakai untuk keputusan lanjut kontrak.
        </p>
      </div>

      <div className="mt-3">
        {!siap && !error ? (
          <KerangkaTabel baris={8} kolom={5} />
        ) : daftar.length === 0 ? (
          <Kosong ikon={ChartBar} judul={`Belum ada ${sebutan}`} keterangan={`Tambahkan akun ${sebutan} di menu Petugas.`} />
        ) : (
          <div className="relative overflow-x-auto rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
            <table className="w-full min-w-[1000px] text-left text-[14px] [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
              <thead className="text-[13px] text-redup">
                <tr>
                  {['Nama', cs ? 'Hari kerja' : 'Hari dinas', 'Kehadiran', 'Tepat waktu', 'Terlambat', 'Pulang cepat', 'Tidak absen pulang', cs ? 'Area dibersihkan' : 'Foto kegiatan', 'Kualifikasi', ''].map(
                    (h, i) => (
                      <th key={i} className={`px-3 pt-4 pb-3 font-medium first:pl-6 last:pr-6 ${i > 0 && i < 8 ? 'text-right' : ''}`}>
                        {h || <span className="sr-only">Aksi</span>}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="angka [&>tr]:border-t [&>tr]:border-garis">
                {daftar.map((b) => {
                  const r = b.rekap
                  return (
                    <tr key={b.satpam.id} className="hover:bg-kertas/60">
                      <td className="py-3 pr-3 pl-6">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-kertas text-[12.5px] font-semibold text-dinas" aria-hidden="true">
                            {inisial(b.satpam.nama)}
                          </span>
                          <span className="leading-tight">
                            <span className="block font-medium">{b.satpam.nama}</span>
                            <span className="block text-[12.5px] text-redup">{b.satpam.nip ?? '-'}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-right">{r?.hari_dinas ?? 0}</td>
                      <td className="px-3 py-3 text-right font-semibold text-dinas">{r?.hari_dinas ? formatPersen(r.persen_hadir) : '-'}</td>
                      <td className="px-3 py-3 text-right">{r?.hadir ? formatPersen(r.persen_tepat) : '-'}</td>
                      <td className={`px-3 py-3 text-right ${r?.terlambat_kali ? 'text-awas' : ''}`}>
                        {r?.terlambat_kali ?? 0}
                        {r?.terlambat_menit ? <span className="text-[12.5px] text-redup"> ({r.terlambat_menit} mnt)</span> : null}
                      </td>
                      <td className="px-3 py-3 text-right">{r?.pulang_cepat ?? 0}</td>
                      <td className={`px-3 py-3 text-right ${r?.tidak_absen_pulang ? 'font-semibold text-bahaya' : ''}`}>{r?.tidak_absen_pulang ?? 0}</td>
                      <td className="px-3 py-3 text-right">
                        {!r?.hadir ? (
                          '-'
                        ) : cs ? (
                          <>
                            {selesai.get(b.satpam.id) ?? 0} kali
                            <span className="text-[12.5px] text-redup"> ({rataRata(selesai.get(b.satpam.id) ?? 0, r.hadir)} per hari)</span>
                          </>
                        ) : (
                          `${r.kegiatan} dari ${r.hadir}`
                        )}
                      </td>
                      <td className="px-3 py-3">
                        {b.nilai ? (
                          <span title={b.nilai.catatan ?? undefined}>
                            <StatusBadge nada={b.nilai.hasil === 'layak' ? 'aman' : 'bahaya'}>{b.nilai.hasil === 'layak' ? 'Layak' : 'Tidak layak'}</StatusBadge>
                          </span>
                        ) : (
                          <span className="text-[13px] text-redup">Belum dinilai</span>
                        )}
                      </td>
                      <td className="py-3 pr-6 pl-3 text-right">
                        <button
                          onClick={() => setDinilaiId(b.satpam.id)}
                          disabled={!!errorNilai}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-kertas px-3.5 text-[13px] font-semibold text-dinas enabled:hover:bg-[#e9ecf1] disabled:opacity-40"
                        >
                          <Medal size={16} /> {b.nilai ? 'Ubah' : 'Nilai'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {dinilaiBaris && (
        <DialogPenilaian
          nama={dinilaiBaris.satpam.nama}
          periode={`${NAMA_JENIS[jenis]}, ${periode.label}`}
          rekap={dinilaiBaris.rekap}
          areaSelesai={cs ? (selesai.get(dinilaiBaris.satpam.id) ?? 0) : undefined}
          lama={dinilaiBaris.nilai}
          onTutup={() => setDinilaiId(null)}
          onSimpan={async (hasil, catatan) => {
            await simpanPenilaian({ user_id: dinilaiBaris.satpam.id, jenis_periode: jenis, dari: periode.dari, sampai: periode.sampai, hasil, catatan })
            await muatNilai()
            setDinilaiId(null)
            setInfo(`${dinilaiBaris.satpam.nama} dinilai ${hasil === 'layak' ? 'layak' : 'tidak layak'} untuk ${periode.label}.`)
          }}
        />
      )}
    </AdminLayout>
  )
}
