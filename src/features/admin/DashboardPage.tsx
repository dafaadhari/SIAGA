import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { AdminLayout } from './components/AdminLayout'
import { RingkasanHariIni } from './components/RingkasanHariIni'
import { TabelAbsensi, type KelompokShift } from './components/TabelAbsensi'
import { PanelDetail } from './components/PanelDetail'
import { DialogKoreksi } from './components/DialogKoreksi'
import { KerangkaPanel, KerangkaTabel } from '../../components/ui/Kerangka'
import { Lembar } from '../../components/ui/Lembar'
import { useLayarLebar } from '../../components/ui/useLayarLebar'
import {
  ambilDataDashboard,
  hitungRingkasan,
  kelompokkanPerShift,
  pantauAbsensi,
  shiftBerjalan,
  type DataDashboard,
} from '../../lib/dashboard'
import { urlFotoBanyak } from '../../lib/absen'
import { koreksiAbsensi } from '../../lib/koreksi'
import { statusRingkas } from '../../lib/status'
import { NAMA_INSTANSI } from '../../lib/instansi'
import { useJamServer } from '../../lib/useJamServer'
import { formatDurasi, formatJam, formatJamShift, formatTanggalPanjang, formatTanggalPendek, formatTanggalSingkat } from '../../lib/waktu'
import type { LaporanRow, Shift } from '../../types/database'

const jamShift = (s: Shift) => `${formatJamShift(s.jam_mulai)}–${formatJamShift(s.jam_selesai)}`

/** F-11, F-12: ringkasan hari ini + absensi hari dinas yang sedang berjalan, langsung diperbarui */
export default function DashboardPage() {
  const { profil, keluar } = useAuth()
  const navigate = useNavigate()
  const sekarang = useJamServer()

  const [data, setData] = useState<DataDashboard | null>(null)
  const [errorMuat, setErrorMuat] = useState<string | null>(null)
  const [langsung, setLangsung] = useState(false)
  const [dipilihId, setDipilihId] = useState<string | null>(null)
  // HP & tablet: detail tampil sebagai pop-up, bukan di samping tabel
  const lebar = useLayarLebar()
  const [popupId, setPopupId] = useState<string | null>(null)
  const [dikoreksi, setDikoreksi] = useState<LaporanRow | null>(null)

  const muat = useCallback(async () => {
    try {
      setData(await ambilDataDashboard())
      setErrorMuat(null)
    } catch (e) {
      setErrorMuat((e as Error).message)
    }
  }, [])

  useEffect(() => {
    muat()
    // status "tidak absen pulang" berubah karena waktu berjalan, bukan karena ada data baru
    const id = setInterval(muat, 60_000)
    const berhenti = pantauAbsensi(muat, setLangsung)
    return () => {
      clearInterval(id)
      berhenti()
    }
  }, [muat])

  // URL foto (bucket privat). Hanya minta path yang belum punya URL supaya gambar tidak dimuat ulang tiap menit.
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})
  const sudahDiminta = useRef(new Set<string>())
  useEffect(() => {
    if (!data) return
    const perlu = data.rows.flatMap((r) => [r.foto_datang, r.foto_pulang, r.foto_kegiatan]).filter((p): p is string => !!p && !sudahDiminta.current.has(p))
    if (perlu.length === 0) return
    perlu.forEach((p) => sudahDiminta.current.add(p))
    urlFotoBanyak(perlu).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [data])

  async function keluarAkun() {
    await keluar()
    navigate('/login', { replace: true })
  }

  const kelompok = data ? kelompokkanPerShift(data, sekarang) : []
  const semua = kelompok.flatMap((k) => k.rows)
  const dipilih = semua.find((r) => r.id === dipilihId) ?? semua[0] ?? null
  const barisPopup = popupId ? (semua.find((r) => r.id === popupId) ?? null) : null
  const angka = hitungRingkasan(semua)
  const berjalan = data ? shiftBerjalan(data.shifts.filter((s) => s.aktif), sekarang) : null

  const kelompokTabel: KelompokShift[] = kelompok.map((k) => ({
    judul: `Shift ${k.shift.nama}`,
    keterangan: `${jamShift(k.shift)}, ${k.shift.lintas_hari ? 'mulai ' : ''}${formatTanggalSingkat(k.jadwal.mulai)}`,
    baris: k.rows.map((r) => {
      const s = statusRingkas(r)
      return {
        id: r.id,
        nama: r.nama,
        shift: r.nama_shift,
        jamDatang: r.jam_datang ? formatJam(r.jam_datang) : null,
        fotoDatang: r.foto_datang ? (urlFoto[r.foto_datang] ?? null) : null,
        jamPulang: r.jam_pulang ? formatJam(r.jam_pulang) : null,
        fotoPulang: r.foto_pulang ? (urlFoto[r.foto_pulang] ?? null) : null,
        status: s.teks,
        nada: s.nada,
      }
    }),
  }))

  let ringkasShift = { nama: '-', jam: '', progres: 0, sisa: 'Belum ada shift aktif', judul: 'Belum ada shift aktif' as string | undefined }
  if (berjalan) {
    const { shift, jadwal } = berjalan
    const total = jadwal.selesai.getTime() - jadwal.mulai.getTime()
    ringkasShift = berjalan.berjalan
      ? {
          nama: shift.nama,
          jam: jamShift(shift),
          progres: Math.min(1, Math.max(0, (sekarang.getTime() - jadwal.mulai.getTime()) / total)),
          sisa: `Berakhir ${formatDurasi(jadwal.selesai.getTime() - sekarang.getTime())} lagi`,
          judul: undefined,
        }
      : {
          nama: shift.nama,
          jam: jamShift(shift),
          progres: 0,
          sisa: `Mulai ${formatDurasi(jadwal.mulai.getTime() - sekarang.getTime())} lagi`,
          judul: `Shift ${shift.nama} berikutnya`,
        }
  }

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
        radius={data?.lokasi?.radius_meter ?? 0}
        kegiatan={{
          jam: r.jam_kegiatan ? formatJam(r.jam_kegiatan) : null,
          foto: r.foto_kegiatan ? (urlFoto[r.foto_kegiatan] ?? null) : null,
          catatan: r.catatan_kegiatan,
        }}
        catatan={[r.catatan, r.dikoreksi && r.alasan_koreksi ? `Dikoreksi admin: ${r.alasan_koreksi}` : null].filter(Boolean).join('. ')}
        onKoreksi={() => {
          setPopupId(null)
          setDikoreksi(r)
        }}
      />
    )
  }

  return (
    <AdminLayout aktif="ringkasan" namaAdmin={profil?.nama ?? 'Admin'} instansi={NAMA_INSTANSI} onKeluar={keluarAkun}>
      {!data && !errorMuat ? (
        <KerangkaPanel sel={4} filter={false} />
      ) : (
        <RingkasanHariIni
          tanggal={formatTanggalPanjang(sekarang)}
          jam={formatJam(sekarang)}
          namaShift={ringkasShift.nama}
          jamShift={ringkasShift.jam}
          progres={ringkasShift.progres}
          sisa={ringkasShift.sisa}
          judulShift={ringkasShift.judul}
          angka={[
            { label: 'Sedang bertugas', nilai: angka.sedangBertugas },
            { label: 'Sudah absen datang', nilai: angka.sudahDatang },
            { label: 'Terlambat', nilai: angka.terlambat, nada: 'awas' },
            { label: 'Tidak absen pulang', nilai: angka.tidakAbsenPulang, nada: 'bahaya' },
          ]}
        />
      )}

      <div className="mt-8 flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
        <h1 className="text-[20px] leading-tight font-semibold tracking-[-0.025em] text-dinas sm:text-[24px]">Absensi hari dinas ini</h1>
        <p className="flex items-center gap-2 text-[13px] text-redup">
          {langsung ? (
            <>
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-aman opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-aman" />
              </span>
              Absen baru langsung muncul
            </>
          ) : (
            <>
              <span className="size-2 rounded-full bg-redup/50" aria-hidden="true" />
              Diperbarui tiap menit
            </>
          )}
        </p>
      </div>

      {errorMuat && (
        <div role="alert" className="mt-4 flex items-center justify-between gap-4 rounded-[20px] bg-bahaya-muda px-5 py-4">
          <p className="text-[14px] font-medium text-bahaya">Data gagal dimuat: {errorMuat}</p>
          <button onClick={muat} className="h-10 shrink-0 rounded-xl bg-white px-4 text-[14px] font-semibold text-dinas hover:bg-kertas">
            Coba lagi
          </button>
        </div>
      )}

      {!data && !errorMuat && (
        <div className="mt-4">
          <KerangkaTabel baris={5} />
        </div>
      )}

      {data && (
        <div className={`mt-4 grid grid-cols-1 items-stretch gap-6 ${lebar && dipilih ? 'lg:grid-cols-[1fr_340px]' : ''}`}>
          <TabelAbsensi kelompok={kelompokTabel} dipilih={lebar ? dipilih?.id : undefined} onPilih={lebar ? setDipilihId : setPopupId} />
          {lebar && dipilih && isiDetail(dipilih, false)}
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
          jamDatang={dikoreksi.jam_datang}
          jamPulang={dikoreksi.jam_pulang}
          alasanLama={dikoreksi.alasan_koreksi}
          onTutup={() => setDikoreksi(null)}
          onSimpan={async (nilai) => {
            await koreksiAbsensi(dikoreksi.id, nilai)
            setDikoreksi(null)
            await muat()
          }}
        />
      )}
    </AdminLayout>
  )
}
