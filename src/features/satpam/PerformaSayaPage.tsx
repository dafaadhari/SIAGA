import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { PilihPeriode } from '../../components/ui/PilihPeriode'
import { Tulang } from '../../components/ui/Kerangka'
import { ambilLaporan } from '../../lib/laporan'
import { rekapPerSatpam } from '../../lib/status'
import { formatPersen, periodeDari, rataRata, type JenisPeriode } from '../../lib/performa'
import { tanggalWib } from '../../lib/waktu'
import { ambilLaporanPekerjaan } from '../../lib/area'
import { rumahPeran } from '../../lib/peran'
import type { LaporanRow } from '../../types/database'

/** Statistik performa milik petugas sendiri per minggu / bulan / tahun (RLS: hanya data sendiri) */
export default function PerformaSayaPage() {
  const { session, profil } = useAuth()
  const cs = profil?.role === 'cs'
  const rumah = rumahPeran(profil?.role ?? 'satpam')
  const uid = session?.user.id ?? null

  const [jenis, setJenis] = useState<JenisPeriode>('bulan')
  const [acuan, setAcuan] = useState(tanggalWib())
  const { dari, sampai } = periodeDari(jenis, acuan)

  const [rows, setRows] = useState<LaporanRow[] | null>(null)
  /** Pekerjaan area yang selesai (Cleaning Service) */
  const [selesai, setSelesai] = useState(0)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!uid) return
    let batal = false
    setRows(null)
    setError(null)
    Promise.all([ambilLaporan({ dari, sampai, userId: uid }), cs ? ambilLaporanPekerjaan({ dari, sampai, userId: uid }) : []])
      .then(([r, k]) => {
        if (batal) return
        setRows(r)
        setSelesai(k.filter((x) => x.jam_selesai).length)
      })
      .catch((e: Error) => !batal && setError(e.message))
    return () => {
      batal = true
    }
  }, [uid, cs, dari, sampai])

  const r = rows ? (rekapPerSatpam(rows)[0] ?? null) : null
  const siap = rows != null

  const rincian = [
    { label: 'Tepat waktu', nilai: r?.hadir ? formatPersen(r.persen_tepat) : '-', ket: r?.hadir ? `${r.tepat_waktu} dari ${r.hadir} hari hadir` : '' },
    { label: 'Terlambat', nilai: `${r?.terlambat_kali ?? 0} kali`, ket: r?.terlambat_menit ? `Total ${r.terlambat_menit} menit` : '', warna: r?.terlambat_kali ? 'text-[#f2c06b]' : '' },
    { label: 'Pulang cepat', nilai: `${r?.pulang_cepat ?? 0} kali`, ket: '', warna: r?.pulang_cepat ? 'text-[#f2c06b]' : '' },
    { label: 'Tidak absen pulang', nilai: `${r?.tidak_absen_pulang ?? 0} kali`, ket: '', warna: r?.tidak_absen_pulang ? 'text-[#ff9aa1]' : '' },
    cs
      ? { label: 'Area dibersihkan', nilai: `${selesai} kali`, ket: r?.hadir ? `Rata-rata ${rataRata(selesai, r.hadir)} per hari` : '' }
      : { label: 'Foto kegiatan', nilai: r?.hadir ? `${r.kegiatan} dari ${r.hadir}` : '-', ket: 'Satu foto per shift' },
    { label: 'Tidak hadir', nilai: `${r?.tidak_hadir ?? 0} hari`, ket: '', warna: r?.tidak_hadir ? 'text-[#ff9aa1]' : '' },
  ]

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pt-6 pb-10">
      <header className="flex items-center gap-3">
        <Link
          to={rumah}
          className="grid size-11 place-items-center rounded-full bg-white text-dinas shadow-halus ring-1 ring-garis hover:bg-kertas"
          aria-label="Kembali ke beranda"
        >
          <CaretLeft size={18} weight="bold" />
        </Link>
        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-dinas">Performa saya</h1>
      </header>

      <section className="relative isolate mt-6 overflow-hidden rounded-[28px] bg-dinas text-white">
        <div className="absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
        <div className="px-4 pt-4">
          <PilihPeriode jenis={jenis} acuan={acuan} onJenis={setJenis} onAcuan={setAcuan} />
        </div>

        <div className="px-6 pt-7 pb-6">
          <p className="text-[13px] text-white/60">Kehadiran</p>
          {siap ? (
            <>
              <p className="angka mt-1 text-[56px] leading-none font-semibold tracking-[-0.045em]">{r?.hari_dinas ? formatPersen(r.persen_hadir) : '-'}</p>
              <p className="angka mt-2 text-[14px] text-white/70">
                {r?.hari_dinas ? `Hadir ${r.hadir} dari ${r.hari_dinas} hari ${cs ? 'kerja' : 'dinas'} tercatat` : `Belum ada hari ${cs ? 'kerja' : 'dinas'} pada periode ini`}
              </p>
            </>
          ) : (
            <>
              <Tulang gelap className="mt-2 h-[52px] w-40 rounded-2xl" />
              <Tulang gelap className="mt-3 h-4 w-52" />
            </>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-px border-t border-white/10 bg-white/10">
          {rincian.map((a) => (
            <div key={a.label} className="bg-dinas/95 px-5 py-4">
              <dt className="text-[12.5px] text-white/60">{a.label}</dt>
              <dd>
                {siap ? (
                  <>
                    <span className={`angka mt-1 block text-[22px] leading-none font-semibold tracking-[-0.03em] ${a.warna || 'text-white'}`}>{a.nilai}</span>
                    {a.ket && <span className="angka mt-1.5 block text-[12.5px] text-white/50">{a.ket}</span>}
                  </>
                ) : (
                  <Tulang gelap className="mt-1.5 h-6 w-16" />
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
          Performa gagal dimuat: {error}
        </p>
      )}

      <section className="mt-4 rounded-[20px] bg-white p-5 shadow-halus ring-1 ring-garis">
        <h2 className="text-[15px] font-semibold text-dinas">Yang diperhatikan atasan</h2>
        <ul className="mt-2 space-y-1.5 text-[14px] leading-relaxed text-redup">
          <li>Hadir setiap hari {cs ? 'kerja' : 'dinas'} dan datang tepat waktu.</li>
          <li>{cs ? 'Selalu absen pulang.' : 'Selalu absen pulang sebelum jendela pulang ditutup.'}</li>
          <li>{cs ? 'Setiap area difoto sebelum dan sesudah dibersihkan.' : 'Mengirim satu foto kegiatan di setiap shift.'}</li>
        </ul>
      </section>

      <Link to={`${rumah}/riwayat`} className="mt-3 flex min-h-11 items-center justify-between rounded-xl px-2 py-2 text-[15px] font-medium text-dinas hover:bg-white">
        Lihat riwayat absensi <CaretRight size={18} className="text-redup" />
      </Link>
    </div>
  )
}
