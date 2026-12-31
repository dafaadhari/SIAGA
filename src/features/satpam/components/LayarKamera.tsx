import { useEffect, useRef, useState } from 'react'
import { CameraRotate, X } from '@phosphor-icons/react'
import { DiagramRadius } from '../../../components/ui/DiagramRadius'
import { ambilFotoBercap, bukaKamera, tutupKamera, type ArahKamera } from '../../../lib/kamera'
import { jarakMeter, pantauPosisi, type Posisi } from '../../../lib/geo'
import { formatJamDetik, formatTanggalCap, waktuServerSekarang } from '../../../lib/waktu'
import type { JenisFoto, StatusSaya } from '../../../types/database'

export interface HasilJepret {
  blob: Blob
  dataUrl: string
  posisi: Posisi
  jarak: number
}

type Lokasi = NonNullable<StatusSaya['lokasi']>

/**
 * Layar kamera sebelum jepret (latar biru dinas, sama dengan TinjauFoto).
 * Kamera & GPS dibuka bersamaan; tombol jepret aktif setelah akurasi cukup dan
 * (kecuali mode 'tandai') posisi di dalam radius. Validasi yang sah tetap di server.
 * Foto kegiatan & area: kamera belakang (bisa dibalik), cukup lokasi terbaca, tanpa syarat radius.
 */
export function LayarKamera(props: {
  jenis: JenisFoto
  nama: string
  lokasi: Lokasi
  /** Area yang difoto (Cleaning Service); fotoSebelum tampil kecil sebagai acuan posisi */
  area?: { nama: string; fotoSebelum: string | null }
  onBatal: () => void
  onJepret: (hasil: HasilJepret) => void
}) {
  const { lokasi } = props
  const videoRef = useRef<HTMLVideoElement>(null)
  const [percobaan, setPercobaan] = useState(0)
  const [videoSiap, setVideoSiap] = useState(false)
  const [errorKamera, setErrorKamera] = useState<string | null>(null)
  const [posisi, setPosisi] = useState<Posisi | null>(null)
  const [errorGps, setErrorGps] = useState<string | null>(null)
  const [memotret, setMemotret] = useState(false)
  const { area } = props
  const absen = props.jenis === 'datang' || props.jenis === 'pulang'
  const [arah, setArah] = useState<ArahKamera>(absen ? 'user' : 'environment')

  // Kamera. Dibuka lewat setTimeout supaya pasang-copot ganda StrictMode tidak membuka dua stream.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let batal = false
    let stream: MediaStream | null = null
    setVideoSiap(false)
    setErrorKamera(null)
    const t = setTimeout(() => {
      bukaKamera(video, arah)
        .then((s) => {
          if (batal) return tutupKamera(s)
          stream = s
          setVideoSiap(true)
        })
        .catch((e: Error) => !batal && setErrorKamera(e.message))
    }, 0)
    return () => {
      batal = true
      clearTimeout(t)
      tutupKamera(stream)
      video.srcObject = null
    }
  }, [percobaan, arah])

  // GPS
  useEffect(() => {
    return pantauPosisi(
      (p) => {
        setPosisi(p)
        setErrorGps(null)
      },
      (e) => setErrorGps(e.message),
    )
  }, [])

  const jarak = posisi ? jarakMeter(posisi.lat, posisi.lng, lokasi.latitude, lokasi.longitude) : null
  const akurat = posisi != null && posisi.akurasi <= lokasi.akurasi_maks_meter
  const dalam = jarak != null && jarak <= lokasi.radius_meter
  const bolehJepret = absen
    ? videoSiap && akurat && (dalam || lokasi.mode_luar_radius === 'tandai') && !memotret
    : videoSiap && posisi != null && !memotret

  let judul: string
  let rincian: string
  let warnaJudul: string
  if (!posisi) {
    judul = errorGps ? 'Lokasi belum terbaca' : 'Mencari sinyal GPS…'
    rincian = errorGps ?? 'Pastikan GPS HP menyala'
    warnaJudul = errorGps ? 'text-[#ff9aa1]' : 'text-white'
  } else if (!absen) {
    judul = area?.nama ?? 'Lokasi tercatat'
    rincian = `${Math.round(jarak!)} m dari titik kantor, akurasi GPS ±${Math.round(posisi.akurasi)} m`
    warnaJudul = 'text-white'
  } else if (!akurat) {
    judul = 'Sinyal GPS belum akurat'
    rincian = `Akurasi ±${Math.round(posisi.akurasi)} m, tunggu sampai ±${lokasi.akurasi_maks_meter} m atau pindah ke area terbuka`
    warnaJudul = 'text-[#f2c06b]'
  } else if (!dalam) {
    judul = 'Di luar area kantor'
    rincian =
      lokasi.mode_luar_radius === 'tandai'
        ? `${Math.round(jarak!)} m dari titik kantor, absen tetap dicatat dengan tanda`
        : `${Math.round(jarak!)} m dari titik kantor, batas ${lokasi.radius_meter} m`
    warnaJudul = lokasi.mode_luar_radius === 'tandai' ? 'text-[#f2c06b]' : 'text-[#ff9aa1]'
  } else {
    judul = 'Di dalam area kantor'
    rincian = `${Math.round(jarak!)} m dari titik kantor, akurasi GPS ±${Math.round(posisi.akurasi)} m`
    warnaJudul = 'text-[#5fd39a]'
  }

  async function jepret() {
    const video = videoRef.current
    if (!video || !posisi || jarak == null) return
    setMemotret(true)
    try {
      const sekarang = waktuServerSekarang()
      const hasil = await ambilFotoBercap(video, {
        nama: area ? `${props.nama}, ${area.nama}` : props.nama,
        jenis: props.jenis.toUpperCase() as Uppercase<JenisFoto>,
        tanggal: formatTanggalCap(sekarang),
        jam: formatJamDetik(sekarang),
        lat: posisi.lat,
        lng: posisi.lng,
        akurasi: posisi.akurasi,
        jarak,
        lokasi: lokasi.nama,
      }, { cermin: arah === 'user' })
      props.onJepret({ ...hasil, posisi, jarak })
    } catch (e) {
      setErrorKamera((e as Error).message)
      setMemotret(false)
    }
  }

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-dinas">
      <header className="flex items-center justify-between px-4 py-3 text-white">
        <button onClick={props.onBatal} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] text-white/80 hover:bg-white/10 hover:text-white">
          <X size={18} weight="bold" /> Batal
        </button>
        <h1 className="text-[15px] font-semibold">{judulLayar(props.jenis)}</h1>
        {!absen ? (
          <button
            onClick={() => setArah((a) => (a === 'user' ? 'environment' : 'user'))}
            className="flex min-h-11 w-[70px] items-center justify-end rounded-lg px-2 text-white/80 hover:bg-white/10 hover:text-white"
            aria-label={arah === 'user' ? 'Pakai kamera belakang' : 'Pakai kamera depan'}
            title="Balik kamera"
          >
            <CameraRotate size={22} />
          </button>
        ) : (
          <span className="w-[70px]" aria-hidden="true" />
        )}
      </header>

      <div className="relative mx-4 min-h-[240px] flex-1 overflow-hidden rounded-[22px] bg-black/25">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`size-full object-cover ${arah === 'user' ? 'scale-x-[-1]' : ''}`}
          aria-label={arah === 'user' ? 'Pratinjau kamera depan' : 'Pratinjau kamera belakang'}
        />
        {!videoSiap && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            {errorKamera ? (
              <div>
                <p className="text-[15px] font-medium text-white">{errorKamera}</p>
                <button
                  onClick={() => setPercobaan((n) => n + 1)}
                  className="mt-4 h-11 rounded-xl bg-white px-5 text-[15px] font-semibold text-dinas hover:bg-kertas"
                >
                  Coba lagi
                </button>
              </div>
            ) : (
              <p className="text-[15px] text-white/60">Membuka kamera…</p>
            )}
          </div>
        )}
        {area?.fotoSebelum && (
          <figure className="absolute top-3 left-3 w-[92px] overflow-hidden rounded-xl ring-2 ring-white">
            <img src={area.fotoSebelum} alt={`Foto ${area.nama} sebelum dibersihkan`} className="aspect-[3/4] w-full object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-[#0a1224]/65 py-1 text-center text-[12.5px] font-medium text-white">Sebelum</figcaption>
          </figure>
        )}
        {area && videoSiap && (
          <p className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-full bg-[#0a1224]/65 px-4 py-2 text-center text-[13px] font-medium text-white">
            {props.jenis === 'sesudah' ? 'Ambil dari posisi yang sama' : 'Foto area sebelum dibersihkan'}
          </p>
        )}
        {videoSiap && errorKamera && (
          <p role="alert" className="absolute inset-x-3 top-3 rounded-xl bg-bahaya-muda px-4 py-2.5 text-[14px] font-medium text-bahaya">
            {errorKamera}
          </p>
        )}
      </div>

      <div className="mx-4 mt-4 flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10" aria-live="polite">
        <span className="shrink-0">
          {jarak != null ? (
            <DiagramRadius jarak={jarak} radius={lokasi.radius_meter} ukuran={52} />
          ) : (
            <span className="block size-[52px] rounded-full bg-white/10" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <p className={`text-[15px] font-semibold ${warnaJudul}`}>{judul}</p>
          <p className="angka text-[13px] text-white/60">{rincian}</p>
        </div>
      </div>

      <div className="flex justify-center pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          onClick={jepret}
          disabled={!bolehJepret}
          aria-label="Ambil foto"
          className="size-[76px] rounded-full bg-white ring-4 ring-kuningan ring-offset-4 ring-offset-dinas transition-transform enabled:hover:ring-[#cf9a3a] enabled:active:scale-95 disabled:opacity-35 motion-reduce:transition-none"
        />
      </div>
    </div>
  )
}

export function judulLayar(jenis: JenisFoto): string {
  return { datang: 'Absen Datang', pulang: 'Absen Pulang', kegiatan: 'Foto Kegiatan', sebelum: 'Foto sebelum', sesudah: 'Foto sesudah' }[jenis]
}
