import { useState, type FormEvent } from 'react'
import { CheckCircle, XCircle } from '@phosphor-icons/react'
import { Dialog, kelasTombolSekunder, kelasTombolUtama } from '../../../components/ui/Dialog'
import { formatPersen } from '../../../lib/performa'
import { formatTanggal } from '../../../lib/waktu'
import type { RekapSatpam } from '../../../lib/status'
import type { HasilPenilaian, Penilaian } from '../../../types/database'

/**
 * Kualifikasi lanjut kontrak: admin memilih Layak / Tidak layak untuk satu periode,
 * dibantu angka performa periode itu. Penilaian lama bisa diganti.
 */
export function DialogPenilaian(props: {
  nama: string
  periode: string // 'Bulanan, Desember 2026'
  rekap: RekapSatpam | null
  /** Cleaning Service: jumlah pekerjaan area selesai, menggantikan angka foto kegiatan */
  areaSelesai?: number
  lama: Penilaian | null
  onSimpan: (hasil: HasilPenilaian, catatan: string) => Promise<void>
  onTutup: () => void
}) {
  const [hasil, setHasil] = useState<HasilPenilaian | null>(props.lama?.hasil ?? null)
  const [catatan, setCatatan] = useState(props.lama?.catatan ?? '')
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const r = props.rekap
  const angka = [
    { label: props.areaSelesai != null ? 'Hari kerja' : 'Hari dinas', nilai: r ? String(r.hari_dinas) : '0' },
    { label: 'Kehadiran', nilai: r?.hari_dinas ? formatPersen(r.persen_hadir) : '-' },
    { label: 'Tepat waktu', nilai: r?.hadir ? formatPersen(r.persen_tepat) : '-' },
    { label: 'Terlambat', nilai: r ? `${r.terlambat_kali} kali` : '-' },
    { label: 'Tidak absen pulang', nilai: r ? `${r.tidak_absen_pulang} kali` : '-' },
    props.areaSelesai != null
      ? { label: 'Area dibersihkan', nilai: `${props.areaSelesai} kali` }
      : { label: 'Foto kegiatan', nilai: r ? `${r.kegiatan} dari ${r.hadir}` : '-' },
  ]

  async function simpan(e: FormEvent) {
    e.preventDefault()
    if (!hasil) return
    setMenyimpan(true)
    setError(null)
    try {
      await props.onSimpan(hasil, catatan)
    } catch (err) {
      setError((err as Error).message)
      setMenyimpan(false)
    }
  }

  const pilihan: { nilai: HasilPenilaian; label: string; ket: string; Ikon: typeof CheckCircle; aktif: string }[] = [
    { nilai: 'layak', label: 'Layak', ket: 'Lanjut kontrak', Ikon: CheckCircle, aktif: 'bg-aman-muda text-aman ring-aman' },
    { nilai: 'tidak_layak', label: 'Tidak layak', ket: 'Tidak lanjut kontrak', Ikon: XCircle, aktif: 'bg-bahaya-muda text-bahaya ring-bahaya' },
  ]

  return (
    <Dialog judul={`Kualifikasi ${props.nama}`} keterangan={props.periode} onTutup={props.onTutup} lebar={520}>
      <form onSubmit={simpan}>
        <dl className="angka mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-garis ring-1 ring-garis sm:grid-cols-3">
          {angka.map((a) => (
            <div key={a.label} className="bg-kertas px-3.5 py-3">
              <dt className="text-[12.5px] text-redup">{a.label}</dt>
              <dd className="mt-0.5 text-[16px] font-semibold text-dinas">{a.nilai}</dd>
            </div>
          ))}
        </dl>

        <fieldset className="mt-5">
          <legend className="text-[13px] font-medium text-redup">Hasil penilaian</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-3" role="radiogroup">
            {pilihan.map(({ nilai, label, ket, Ikon, aktif }) => {
              const dipilih = hasil === nilai
              return (
                <button
                  key={nilai}
                  type="button"
                  role="radio"
                  aria-checked={dipilih}
                  onClick={() => setHasil(nilai)}
                  className={`flex items-center gap-3 rounded-2xl p-3.5 text-left ring-1 ${
                    dipilih ? `${aktif} ring-2` : 'bg-white text-tinta ring-garis hover:bg-kertas'
                  }`}
                >
                  <Ikon size={24} weight={dipilih ? 'fill' : 'regular'} className={dipilih ? '' : 'text-redup'} />
                  <span className="leading-tight">
                    <span className="block text-[15px] font-semibold">{label}</span>
                    <span className={`block text-[12.5px] ${dipilih ? 'opacity-80' : 'text-redup'}`}>{ket}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <label className="mt-4 block">
          <span className="text-[13px] font-medium text-redup">Catatan (boleh dikosongkan)</span>
          <textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={3}
            placeholder="Contoh: kehadiran baik, perlu lebih disiplin absen pulang"
            className="mt-1.5 w-full resize-none rounded-xl border-0 bg-kertas px-4 py-3 text-[15px] text-tinta placeholder:text-redup/60"
          />
        </label>

        {props.lama && (
          <p className="mt-2 text-[12.5px] text-redup">Terakhir dinilai {formatTanggal(props.lama.dinilai_pada)}. Menyimpan akan mengganti penilaian ini.</p>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={props.onTutup} className={kelasTombolSekunder}>
            Batal
          </button>
          <button type="submit" disabled={!hasil || menyimpan} className={kelasTombolUtama}>
            {menyimpan ? 'Menyimpan…' : 'Simpan penilaian'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
