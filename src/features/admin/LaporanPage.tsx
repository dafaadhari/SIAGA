import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { PanelLaporan } from './components/PanelLaporan'
import { PopoverRentang, PopoverSatpam, kartuPopover, useTutupPopover } from './components/PopoverFilter'
import { PilihUnit } from './components/PilihUnit'
import { PratinjauCs } from './components/PratinjauCs'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { Tulang } from '../../components/ui/Kerangka'
import { ambilLaporan } from '../../lib/laporan'
import { buatLaporanExcel, namaFileLaporan, unduhBlob, type ModeFoto } from '../../lib/laporan-excel'
import { formatRentang, jumlahHari, periodePreset, type PresetPeriode } from '../../lib/periode'
import { rekapPerSatpam, statusRingkas } from '../../lib/status'
import { ambilDaftarSatpam, type RingkasSatpam } from '../../lib/satpam'
import { urlFotoBanyak } from '../../lib/absen'
import { ambilLaporanPekerjaan } from '../../lib/area'
import { useUnit } from '../../lib/peran'
import { NAMA_INSTANSI } from '../../lib/instansi'
import { formatDurasi, formatJam, formatTanggal } from '../../lib/waktu'
import type { LaporanPekerjaan, LaporanRow, Peran } from '../../types/database'

type Popover = 'rentang' | 'satpam' | 'foto' | null

const JUMLAH_PRATINJAU = 15

const PILIHAN_FOTO: { id: ModeFoto; label: string; ket: string }[] = [
  { id: 'gambar', label: 'Gambar kecil', ket: 'Foto tampil di sel. File lebih besar, cocok untuk harian atau mingguan.' },
  { id: 'tautan', label: 'Tautan', ket: 'Tulisan "Lihat foto" yang bisa diklik. Tautan berlaku 7 hari.' },
  { id: 'tanpa', label: 'Tanpa foto', ket: 'Paling ringan, hanya jam dan status.' },
]

/** F-14: laporan absensi per periode, pratinjau, unduh Excel */
export default function LaporanPage() {
  const [unit, setUnit] = useUnit()
  // key: saringan & pilihan kembali ke awal saat unit diganti
  return <Isi key={unit} peran={unit} pilihUnit={<PilihUnit unit={unit} onUnit={setUnit} />} />
}

function Isi({ peran, pilihUnit }: { peran: Peran; pilihUnit: ReactNode }) {
  const cs = peran === 'cs'
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()

  const [preset, setPreset] = useState<PresetPeriode | null>('bulan')
  const [periode, setPeriode] = useState(() => periodePreset('bulan'))
  const [userId, setUserId] = useState<string | null>(null)
  const [daftarSatpam, setDaftarSatpam] = useState<RingkasSatpam[]>([])
  const [modeManual, setModeManual] = useState<ModeFoto | null>(null)
  const [pop, setPop] = useState<Popover>(null)

  const [rows, setRows] = useState<LaporanRow[] | null>(null)
  const [pekerjaan, setPekerjaan] = useState<LaporanPekerjaan[]>([])
  const [memuat, setMemuat] = useState(true)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})

  const [progres, setProgres] = useState<{ selesai: number; total: number } | null>(null)
  const [errorUnduh, setErrorUnduh] = useState<string | null>(null)

  const { dari, sampai } = periode
  // Default foto: gambar untuk periode pendek, tautan untuk periode panjang (file tetap ringan)
  const modeFoto: ModeFoto = modeManual ?? (jumlahHari(dari, sampai) <= 7 ? 'gambar' : 'tautan')

  useEffect(() => {
    ambilDaftarSatpam(peran).then(setDaftarSatpam).catch(() => setDaftarSatpam([]))
  }, [peran])

  useEffect(() => {
    let batal = false
    setMemuat(true)
    setErrorMuat(null)
    Promise.all([ambilLaporan({ dari, sampai, userId, peran }), cs ? ambilLaporanPekerjaan({ dari, sampai, userId }) : []])
      .then(([r, k]) => {
        if (batal) return
        setRows(r)
        setPekerjaan(k)
      })
      .catch((e: Error) => !batal && setErrorMuat(e.message))
      .finally(() => !batal && setMemuat(false))
    return () => {
      batal = true
    }
  }, [dari, sampai, userId, peran, cs])

  // Foto kecil untuk baris pratinjau saja
  useEffect(() => {
    if (cs) return // PratinjauCs memuat fotonya sendiri
    const paths = (rows ?? [])
      .slice(0, JUMLAH_PRATINJAU)
      .flatMap((r) => [r.foto_datang, r.foto_kegiatan])
      .filter((p): p is string => !!p)
    if (paths.length) urlFotoBanyak(paths).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [rows, cs])

  const tutupPop = useCallback(() => setPop(null), [])
  useTutupPopover(pop != null, tutupPop)

  const buka = (p: Exclude<Popover, null>) => setPop((lama) => (lama === p ? null : p))

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  function pilihPreset(p: PresetPeriode) {
    setPreset(p)
    setPeriode(periodePreset(p))
  }

  async function unduhExcel() {
    if (!rows?.length) return
    setPop(null)
    setErrorUnduh(null)
    setProgres({ selesai: 0, total: 0 })
    try {
      const blob = await buatLaporanExcel({
        peran,
        rows,
        pekerjaan,
        dari,
        sampai,
        namaInstansi: NAMA_INSTANSI,
        modeFoto,
        onProgress: (selesai, total) => setProgres({ selesai, total }),
      })
      unduhBlob(blob, namaFileLaporan(dari, sampai, peran))
    } catch (e) {
      setErrorUnduh(`File Excel gagal dibuat: ${(e as Error).message}`)
    } finally {
      setProgres(null)
    }
  }

  // Ringkasan periode
  const rekap = rows ? rekapPerSatpam(rows) : []
  const jumlah = (k: 'hari_dinas' | 'hadir' | 'terlambat_kali' | 'tidak_hadir') => rekap.reduce((s, x) => s + x[k], 0)
  const hariDinas = jumlah('hari_dinas')
  const persenHadir = hariDinas
    ? `${((jumlah('hadir') / hariDinas) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`
    : '-'
  const siap = rows && !memuat
  const nilai = (v: string) => (siap ? v : <Tulang gelap className="mt-0.5 h-6 w-14" />)

  const lama = pekerjaan.flatMap((k) => (k.lama_menit != null ? [k.lama_menit] : []))
  const semuaPetugas = cs ? 'Semua petugas' : 'Semua satpam'

  const satpamDipilih = daftarSatpam.find((s) => s.id === userId)
  const pratinjau = (rows ?? []).slice(0, JUMLAH_PRATINJAU)

  return (
    <AdminLayout aktif="laporan" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {pilihUnit}
      <div>
        <PanelLaporan
          preset={preset}
          onPreset={pilihPreset}
          rentang={formatRentang(dari, sampai)}
          onRentang={() => buka('rentang')}
          satpam={satpamDipilih?.nama ?? semuaPetugas}
          onSatpam={() => buka('satpam')}
          modeFoto={modeFoto}
          onModeFoto={() => buka('foto')}
          onUnduh={unduhExcel}
          mengunduh={progres != null}
          labelMengunduh={progres?.total ? `Menyiapkan foto ${progres.selesai}/${progres.total}…` : 'Menyiapkan…'}
          unduhNonaktif={!siap || !rows?.length}
          popover={{
            rentang: pop === 'rentang' && (
              <PopoverRentang
                dari={dari}
                sampai={sampai}
                onTerapkan={(d, s) => {
                  setPreset(null)
                  setPeriode({ dari: d, sampai: s, label: formatRentang(d, s) })
                  setPop(null)
                }}
              />
            ),
            satpam: pop === 'satpam' && (
              <PopoverSatpam
                labelSemua={semuaPetugas}
                daftar={daftarSatpam}
                dipilih={userId}
                onPilih={(id) => {
                  setUserId(id)
                  setPop(null)
                }}
              />
            ),
            foto: pop === 'foto' && (
              <div data-popover role="radiogroup" aria-label="Foto di Excel" className={`${kartuPopover} w-[320px] max-w-[calc(100vw-2.5rem)]`}>
                {PILIHAN_FOTO.map((p) => {
                  const aktif = p.id === modeFoto
                  return (
                    <button
                      key={p.id}
                      role="radio"
                      aria-checked={aktif}
                      onClick={() => {
                        setModeManual(p.id)
                        setPop(null)
                      }}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-kertas ${aktif ? 'bg-kertas' : ''}`}
                    >
                      <span>
                        <span className={`block text-[14px] ${aktif ? 'font-semibold text-dinas' : 'font-medium'}`}>{p.label}</span>
                        <span className="block text-[12.5px] leading-snug text-redup">{p.ket}</span>
                      </span>
                      {aktif && <Check size={16} weight="bold" className="mt-0.5 shrink-0 text-dinas" />}
                    </button>
                  )
                })}
              </div>
            ),
          }}
          angka={
            cs
              ? [
                  { label: 'Hari kerja tercatat', nilai: nilai(String(hariDinas)) },
                  { label: 'Terlambat', nilai: nilai(`${jumlah('terlambat_kali')} kali`), nada: 'awas' },
                  { label: 'Pekerjaan selesai', nilai: nilai(String(lama.length)) },
                  { label: 'Rata-rata per area', nilai: nilai(lama.length ? formatDurasi((lama.reduce((a, b) => a + b, 0) / lama.length) * 60_000) : '-') },
                ]
              : [
                  { label: 'Hari dinas tercatat', nilai: nilai(String(hariDinas)) },
                  { label: 'Kehadiran', nilai: nilai(persenHadir) },
                  { label: 'Terlambat', nilai: nilai(`${jumlah('terlambat_kali')} kali`), nada: 'awas' },
                  { label: 'Tidak hadir', nilai: nilai(String(jumlah('tidak_hadir'))), nada: 'bahaya' },
                ]
          }
        />
      </div>

      {(errorMuat || errorUnduh) && (
        <p role="alert" className="mt-4 rounded-[20px] bg-bahaya-muda px-5 py-4 text-[14px] font-medium text-bahaya">
          {errorUnduh ?? `Data gagal dimuat: ${errorMuat}`}
        </p>
      )}

      {cs ? (
        <PratinjauCs rows={siap ? rows : null} pekerjaan={pekerjaan} />
      ) : (
        <>
        <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Pratinjau</h2>
          {siap && rows.length > 0 && (
            <p className="angka text-[13px] text-redup">
              {rows.length} baris dari {rekap.length} satpam
              {rows.length > JUMLAH_PRATINJAU ? `, ditampilkan ${JUMLAH_PRATINJAU} pertama` : ''}
            </p>
          )}
        </div>

        {/* Kolom seperti Excel: di layar sempit tabel digeser ke samping di dalam kartu */}
        <div className="relative mt-3 overflow-x-auto rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
          <table className="w-full min-w-[980px] text-left text-[14px] [&_td]:whitespace-nowrap [&_th]:whitespace-nowrap">
            <thead className="text-[13px] text-redup">
              <tr>
                {['No', 'Nama', 'Tanggal', 'Shift', 'Datang', 'Pulang', 'Foto', 'Kegiatan', 'Status', 'Keterangan'].map((h) => (
                  <th key={h} className="px-5 pt-4 pb-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="angka [&>tr]:border-t [&>tr]:border-garis">
              {!siap &&
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i} aria-hidden="true">
                    {['w-5', 'w-28', 'w-20', 'w-12', 'w-10', 'w-10', 'w-8 rounded-full', 'w-8 rounded-lg', 'w-24', 'w-20'].map((w, k) => (
                      <td key={k} className="px-5 py-3">
                        <Tulang className={`h-4 ${w}`} />
                      </td>
                    ))}
                  </tr>
                ))}
              {siap && rows.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-5 py-6 text-redup">
                    Tidak ada absensi pada periode ini.
                  </td>
                </tr>
              )}
              {siap &&
                pratinjau.map((r, i) => {
                  const s = statusRingkas(r)
                  const foto = r.foto_datang ? urlFoto[r.foto_datang] : null
                  const fotoKegiatan = r.foto_kegiatan ? urlFoto[r.foto_kegiatan] : null
                  const ket = [r.catatan, r.dikoreksi ? 'Dikoreksi admin' : null].filter(Boolean).join('; ')
                  return (
                    <tr key={r.id}>
                      <td className="px-5 py-2.5 text-redup">{i + 1}</td>
                      <td className="px-5 py-2.5 font-medium">{r.nama}</td>
                      <td className="px-5 py-2.5">{formatTanggal(r.tanggal_dinas)}</td>
                      <td className="px-5 py-2.5 whitespace-nowrap">Shift {r.nama_shift}</td>
                      <td className="px-5 py-2.5">{formatJam(r.jam_datang)}</td>
                      <td className="px-5 py-2.5">{formatJam(r.jam_pulang)}</td>
                      <td className="px-5 py-2.5">
                        {foto ? <img src={foto} alt="" className="size-8 rounded-full bg-kertas object-cover" /> : <span className="text-redup">-</span>}
                      </td>
                      <td className="px-5 py-2.5">
                        {fotoKegiatan ? (
                          <img src={fotoKegiatan} alt="" title={r.catatan_kegiatan ?? undefined} className="size-8 rounded-lg bg-kertas object-cover" />
                        ) : (
                          <span className="text-redup">-</span>
                        )}
                      </td>
                      <td className="px-5 py-2">
                        <StatusBadge nada={s.nada}>{s.teks}</StatusBadge>
                        {r.jam_datang && (
                          <span className="mt-1 block pl-1 text-[12.5px] text-redup">
                            {formatJam(r.jam_datang)} – {r.jam_pulang ? formatJam(r.jam_pulang) : 'belum pulang'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-redup">{ket}</td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </AdminLayout>
  )
}
