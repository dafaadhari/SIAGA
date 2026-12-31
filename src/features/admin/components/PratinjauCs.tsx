import { useEffect, useState } from 'react'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { Tulang } from '../../../components/ui/Kerangka'
import { jumlahAreaSelesai } from '../../../lib/area'
import { urlFotoBanyak } from '../../../lib/absen'
import { statusRingkas } from '../../../lib/status'
import { formatDurasi, formatJam, formatTanggal } from '../../../lib/waktu'
import type { LaporanPekerjaan, LaporanRow } from '../../../types/database'

const JUMLAH = 15

/** Pratinjau Excel Cleaning Service: lembar "Pekerjaan area" dan "Absensi" */
export function PratinjauCs({ rows, pekerjaan }: { rows: LaporanRow[] | null; pekerjaan: LaporanPekerjaan[] }) {
  const [lembar, setLembar] = useState<'pekerjaan' | 'absensi'>('pekerjaan')
  const [urlFoto, setUrlFoto] = useState<Record<string, string>>({})

  useEffect(() => {
    const paths = pekerjaan.slice(0, JUMLAH).flatMap((k) => [k.foto_sebelum, k.foto_sesudah]).filter((p): p is string => !!p)
    if (paths.length) urlFotoBanyak(paths).then((u) => setUrlFoto((lama) => ({ ...lama, ...u })))
  }, [pekerjaan])

  const th = 'px-5 pt-4 pb-3 font-medium whitespace-nowrap'
  const td = 'px-5 py-2.5 whitespace-nowrap'
  const total = lembar === 'pekerjaan' ? pekerjaan.length : (rows?.length ?? 0)
  const kolom =
    lembar === 'pekerjaan'
      ? ['No', 'Nama', 'Tanggal', 'Area', 'Sebelum', 'Sesudah', 'Mulai', 'Selesai', 'Lama', 'Catatan']
      : ['No', 'Nama', 'Tanggal', 'Datang', 'Pulang', 'Status', 'Area selesai']
  const foto = (path: string | null) =>
    path && urlFoto[path] ? <img src={urlFoto[path]} alt="" className="h-14 w-11 rounded-lg bg-kertas object-cover" /> : <span className="text-redup">-</span>

  return (
    <>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold tracking-[-0.01em] text-dinas">
          Pratinjau
          {rows && total > 0 && (
            <span className="angka ml-2 text-[13px] font-normal text-redup">
              {total} baris{total > JUMLAH ? `, ditampilkan ${JUMLAH} pertama` : ''}
            </span>
          )}
        </h2>
        <div className="inline-flex rounded-2xl bg-[#e9ecf1] p-1" role="radiogroup" aria-label="Lembar Excel">
          {(
            [
              ['pekerjaan', 'Pekerjaan area'],
              ['absensi', 'Absensi'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="radio"
              aria-checked={lembar === id}
              onClick={() => setLembar(id)}
              className={`h-9 rounded-xl px-4 text-[14px] ${lembar === id ? 'bg-white font-semibold text-dinas shadow-halus ring-1 ring-garis' : 'text-redup hover:text-dinas'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="relative mt-3 overflow-x-auto rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
        <table className="angka w-full text-left text-[14px]">
          <thead className="text-[13px] text-redup">
            <tr>
              {kolom.map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr]:border-t [&>tr]:border-garis">
            {!rows &&
              Array.from({ length: 6 }, (_, i) => (
                <tr key={i} aria-hidden="true">
                  {kolom.map((h) => (
                    <td key={h} className={td}>
                      <Tulang className="h-4 w-14" />
                    </td>
                  ))}
                </tr>
              ))}
            {rows && total === 0 && (
              <tr>
                <td colSpan={kolom.length} className="px-5 py-6 text-redup">
                  {lembar === 'pekerjaan' ? 'Tidak ada pekerjaan area pada periode ini.' : 'Tidak ada absensi pada periode ini.'}
                </td>
              </tr>
            )}
            {rows && lembar === 'pekerjaan'
              ? pekerjaan.slice(0, JUMLAH).map((k, i) => (
                  <tr key={k.id}>
                    <td className={`${td} text-redup`}>{i + 1}</td>
                    <td className={`${td} font-medium`}>{k.nama}</td>
                    <td className={td}>{formatTanggal(k.tanggal_dinas)}</td>
                    <td className={`${td} font-medium`}>{k.nama_area}</td>
                    <td className={td}>{foto(k.foto_sebelum)}</td>
                    <td className={td}>{foto(k.foto_sesudah)}</td>
                    <td className={td}>{formatJam(k.jam_mulai)}</td>
                    <td className={td}>{formatJam(k.jam_selesai)}</td>
                    <td className={td}>{k.lama_menit != null ? formatDurasi(k.lama_menit * 60_000) : '-'}</td>
                    <td className="px-5 py-2.5 text-redup">{k.catatan}</td>
                  </tr>
                ))
              : rows?.slice(0, JUMLAH).map((r, i) => {
                  const s = statusRingkas(r)
                  return (
                    <tr key={r.id}>
                      <td className={`${td} text-redup`}>{i + 1}</td>
                      <td className={`${td} font-medium`}>{r.nama}</td>
                      <td className={td}>{formatTanggal(r.tanggal_dinas)}</td>
                      <td className={td}>{formatJam(r.jam_datang)}</td>
                      <td className={td}>{formatJam(r.jam_pulang)}</td>
                      <td className={td}>
                        <StatusBadge nada={s.nada}>{s.teks}</StatusBadge>
                      </td>
                      <td className={td}>{jumlahAreaSelesai(pekerjaan.filter((k) => k.absensi_id === r.id))}</td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>
    </>
  )
}
