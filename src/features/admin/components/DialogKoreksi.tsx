import { useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from '@phosphor-icons/react'
import { ambilDaftarShift } from '../../../lib/satpam'
import type { NilaiKoreksi } from '../../../lib/koreksi'
import { dariInputWaktu, formatJamShift, keInputWaktu } from '../../../lib/waktu'
import type { Peran, Shift } from '../../../types/database'

/**
 * F-18: koreksi shift dan jam datang/pulang oleh admin. Alasan wajib.
 * Status (terlambat/pulang cepat) dihitung ulang oleh trigger di database, bukan di sini.
 */
export function DialogKoreksi(props: {
  nama: string
  keterangan: string // 'Shift 1, 5 Des 2026'
  shift: { id: number; nama: string }
  /** Hanya shift milik peran ini yang bisa dipilih */
  peran?: Peran
  jamDatang: string | null // ISO
  jamPulang: string | null
  alasanLama?: string | null
  onTutup: () => void
  onSimpan: (nilai: NilaiKoreksi) => Promise<void>
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [datang, setDatang] = useState(keInputWaktu(props.jamDatang))
  const [pulang, setPulang] = useState(keInputWaktu(props.jamPulang))
  const [alasan, setAlasan] = useState('')
  const [shifts, setShifts] = useState<Shift[]>([])
  const [shiftId, setShiftId] = useState(props.shift.id)
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    // gagal dimuat: shift tidak bisa diganti, koreksi jam tetap bisa
    ambilDaftarShift(props.peran).then(setShifts, () => {})
  }, [props.peran])

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setMenyimpan(true)
    setError(null)
    try {
      await props.onSimpan({
        jamDatang: dariInputWaktu(datang),
        jamPulang: dariInputWaktu(pulang),
        alasan,
        shiftBaru: shiftId === props.shift.id ? null : (shifts.find((s) => s.id === shiftId) ?? null),
      })
    } catch (err) {
      setError((err as Error).message)
      setMenyimpan(false)
    }
  }

  const kolom = 'mt-1.5 h-11 w-full rounded-xl border-0 bg-kertas px-4 text-[15px] text-tinta'

  return (
    <dialog
      ref={ref}
      // hanya penutupan dialog ini sendiri, bukan dialog lain yang bersarang di dalamnya
      onClose={(e) => e.target === e.currentTarget && props.onTutup()}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      aria-labelledby="judul-koreksi"
      className="dialog-siaga m-auto w-[min(480px,calc(100vw-2rem))] rounded-[20px] bg-white p-0 text-tinta shadow-[0_24px_60px_rgb(22_35_63/0.25)] backdrop:bg-dinas/40 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={simpan} className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="judul-koreksi" className="text-[17px] font-semibold tracking-[-0.01em] text-dinas">
              Koreksi absensi
            </h2>
            <p className="mt-0.5 text-[13px] text-redup">
              {props.nama}, {props.keterangan}
            </p>
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="-mt-1 -mr-2 grid size-9 place-items-center rounded-full text-redup hover:bg-kertas hover:text-tinta"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <label className="mt-5 block">
          <span className="text-[13px] font-medium text-redup">Shift</span>
          <select value={shiftId} onChange={(e) => setShiftId(Number(e.target.value))} className={`angka ${kolom}`}>
            {!shifts.some((s) => s.id === props.shift.id) && <option value={props.shift.id}>Shift {props.shift.nama}</option>}
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                Shift {s.nama} ({formatJamShift(s.jam_mulai)}–{formatJamShift(s.jam_selesai)})
              </option>
            ))}
          </select>
        </label>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="text-[13px] font-medium text-redup">Jam datang</span>
            <input type="datetime-local" value={datang} onChange={(e) => setDatang(e.target.value)} className={`angka ${kolom}`} />
          </label>
          <label className="block">
            <span className="text-[13px] font-medium text-redup">Jam pulang</span>
            <input type="datetime-local" value={pulang} onChange={(e) => setPulang(e.target.value)} className={`angka ${kolom}`} />
          </label>
        </div>
        <p className="mt-2 text-[12.5px] text-redup">Waktu dalam WIB. Kosongkan bila memang tidak absen.</p>

        <label className="mt-4 block">
          <span className="text-[13px] font-medium text-redup">Alasan koreksi (wajib)</span>
          <textarea
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            rows={3}
            required
            placeholder={props.alasanLama ? `Koreksi sebelumnya: ${props.alasanLama}` : 'Contoh: lupa absen pulang, sudah dikonfirmasi atasan'}
            className="mt-1.5 w-full resize-none rounded-xl border-0 bg-kertas px-4 py-3 text-[15px] placeholder:text-redup/60"
          />
        </label>

        <p className="mt-3 text-[12.5px] text-redup">
          Status terlambat dan pulang cepat dihitung ulang otomatis. Data lama tersimpan di riwayat koreksi.
        </p>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={() => ref.current?.close()} className="h-11 rounded-xl bg-kertas px-5 text-[14px] font-semibold text-dinas hover:bg-[#e9ecf1]">
            Batal
          </button>
          <button
            type="submit"
            disabled={menyimpan || !alasan.trim()}
            className="h-11 rounded-xl bg-dinas px-5 text-[14px] font-semibold text-white enabled:hover:bg-dinas-2 disabled:opacity-50"
          >
            {menyimpan ? 'Menyimpan…' : 'Simpan koreksi'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
