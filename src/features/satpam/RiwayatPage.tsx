import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CaretDown, CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useAuth } from '../auth/AuthProvider'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ambilLaporan } from '../../lib/laporan'
import { urlFotoBanyak } from '../../lib/absen'
import { formatBulan, geserBulan, periodeBulan } from '../../lib/periode'
import { statusRingkas } from '../../lib/status'
import { formatJam, formatTanggalHari, tanggalWib } from '../../lib/waktu'
import { Tulang } from '../../components/ui/Kerangka'
import { ambilLaporanPekerjaan } from '../../lib/area'
import { rumahPeran } from '../../lib/peran'
import type { LaporanPekerjaan, LaporanRow } from '../../types/database'

/** F-07: riwayat absensi milik petugas sendiri, per bulan (RLS membatasi ke data sendiri) */
export default function RiwayatPage() {
  const { session, profil } = useAuth()
  const cs = profil?.role === 'cs'
  const uid = session?.user.id ?? null
  const bulanIni = tanggalWib().slice(0, 7)

  const [bulan, setBulan] = useState(bulanIni)
  const [rows, setRows] = useState<LaporanRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [terbuka, setTerbuka] = useState<string | null>(null)
  const [pekerjaan, setPekerjaan] = useState<LaporanPekerjaan[]>([])
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})

  const { dari, sampai } = periodeBulan(bulan)

  useEffect(() => {
    if (!uid) return
    let batal = false
    setRows(null)
    setError(null)
    ambilLaporan({ dari, sampai, userId: uid })
      .then((r) => !batal && setRows([...r].sort((a, b) => b.jadwal_mulai.localeCompare(a.jadwal_mulai))))
      .catch((e: Error) => !batal && setError(e.message))
    return () => {
      batal = true
    }
  }, [uid, dari, sampai])

  // Cleaning Service: area yang dibersihkan ikut tampil di rincian hari
  useEffect(() => {
    if (!uid || !cs) return
    let batal = false
    setPekerjaan([])
    ambilLaporanPekerjaan({ dari, sampai, userId: uid })
      .then((k) => !batal && setPekerjaan(k))
      .catch((e: Error) => !batal && setError(e.message))
    return () => {
      batal = true
    }
  }, [uid, cs, dari, sampai])

  useEffect(() => {
    const paths = (rows ?? []).flatMap((r) => [r.foto_datang, r.foto_pulang]).filter((p): p is string => !!p)
    if (paths.length) urlFotoBanyak(paths).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [rows])

  const hadir = rows?.filter((r) => r.jam_datang).length ?? 0
  const terlambat = rows?.filter((r) => r.status_datang === 'terlambat').length ?? 0
  const bermasalah = rows?.filter((r) => r.status_kehadiran === 'tidak_hadir' || r.status_kehadiran === 'tidak_absen_pulang').length ?? 0
  const nilai = (n: number) => (rows ? String(n) : '…')

  return (
    <div className="mx-auto min-h-dvh max-w-md px-5 pt-6 pb-10">
      <header className="flex items-center gap-3">
        <Link
          to={rumahPeran(profil?.role ?? 'satpam')}
          className="grid size-11 place-items-center rounded-full bg-white text-dinas shadow-halus ring-1 ring-garis hover:bg-kertas"
          aria-label="Kembali ke beranda"
        >
          <CaretLeft size={18} weight="bold" />
        </Link>
        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-dinas">Riwayat absensi</h1>
      </header>

      {/* Ringkasan bulan */}
      <section className="relative isolate mt-6 overflow-hidden rounded-[28px] bg-dinas text-white">
        <div className="absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-kuningan/25 blur-3xl" aria-hidden="true" />
        <div className="flex items-center justify-between px-3 pt-3">
          <button
            onClick={() => setBulan((b) => geserBulan(b, -1))}
            className="grid size-11 place-items-center rounded-full text-white/80 hover:bg-white/10"
            aria-label="Bulan sebelumnya"
          >
            <CaretLeft size={18} weight="bold" />
          </button>
          <p className="text-[17px] font-semibold tracking-[-0.01em]" aria-live="polite">
            {formatBulan(bulan)}
          </p>
          <button
            onClick={() => setBulan((b) => geserBulan(b, 1))}
            disabled={bulan >= bulanIni}
            className="grid size-11 place-items-center rounded-full text-white/80 hover:bg-white/10 disabled:opacity-30"
            aria-label="Bulan berikutnya"
          >
            <CaretRight size={18} weight="bold" />
          </button>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-px border-t border-white/10 bg-white/10">
          {[
            { label: 'Hadir', n: hadir, warna: 'text-white' },
            { label: 'Terlambat', n: terlambat, warna: 'text-[#f2c06b]' },
            { label: 'Tidak hadir / tidak absen pulang', n: bermasalah, warna: 'text-[#ff9aa1]' },
          ].map((a) => (
            <div key={a.label} className="bg-dinas/95 px-4 py-4">
              <p className={`angka text-[30px] leading-none font-semibold tracking-[-0.03em] ${a.warna}`}>{nilai(a.n)}</p>
              <p className="mt-1.5 text-[12.5px] leading-snug text-white/60">{a.label}</p>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
          Riwayat gagal dimuat: {error}
        </p>
      )}

      {/* Daftar hari dinas */}
      <section className="mt-4 overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
        {!rows && !error && (
          <div aria-hidden="true" className="divide-y divide-garis">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="px-5 py-4">
                <div className="flex items-center justify-between">
                  <Tulang className="h-4 w-24" />
                  <Tulang className="h-6 w-24 rounded-full" />
                </div>
                <Tulang className="mt-2 h-3.5 w-52" />
              </div>
            ))}
          </div>
        )}
        {rows?.length === 0 && <p className="px-5 py-5 text-[14px] text-redup">Belum ada absensi di bulan ini.</p>}
        <ul className="divide-y divide-garis">
          {rows?.map((r) => {
            const s = statusRingkas(r)
            const buka = terbuka === r.id
            const areaHariIni = pekerjaan.filter((k) => k.absensi_id === r.id)
            return (
              <li key={r.id}>
                <button
                  onClick={() => setTerbuka(buka ? null : r.id)}
                  aria-expanded={buka}
                  className="flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-kertas"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold">{formatTanggalHari(r.tanggal_dinas)}</span>
                      <StatusBadge nada={s.nada}>{s.teks}</StatusBadge>
                    </span>
                    <span className="angka mt-1 block text-[13px] text-redup">
                      Shift {r.nama_shift}, datang {formatJam(r.jam_datang)}, pulang {formatJam(r.jam_pulang)}
                    </span>
                  </span>
                  <CaretDown size={15} className={`shrink-0 text-redup transition-transform motion-reduce:transition-none ${buka ? 'rotate-180' : ''}`} />
                </button>

                {buka && (
                  <div className="px-5 pb-4">
                    <div className="grid grid-cols-2 gap-2.5">
                      {(['datang', 'pulang'] as const).map((k) => {
                        const path = k === 'datang' ? r.foto_datang : r.foto_pulang
                        const jam = k === 'datang' ? r.jam_datang : r.jam_pulang
                        const url = path ? urlFoto[path] : null
                        return (
                          <figure key={k} className="relative overflow-hidden rounded-2xl bg-kertas">
                            {url ? (
                              <img src={url} alt={`Foto absen ${k}`} className="aspect-[3/4] w-full object-cover" />
                            ) : (
                              <div className="grid aspect-[3/4] w-full place-items-center text-[12.5px] text-redup">
                                {path ? <Tulang className="absolute inset-0 rounded-none" /> : 'Tidak ada foto'}
                              </div>
                            )}
                            <figcaption
                              className={`absolute inset-x-0 bottom-0 flex items-baseline justify-between px-2.5 pt-6 pb-2 text-[12px] ${
                                url ? 'bg-gradient-to-t from-[#0a1224]/80 to-transparent text-white' : 'text-redup'
                              }`}
                            >
                              <span>{k === 'datang' ? 'Datang' : 'Pulang'}</span>
                              <span className="angka text-[14px] font-semibold">{formatJam(jam)}</span>
                            </figcaption>
                          </figure>
                        )
                      })}
                    </div>
                    {areaHariIni.length > 0 && (
                      <ul className="angka mt-3 space-y-1 rounded-2xl bg-kertas px-3.5 py-3 text-[13px]" aria-label="Area yang dibersihkan">
                        {areaHariIni.map((k) => (
                          <li key={k.id} className="flex justify-between gap-3">
                            <span className="font-medium">{k.nama_area}</span>
                            <span className="text-redup">
                              {formatJam(k.jam_mulai)}–{k.jam_selesai ? formatJam(k.jam_selesai) : 'belum selesai'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <dl className="mt-3 space-y-1 text-[13px]">
                      {r.jarak_datang != null && (
                        <div className="flex justify-between gap-3">
                          <dt className="text-redup">Jarak saat datang</dt>
                          <dd className="angka font-medium">
                            {Math.round(r.jarak_datang)} m{r.luar_radius_datang ? ', di luar area' : ''}
                          </dd>
                        </div>
                      )}
                      {r.catatan && (
                        <div className="flex justify-between gap-3">
                          <dt className="shrink-0 text-redup">Catatan</dt>
                          <dd className="text-right">{r.catatan}</dd>
                        </div>
                      )}
                      {r.dikoreksi && (
                        <div className="flex justify-between gap-3">
                          <dt className="shrink-0 text-redup">Dikoreksi admin</dt>
                          <dd className="text-right">{r.alasan_koreksi ?? '-'}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
