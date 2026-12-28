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
import { PilihShift } from './components/PilihShift'
import { KartuKegiatan } from './components/KartuKegiatan'
import { TinjauFoto } from './components/TinjauFoto'
import { LayarKamera, type HasilJepret } from './components/LayarKamera'
import { LayarBerhasil } from './components/LayarBerhasil'
import { ambilStatusSaya, kirimAbsen, kirimFotoKegiatan, urlFoto } from '../../lib/absen'
import { hariDinas, keadaanBeranda, shiftTerdekat, type KeadaanBeranda } from '../../lib/jadwal'
import { labelDatang, labelPulang } from '../../lib/status'
import { formatDurasi, formatJam, formatJamDetik, formatTanggalPanjang, formatTanggalSingkat, sapaan, tanggalWib } from '../../lib/waktu'
import { useJamServer } from '../../lib/useJamServer'
import type { Absensi, JenisAbsen, JenisFoto, Shift, StatusSaya } from '../../types/database'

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
  // null = belum memilih sendiri, ikut shift terdekat menurut jam server
  const [shiftPilihan, setShiftPilihan] = useState<number | null>(null)
  // dikunci saat tombol absen ditekan, supaya tidak berganti selama satpam berfoto
  const [shiftAbsen, setShiftAbsen] = useState<number | undefined>(undefined)
  const [masukLagi, setMasukLagi] = useState(false)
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

  const keadaanAsli = status ? keadaanBeranda(status, sekarang) : null
  const keadaan: KeadaanBeranda | null =
    keadaanAsli?.tahap === 'selesai' && masukLagi ? { tahap: 'belum_datang', absensi: null } : keadaanAsli
  const semuaShift = status?.daftar_shift ?? []
  const shiftAktif = semuaShift.filter((s) => s.aktif)
  const shiftDipilih =
    shiftAktif.find((s) => s.id === shiftPilihan) ?? (shiftAktif.length ? shiftTerdekat(shiftAktif, sekarang) : null)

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
    setShiftAbsen(shiftDipilih?.id)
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
          : await kirimAbsen({ jenis, foto: foto.blob, posisi: foto.posisi, catatan, shiftId: shiftAbsen })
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
    setShiftPilihan(null)
    setMasukLagi(false)
    muat()
  }

  const namaShift = (id: number) => semuaShift.find((s) => s.id === id)?.nama ?? '-'
  // Jam dari jadwal yang tersimpan di absensinya, bukan dari pengaturan shift yang mungkin sudah berubah
  const jamJadwal = (j: { mulai: Date | string; selesai: Date | string }) => `${formatJam(j.mulai)}–${formatJam(j.selesai)}`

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
        namaShift={namaShift(hasil.shift_id)}
        jamShift={jamJadwal({ mulai: hasil.jadwal_mulai, selesai: hasil.jadwal_selesai })}
        onKembali={kembaliKeBeranda}
      />
    )
  }

  // ---------- Beranda ----------

  // Kerangka saat data pertama dimuat (bukan teks "Memuat")
  if (!status && !errorMuat) return <KerangkaSatpam />

  const jamDetik = formatJamDetik(sekarang)
  const kartu = isiKartu(status, keadaan, shiftAktif.length > 0)
  const tombol = isiTombol(status, keadaan, shiftDipilih, sekarang)
  const a = keadaan?.absensi ?? null
  const jadwalDipilih = shiftDipilih ? hariDinas(shiftDipilih, sekarang) : null
  const pulangTelat = keadaan?.tahap === 'belum_datang' ? (status?.pulang_telat ?? null) : null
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
          namaShift={a ? namaShift(a.shift_id) : (shiftDipilih?.nama ?? (status ? 'belum diatur' : '…'))}
          jamShift={a ? jamJadwal({ mulai: a.jadwal_mulai, selesai: a.jadwal_selesai }) : jadwalDipilih ? jamJadwal(jadwalDipilih) : ''}
          jam={jamDetik.slice(0, 5)}
          detik={jamDetik.slice(6, 8)}
          tanggal={formatTanggalPanjang(sekarang)}
          status={kartu.teks}
          nadaStatus={kartu.nada}
          lokasi={status?.lokasi ? `Area ${status.lokasi.radius_meter} m` : ''}
        />

        {pulangTelat && (
          <section className="rounded-2xl bg-awas-muda p-4">
            <p className="text-[15px] font-semibold text-awas">Belum absen pulang</p>
            <p className="mt-0.5 text-[13px] leading-relaxed text-tinta">
              Shift {namaShift(pulangTelat.shift_id)} tanggal {formatTanggalSingkat(pulangTelat.tanggal_dinas)}, datang {formatJam(pulangTelat.jam_datang)}. Masih
              bisa diisi sekarang.
            </p>
            <button
              onClick={() => mulaiAbsen('pulang')}
              className="mt-3 h-11 w-full rounded-xl bg-white text-[15px] font-semibold text-dinas shadow-halus ring-1 ring-garis hover:bg-kertas active:scale-[0.98]"
            >
              Absen pulang shift {namaShift(pulangTelat.shift_id)}
            </button>
          </section>
        )}

        {keadaan?.tahap === 'belum_datang' && shiftAktif.length > 1 && (
          <PilihShift shifts={shiftAktif} dipilih={shiftDipilih?.id ?? null} onPilih={setShiftPilihan} />
        )}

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
              keterangan: ketPulang?.teks,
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

        {keadaan?.tahap === 'selesai' && (
          <button
            onClick={() => setMasukLagi(true)}
            className="h-11 w-full rounded-xl bg-white text-[15px] font-semibold text-dinas shadow-halus ring-1 ring-garis hover:bg-kertas active:scale-[0.98]"
          >
            Masuk shift lain
          </button>
        )}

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

function isiKartu(status: StatusSaya | null, k: KeadaanBeranda | null, adaShift: boolean): { teks: string; nada: NadaStatus } {
  if (!status) return { teks: 'Memuat…', nada: 'netral' }
  if (!adaShift) return { teks: 'Shift belum diatur, hubungi admin', nada: 'bahaya' }
  if (!status.lokasi) return { teks: 'Lokasi kantor belum diatur, hubungi admin', nada: 'bahaya' }
  switch (k?.tahap) {
    case 'bertugas':
      return { teks: `Sedang bertugas sejak ${formatJam(k.absensi!.jam_datang)}`, nada: 'netral' }
    case 'selesai':
      return { teks: `Selesai, pulang ${formatJam(k.absensi!.jam_pulang)}`, nada: 'aman' }
    default:
      return { teks: 'Belum absen datang', nada: 'awas' }
  }
}

function isiTombol(
  status: StatusSaya | null,
  k: KeadaanBeranda | null,
  shift: Shift | null,
  sekarang: Date,
): { jenis: JenisAbsen; keterangan: string; nonaktif: boolean } | null {
  if (!status || !shift || !status.lokasi || !k) return null

  if (k.tahap === 'bertugas') {
    return { jenis: 'pulang', keterangan: `Shift selesai pukul ${formatJam(k.absensi!.jadwal_selesai)}`, nonaktif: false }
  }
  if (k.tahap === 'selesai') {
    return { jenis: 'datang', keterangan: 'Sampai jumpa di shift berikutnya', nonaktif: true }
  }

  // Absen datang dibuka 24 jam; yang ditampilkan hanya perkiraan, status resmi dihitung database
  const j = hariDinas(shift, sekarang)
  const t = status.absensi_terakhir
  if (t && t.shift_id === shift.id && t.tanggal_dinas === j.tanggal) {
    return { jenis: 'datang', keterangan: `Shift ${shift.nama} ${formatTanggalSingkat(j.tanggal)} sudah tercatat`, nonaktif: true }
  }
  const telat = sekarang.getTime() - j.mulai.getTime()
  if (telat > shift.toleransi_menit * 60_000) {
    return { jenis: 'datang', keterangan: `Shift ${shift.nama}, terlambat ${formatDurasi(telat)}`, nonaktif: false }
  }
  const besok = tanggalWib(j.mulai) > tanggalWib(sekarang) ? 'besok ' : ''
  return { jenis: 'datang', keterangan: `Shift ${shift.nama} mulai ${besok}pukul ${formatJam(j.mulai)}`, nonaktif: false }
}
