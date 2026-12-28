import { formatJamShift } from '../../../lib/waktu'
import type { Shift } from '../../../types/database'

/** Pilihan shift sebelum absen datang. Satpam bergantian shift, jadi semuanya selalu bisa dipilih. */
export function PilihShift(props: { shifts: Shift[]; dipilih: number | null; onPilih: (id: number) => void }) {
  return (
    <fieldset>
      <legend className="px-1 text-[14px] font-semibold text-dinas">Masuk shift berapa?</legend>
      <div className="mt-2 grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-[#e9ecf1] p-1">
        {props.shifts.map((s) => (
          <label
            key={s.id}
            className="flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl px-1 text-redup hover:text-dinas has-checked:bg-white has-checked:text-dinas has-checked:shadow-halus has-checked:ring-1 has-checked:ring-garis has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-dinas"
          >
            <input
              type="radio"
              name="shift"
              value={s.id}
              checked={s.id === props.dipilih}
              onChange={() => props.onPilih(s.id)}
              className="sr-only"
            />
            <span className="text-[15px] font-semibold">Shift {s.nama}</span>
            <span className="angka text-[13px]">
              {formatJamShift(s.jam_mulai)}–{formatJamShift(s.jam_selesai)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
