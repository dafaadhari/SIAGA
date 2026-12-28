import ExcelJS from 'exceljs'
import type { LaporanRow } from '../types/database'
import { formatJam, formatTanggal } from './waktu'
import { labelStatus, rekapPerSatpam } from './status'
import { urlFotoBanyak } from './absen'

export type ModeFoto = 'gambar' | 'tautan' | 'tanpa'

export interface OpsiLaporan {
  rows: LaporanRow[]
  dari: string
  sampai: string
  namaInstansi?: string // mis. 'BPMP Provinsi Banten'
  modeFoto?: ModeFoto
  /** dipanggil saat mengunduh foto, untuk progress bar */
  onProgress?: (selesai: number, total: number) => void
}

const UKURAN_FOTO = 72 // px, tinggi thumbnail di sel
const TINGGI_BARIS_FOTO = 58 // pt

/**
 * Buat file Excel laporan absensi.
 * Sheet 1 "Detail Absensi": satu baris per satpam per hari dinas.
 * Sheet 2 "Rekap per Satpam": jumlah hadir, terlambat, dll.
 *
 * modeFoto:
 *  - 'gambar' : thumbnail ditempel di sel (cocok untuk harian/mingguan; file membesar)
 *  - 'tautan' : link "Lihat foto" (berlaku 7 hari, karena bucket privat)
 *  - 'tanpa'  : tanpa kolom foto
 */
export async function buatLaporanExcel(opsi: OpsiLaporan): Promise<Blob> {
  const { rows, dari, sampai, namaInstansi = 'BPMP', modeFoto = 'gambar', onProgress } = opsi
  const pakaiFoto = modeFoto !== 'tanpa'

  const wb = new ExcelJS.Workbook()
  wb.creator = 'SIAGA - Absensi Satpam BPMP'
  wb.created = new Date()

  // ---------- Sheet 1: Detail ----------
  const ws = wb.addWorksheet('Detail Absensi', {
    pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  })

  const kolom: { header: string; key: string; width: number }[] = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Nama', key: 'nama', width: 24 },
    { header: 'Tanggal', key: 'tanggal', width: 12 },
    { header: 'Shift', key: 'shift', width: 9 },
    { header: 'Jam Datang', key: 'jam_datang', width: 11 },
    ...(pakaiFoto ? [{ header: 'Foto Datang', key: 'foto_datang', width: 14 }] : []),
    { header: 'Jam Pulang', key: 'jam_pulang', width: 11 },
    ...(pakaiFoto ? [{ header: 'Foto Pulang', key: 'foto_pulang', width: 14 }] : []),
    ...(pakaiFoto ? [{ header: 'Foto Kegiatan', key: 'foto_kegiatan', width: 14 }] : []),
    { header: 'Status', key: 'status', width: 34 },
    { header: 'Keterangan', key: 'ket', width: 26 },
  ]
  const nKolom = kolom.length
  const huruf = (i: number) => String.fromCharCode(64 + i) // 1 -> A (cukup untuk < 26 kolom)

  // Kop
  ws.mergeCells(`A1:${huruf(nKolom)}1`)
  ws.getCell('A1').value = `LAPORAN ABSENSI SATPAM ${namaInstansi.toUpperCase()}`
  ws.getCell('A1').font = { bold: true, size: 14 }
  ws.getCell('A1').alignment = { horizontal: 'center' }
  ws.mergeCells(`A2:${huruf(nKolom)}2`)
  ws.getCell('A2').value = `Periode ${formatTanggal(dari)} s.d. ${formatTanggal(sampai)}`
  ws.getCell('A2').alignment = { horizontal: 'center' }
  ws.mergeCells(`A3:${huruf(nKolom)}3`)
  ws.getCell('A3').value = `Dicetak ${formatTanggal(new Date())} ${formatJam(new Date())} WIB`
  ws.getCell('A3').font = { italic: true, size: 9, color: { argb: 'FF666666' } }
  ws.getCell('A3').alignment = { horizontal: 'center' }

  const BARIS_HEADER = 5
  ws.columns = kolom.map((k) => ({ key: k.key, width: k.width }))
  const header = ws.getRow(BARIS_HEADER)
  kolom.forEach((k, i) => (header.getCell(i + 1).value = k.header))
  header.font = { bold: true, color: { argb: 'FFFFFFFF' } }
  header.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
  header.height = 22
  header.eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
  })
  ws.views = [{ state: 'frozen', ySplit: BARIS_HEADER }]

  // URL foto (signed) untuk gambar/tautan
  let urlPeta: Record<string, string> = {}
  if (pakaiFoto) {
    const paths = rows.flatMap((r) => [r.foto_datang, r.foto_pulang, r.foto_kegiatan]).filter((p): p is string => !!p)
    urlPeta = await urlFotoBanyak(paths, modeFoto === 'tautan' ? 60 * 60 * 24 * 7 : 60 * 10)
  }

  const kolFotoDatang = kolom.findIndex((k) => k.key === 'foto_datang') // 0-based
  const kolFotoPulang = kolom.findIndex((k) => k.key === 'foto_pulang')
  const kolFotoKegiatan = kolom.findIndex((k) => k.key === 'foto_kegiatan')

  const tugasFoto: { path: string; row: number; col: number }[] = []

  rows.forEach((r, i) => {
    const nomorBaris = BARIS_HEADER + 1 + i
    const row = ws.getRow(nomorBaris)
    row.getCell('no').value = i + 1
    row.getCell('nama').value = r.nama
    row.getCell('tanggal').value = formatTanggal(r.tanggal_dinas)
    row.getCell('shift').value = `Shift ${r.nama_shift}`
    row.getCell('jam_datang').value = formatJam(r.jam_datang)
    row.getCell('jam_pulang').value = formatJam(r.jam_pulang)
    row.getCell('status').value = labelStatus(r)
    row.getCell('ket').value = [
      r.catatan,
      r.jam_kegiatan ? `Kegiatan ${formatJam(r.jam_kegiatan)}${r.catatan_kegiatan ? `: ${r.catatan_kegiatan}` : ''}` : null,
      r.dikoreksi ? `Dikoreksi admin${r.alasan_koreksi ? `: ${r.alasan_koreksi}` : ''}` : null]
      .filter(Boolean)
      .join('; ')

    for (const [key, path, col] of [
      ['foto_datang', r.foto_datang, kolFotoDatang],
      ['foto_pulang', r.foto_pulang, kolFotoPulang],
      ['foto_kegiatan', r.foto_kegiatan, kolFotoKegiatan],
    ] as const) {
      if (!pakaiFoto || col < 0) continue
      const url = path ? urlPeta[path] : undefined
      if (!path || !url) {
        row.getCell(key).value = '-'
      } else if (modeFoto === 'tautan') {
        row.getCell(key).value = { text: 'Lihat foto', hyperlink: url }
        row.getCell(key).font = { color: { argb: 'FF1D4ED8' }, underline: true }
      } else {
        tugasFoto.push({ path, row: nomorBaris, col })
      }
    }

    row.alignment = { vertical: 'middle', wrapText: true }
    if (modeFoto === 'gambar') row.height = TINGGI_BARIS_FOTO
    ;['no', 'tanggal', 'shift', 'jam_datang', 'jam_pulang'].forEach((k) => {
      row.getCell(k).alignment = { vertical: 'middle', horizontal: 'center' }
    })

    // warna status
    const warna =
      !r.jam_datang || r.status_kehadiran === 'tidak_absen_pulang'
        ? 'FFFDE2E2'
        : r.status_datang === 'terlambat' || r.status_pulang === 'pulang_cepat'
          ? 'FFFEF3C7'
          : null
    if (warna) row.getCell('status').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: warna } }
  })

  // Tempel thumbnail foto
  if (tugasFoto.length) {
    let selesai = 0
    onProgress?.(0, tugasFoto.length)
    await jalankanTerbatas(tugasFoto, 6, async (t) => {
      const base64 = await thumbnailBase64(urlPeta[t.path], UKURAN_FOTO * 2)
      if (base64) {
        const id = wb.addImage({ base64, extension: 'jpeg' })
        ws.addImage(id, {
          tl: { col: t.col + 0.15, row: t.row - 1 + 0.08 },
          ext: { width: UKURAN_FOTO, height: UKURAN_FOTO },
          editAs: 'oneCell',
        })
      }
      onProgress?.(++selesai, tugasFoto.length)
    })
  }

  // Garis tabel
  const barisAkhir = BARIS_HEADER + rows.length
  for (let r = BARIS_HEADER; r <= barisAkhir; r++) {
    for (let c = 1; c <= nKolom; c++) {
      ws.getRow(r).getCell(c).border = garis
    }
  }

  // Kolom tanda tangan
  const ttd = barisAkhir + 3
  const kolTtd = Math.max(1, nKolom - 2)
  ws.getCell(ttd, kolTtd).value = 'Mengetahui,'
  ws.getCell(ttd + 1, kolTtd).value = 'Atasan Satpam'
  ws.getCell(ttd + 5, kolTtd).value = '(..............................)'

  // ---------- Sheet 2: Rekap ----------
  const wr = wb.addWorksheet('Rekap per Satpam')
  wr.columns = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Nama', key: 'nama', width: 26 },
    { header: 'No. REG/KTA', key: 'nip', width: 16 }, // kolom profiles.nip berisi No. REG/KTA
    { header: 'Hari Dinas', key: 'hari_dinas', width: 11 },
    { header: 'Hadir', key: 'hadir', width: 8 },
    { header: 'Tepat Waktu', key: 'tepat_waktu', width: 12 },
    { header: 'Terlambat (kali)', key: 'terlambat_kali', width: 15 },
    { header: 'Terlambat (menit)', key: 'terlambat_menit', width: 16 },
    { header: 'Pulang Cepat', key: 'pulang_cepat', width: 13 },
    { header: 'Tidak Absen Pulang', key: 'tidak_absen_pulang', width: 18 },
    { header: 'Tidak Hadir', key: 'tidak_hadir', width: 11 },
    { header: 'Foto Kegiatan', key: 'kegiatan', width: 13 },
    { header: '% Hadir', key: 'persen_hadir', width: 9 },
  ]
  wr.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  wr.getRow(1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  wr.getRow(1).height = 30
  wr.getRow(1).eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
  })
  rekapPerSatpam(rows).forEach((x, i) => wr.addRow({ no: i + 1, ...x, nip: x.nip ?? '-' }))
  wr.eachRow((row) => row.eachCell((c) => (c.border = garis)))

  const buffer = await wb.xlsx.writeBuffer()
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function namaFileLaporan(dari: string, sampai: string) {
  return dari === sampai ? `Absensi Satpam ${dari}.xlsx` : `Absensi Satpam ${dari} sd ${sampai}.xlsx`
}

export function unduhBlob(blob: Blob, namaFile: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = namaFile
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---------- helper ----------

const tipis = { style: 'thin' as const, color: { argb: 'FFBFBFBF' } }
const garis = { top: tipis, left: tipis, bottom: tipis, right: tipis }

/** Unduh foto lalu perkecil jadi thumbnail JPEG base64 supaya file Excel tetap ringan */
async function thumbnailBase64(url: string, sisi: number): Promise<string | null> {
  try {
    const res = await fetch(url)
    if (!res.ok) return null
    const bitmap = await createImageBitmap(await res.blob())
    const skala = sisi / Math.max(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * skala)
    canvas.height = Math.round(bitmap.height * skala)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.7)
  } catch {
    return null
  }
}

async function jalankanTerbatas<T>(items: T[], batas: number, fn: (item: T) => Promise<void>) {
  let i = 0
  const pekerja = Array.from({ length: Math.min(batas, items.length) }, async () => {
    while (i < items.length) {
      const item = items[i++]
      await fn(item)
    }
  })
  await Promise.all(pekerja)
}
