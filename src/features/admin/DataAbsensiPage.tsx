import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarBlank, CaretDown, CaretLeft, CaretRight, ClipboardText } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { TabelAbsensi, type KelompokShift } from './components/TabelAbsensi'
import { PanelDetail } from './components/PanelDetail'
import { DialogKoreksi } from './components/DialogKoreksi'
import { PopoverRentang, PopoverSatpam, useTutupPopover } from './components/PopoverFilter'
import { PilihUnit } from './components/PilihUnit'
import { KerangkaTabel, Tulang } from '../../components/ui/Kerangka'
import { Kosong } from '../../components/ui/Kosong'
import { Lembar } from '../../components/ui/Lembar'
import { useLayarLebar } from '../../components/ui/useLayarLebar'
import { ambilLaporan } from '../../lib/laporan'
import { ambilLokasiAktif } from '../../lib/lokasi'
import { ambilDaftarSatpam, type RingkasSatpam } from '../../lib/satpam'
import { urlFotoBanyak } from '../../lib/absen'
import { koreksiAbsensi } from '../../lib/koreksi'
import { statusRingkas } from '../../lib/status'
import { formatRentang, periodePreset, type PresetPeriode } from '../../lib/periode'
import { NAMA_PERAN, useUnit } from '../../lib/peran'
import { NAMA_INSTANSI } from '../../lib/instansi'
import { formatJam, formatTanggalPanjang, formatTanggalPendek } from '../../lib/waktu'
import type { LaporanRow, Peran } from '../../types/database'

const PRESET: { id: PresetPeriode; label: string }[] = [
  { id: 'hari', label: 'Hari ini' },
  { id: 'minggu', label: 'Minggu ini' },
  { id: 'bulan', label: 'Bulan ini' },
  { id: 'kuartal', label: 'Kuartal ini' },
]

type Saring = 'semua' | 'terlambat' | 'pulang_cepat' | 'tidak_absen_pulang' | 'tidak_hadir' | 'dikoreksi'

// Satu baris bisa masuk lebih dari satu saringan (mis. terlambat sekaligus pulang cepat)
const SARINGAN: {
  id: Saring
  label: string
  cocok: (r: LaporanRow) => boolean
  warna?: string
}[] = [
  { id: 'semua', label: 'Semua absensi', cocok: () => true },
  {
    id: 'terlambat',
    label: 'Terlambat',
    cocok: (r) => r.status_datang === 'terlambat',
    warna: 'text-[#f2c06b]',
  },
  {
    id: 'pulang_cepat',
    label: 'Pulang cepat',
    cocok: (r) => r.status_pulang === 'pulang_cepat',
    warna: 'text-[#f2c06b]',
  },
  {
    id: 'tidak_absen_pulang',
    label: 'Tidak absen pulang',
    cocok: (r) => r.status_kehadiran === 'tidak_absen_pulang',
    warna: 'text-[#ff9aa1]',
  },
  {
    id: 'tidak_hadir',
    label: 'Tidak hadir',
    cocok: (r) => r.status_kehadiran === 'tidak_hadir',
    warna: 'text-[#ff9aa1]',
  },
  { id: 'dikoreksi', label: 'Dikoreksi admin', cocok: (r) => r.dikoreksi },
]

// 12 baris per halaman: tinggi tabel kira-kira sama dengan panel detail di sampingnya
const PER_HALAMAN = 12

type Popover = 'rentang' | 'satpam' | null

/** F-13 & F-18: semua absensi dengan saringan periode, satpam, status; koreksi dengan alasan */
export default function DataAbsensiPage() {
  const [unit, setUnit] = useUnit()
  // key: saringan & pilihan kembali ke awal saat unit diganti
  return <Isi key={unit} peran={unit} pilihUnit={<PilihUnit unit={unit} onUnit={setUnit} />} />
}

function Isi({ peran, pilihUnit }: { peran: Peran; pilihUnit: ReactNode }) {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()

  const [preset, setPreset] = useState<PresetPeriode | null>('minggu')
  const [periode, setPeriode] = useState(() => periodePreset('minggu'))
  const [userId, setUserId] = useState<string | null>(null)
  const [saring, setSaring] = useState<Saring>('semua')
  const [halaman, setHalaman] = useState(0)
  const [pop, setPop] = useState<Popover>(null)

  const [daftarSatpam, setDaftarSatpam] = useState<RingkasSatpam[]>([])
  const [radius, setRadius] = useState(0)
  const [rows, setRows] = useState<LaporanRow[] | null>(null)
  const [memuat, setMemuat] = useState(true)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)
  const [dipilihId, setDipilihId] = useState<string | null>(null)
  // HP & tablet: detail tampil sebagai pop-up, bukan di samping tabel
  const lebar = useLayarLebar()
  const [popupId, setPopupId] = useState<string | null>(null)
  const [dikoreksi, setDikoreksi] = useState<LaporanRow | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const { dari, sampai } = periode
  const cs = peran === 'cs'
  const semuaPetugas = cs ? 'Semua petugas' : 'Semua satpam'

  useEffect(() => {
    ambilDaftarSatpam(peran)
      .then(setDaftarSatpam)
      .catch(() => setDaftarSatpam([]))
    ambilLokasiAktif()
      .then((l) => setRadius(l?.radius_meter ?? 0))
      .catch(() => setRadius(0))
  }, [peran])

  /** diam = muat ulang tanpa mengosongkan tabel (setelah koreksi) */
  const muat = useCallback(
    async (diam = false) => {
      if (!diam) setMemuat(true)
      setErrorMuat(null)
      try {
        const r = await ambilLaporan({ dari, sampai, userId, peran })
        // Terbaru di atas: tanggal, lalu shift yang mulai paling akhir, lalu nama
        r.sort(
          (a, b) =>
            b.tanggal_dinas.localeCompare(a.tanggal_dinas) || b.jadwal_mulai.localeCompare(a.jadwal_mulai) || a.nama.localeCompare(b.nama),
        )
        setRows(r)
      } catch (e) {
        setErrorMuat((e as Error).message)
      } finally {
        setMemuat(false)
      }
    },
    [dari, sampai, userId, peran],
  )

  useEffect(() => {
    muat()
  }, [muat])

  const tutupPop = useCallback(() => setPop(null), [])
  useTutupPopover(pop != null, tutupPop)
  const buka = (p: Exclude<Popover, null>) => setPop((lama) => (lama === p ? null : p))

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  function ubahFilter(fn: () => void) {
    fn()
    setHalaman(0)
    setDipilihId(null)
    setInfo(null)
  }

  const siap = rows != null && !memuat
  const semua = rows ?? []
  const aturan = SARINGAN.find((s) => s.id === saring)!
  const tersaring = semua.filter(aturan.cocok)
  const jumlahHalaman = Math.max(1, Math.ceil(tersaring.length / PER_HALAMAN))
  const hal = Math.min(halaman, jumlahHalaman - 1)
  const tampil = tersaring.slice(hal * PER_HALAMAN, (hal + 1) * PER_HALAMAN)
  const dipilih = tampil.find((r) => r.id === dipilihId) ?? tampil[0] ?? null
  const barisPopup = popupId ? (tampil.find((r) => r.id === popupId) ?? null) : null

  // URL foto (bucket privat) hanya untuk baris yang tampil; yang sudah diminta tidak diminta lagi
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})
  const sudahDiminta = useRef(new Set<string>())
  const kunciTampil = tampil.map((r) => r.id).join(',')
  useEffect(() => {
    const perlu = tampil.flatMap((r) => [r.foto_datang, r.foto_pulang, r.foto_kegiatan]).filter((p): p is string => !!p && !sudahDiminta.current.has(p))
    if (perlu.length === 0) return
    perlu.forEach((p) => sudahDiminta.current.add(p))
    urlFotoBanyak(perlu).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [kunciTampil])

  // Kelompok per hari dinas + shift, sama seperti tabel di "Hari ini"
  const kelompok: KelompokShift[] = []
  for (const r of tampil) {
    const judul = formatTanggalPanjang(r.tanggal_dinas)
    const keterangan = `Shift ${r.nama_shift}`
    let k = kelompok.at(-1)
    if (!k || k.judul !== judul || k.keterangan !== keterangan) {
      k = { judul, keterangan, baris: [] }
      kelompok.push(k)
    }
    const s = statusRingkas(r)
    k.baris.push({
      id: r.id,
      nama: r.nama,
      shift: r.nama_shift,
      jamDatang: r.jam_datang ? formatJam(r.jam_datang) : null,
      fotoDatang: r.foto_datang ? (urlFoto[r.foto_datang] ?? null) : null,
      jamPulang: r.jam_pulang ? formatJam(r.jam_pulang) : null,
      fotoPulang: r.foto_pulang ? (urlFoto[r.foto_pulang] ?? null) : null,
      status: r.dikoreksi ? `${s.teks}, dikoreksi` : s.teks,
      nada: s.nada,
    })
  }

  const satpamDipilih = daftarSatpam.find((s) => s.id === userId)

  function isiDetail(r: LaporanRow, dalamPopup: boolean) {
    return (
      <PanelDetail
        dalamPopup={dalamPopup}
        nama={r.nama}
        shift={r.nama_shift}
        tanggal={formatTanggalPendek(r.tanggal_dinas)}
        status={statusRingkas(r).teks}
        nada={statusRingkas(r).nada}
        datang={{
          jam: r.jam_datang ? formatJam(r.jam_datang) : null,
          foto: r.foto_datang ? (urlFoto[r.foto_datang] ?? null) : null,
          jarak: r.jarak_datang,
          akurasi: r.akurasi_datang,
        }}
        pulang={{
          jam: r.jam_pulang ? formatJam(r.jam_pulang) : null,
          foto: r.foto_pulang ? (urlFoto[r.foto_pulang] ?? null) : null,
          jarak: r.jarak_pulang,
          akurasi: r.akurasi_pulang,
        }}
        radius={radius}
        kegiatan={
          cs
            ? undefined
            : {
                jam: r.jam_kegiatan ? formatJam(r.jam_kegiatan) : null,
                foto: r.foto_kegiatan ? (urlFoto[r.foto_kegiatan] ?? null) : null,
                catatan: r.catatan_kegiatan,
              }
        }
        catatan={[r.catatan, r.dikoreksi && r.alasan_koreksi ? `Dikoreksi admin: ${r.alasan_koreksi}` : null].filter(Boolean).join('. ')}
        onKoreksi={() => {
          setInfo(null)
          setPopupId(null)
          setDikoreksi(r)
        }}
      />
    )
  }

  return (
    <AdminLayout aktif="absensi" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {pilihUnit}
      {/* Panel biru: judul, filter, jumlah per status (sel = saringan) */}
      <section className="relative isolate z-10 rounded-[28px] bg-dinas text-white">
        <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[28px]" aria-hidden="true">
          <div className="absolute -top-28 -left-24 size-80 rounded-full bg-kuningan/25 blur-3xl" />
          <div className="absolute -right-24 -bottom-32 size-80 rounded-full bg-[#3b5a99]/45 blur-3xl" />
        </div>

        <div className="px-5 pt-6 sm:px-8 sm:pt-7">
          <h1 className="text-[26px] leading-tight sm:text-[30px] font-semibold tracking-[-0.03em]">Data absensi</h1>
          <p className="mt-1 text-[14px] text-white/60">Semua absensi {cs ? NAMA_PERAN.cs : 'satpam'}. Pilih baris untuk melihat foto atau mengoreksi jam.</p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div
              className="grid w-full grid-cols-4 rounded-2xl bg-white/[0.08] p-1 ring-1 ring-white/10 sm:inline-flex sm:w-auto"
              role="radiogroup"
              aria-label="Periode"
            >
              {PRESET.map((p) => {
                const aktif = p.id === preset
                return (
                  <button
                    key={p.id}
                    role="radio"
                    aria-checked={aktif}
                    onClick={() =>
                      ubahFilter(() => {
                        setPreset(p.id)
                        setPeriode(periodePreset(p.id))
                      })
                    }
                    className={`rounded-xl px-1 py-2 text-[13px] whitespace-nowrap sm:px-4 sm:text-[14px] ${aktif ? 'bg-white font-semibold text-dinas' : 'text-white/70 hover:bg-white/[0.06] hover:text-white'}`}
                  >
                    {p.label}
                  </button>
                )
              })}
            </div>

            <div className="relative w-full sm:w-auto">
              <button
                onClick={() => buka('rentang')}
                aria-expanded={pop === 'rentang'}
                className="angka flex h-11 w-full items-center gap-2 rounded-2xl bg-white/[0.08] px-4 text-[14px] font-medium ring-1 ring-white/10 hover:bg-white/[0.14]"
              >
                <CalendarBlank size={17} className="text-white/60" /> {formatRentang(dari, sampai)}
              </button>
              {pop === 'rentang' && (
                <div className="absolute top-full left-0 z-30 mt-2">
                  <PopoverRentang
                    dari={dari}
                    sampai={sampai}
                    onTerapkan={(d, s) =>
                      ubahFilter(() => {
                        setPreset(null)
                        setPeriode({
                          dari: d,
                          sampai: s,
                          label: formatRentang(d, s),
                        })
                        setPop(null)
                      })
                    }
                  />
                </div>
              )}
            </div>

            <div className="relative w-full sm:w-auto">
              <button
                onClick={() => buka('satpam')}
                aria-expanded={pop === 'satpam'}
                className="flex h-11 w-full items-center justify-between gap-6 rounded-2xl bg-white/[0.08] px-4 text-[14px] font-medium ring-1 ring-white/10 hover:bg-white/[0.14]"
              >
                {satpamDipilih?.nama ?? semuaPetugas} <CaretDown size={14} className="text-white/60" />
              </button>
              {pop === 'satpam' && (
                <div className="absolute top-full left-0 z-30 mt-2">
                  <PopoverSatpam
                    labelSemua={semuaPetugas}
                    daftar={daftarSatpam}
                    dipilih={userId}
                    onPilih={(id) =>
                      ubahFilter(() => {
                        setUserId(id)
                        setPop(null)
                      })
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          className="mt-7 grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-6 overflow-hidden rounded-b-[28px] border-t border-white/10 bg-white/10"
          role="radiogroup"
          aria-label="Saring menurut status"
        >
          {SARINGAN.map((s) => {
            const aktif = s.id === saring
            return (
              <button
                key={s.id}
                role="radio"
                aria-checked={aktif}
                onClick={() => ubahFilter(() => setSaring(s.id))}
                className={`px-5 py-4 text-left sm:px-6 sm:py-5 ${
                  aktif ? 'bg-[#243660] shadow-[inset_0_-3px_0_var(--color-kuningan)]' : 'bg-dinas/95 hover:bg-[#1c2c4f]'
                }`}
              >
                <p className={`text-[13px] ${aktif ? 'text-white' : 'text-white/60'}`}>{s.label}</p>
                <p
                  className={`angka mt-1 text-[24px] leading-none sm:text-[28px] font-semibold tracking-[-0.03em] ${s.warna ?? 'text-white'}`}
                >
                  {siap ? semua.filter(s.cocok).length : <Tulang gelap className="mt-0.5 h-6 w-10" />}
                </p>
              </button>
            )
          })}
        </div>
      </section>

      {errorMuat && (
        <div role="alert" className="mt-4 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {errorMuat}</p>
          <button
            onClick={() => muat()}
            className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas hover:bg-kertas"
          >
            Coba lagi
          </button>
        </div>
      )}
      {info && (
        <p role="status" className="mt-4 rounded-[20px] bg-aman-muda px-5 py-4 text-[14px] font-medium text-aman">
          {info}
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">
          {saring === 'semua' ? 'Absensi' : aturan.label}
          <span className="ml-2 text-[14px] font-normal text-redup">{formatRentang(dari, sampai)}</span>
        </h2>
        {siap && tersaring.length > 0 && (
          <div className="flex items-center gap-3">
            <p className="angka text-[13px] text-redup">
              {hal * PER_HALAMAN + 1}–{Math.min((hal + 1) * PER_HALAMAN, tersaring.length)} dari {tersaring.length}
            </p>
            <div className="flex gap-1.5">
              <button
                onClick={() => setHalaman(hal - 1)}
                disabled={hal === 0}
                aria-label="Halaman sebelumnya"
                className="grid size-10 place-items-center rounded-xl bg-white text-dinas shadow-halus ring-1 ring-garis enabled:hover:bg-kertas disabled:opacity-40"
              >
                <CaretLeft size={16} weight="bold" />
              </button>
              <button
                onClick={() => setHalaman(hal + 1)}
                disabled={hal >= jumlahHalaman - 1}
                aria-label="Halaman berikutnya"
                className="grid size-10 place-items-center rounded-xl bg-white text-dinas shadow-halus ring-1 ring-garis enabled:hover:bg-kertas disabled:opacity-40"
              >
                <CaretRight size={16} weight="bold" />
              </button>
            </div>
          </div>
        )}
      </div>

      {!siap && !errorMuat && (
        <div className="mt-3">
          <KerangkaTabel baris={8} />
        </div>
      )}

      {siap && tersaring.length === 0 && (
        <div className="mt-3">
          <Kosong
            ikon={ClipboardText}
            judul={saring === 'semua' ? 'Belum ada absensi' : `Tidak ada absensi "${aturan.label.toLowerCase()}"`}
            keterangan="Coba pilih periode lain atau petugas lain."
          />
        </div>
      )}

      {siap && dipilih && (
        <div className={`mt-3 grid grid-cols-1 items-start gap-6 ${lebar ? 'lg:grid-cols-[1fr_340px]' : ''}`}>
          <TabelAbsensi kelompok={kelompok} dipilih={lebar ? dipilih.id : undefined} onPilih={lebar ? setDipilihId : setPopupId} />
          {/* Tabel bisa jauh lebih panjang dari panel; panel ikut terlihat saat digulir */}
          {lebar && <div className="sticky top-24">{isiDetail(dipilih, false)}</div>}
        </div>
      )}

      {!lebar && barisPopup && (
        <Lembar label={`Detail absensi ${barisPopup.nama}`} onTutup={() => setPopupId(null)}>
          {isiDetail(barisPopup, true)}
        </Lembar>
      )}

      {dikoreksi && (
        <DialogKoreksi
          nama={dikoreksi.nama}
          keterangan={`Shift ${dikoreksi.nama_shift}, ${formatTanggalPendek(dikoreksi.tanggal_dinas)}`}
          shift={{ id: dikoreksi.shift_id, nama: dikoreksi.nama_shift }}
          peran={peran}
          jamDatang={dikoreksi.jam_datang}
          jamPulang={dikoreksi.jam_pulang}
          alasanLama={dikoreksi.alasan_koreksi}
          onTutup={() => setDikoreksi(null)}
          onSimpan={async (nilai) => {
            await koreksiAbsensi(dikoreksi.id, nilai)
            setDikoreksi(null)
            setInfo(
              `Absensi ${dikoreksi.nama} ${formatTanggalPendek(dikoreksi.tanggal_dinas)} sudah dikoreksi. Status dihitung ulang otomatis.`,
            )
            setDipilihId(dikoreksi.id)
            await muat(true)
          }}
        />
      )}
    </AdminLayout>
  )
}
