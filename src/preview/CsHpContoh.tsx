import { useState } from 'react'
import { ArrowCounterClockwise, Broom, CameraRotate, CaretRight, Check, PaperPlaneTilt, SignOut, X } from '@phosphor-icons/react'
import { DiagramRadius } from '../components/ui/DiagramRadius'
import { Emblem } from '../components/ui/Emblem'
import { KartuDinas } from '../features/satpam/components/KartuDinas'
import { CatatanHariIni } from '../features/satpam/components/CatatanHariIni'
import { TombolAbsen } from '../features/satpam/components/TombolAbsen'
import { FotoArea, type JenisArea } from './FotoArea'

// Mockup HP Cleaning Service, bisa diklik. Semua data hanya di layar, tidak tersimpan.
// /preview.html?layar=cs            mulai dari belum absen
// /preview.html?layar=cs&tahap=...  bertugas | sebelum | tinjau-sebelum | sesudah | tinjau-sesudah | detail | pulang | selesai

interface Pekerjaan {
  mulai: string
  selesai: string | null
  catatan?: string
}
interface Area {
  id: JenisArea
  nama: string
  riwayat: Pekerjaan[]
}
type Layar = 'beranda' | 'sebelum' | 'tinjau-sebelum' | 'sesudah' | 'tinjau-sesudah' | 'detail' | 'pulang'

const KOSONG: Area[] = [
  { id: 'lobi', nama: 'Lobi', riwayat: [] },
  { id: 'rapat', nama: 'Ruang rapat', riwayat: [] },
  { id: 'toilet', nama: 'Toilet lantai 1', riwayat: [] },
  { id: 'musala', nama: 'Musala', riwayat: [] },
  { id: 'halaman', nama: 'Halaman depan', riwayat: [] },
]
const BERJALAN: Area[] = [
  { ...KOSONG[0], riwayat: [{ mulai: '07.05', selesai: '07.32' }] },
  { ...KOSONG[1], riwayat: [{ mulai: '07.40', selesai: '08.10', catatan: 'Lampu dekat proyektor mati' }] },
  { ...KOSONG[2], riwayat: [{ mulai: '08.15', selesai: '08.41' }] },
  { ...KOSONG[3], riwayat: [{ mulai: '09.02', selesai: null }] },
  KOSONG[4],
]

const tambahMenit = (jam: string, n: number) => {
  const t = Number(jam.slice(0, 2)) * 60 + Number(jam.slice(3)) + n
  return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}.${String(t % 60).padStart(2, '0')}`
}
const durasi = (p: Pekerjaan) => {
  if (!p.selesai) return ''
  const m = (j: string) => Number(j.slice(0, 2)) * 60 + Number(j.slice(3))
  return `${m(p.selesai) - m(p.mulai)} menit`
}
const terakhir = (a: Area) => a.riwayat.at(-1)
const sedang = (a: Area) => !!terakhir(a) && !terakhir(a)!.selesai

export function CsHpContoh() {
  const tahap = new URLSearchParams(location.search).get('tahap')
  const [layar, setLayar] = useState<Layar>(
    tahap && !['bertugas', 'selesai'].includes(tahap) ? (tahap as Layar) : 'beranda',
  )
  const [jam, setJam] = useState(tahap ? (tahap === 'selesai' ? '15.04' : '09.24') : '06.48')
  const [datang, setDatang] = useState<string | null>(tahap ? '06.48' : null)
  const [pulang, setPulang] = useState<string | null>(tahap === 'selesai' ? '15.04' : null)
  const [daftar, setDaftar] = useState<Area[]>(
    !tahap ? KOSONG : tahap === 'selesai' ? BERJALAN.map((a) => ({ ...a, riwayat: [{ mulai: '09.02', selesai: '09.24' }] })) : BERJALAN,
  )
  const [areaId, setAreaId] = useState<JenisArea>(tahap?.includes('sesudah') ? 'musala' : tahap === 'detail' ? 'rapat' : 'halaman')
  const [catatan, setCatatan] = useState('')

  const area = daftar.find((a) => a.id === areaId)!
  const ubahArea = (fn: (r: Pekerjaan[]) => Pekerjaan[]) => setDaftar((d) => d.map((a) => (a.id === areaId ? { ...a, riwayat: fn(a.riwayat) } : a)))
  const buka = (id: JenisArea, l: Layar) => {
    setAreaId(id)
    setCatatan('')
    setLayar(l)
  }

  if (layar === 'sebelum' || layar === 'sesudah') {
    return <Kamera area={area} sesudah={layar === 'sesudah'} onBatal={() => setLayar('beranda')} onJepret={() => setLayar(`tinjau-${layar}`)} />
  }
  if (layar === 'tinjau-sebelum') {
    return (
      <Tinjau
        judul="Foto sebelum"
        area={area}
        onBatal={() => setLayar('beranda')}
        onUlangi={() => setLayar('sebelum')}
        labelKirim="Mulai bersihkan"
        onKirim={() => {
          ubahArea((r) => [...r, { mulai: jam, selesai: null }])
          setJam(tambahMenit(jam, 22))
          setLayar('beranda')
        }}
      >
        <FotoArea area={area.id} bersih={false} cap={{ jam, label: 'Sebelum', area: area.nama }} className="aspect-[3/4] w-full rounded-[22px]" />
      </Tinjau>
    )
  }
  if (layar === 'tinjau-sesudah') {
    const p = terakhir(area) ?? { mulai: '09.02', selesai: null }
    return (
      <Tinjau
        judul="Foto sesudah"
        area={area}
        onBatal={() => setLayar('beranda')}
        onUlangi={() => setLayar('sesudah')}
        labelKirim="Kirim hasil"
        catatan={catatan}
        onCatatan={setCatatan}
        onKirim={() => {
          ubahArea((r) => r.map((x, i) => (i === r.length - 1 ? { ...x, selesai: jam, catatan: catatan || undefined } : x)))
          setJam(tambahMenit(jam, 8))
          setLayar('beranda')
        }}
      >
        <Banding area={area} p={{ ...p, selesai: jam }} />
      </Tinjau>
    )
  }
  if (layar === 'detail') {
    return (
      <div className="mx-auto min-h-screen max-w-md px-5 pt-4 pb-8">
        <button onClick={() => setLayar('beranda')} className="-ml-2 flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] font-medium text-dinas">
          <CaretRight size={18} className="rotate-180" /> Beranda
        </button>
        <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.025em] text-dinas">{area.nama}</h1>
        <p className="text-[14px] text-redup">Senin, 4 Januari 2027</p>
        <div className="mt-5 space-y-6">
          {area.riwayat.map((p, i) => (
            <section key={i}>
              <p className="angka flex items-baseline justify-between text-[15px] font-semibold text-dinas">
                {p.mulai}–{p.selesai}
                <span className="text-[13px] font-normal text-redup">{durasi(p)}</span>
              </p>
              <div className="mt-2">
                <Banding area={area} p={p} />
              </div>
              {p.catatan && <p className="mt-2 text-[14px] text-redup">Catatan: {p.catatan}</p>}
            </section>
          ))}
        </div>
        <button
          onClick={() => buka(area.id, 'sebelum')}
          className="mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white hover:bg-dinas-2"
        >
          <Broom size={20} weight="fill" className="text-[#e6c27a]" /> Bersihkan lagi
        </button>
      </div>
    )
  }

  const selesai = daftar.filter((a) => a.riwayat.some((p) => p.selesai)).length
  const belumTuntas = daftar.filter(sedang)
  const bertugas = !!datang && !pulang

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col">
      <header className="flex items-center justify-between px-5 pt-6">
        <div className="flex items-center gap-3">
          <Emblem className="size-9" />
          <div className="leading-tight">
            <p className="text-[13px] text-redup">{jam < '11' ? 'Selamat pagi' : jam < '15' ? 'Selamat siang' : 'Selamat sore'}</p>
            <p className="text-[19px] font-semibold tracking-[-0.02em] text-dinas">Maryudi</p>
          </div>
        </div>
        <button className="grid size-11 place-items-center rounded-full bg-white text-redup shadow-halus ring-1 ring-garis" aria-label="Keluar">
          <SignOut size={18} />
        </button>
      </header>

      <div className="flex-1 space-y-4 px-5 pt-6 pb-40">
        <KartuDinas
          namaShift="Pagi"
          jamShift="07.00–15.00"
          jam={jam}
          detik="14"
          tanggal="Senin, 4 Januari 2027"
          status={pulang ? `Selesai, pulang ${pulang}` : datang ? `Bertugas sejak ${datang}` : 'Belum absen'}
          nadaStatus={pulang ? 'aman' : datang ? 'netral' : 'awas'}
          lokasi="Area 150 m"
        />
        <CatatanHariIni
          entri={[
            { label: 'Datang', jam: datang, keterangan: datang ? 'Tepat waktu' : undefined },
            { label: 'Pulang', jam: pulang, keterangan: pulang ? 'Tepat waktu' : undefined },
          ]}
        />

        <section className="rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
          <div className="px-4 pt-4 pb-3.5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">Area kerja</h2>
              <p className="angka text-[13px] text-redup">
                {selesai} dari {daftar.length} selesai
              </p>
            </div>
            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-garis">
              <div className="h-full rounded-full bg-kuningan transition-[width]" style={{ width: `${(selesai / daftar.length) * 100}%` }} />
            </div>
            {!datang && <p className="mt-3 text-[13px] text-redup">Absen datang dulu untuk mulai mencatat pekerjaan.</p>}
          </div>
          <ul>
            {daftar.map((a) => (
              <BarisArea key={a.id} area={a} aktif={bertugas} onMulai={() => buka(a.id, 'sebelum')} onSelesai={() => buka(a.id, 'sesudah')} onLihat={() => buka(a.id, 'detail')} />
            ))}
          </ul>
        </section>
      </div>

      <TombolAbsen
        jenis={datang ? 'pulang' : 'datang'}
        keterangan={pulang ? 'Sampai jumpa besok' : datang ? 'Jam kerja selesai pukul 15.00' : 'Jam kerja mulai pukul 07.00'}
        disabled={!!pulang}
        onClick={() => {
          if (!datang) {
            setDatang(jam)
            setJam(tambahMenit(jam, 17))
          } else if (belumTuntas.length) setLayar('pulang')
          else {
            setJam('15.04')
            setPulang('15.04')
          }
        }}
      />

      {layar === 'pulang' && (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-dinas/40 p-4 backdrop-blur-sm sm:items-center">
          <div role="alertdialog" aria-labelledby="judul-pulang" className="w-full max-w-[400px] rounded-[24px] bg-white p-5">
            <h2 id="judul-pulang" className="text-[17px] font-semibold text-dinas">Masih ada area yang belum difoto sesudah</h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-redup">
              {belumTuntas.map((a) => a.nama).join(', ')} akan tercatat belum selesai kalau Anda pulang sekarang.
            </p>
            <button onClick={() => buka(belumTuntas[0].id, 'sesudah')} className="mt-5 h-12 w-full rounded-xl bg-dinas text-[15px] font-semibold text-white">
              Foto {belumTuntas[0]?.nama} dulu
            </button>
            <button
              onClick={() => {
                setJam('15.04')
                setPulang('15.04')
                setLayar('beranda')
              }}
              className="mt-2 h-12 w-full rounded-xl bg-kertas text-[15px] font-semibold text-dinas"
            >
              Tetap absen pulang
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function BarisArea(props: { area: Area; aktif: boolean; onMulai: () => void; onSelesai: () => void; onLihat: () => void }) {
  const { area, aktif } = props
  const p = terakhir(area)
  const jalan = sedang(area)
  const tuntas = area.riwayat.filter((x) => x.selesai).length

  if (p && !jalan) {
    return (
      <li className="border-t border-garis">
        <button onClick={props.onLihat} className="flex min-h-[68px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-kertas">
          <span className="flex shrink-0 overflow-hidden rounded-xl">
            <FotoArea area={area.id} bersih={false} className="h-12 w-8" />
            <FotoArea area={area.id} bersih className="h-12 w-8 border-l-2 border-white" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-tinta">{area.nama}</span>
            <span className="angka block text-[13px] text-redup">
              {p.mulai}–{p.selesai}
              {tuntas > 1 && `, ${tuntas} kali hari ini`}
            </span>
          </span>
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-aman-muda text-aman" aria-label="Selesai">
            <Check size={15} weight="bold" />
          </span>
        </button>
      </li>
    )
  }

  return (
    <li className={`flex min-h-[68px] items-center gap-3 border-t border-garis px-4 py-2.5 ${jalan ? 'bg-awas-muda/60' : ''}`}>
      {jalan ? (
        <FotoArea area={area.id} bersih={false} className="h-12 w-16 shrink-0 rounded-xl" />
      ) : (
        <span className="grid h-12 w-16 shrink-0 place-items-center rounded-xl bg-kertas text-redup" aria-hidden="true">
          <Broom size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-tinta">{area.nama}</span>
        <span className={`angka block text-[13px] ${jalan ? 'text-awas' : 'text-redup'}`}>{jalan && p ? `Mulai ${p.mulai}` : 'Belum dikerjakan'}</span>
      </span>
      {aktif && (
        <button
          onClick={jalan ? props.onSelesai : props.onMulai}
          className={`h-11 shrink-0 rounded-xl px-4 text-[14px] font-semibold ${jalan ? 'bg-dinas text-white hover:bg-dinas-2' : 'bg-kertas text-dinas hover:bg-[#e9ecf1]'}`}
        >
          {jalan ? 'Foto sesudah' : 'Mulai'}
        </button>
      )}
    </li>
  )
}

function Banding({ area, p }: { area: Area; p: Pekerjaan }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <FotoArea area={area.id} bersih={false} cap={{ jam: p.mulai, label: 'Sebelum', area: area.nama }} className="aspect-[3/4] rounded-2xl" />
      <FotoArea area={area.id} bersih cap={{ jam: p.selesai ?? '', label: 'Sesudah', area: area.nama }} className="aspect-[3/4] rounded-2xl" />
    </div>
  )
}

function Kepala({ judul, onBatal, kanan }: { judul: string; onBatal: () => void; kanan?: boolean }) {
  return (
    <header className="flex items-center justify-between px-4 py-3 text-white">
      <button onClick={onBatal} className="flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-[15px] text-white/80 hover:bg-white/10 hover:text-white">
        <X size={18} weight="bold" /> Batal
      </button>
      <h1 className="text-[15px] font-semibold">{judul}</h1>
      <span className="flex w-[70px] justify-end pr-2 text-white/80" aria-hidden="true">
        {kanan && <CameraRotate size={22} />}
      </span>
    </header>
  )
}

function Kamera(props: { area: Area; sesudah: boolean; onBatal: () => void; onJepret: () => void }) {
  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col bg-dinas">
      <Kepala judul={props.sesudah ? 'Foto sesudah' : 'Foto sebelum'} onBatal={props.onBatal} kanan />
      <div className="relative mx-4 min-h-[240px] flex-1 overflow-hidden rounded-[22px]">
        <div className="absolute inset-0">
          <FotoArea area={props.area.id} bersih={props.sesudah} className="size-full" />
        </div>
        {props.sesudah && (
          <figure className="absolute top-3 left-3 w-[92px] overflow-hidden rounded-xl ring-2 ring-white">
            <FotoArea area={props.area.id} bersih={false} className="aspect-[3/4] w-full" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-[#0a1224]/65 py-1 text-center text-[12.5px] font-medium text-white">Sebelum</figcaption>
          </figure>
        )}
        <p className="absolute inset-x-4 bottom-4 mx-auto w-fit rounded-full bg-[#0a1224]/65 px-4 py-2 text-center text-[13px] font-medium text-white">
          {props.sesudah ? 'Ambil dari posisi yang sama' : 'Foto area sebelum dibersihkan'}
        </p>
      </div>
      <div className="mx-4 mt-4 flex items-center gap-3.5 rounded-2xl bg-white/[0.07] p-3 ring-1 ring-white/10">
        <DiagramRadius jarak={21} radius={150} ukuran={52} />
        <div>
          <p className="text-[15px] font-semibold text-white">{props.area.nama}</p>
          <p className="angka text-[13px] text-white/60">21 m dari titik kantor, akurasi GPS ±9 m</p>
        </div>
      </div>
      <div className="flex justify-center pt-5 pb-6">
        <button
          onClick={props.onJepret}
          aria-label="Ambil foto"
          className="size-[76px] rounded-full bg-white ring-4 ring-kuningan ring-offset-4 ring-offset-dinas transition-transform active:scale-95"
        />
      </div>
    </div>
  )
}

function Tinjau(props: {
  judul: string
  area: Area
  children: React.ReactNode
  labelKirim: string
  catatan?: string
  onCatatan?: (v: string) => void
  onBatal: () => void
  onUlangi: () => void
  onKirim: () => void
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-dinas">
      <Kepala judul={props.judul} onBatal={props.onBatal} />
      <div className="px-4">{props.children}</div>
      <section className="mt-4 flex-1 rounded-t-[28px] bg-white px-5 pt-5 pb-6">
        <p className="text-[17px] font-semibold text-dinas">{props.area.nama}</p>
        <p className="angka text-[13px] text-redup">21 m dari titik kantor, akurasi GPS ±9 m</p>
        {props.onCatatan && (
          <label className="mt-4 block">
            <span className="text-[13px] font-medium text-redup">Catatan (boleh dikosongkan)</span>
            <input
              value={props.catatan}
              onChange={(e) => props.onCatatan!(e.target.value)}
              placeholder="Contoh: keran bocor, sabun habis"
              className="mt-1.5 w-full rounded-xl border-0 bg-kertas px-4 py-3 text-[15px] placeholder:text-redup/60"
            />
          </label>
        )}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-3">
          <button onClick={props.onUlangi} className="flex h-14 items-center gap-2 rounded-2xl bg-kertas px-5 text-[15px] font-semibold text-dinas hover:bg-[#e9ecf1]">
            <ArrowCounterClockwise size={18} weight="bold" /> Ulangi
          </button>
          <button onClick={props.onKirim} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-dinas text-[16px] font-semibold text-white hover:bg-dinas-2">
            <PaperPlaneTilt size={18} weight="fill" /> {props.labelKirim}
          </button>
        </div>
      </section>
    </div>
  )
}
