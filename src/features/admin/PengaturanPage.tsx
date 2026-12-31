import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Crosshair } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { PetaLokasi } from './components/PetaLokasi'
import { kelasKolom, kelasTombolSekunder, kelasTombolUtama } from '../../components/ui/Dialog'
import { ambilLokasiAktif, bacaKoordinat, simpanLokasi } from '../../lib/lokasi'
import { simpanShift } from '../../lib/shift'
import { ambilDaftarShift } from '../../lib/satpam'
import { ambilArea, simpanArea } from '../../lib/area'
import { NAMA_PERAN } from '../../lib/peran'
import { ambilPosisi } from '../../lib/geo'
import { NAMA_INSTANSI } from '../../lib/instansi'
import type { AreaKerja, Lokasi, Shift } from '../../types/database'
import { Tulang } from '../../components/ui/Kerangka'
import { useKonfirmasi } from '../../components/ui/Konfirmasi'

const kartu = 'rounded-[20px] bg-white p-4 shadow-halus ring-1 ring-garis sm:p-6'
// Isian di dalam tabel shift (tanpa margin atas & lebar penuh seperti kelasKolom)
const kolomTabel = 'h-11 rounded-xl border-0 bg-kertas px-3 text-[15px] text-tinta'
const teksKoordinat = (lat: number, lng: number) => `${lat.toFixed(6)}, ${lng.toFixed(6)}`

function Kolom({ label, catatan, children }: { label: string; catatan?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-redup">{label}</span>
      {children}
      {catatan && <span className="mt-1 block text-[12.5px] text-redup">{catatan}</span>}
    </label>
  )
}

function Pesan({ error, info }: { error: string | null; info: string | null }) {
  if (error)
    return (
      <p role="alert" className="rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
        {error}
      </p>
    )
  if (info)
    return (
      <p role="status" className="rounded-xl bg-aman-muda px-4 py-3 text-[14px] font-medium text-aman">
        {info}
      </p>
    )
  return null
}

/** F-16 & F-17: titik kantor + radius, jam shift satpam, jam kerja & area Cleaning Service */
export default function PengaturanPage() {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()
  const [lokasi, setLokasi] = useState<Lokasi | null | undefined>(undefined)
  const [shifts, setShifts] = useState<Shift[] | null>(null)
  const [areas, setAreas] = useState<AreaKerja[] | null>(null)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)

  const muat = useCallback(async () => {
    try {
      const [l, s, k, a] = await Promise.all([ambilLokasiAktif(), ambilDaftarShift('satpam'), ambilDaftarShift('cs'), ambilArea(true)])
      setLokasi(l)
      setShifts([...s, ...k])
      setAreas(a)
      setErrorMuat(null)
    } catch (e) {
      setErrorMuat((e as Error).message)
    }
  }, [])

  useEffect(() => {
    muat()
  }, [muat])

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  return (
    <AdminLayout aktif="pengaturan" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.03em] text-dinas sm:text-[30px]">Pengaturan</h1>
      <p className="mt-1 text-[14px] text-redup">Titik kantor, jam kerja, dan area. Perubahan langsung berlaku di HP petugas.</p>

      {errorMuat && (
        <div role="alert" className="mt-6 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {errorMuat}</p>
          <button onClick={muat} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas">
            Coba lagi
          </button>
        </div>
      )}

      {lokasi === undefined && !errorMuat && (
        <section className={`${kartu} mt-6`} aria-hidden="true">
          <Tulang className="h-5 w-32" />
          <Tulang className="mt-2 h-3.5 w-full max-w-80" />
          <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
            <Tulang className="h-[320px] rounded-2xl sm:h-[420px] lg:h-[520px]" />
            <div className="space-y-5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <Tulang className="h-3.5 w-24" />
                  <Tulang className="mt-2 h-11 w-full rounded-xl" />
                </div>
              ))}
              <Tulang className="h-11 w-full rounded-xl" />
            </div>
          </div>
        </section>
      )}
      {lokasi === null && (
        <p className={`${kartu} mt-6 text-[15px] text-redup`}>Belum ada titik kantor. Jalankan supabase/seed.sql di SQL Editor Supabase.</p>
      )}
      {lokasi && <KartuLokasi key={lokasi.id} lokasi={lokasi} onTersimpan={setLokasi} />}

      {shifts && (['satpam', 'cs'] as const).map((peran) => (
        <section key={peran} className={`${kartu} mt-6`}>
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">{peran === 'cs' ? `Jam kerja ${NAMA_PERAN.cs}` : 'Shift satpam'}</h2>
          <p className="mt-0.5 text-[13px] text-redup">
            {peran === 'cs'
              ? 'Satu shift, pagi sampai sore. Datang lewat toleransi tercatat terlambat.'
              : 'Satpam memilih shift saat absen datang dan bisa absen 24 jam; yang lewat toleransi tercatat terlambat.'}{' '}
            Perubahan berlaku untuk absen berikutnya.
          </p>
          <div className="mt-4 divide-y divide-garis">
            {shifts.filter((s) => s.peran === peran).map((s) => (
              <BarisShift key={s.id} shift={s} onTersimpan={(baru) => setShifts((l) => l?.map((x) => (x.id === baru.id ? baru : x)) ?? null)} />
            ))}
          </div>
        </section>
      ))}

      {areas && <KartuArea areas={areas} onTersimpan={async () => setAreas(await ambilArea(true))} />}
    </AdminLayout>
  )
}

/** Area yang dibersihkan Cleaning Service. Area tidak dihapus, hanya dinonaktifkan, supaya laporan lama tetap utuh. */
function KartuArea({ areas, onTersimpan }: { areas: AreaKerja[]; onTersimpan: () => Promise<void> }) {
  const [baru, setBaru] = useState('')
  const [proses, setProses] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  async function simpan(p: Parameters<typeof simpanArea>[0], pesan: string): Promise<boolean> {
    setProses(true)
    setError(null)
    setInfo(null)
    try {
      await simpanArea(p)
      await onTersimpan()
      setInfo(pesan)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    } finally {
      setProses(false)
    }
  }

  return (
    <section className={`${kartu} mt-6`}>
      <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Area kerja {NAMA_PERAN.cs}</h2>
      <p className="mt-0.5 text-[13px] text-redup">Daftar ini tampil di HP petugas. Area yang dinonaktifkan hilang dari HP, tetapi laporannya tetap ada.</p>
      <ul className="mt-4 divide-y divide-garis">
        {areas.map((a) => (
          <BarisArea key={a.id} area={a} proses={proses} onSimpan={simpan} />
        ))}
      </ul>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          const urutan = Math.max(0, ...areas.map((a) => a.urutan)) + 1
          if (await simpan({ nama: baru, aktif: true, urutan }, `Area ${baru.trim()} ditambahkan.`)) setBaru('')
        }}
        className="mt-4 flex flex-col gap-3 border-t border-garis pt-4 sm:flex-row"
      >
        <input
          value={baru}
          onChange={(e) => setBaru(e.target.value)}
          aria-label="Nama area baru"
          placeholder="Nama area baru, contoh: Toilet lantai 2"
          className={`${kolomTabel} w-full sm:flex-1`}
        />
        <button type="submit" disabled={proses || !baru.trim()} className={kelasTombolUtama}>
          Tambah area
        </button>
      </form>
      {(error || info) && (
        <div className="mt-3">
          <Pesan error={error} info={info} />
        </div>
      )}
    </section>
  )
}

function BarisArea(props: { area: AreaKerja; proses: boolean; onSimpan: (p: Parameters<typeof simpanArea>[0], pesan: string) => Promise<boolean> }) {
  const { area, proses } = props
  const [nama, setNama] = useState(area.nama)
  const berubah = nama.trim() !== area.nama
  return (
    <li className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center">
      <input
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        aria-label={`Nama area ${area.nama}`}
        className={`${kolomTabel} w-full sm:flex-1 ${area.aktif ? '' : 'text-redup line-through'}`}
      />
      <div className="flex gap-3 [&>button]:flex-1 sm:[&>button]:flex-none">
        {berubah && (
          <button
            type="button"
            disabled={proses || !nama.trim()}
            onClick={() => props.onSimpan({ ...area, nama }, `Nama area diganti menjadi ${nama.trim()}.`)}
            className={kelasTombolUtama}
          >
            Simpan nama
          </button>
        )}
        <button
          type="button"
          disabled={proses}
          onClick={() => props.onSimpan({ ...area, aktif: !area.aktif }, `Area ${area.nama} ${area.aktif ? 'dinonaktifkan' : 'diaktifkan lagi'}.`)}
          className={`${kelasTombolSekunder} sm:w-32`}
        >
          {area.aktif ? 'Nonaktifkan' : 'Aktifkan'}
        </button>
      </div>
    </li>
  )
}

function KartuLokasi({ lokasi, onTersimpan }: { lokasi: Lokasi; onTersimpan: (l: Lokasi) => void }) {
  const [nama, setNama] = useState(lokasi.nama)
  const [lat, setLat] = useState(lokasi.latitude)
  const [lng, setLng] = useState(lokasi.longitude)
  const [teks, setTeks] = useState(teksKoordinat(lokasi.latitude, lokasi.longitude))
  const [radius, setRadius] = useState(String(lokasi.radius_meter))
  const [akurasi, setAkurasi] = useState(String(lokasi.akurasi_maks_meter))
  const [mode, setMode] = useState(lokasi.mode_luar_radius)
  const [kunciPusat, setKunciPusat] = useState(0)

  const [cariGps, setCariGps] = useState(false)
  const [catatanGps, setCatatanGps] = useState<string | null>(null)
  const [errorKoordinat, setErrorKoordinat] = useState<string | null>(null)
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const konfirmasiLokasi = useKonfirmasi()

  const pindah = useCallback((la: number, ln: number, pusatkan = false) => {
    setLat(la)
    setLng(ln)
    setTeks(teksKoordinat(la, ln))
    setErrorKoordinat(null)
    setInfo(null)
    if (pusatkan) setKunciPusat((k) => k + 1)
  }, [])
  const geserDiPeta = useCallback((la: number, ln: number) => pindah(la, ln), [pindah])

  function terapkanTeks() {
    const k = bacaKoordinat(teks)
    if (!k) {
      setErrorKoordinat('Tulis seperti -6.175392, 106.827153 (bisa disalin dari Google Maps).')
      return
    }
    if (k.lat !== lat || k.lng !== lng) pindah(k.lat, k.lng, true)
  }

  async function pakaiGps() {
    setCariGps(true)
    setCatatanGps(null)
    setError(null)
    try {
      const p = await ambilPosisi()
      pindah(p.lat, p.lng, true)
      const a = Math.round(p.akurasi)
      setCatatanGps(
        a > 30
          ? `Akurasi GPS ±${a} m, kurang tepat. Geser penanda ke titik yang benar bila perlu.`
          : `Titik diambil dari GPS perangkat ini (akurasi ±${a} m).`,
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setCariGps(false)
    }
  }

  const radiusAngka = Number(radius)
  const akurasiAngka = Number(akurasi)
  const berubah =
    nama.trim() !== lokasi.nama ||
    lat !== lokasi.latitude ||
    lng !== lokasi.longitude ||
    radiusAngka !== lokasi.radius_meter ||
    akurasiAngka !== lokasi.akurasi_maks_meter ||
    mode !== lokasi.mode_luar_radius

  async function simpan() {
    const ya = await konfirmasiLokasi.tanya({
      judul: 'Simpan titik kantor?',
      pesan: `Area absen semua petugas berubah ke titik ini dengan radius ${radiusAngka} m.`,
      ya: 'Simpan lokasi',
    })
    if (!ya) return
    setMenyimpan(true)
    setError(null)
    setInfo(null)
    try {
      const isian = { nama, latitude: lat, longitude: lng, radius_meter: radiusAngka, akurasi_maks_meter: akurasiAngka, mode_luar_radius: mode }
      await simpanLokasi(lokasi.id, isian)
      onTersimpan({ ...lokasi, ...isian, nama: nama.trim() })
      setInfo('Titik kantor tersimpan. Petugas yang sedang membuka aplikasi perlu memuat ulang halaman.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <section className={`${kartu} mt-6`}>
      <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Titik kantor</h2>
      <p className="mt-0.5 text-[13px] text-redup">Geser penanda atau klik peta. Petugas hanya bisa absen di dalam lingkaran.</p>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
        <div className="h-[320px] sm:h-[420px] lg:h-[520px]">
          <PetaLokasi lat={lat} lng={lng} radius={radiusAngka > 0 ? radiusAngka : 0} kunciPusat={kunciPusat} onUbah={geserDiPeta} />
        </div>

        <div className="flex flex-col gap-4">
          <Kolom label="Nama lokasi">
            <input value={nama} onChange={(e) => (setNama(e.target.value), setInfo(null))} className={kelasKolom} />
          </Kolom>

          <div>
            <Kolom
              label="Koordinat"
              catatan={errorKoordinat ? <span className="text-bahaya">{errorKoordinat}</span> : 'Bisa ditempel dari Google Maps, lalu tekan Enter.'}
            >
              <input
                value={teks}
                onChange={(e) => (setTeks(e.target.value), setErrorKoordinat(null))}
                onBlur={terapkanTeks}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), terapkanTeks())}
                spellCheck={false}
                className={`angka ${kelasKolom}`}
              />
            </Kolom>
            <button
              type="button"
              onClick={pakaiGps}
              disabled={cariGps}
              className={`${kelasTombolSekunder} mt-2 flex w-full items-center justify-center gap-2`}
            >
              <Crosshair size={18} /> {cariGps ? 'Mencari posisi…' : 'Pakai lokasi saya sekarang'}
            </button>
            {catatanGps && <p className="mt-1.5 text-[12.5px] text-redup">{catatanGps}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Kolom label="Radius (m)">
              <input
                type="number"
                min={10}
                step={5}
                value={radius}
                onChange={(e) => (setRadius(e.target.value), setInfo(null))}
                className={`angka ${kelasKolom}`}
              />
            </Kolom>
            <Kolom label="Akurasi GPS maks. (m)">
              <input
                type="number"
                min={5}
                step={5}
                value={akurasi}
                onChange={(e) => (setAkurasi(e.target.value), setInfo(null))}
                className={`angka ${kelasKolom}`}
              />
            </Kolom>
          </div>

          <div>
            <p className="text-[13px] font-medium text-redup">Bila petugas di luar area</p>
            <div className="mt-1.5 grid grid-cols-2 rounded-2xl bg-kertas p-1" role="radiogroup" aria-label="Bila petugas di luar area">
              {(['tolak', 'tandai'] as const).map((m) => {
                const aktif = m === mode
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={aktif}
                    onClick={() => (setMode(m), setInfo(null))}
                    className={`rounded-xl py-2 text-[14px] ${aktif ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup hover:text-tinta'}`}
                  >
                    {m === 'tolak' ? 'Tolak' : 'Tandai'}
                  </button>
                )
              })}
            </div>
            <p className="mt-1.5 text-[12.5px] text-redup">
              {mode === 'tolak'
                ? 'Absen di luar area tidak bisa dikirim.'
                : 'Absen di luar area tetap diterima, lalu diberi tanda di laporan.'}
            </p>
          </div>

          <div className="mt-auto space-y-3">
            <Pesan error={error} info={info} />
            <button type="button" onClick={simpan} disabled={menyimpan || !berubah} className={`${kelasTombolUtama} w-full`}>
              {menyimpan ? 'Menyimpan…' : berubah ? 'Simpan lokasi' : 'Tersimpan'}
            </button>
          </div>
        </div>
      </div>
      {konfirmasiLokasi.elemen}
    </section>
  )
}

function BarisShift({ shift, onTersimpan }: { shift: Shift; onTersimpan: (s: Shift) => void }) {
  const [nama, setNama] = useState(shift.nama)
  const [mulai, setMulai] = useState(shift.jam_mulai.slice(0, 5))
  const [selesai, setSelesai] = useState(shift.jam_selesai.slice(0, 5))
  const [toleransi, setToleransi] = useState(String(shift.toleransi_menit))
  const [tutup, setTutup] = useState(String(shift.tutup_setelah_menit))
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const konfirmasiShift = useKonfirmasi()

  const berubah =
    nama.trim() !== shift.nama ||
    mulai !== shift.jam_mulai.slice(0, 5) ||
    selesai !== shift.jam_selesai.slice(0, 5) ||
    Number(toleransi) !== shift.toleransi_menit ||
    Number(tutup) !== shift.tutup_setelah_menit
  const lintasHari = !!mulai && !!selesai && selesai <= mulai

  const ubah = (fn: (v: string) => void) => (e: { target: { value: string } }) => {
    fn(e.target.value)
    setInfo(null)
    setError(null)
  }

  async function simpan() {
    const ya = await konfirmasiShift.tanya({
      judul: `Simpan shift ${nama.trim() || shift.nama}?`,
      pesan: `Jam ${mulai}–${selesai}${lintasHari ? ' (selesai besoknya)' : ''}, toleransi ${toleransi} menit. Berlaku untuk absen berikutnya.`,
      ya: 'Simpan shift',
    })
    if (!ya) return
    setMenyimpan(true)
    setError(null)
    setInfo(null)
    try {
      const isian = {
        nama,
        jam_mulai: mulai,
        jam_selesai: selesai,
        toleransi_menit: Number(toleransi),
        tutup_setelah_menit: Number(tutup),
      }
      await simpanShift(shift.id, isian)
      onTersimpan({ ...shift, ...isian, nama: nama.trim(), jam_mulai: `${mulai}:00`, jam_selesai: `${selesai}:00`, lintas_hari: lintasHari })
      setInfo(`Shift ${nama.trim()} tersimpan.`)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setMenyimpan(false)
    }
  }

  const kolomMenit = (label: string, nilai: string, set: (v: string) => void) => (
    <Kolom label={label}>
      <input type="number" min={0} inputMode="numeric" value={nilai} onChange={ubah(set)} className={`angka ${kolomTabel} mt-1.5 w-full`} />
    </Kolom>
  )

  return (
    <div className="py-4 first:pt-0 last:pb-0">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_150px_150px_1fr_1.3fr_160px] lg:items-end">
        <div className="col-span-2 sm:col-span-1">
          <Kolom label="Nama shift">
            <input value={nama} onChange={ubah(setNama)} className={`${kolomTabel} mt-1.5 w-full`} />
          </Kolom>
        </div>
        <Kolom label="Jam mulai">
          <input type="time" value={mulai} onChange={ubah(setMulai)} className={`angka ${kolomTabel} mt-1.5 w-full`} />
        </Kolom>
        <Kolom label={lintasHari ? 'Jam selesai (besoknya)' : 'Jam selesai'}>
          <input type="time" value={selesai} onChange={ubah(setSelesai)} className={`angka ${kolomTabel} mt-1.5 w-full`} />
        </Kolom>
        {kolomMenit('Toleransi terlambat (menit)', toleransi, setToleransi)}
        {kolomMenit('Tandai tidak absen pulang setelah (menit)', tutup, setTutup)}
        <div className="col-span-2 sm:col-span-3 lg:col-span-1">
          <button type="button" onClick={simpan} disabled={menyimpan || !berubah} className={`${kelasTombolUtama} w-full`}>
            {menyimpan ? 'Menyimpan…' : `Simpan shift ${shift.nama}`}
          </button>
        </div>
      </div>
      {(error || info) && (
        <div className="mt-3">
          <Pesan error={error} info={info} />
        </div>
      )}
      {konfirmasiShift.elemen}
    </div>
  )
}
