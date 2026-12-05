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
import { ambilPosisi } from '../../lib/geo'
import { NAMA_INSTANSI } from '../../lib/instansi'
import type { Lokasi, Shift } from '../../types/database'

const kartu = 'rounded-[20px] bg-white p-6 shadow-halus ring-1 ring-garis'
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

/** F-16 & F-17: titik kantor + radius, dan jam shift */
export default function PengaturanPage() {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()
  const [lokasi, setLokasi] = useState<Lokasi | null | undefined>(undefined)
  const [shifts, setShifts] = useState<Shift[] | null>(null)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)

  const muat = useCallback(async () => {
    try {
      const [l, s] = await Promise.all([ambilLokasiAktif(), ambilDaftarShift()])
      setLokasi(l)
      setShifts(s)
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
      <h1 className="text-[30px] leading-tight font-semibold tracking-[-0.03em] text-dinas">Pengaturan</h1>
      <p className="mt-1 text-[14px] text-redup">Titik kantor dan jam shift. Perubahan langsung berlaku di HP satpam.</p>

      {errorMuat && (
        <div role="alert" className="mt-6 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {errorMuat}</p>
          <button onClick={muat} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas">
            Coba lagi
          </button>
        </div>
      )}

      {lokasi === undefined && !errorMuat && <p className="mt-6 text-[15px] text-redup">Memuat data…</p>}
      {lokasi === null && (
        <p className={`${kartu} mt-6 text-[15px] text-redup`}>Belum ada titik kantor. Jalankan supabase/seed.sql di SQL Editor Supabase.</p>
      )}
      {lokasi && <KartuLokasi key={lokasi.id} lokasi={lokasi} onTersimpan={setLokasi} />}

      {shifts && (
        <section className={`${kartu} mt-6`}>
          <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Shift</h2>
          <p className="mt-0.5 text-[13px] text-redup">
            Perubahan berlaku untuk absen berikutnya. Absensi yang sudah tercatat tetap memakai jadwal lamanya.
          </p>
          <table className="mt-4 w-full text-left text-[14px]">
            <thead className="text-[13px] text-redup">
              <tr className="[&>th]:pb-2 [&>th]:font-medium">
                <th className="w-[18%] pr-3">Nama shift</th>
                <th className="pr-3">Jam mulai</th>
                <th className="pr-3">Jam selesai</th>
                <th className="pr-3">Toleransi terlambat</th>
                <th className="pr-3">Absen datang dibuka</th>
                <th className="pr-3">Absen pulang ditutup</th>
                <th>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="[&>tr]:border-t [&>tr]:border-garis">
              {shifts.map((s) => (
                <BarisShift key={s.id} shift={s} onTersimpan={(baru) => setShifts((l) => l?.map((x) => (x.id === baru.id ? baru : x)) ?? null)} />
              ))}
            </tbody>
          </table>
        </section>
      )}
    </AdminLayout>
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
    setMenyimpan(true)
    setError(null)
    setInfo(null)
    try {
      const isian = { nama, latitude: lat, longitude: lng, radius_meter: radiusAngka, akurasi_maks_meter: akurasiAngka, mode_luar_radius: mode }
      await simpanLokasi(lokasi.id, isian)
      onTersimpan({ ...lokasi, ...isian, nama: nama.trim() })
      setInfo('Titik kantor tersimpan. Satpam yang sedang membuka aplikasi perlu memuat ulang halaman.')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setMenyimpan(false)
    }
  }

  return (
    <section className={`${kartu} mt-6`}>
      <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Titik kantor</h2>
      <p className="mt-0.5 text-[13px] text-redup">Geser penanda atau klik peta. Satpam hanya bisa absen di dalam lingkaran.</p>

      <div className="mt-4 grid grid-cols-[1fr_360px] gap-6">
        <div className="h-[520px]">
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
            <p className="text-[13px] font-medium text-redup">Bila satpam di luar area</p>
            <div className="mt-1.5 grid grid-cols-2 rounded-2xl bg-kertas p-1" role="radiogroup" aria-label="Bila satpam di luar area">
              {(['tolak', 'tandai'] as const).map((m) => {
                const aktif = m === mode
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={aktif}
                    onClick={() => (setMode(m), setInfo(null))}
                    className={`rounded-xl py-2 text-[14px] ${aktif ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup'}`}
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
    </section>
  )
}

function BarisShift({ shift, onTersimpan }: { shift: Shift; onTersimpan: (s: Shift) => void }) {
  const [nama, setNama] = useState(shift.nama)
  const [mulai, setMulai] = useState(shift.jam_mulai.slice(0, 5))
  const [selesai, setSelesai] = useState(shift.jam_selesai.slice(0, 5))
  const [toleransi, setToleransi] = useState(String(shift.toleransi_menit))
  const [buka, setBuka] = useState(String(shift.buka_sebelum_menit))
  const [tutup, setTutup] = useState(String(shift.tutup_setelah_menit))
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const berubah =
    nama.trim() !== shift.nama ||
    mulai !== shift.jam_mulai.slice(0, 5) ||
    selesai !== shift.jam_selesai.slice(0, 5) ||
    Number(toleransi) !== shift.toleransi_menit ||
    Number(buka) !== shift.buka_sebelum_menit ||
    Number(tutup) !== shift.tutup_setelah_menit
  const lintasHari = !!mulai && !!selesai && selesai <= mulai

  const ubah = (fn: (v: string) => void) => (e: { target: { value: string } }) => {
    fn(e.target.value)
    setInfo(null)
    setError(null)
  }

  async function simpan() {
    setMenyimpan(true)
    setError(null)
    setInfo(null)
    try {
      const isian = {
        nama,
        jam_mulai: mulai,
        jam_selesai: selesai,
        toleransi_menit: Number(toleransi),
        buka_sebelum_menit: Number(buka),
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

  const kolomMenit = (label: string, nilai: string, set: (v: string) => void, akhiran: string) => (
    <td className="py-3 pr-3 align-top">
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          value={nilai}
          onChange={ubah(set)}
          aria-label={`${label} shift ${shift.nama} (menit)`}
          className={`angka ${kolomTabel} w-20`}
        />
        <span className="text-[13px] whitespace-nowrap text-redup">{akhiran}</span>
      </div>
    </td>
  )

  return (
    <>
      <tr>
        <td className="py-3 pr-3 align-top">
          <input value={nama} onChange={ubah(setNama)} aria-label={`Nama shift ${shift.nama}`} className={`${kolomTabel} w-full`} />
        </td>
        <td className="py-3 pr-3 align-top">
          <input type="time" value={mulai} onChange={ubah(setMulai)} aria-label={`Jam mulai shift ${shift.nama}`} className={`angka ${kolomTabel} w-[120px]`} />
        </td>
        <td className="py-3 pr-3 align-top">
          <input type="time" value={selesai} onChange={ubah(setSelesai)} aria-label={`Jam selesai shift ${shift.nama}`} className={`angka ${kolomTabel} w-[120px]`} />
          {lintasHari && <p className="mt-1 text-[12.5px] text-redup">hari berikutnya</p>}
        </td>
        {kolomMenit('Toleransi terlambat', toleransi, setToleransi, 'menit')}
        {kolomMenit('Absen datang dibuka', buka, setBuka, 'menit sebelum')}
        {kolomMenit('Absen pulang ditutup', tutup, setTutup, 'menit setelah')}
        <td className="py-3 text-right align-top">
          <button type="button" onClick={simpan} disabled={menyimpan || !berubah} className={kelasTombolUtama}>
            {menyimpan ? 'Menyimpan…' : 'Simpan'}
          </button>
        </td>
      </tr>
      {(error || info) && (
        <tr className="!border-t-0">
          <td colSpan={7} className="pb-3">
            <Pesan error={error} info={info} />
          </td>
        </tr>
      )}
    </>
  )
}
