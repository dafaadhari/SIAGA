import { useCallback, useState, type ReactNode } from 'react'
import { Question, WarningCircle } from '@phosphor-icons/react'
import { Dialog, kelasTombolBahaya, kelasTombolSekunder, kelasTombolUtama } from './Dialog'

export interface OpsiKonfirmasi {
  judul: string
  pesan?: ReactNode
  /** Teks tombol setuju, sebut aksinya: 'Keluar', 'Nonaktifkan', 'Simpan lokasi' */
  ya: string
  tidak?: string
  /** 'bahaya' untuk aksi yang sulit dibatalkan (keluar, nonaktifkan) */
  nada?: 'bahaya' | 'utama'
}

function DialogKonfirmasi(props: OpsiKonfirmasi & { onJawab: (ya: boolean) => void }) {
  const bahaya = props.nada === 'bahaya'
  const Ikon = bahaya ? WarningCircle : Question
  return (
    <Dialog label={props.judul} role="alertdialog" onTutup={() => props.onJawab(false)} lebar={400}>
      <div className="flex flex-col items-center pt-1 text-center">
        <span className={`grid size-12 place-items-center rounded-full ${bahaya ? 'bg-bahaya-muda text-bahaya' : 'bg-kertas text-dinas'}`}>
          <Ikon size={26} weight="fill" />
        </span>
        <h2 className="mt-4 text-[17px] font-semibold tracking-[-0.01em] text-dinas">{props.judul}</h2>
        {props.pesan && <div className="mt-1.5 text-[14px] leading-relaxed text-redup">{props.pesan}</div>}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => props.onJawab(false)} className={kelasTombolSekunder}>
          {props.tidak ?? 'Batal'}
        </button>
        <button type="button" autoFocus onClick={() => props.onJawab(true)} className={bahaya ? kelasTombolBahaya : kelasTombolUtama}>
          {props.ya}
        </button>
      </div>
    </Dialog>
  )
}

/**
 * Pop-up konfirmasi sebelum aksi penting.
 *   const konfirmasi = useKonfirmasi()
 *   if (await konfirmasi.tanya({ judul: 'Keluar dari SIAGA?', ya: 'Keluar', nada: 'bahaya' })) keluar()
 *   ...render {konfirmasi.elemen}
 */
export function useKonfirmasi() {
  const [aktif, setAktif] = useState<(OpsiKonfirmasi & { selesai: (ya: boolean) => void }) | null>(null)
  const tanya = useCallback((opsi: OpsiKonfirmasi) => new Promise<boolean>((selesai) => setAktif({ ...opsi, selesai })), [])
  const elemen = aktif ? (
    <DialogKonfirmasi
      {...aktif}
      onJawab={(ya) => {
        aktif.selesai(ya)
        setAktif(null)
      }}
    />
  ) : null
  return { tanya, elemen }
}
