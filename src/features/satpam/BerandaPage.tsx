import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CaretRight, SignOut } from '@phosphor-icons/react'
import { Emblem } from '../../components/ui/Emblem'
import { KerangkaSatpam } from '../../components/ui/Kerangka'
import { useKonfirmasi } from '../../components/ui/Konfirmasi'
import type { NadaStatus } from '../../components/ui/StatusBadge'
import { useAuth } from '../auth/AuthProvider'
import { KartuDinas } from './components/KartuDinas'
import { CatatanHariIni } from './components/CatatanHariIni'
import { TombolAbsen } from './components/TombolAbsen'
import { KartuKegiatan } from './components/KartuKegiatan'
import { TinjauFoto } from './components/TinjauFoto'
import { LayarKamera, type HasilJepret } from './components/LayarKamera'
import { LayarBerhasil } from './components/LayarBerhasil'
import { ambilStatusSaya, kirimAbsen, kirimFotoKegiatan, urlFoto } from '../../lib/absen'
import { keadaanBeranda, type KeadaanBeranda } from '../../lib/jadwal'
import { labelDatang, labelPulang } from '../../lib/status'
import { formatJam, formatJamDetik, formatJamShift, formatTanggalPanjang, sapaan, tanggalWib } from '../../lib/waktu'
import { useJamServer } from '../../lib/useJamServer'
import type { Absensi, JenisAbsen, JenisFoto, StatusSaya } from '../../types/database'

type Layar = 'beranda' | 'kamera' | 'tinjau' | 'berhasil'

/** F-02 s.d. F-06: beranda satpam, kamera + GPS, tinjau foto, kirim, konfirmasi */
export default function BerandaPage() {
  const { keluar } = useAuth()
  const navigate = useNavigate()
  const sekarang = useJamServer()

  const [status, setStatus] = useState<StatusSaya | null>(null)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)

  const [layar, setLayar] = useState<Layar>('beranda')
  const [jenis, setJenis] = useState<JenisFoto>('datang')
  const [foto, setFoto] = useState<HasilJepret | null>(null)
  const [catatan, setCatatan] = useState('')
  const [mengirim, setMengirim] = useState(false)
  const [errorKirim, setErrorKirim] = useState<string | null>(null)
  const [hasil, setHasil] = useState<Absensi | null>(null)

  const muat = useCallback(async () => {
    try {
      setStatus(await ambilStatusSaya())
      setErrorMuat(null)
    } catch (e) {
      setErrorMuat((e as Error).message)
    }
  }, [])

  useEffect(() => {
    muat()
    // HP sering ditinggal lama di latar belakang: segarkan saat aplikasi dibuka lagi
    const segarkan = () => document.visibilityState === 'visible' && muat()
    document.addEventListener('visibilitychange', segarkan)
    return () => document.removeEventListener('visibilitychange', segarkan)
  }, [muat])

  const keadaan = status ? keadaanBeranda(status, sekarang) : null

  // Foto kecil di petak Datang/Pulang
  const pathDatang = keadaan?.absensi?.foto_datang ?? null
  const pathPulang = keadaan?.absensi?.foto_pulang ?? null
  const pathKegiatan = keadaan?.absensi?.foto_kegiatan ?? null
  const [fotoKecil, setFotoKecil] = useState<Record<string, string>>({})
  const konfirmasi = useKonfirmasi()
  useEffect(() => {
    for (const path of [pathDatang, pathPulang, pathKegiatan]) {
      if (!path) continue
      urlFoto(path).then((url) => url && setFotoKecil((f) => (f[path] ? f : { ...f, [path]: url })))
    }
  }, [pathDatang, pathPulang, pathKegiatan])

  async function keluarAkun() {
    const ya = await konfirmasi.tanya({
      judul: 'Keluar dari SIAGA?',
      pesan: 'Anda perlu masuk lagi dengan No. REG/KTA dan password untuk absen berikutnya.',
      ya: 'Keluar',
      nada: 'bahaya',
    })
    if (!ya) return
    await keluar()
    navigate('/login', { replace: true })
  }

  function mulaiAbsen(j: JenisFoto) {
    setJenis(j)
    setFoto(null)
    setCatatan('')
    setErrorKirim(null)
    setLayar('kamera')
  }

  async function kirim() {
    if (!foto) return
    setMengirim(true)
    setErrorKirim(null)
    try {
      const baris =
        jenis === 'kegiatan'
          ? await kirimFotoKegiatan({ foto: foto.blob, posisi: foto.posisi, catatan })
          : await kirimAbsen({ jenis, foto: foto.blob, posisi: foto.posisi, catatan })
      setHasil(baris)
      setLayar('berhasil')
    } catch (e) {
      setErrorKirim((e as Error).message)
    } finally {
      setMengirim(false)
    }
  }

  function kembaliKeBeranda() {
    setLayar('beranda')
    setFoto(null)
    setHasil(null)
    muat()
  }

  const shift = status?.shift ?? null
  const jamShift = shift ? `${formatJamShift(shift.jam_mulai)}–${formatJamShift(shift.jam_selesai)}` : ''

  // ---------- Layar kamera, tinjau, berhasil ----------

  if (layar === 'kamera' && status?.lokasi) {
    return (
      <LayarKamera
        jenis={jenis}
        nama={status.profil.nama}
        lokasi={status.lokasi}
        onBatal={() => setLayar('beranda')}
        onJepret={(h) => {
          setFoto(h)
          setLayar('tinjau')
        }}
      />
    )
  }

  if (layar === 'tinjau' && foto && status?.lokasi) {
    return (
      <div className="mx-auto max-w-md">
        <TinjauFoto
          jenis={jenis}
          fotoUrl={foto.dataUrl}
          jarak={foto.jarak}
          radius={status.lokasi.radius_meter}
          akurasi={foto.posisi.akurasi}
          catatan={catatan}
          onCatatan={setCatatan}
          onUlangi={() => {
            setErrorKirim(null)
            setLayar('kamera')
          }}
          onKirim={kirim}
          onBatal={() => setLayar('beranda')}
          mengirim={mengirim}
          pesanError={errorKirim}
        />
      </div>
    )
  }

  if (layar === 'berhasil' && hasil && foto) {
    return (
      <LayarBerhasil
        jenis={jenis}
        absensi={hasil}
        fotoUrl={foto.dataUrl}
        namaShift={shift?.nama ?? '-'}
        jamShift={jamShift}
        onKembali={kembaliKeBeranda}
      />
    )
  }

  // ---------- Beranda ----------

  // Kerangka saat data pertama dimuat (bukan teks "Memuat")
  if (!status && !errorMuat) return <KerangkaSatpam />

  const jamDetik = formatJamDetik(sekarang)
  const kartu = isiKartu(status, keadaan)
  const tombol = isiTombol(status, keadaan, sekarang)
  const a = keadaan?.absensi ?? null
  const ketDatang = a ? labelDatang(a) : null
  const ketPulang = a ? labelPulang(a) : null

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="flex items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-3">
          <Emblem className="size-9" />
          <div className="leading-tight">
            <p className="text-[13px] text-redup">{sapaan(sekarang)}</p>
            <p className="text-[19px] font-semibold tracking-[-0.02em] text-dinas">{status?.profil.nama ?? '…'}</p>
          </div>
        </div>
        <button
          onClick={keluarAkun}
          className="grid size-11 place-items-center rounded-full bg-white text-redup shadow-halus ring-1 ring-garis hover:bg-kertas hover:text-bahaya"
          aria-label="Keluar"
        >
          <SignOut size={18} />
        </button>
      </header>

      <div className="flex-1 space-y-4 px-5 pt-6 pb-40">
        {errorMuat && !status && (
          <div role="alert" className="rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis">
            <p className="text-[15px] font-semibold text-bahaya">Data belum termuat</p>
            <p className="mt-1 text-[14px] text-redup">{errorMuat}</p>
            <button onClick={muat} className="mt-4 h-11 rounded-xl bg-kertas px-5 text-[15px] font-semibold text-dinas hover:bg-[#e9ecf1]">
              Coba lagi
            </button>
          </div>
        )}

        <KartuDinas
          namaShift={shift?.nama ?? (status ? 'belum diatur' : '…')}
          jamShift={jamShift}
          jam={jamDetik.slice(0, 5)}
          detik={jamDetik.slice(6, 8)}
          tanggal={formatTanggalPanjang(sekarang)}
          status={kartu.teks}
          nadaStatus={kartu.nada}
          lokasi={status?.lokasi ? `Area ${status.lokasi.radius_meter} m` : ''}
        />

        <CatatanHariIni
          entri={[
            {
              label: 'Datang',
              jam: a?.jam_datang ? formatJam(a.jam_datang) : null,
              foto: pathDatang ? fotoKecil[pathDatang] : null,
              keterangan: ketDatang?.teks,
            },
            {
              label: 'Pulang',
              jam: a?.jam_pulang ? formatJam(a.jam_pulang) : null,
              foto: pathPulang ? fotoKecil[pathPulang] : null,
              keterangan: ketPulang?.teks ?? (keadaan?.tahap === 'tidak_absen_pulang' ? 'Tidak absen pulang' : undefined),
            },
          ]}
        />

        <KartuKegiatan
          bisaAmbil={keadaan?.tahap === 'bertugas' && !a?.foto_kegiatan}
          jam={a?.jam_kegiatan ? formatJam(a.jam_kegiatan) : null}
          foto={pathKegiatan ? (fotoKecil[pathKegiatan] ?? null) : null}
          catatan={a?.catatan_kegiatan ?? null}
          onAmbil={() => mulaiAbsen('kegiatan')}
        />

        <nav className="-mx-1" aria-label="Menu satpam">
          <Link to="/satpam/riwayat" className="flex min-h-11 items-center justify-between rounded-xl px-2 py-2 text-[15px] font-medium text-dinas hover:bg-white">
            Riwayat absensi saya <CaretRight size={18} className="text-redup" />
          </Link>
          <Link to="/satpam/performa" className="flex min-h-11 items-center justify-between rounded-xl px-2 py-2 text-[15px] font-medium text-dinas hover:bg-white">
            Performa saya <CaretRight size={18} className="text-redup" />
          </Link>
        </nav>
      </div>

      {tombol && (
        <TombolAbsen
          jenis={tombol.jenis}
          keterangan={tombol.keterangan}
          disabled={tombol.nonaktif}
          onClick={() => mulaiAbsen(tombol.jenis)}
        />
      )}
      {konfirmasi.elemen}
    </div>
  )
}

function isiKartu(status: StatusSaya | null, k: KeadaanBeranda | null): { teks: string; nada: NadaStatus } {
  if (!status) return { teks: 'Memuat…', nada: 'netral' }
  if (!status.shift) return { teks: 'Shift belum diatur, hubungi admin', nada: 'bahaya' }
  if (!status.lokasi) return { teks: 'Lokasi kantor belum diatur, hubungi admin', nada: 'bahaya' }
  switch (k?.tahap) {
    case 'bertugas':
      return { teks: `Sedang bertugas sejak ${formatJam(k.absensi!.jam_datang)}`, nada: 'netral' }
    case 'selesai':
      return { teks: `Selesai, pulang ${formatJam(k.absensi!.jam_pulang)}`, nada: 'aman' }
    case 'tidak_absen_pulang':
      return { teks: 'Tidak absen pulang', nada: 'bahaya' }
    default:
      return { teks: 'Belum absen datang', nada: 'awas' }
  }
}

function isiTombol(
  status: StatusSaya | null,
  k: KeadaanBeranda | null,
  sekarang: Date,
): { jenis: JenisAbsen; keterangan: string; nonaktif: boolean } | null {
  if (!status || !status.shift || !status.lokasi || !k) return null

  if (k.tahap === 'bertugas') {
    return { jenis: 'pulang', keterangan: `Shift selesai pukul ${formatJam(k.absensi!.jadwal_selesai)}`, nonaktif: false }
  }
  if (k.tahap === 'selesai') {
    return { jenis: 'datang', keterangan: 'Sampai jumpa di shift berikutnya', nonaktif: true }
  }
  if (k.datangDibuka && k.aktif) {
    return { jenis: 'datang', keterangan: `Shift mulai pukul ${formatJam(k.aktif.mulai)}`, nonaktif: false }
  }
  // Jendela absen datang belum dibuka
  const buka = k.berikutnya?.buka
  const hari = buka && tanggalWib(buka) !== tanggalWib(sekarang) ? 'besok ' : ''
  return {
    jenis: 'datang',
    keterangan: buka ? `Dibuka ${hari}mulai pukul ${formatJam(buka)}` : 'Belum waktunya absen',
    nonaktif: true,
  }
}
