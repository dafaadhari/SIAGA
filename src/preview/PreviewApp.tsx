import { useEffect, useState } from 'react'
import { Camera, CaretRight, Check, SignOut, X } from '@phosphor-icons/react'
import { QRCodeSVG } from 'qrcode.react'
import { Emblem } from '../components/ui/Emblem'
import { StatusBadge } from '../components/ui/StatusBadge'
import { KartuDinas } from '../features/satpam/components/KartuDinas'
import { CatatanHariIni } from '../features/satpam/components/CatatanHariIni'
import { TinjauFoto } from '../features/satpam/components/TinjauFoto'
import { TombolAbsen } from '../features/satpam/components/TombolAbsen'
import { AdminLayout } from '../features/admin/components/AdminLayout'
import { PanelLaporan } from '../features/admin/components/PanelLaporan'
import { RingkasanHariIni } from '../features/admin/components/RingkasanHariIni'
import { TabelAbsensi } from '../features/admin/components/TabelAbsensi'
import { PanelDetail } from '../features/admin/components/PanelDetail'
import { gambarCap, siapkanFontCap } from '../lib/kamera'
import { CsHpContoh } from './CsHpContoh'
import { CsDashboardContoh, CsLaporanContoh } from './CsAdminContoh'
import { barisHariIni, barisLaporan, foto } from './dataContoh'

const kosong = () => {}

function BerandaContoh() {
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col">
      <header className="flex items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-3">
          <Emblem className="size-9" />
          <div className="leading-tight">
            <p className="text-[13px] text-redup">Selamat pagi</p>
            <p className="text-[19px] font-semibold tracking-[-0.02em] text-dinas">Ahmad Fauzi</p>
          </div>
        </div>
        <button className="grid size-10 place-items-center rounded-full bg-white text-redup shadow-halus ring-1 ring-garis" aria-label="Keluar">
          <SignOut size={18} />
        </button>
      </header>

      <div className="flex-1 space-y-4 px-5 pt-6 pb-40">
        <KartuDinas
          namaShift="Pagi"
          jamShift="07.00–19.00"
          jam="06.52"
          detik="14"
          tanggal="Sabtu, 5 Desember 2026"
          status="Belum absen datang"
          nadaStatus="awas"
          lokasi="Area 150 m"
        />
        <CatatanHariIni
          entri={[
            { label: 'Datang', jam: null },
            { label: 'Pulang', jam: null },
          ]}
        />
        <a href="#" className="flex items-center justify-between px-1 py-2 text-[15px] font-medium text-dinas">
          Riwayat absensi saya <CaretRight size={18} className="text-redup" />
        </a>
      </div>

      <TombolAbsen jenis="datang" keterangan="Dibuka mulai pukul 06.00" onClick={kosong} />
    </div>
  )
}

function KameraContoh() {
  const [url, setUrl] = useState<string>('')
  useEffect(() => {
    const img = new Image()
    img.src = foto[0]
    img.onload = async () => {
      await siapkanFontCap()
      const c = document.createElement('canvas')
      c.width = img.width
      c.height = img.height
      const ctx = c.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      gambarCap(ctx, c.width, c.height, {
        nama: 'Ahmad Fauzi',
        jenis: 'DATANG',
        tanggal: 'Sabtu, 5 Des 2026',
        jam: '06.52.31',
        lat: -6.175012,
        lng: 106.827433,
        akurasi: 8,
        jarak: 42,
        lokasi: 'Kantor BPMP',
      })
      setUrl(c.toDataURL('image/jpeg', 0.85))
    }
  }, [])
  if (!url) return null
  return (
    <div className="mx-auto min-h-full max-w-md">
      <TinjauFoto
        jenis="datang"
        fotoUrl={url}
        jarak={42}
        radius={150}
        akurasi={8}
        catatan=""
        onCatatan={kosong}
        onUlangi={kosong}
        onKirim={kosong}
        onBatal={kosong}
      />
    </div>
  )
}

function BerhasilContoh() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-5 pt-20 pb-8">
      <div className="flex flex-col items-center text-center">
        <span className="grid size-20 place-items-center rounded-full bg-aman-muda">
          <span className="grid size-14 place-items-center rounded-full bg-aman text-white">
            <Check size={30} weight="bold" />
          </span>
        </span>
        <h1 className="mt-6 text-[24px] leading-tight font-semibold tracking-[-0.02em] text-dinas">Absen datang tercatat</h1>
        <p className="mt-1 text-[15px] text-redup">Sabtu, 5 Desember 2026</p>
        <p className="angka mt-7 text-[72px] leading-none font-semibold tracking-[-0.045em] text-dinas">06.52</p>
        <p className="mt-2 text-[13px] text-redup">Jam dari server, bukan dari HP</p>
        <div className="mt-4">
          <StatusBadge nada="aman">Tepat waktu</StatusBadge>
        </div>
      </div>
      <div className="mt-9 flex items-center gap-4 rounded-[20px] bg-white p-4 shadow-halus ring-1 ring-garis">
        <img src={foto[0]} alt="Foto absen datang" className="size-16 rounded-2xl object-cover" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold">Shift Pagi, 07.00–19.00</p>
          <p className="mt-0.5 text-[13px] text-redup">42 m dari titik kantor, akurasi GPS ±8 m</p>
        </div>
      </div>
      <button className="mt-auto h-14 rounded-2xl bg-dinas text-[16px] font-semibold text-white">Kembali ke beranda</button>
    </div>
  )
}

// ---------- Fitur lanjutan: QR dinamis di pos jaga (konsep, belum dibangun) ----------

const TOKEN_QR = 'BPMP-POS01-20261205-0814-7F3K9Q'

function QrPosContoh() {
  return (
    <div className="relative isolate flex h-screen items-center gap-14 overflow-hidden bg-dinas px-16 text-white">
      <div className="absolute -top-32 -left-24 -z-10 size-96 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
      <div className="absolute -right-24 -bottom-40 -z-10 size-96 rounded-full bg-[#3b5a99]/45 blur-3xl" aria-hidden="true" />
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-white p-1.5">
            <Emblem className="size-8" />
          </span>
          <span className="text-[15px] text-white/70">Absensi Satpam BPMP</span>
        </div>
        <h1 className="mt-10 text-[44px] leading-[1.05] font-semibold tracking-[-0.035em]">Pos Utama</h1>
        <p className="mt-2 text-[20px] text-white/65">Gerbang depan</p>
        <p className="mt-10 max-w-sm text-[17px] leading-relaxed text-white/80">
          Pindai kode ini dari aplikasi sebelum mengambil foto absen.
        </p>
        <div className="mt-10 flex items-center gap-4">
          <svg viewBox="0 0 48 48" className="size-14" aria-hidden="true">
            <circle cx="24" cy="24" r="20" fill="none" stroke="rgb(255 255 255 / 0.15)" strokeWidth="4" />
            <circle cx="24" cy="24" r="20" fill="none" stroke="var(--color-kuningan)" strokeWidth="4" strokeLinecap="round" strokeDasharray="125.7" strokeDashoffset="50" transform="rotate(-90 24 24)" />
          </svg>
          <div>
            <p className="angka text-[22px] font-semibold">18 detik</p>
            <p className="text-[14px] text-white/60">sampai kode berganti</p>
          </div>
        </div>
      </div>
      <div className="rounded-[32px] bg-white p-8 shadow-[0_30px_80px_rgb(0_0_0/0.35)]">
        <QRCodeSVG value={TOKEN_QR} size={380} fgColor="#16233f" bgColor="#ffffff" level="M" />
      </div>
    </div>
  )
}

function ScanQrContoh() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-[#0b1324]">
      <header className="flex items-center justify-between px-4 py-3 text-white">
        <span className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[15px] text-white/80">
          <X size={18} weight="bold" /> Batal
        </span>
        <h1 className="text-[15px] font-semibold">Pindai QR pos</h1>
        <span className="w-[70px]" aria-hidden="true" />
      </header>

      <div className="relative mx-4 mt-2 grid flex-1 place-items-center overflow-hidden rounded-[22px] bg-[radial-gradient(circle_at_50%_40%,#2a3a5c,#0b1324_70%)]">
        <div className="relative rotate-[-4deg] rounded-2xl bg-white p-3 opacity-95 shadow-2xl">
          <QRCodeSVG value={TOKEN_QR} size={170} fgColor="#16233f" bgColor="#ffffff" level="M" />
        </div>
        {/* bingkai pemindai */}
        <div className="pointer-events-none absolute size-[240px]" aria-hidden="true">
          <span className="absolute top-0 left-0 size-10 rounded-tl-3xl border-t-4 border-l-4 border-kuningan" />
          <span className="absolute top-0 right-0 size-10 rounded-tr-3xl border-t-4 border-r-4 border-kuningan" />
          <span className="absolute bottom-0 left-0 size-10 rounded-bl-3xl border-b-4 border-l-4 border-kuningan" />
          <span className="absolute right-0 bottom-0 size-10 rounded-br-3xl border-r-4 border-b-4 border-kuningan" />
        </div>
        <p className="absolute bottom-5 text-[13px] text-white/60">Arahkan kamera ke layar di pos jaga</p>
      </div>

      <section className="mt-4 rounded-t-[28px] bg-white px-5 pt-5 pb-6">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-aman text-white">
            <Check size={22} weight="bold" />
          </span>
          <div>
            <p className="text-[16px] font-semibold text-aman">QR pos valid</p>
            <p className="text-[13px] text-redup">Pos Utama, gerbang depan</p>
          </div>
        </div>
        <button className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white">
          <Camera size={19} weight="fill" className="text-[#e6c27a]" /> Lanjut ambil foto
        </button>
      </section>
    </div>
  )
}

function DashboardContoh() {
  return (
    <AdminLayout aktif="ringkasan" namaAdmin="Admin BPMP" instansi="BPMP Provinsi">
      <RingkasanHariIni
        tanggal="Sabtu, 5 Desember 2026"
        jam="08.14"
        namaShift="Pagi"
        jamShift="07.00–19.00"
        progres={0.1}
        sisa="Berakhir 10 jam 46 menit lagi"
        angka={[
          { label: 'Sedang bertugas', nilai: 3 },
          { label: 'Sudah absen datang', nilai: 7 },
          { label: 'Terlambat', nilai: 1, nada: 'awas' },
          { label: 'Tidak absen pulang', nilai: 1, nada: 'bahaya' },
        ]}
      />

      <div className="mt-8 flex items-end justify-between">
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.025em] text-dinas">Absensi hari dinas ini</h1>
        <p className="flex items-center gap-2 text-[13px] text-redup">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-aman opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-aman" />
          </span>
          Absen baru langsung muncul
        </p>
      </div>

      <div className="mt-4 grid grid-cols-[1fr_340px] items-stretch gap-6">
        <TabelAbsensi
          dipilih="2"
          kelompok={[
            { judul: 'Shift Pagi', keterangan: '07.00–19.00, 5 Des', baris: barisHariIni.filter((b) => b.shift === 'Pagi') },
            { judul: 'Shift Malam', keterangan: '19.00–07.00, mulai 4 Des', baris: barisHariIni.filter((b) => b.shift === 'Malam') },
          ]}
        />
        <PanelDetail
          nama="Budi Santoso"
          shift="Pagi"
          tanggal="5 Des 2026"
          status="Terlambat 18 menit"
          nada="awas"
          datang={{ jam: '07.18', foto: foto[1], jarak: 63, akurasi: 11 }}
          pulang={{ jam: null, foto: null, jarak: null, akurasi: null }}
          radius={150}
          catatan="Ban motor bocor di jalan"
        />
      </div>
    </AdminLayout>
  )
}

function LaporanContoh() {
  return (
    <AdminLayout aktif="laporan" namaAdmin="Admin BPMP" instansi="BPMP Provinsi">
      <PanelLaporan
        preset="bulan"
        onPreset={kosong}
        rentang="1–31 Des 2026"
        satpam="Semua satpam"
        modeFoto="tautan"
        onUnduh={kosong}
        angka={[
          { label: 'Hari dinas tercatat', nilai: '124' },
          { label: 'Kehadiran', nilai: '97,6%' },
          { label: 'Terlambat', nilai: '9 kali', nada: 'awas' },
          { label: 'Tidak hadir', nilai: '3', nada: 'bahaya' },
        ]}
      />

      <div className="mt-8 flex items-baseline justify-between">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">Pratinjau</h2>
        <p className="angka text-[13px] text-redup">124 baris dari 8 satpam, ditampilkan 10 pertama</p>
      </div>

      <div className="mt-3 overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
        <table className="w-full text-left text-[14px]">
          <thead className="text-[13px] text-redup">
            <tr>
              {['No', 'Nama', 'Tanggal', 'Shift', 'Datang', 'Pulang', 'Foto', 'Status', 'Keterangan'].map((h) => (
                <th key={h} className="px-5 pt-4 pb-3 font-medium">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="angka [&>tr]:border-t [&>tr]:border-garis">
            {barisLaporan.map((r) => (
              <tr key={r.no}>
                <td className="px-5 py-2.5 text-redup">{r.no}</td>
                <td className="px-5 py-2.5 font-medium">{r.nama}</td>
                <td className="px-5 py-2.5">{r.tanggal}</td>
                <td className="px-5 py-2.5">{r.shift}</td>
                <td className="px-5 py-2.5">{r.datang}</td>
                <td className="px-5 py-2.5">{r.pulang}</td>
                <td className="px-5 py-2.5">
                  {r.foto ? <img src={r.foto} alt="" className="size-8 rounded-full object-cover" /> : <span className="text-redup">-</span>}
                </td>
                <td className="px-5 py-2.5">
                  <StatusBadge nada={r.nada}>{r.status}</StatusBadge>
                </td>
                <td className="px-5 py-2.5 text-redup">{r.ket}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminLayout>
  )
}

export default function PreviewApp() {
  const layar = new URLSearchParams(location.search).get('layar') ?? 'beranda'
  if (layar === 'cs') return <CsHpContoh />
  if (layar === 'cs-dashboard') return <CsDashboardContoh />
  if (layar === 'cs-laporan') return <CsLaporanContoh />
  if (layar === 'kamera') return <KameraContoh />
  if (layar === 'berhasil') return <BerhasilContoh />
  if (layar === 'qrpos') return <QrPosContoh />
  if (layar === 'scanqr') return <ScanQrContoh />
  if (layar === 'dashboard') return <DashboardContoh />
  if (layar === 'laporan') return <LaporanContoh />
  return <BerandaContoh />
}
