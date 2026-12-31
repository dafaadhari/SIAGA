import ExcelJS from 'exceljs'
import type { LaporanPekerjaan, LaporanRow, Peran } from '../types/database'
import { formatJam, formatTanggal } from './waktu'
import { labelStatus, rekapPerSatpam } from './status'
import { urlFotoBanyak } from './absen'
import { selesaiPerPetugas, jumlahAreaSelesai } from './area'
import { NAMA_PERAN } from './peran'

export type ModeFoto = 'gambar' | 'tautan' | 'tanpa'

export interface OpsiLaporan {
  peran?: Peran
  rows: LaporanRow[]
  /** Cleaning Service: isi lembar "Pekerjaan Area" */
  pekerjaan?: LaporanPekerjaan[]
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
 * Buat file Excel laporan absensi satu unit (satpam atau Cleaning Service).
 * Cleaning Service: lembar pertama "Pekerjaan Area" (foto sebelum & sesudah), lalu absensi dan rekap.
 * Sheet "Detail Absensi": satu baris per petugas per hari dinas.
 * Sheet "Rekap per Satpam / Petugas": jumlah hadir, terlambat, dll.
 *
 * modeFoto:
 *  - 'gambar' : thumbnail ditempel di sel (cocok untuk harian/mingguan; file membesar)
 *  - 'tautan' : link "Lihat foto" (berlaku 7 hari, karena bucket privat)
 *  - 'tanpa'  : tanpa kolom foto
 */
export async function buatLaporanExcel(opsi: OpsiLaporan): Promise<Blob> {
  const { peran = 'satpam', rows, pekerjaan = [], dari, sampai, namaInstansi = 'BPMP', modeFoto = 'gambar', onProgress } = opsi
  const cs = peran === 'cs'
  const pakaiFoto = modeFoto !== 'tanpa'

  const wb = new ExcelJS.Workbook()
  wb.creator = 'SIAGA - Absensi Satpam BPMP'
  wb.created = new Date()

  const paths = [
    ...rows.flatMap((r) => [r.foto_datang, r.foto_pulang, r.foto_kegiatan]),
    ...pekerjaan.flatMap((k) => [k.foto_sebelum, k.foto_sesudah]),
  ].filter((p): p is string => !!p)
  // URL foto (signed) untuk gambar/tautan
  const urlPeta: Record<string, string> = pakaiFoto ? await urlFotoBanyak(paths, modeFoto === 'tautan' ? 60 * 60 * 24 * 7 : 60 * 10) : {}
  const tugasFoto: TugasFoto[] = []

  const kop = (judul: string) => ({
    judul: `${judul} ${NAMA_PERAN[peran].toUpperCase()} ${namaInstansi.toUpperCase()}`,
    periode: `Periode ${formatTanggal(dari)} s.d. ${formatTanggal(sampai)}`,
  })
  /** Isi satu sel foto: tautan langsung, gambar ditempel belakangan */
  function isiFoto(ws: ExcelJS.Worksheet, baris: number, kolomKe: number, path: string | null) {
    const sel = ws.getRow(baris).getCell(kolomKe + 1)
    if (!path || !urlPeta[path]) {
      sel.value = '-'
    } else if (modeFoto === 'tautan') {
      sel.value = { text: 'Lihat foto', hyperlink: urlPeta[path] }
      sel.font = { color: { argb: 'FF1D4ED8' }, underline: true }
    } else {
      tugasFoto.push({ ws, path, row: baris, col: kolomKe })
    }
  }

  // ---------- Pekerjaan area (Cleaning Service) ----------
  if (cs) {
    const wp = wb.addWorksheet('Pekerjaan Area', HALAMAN)
    const kolomKerja: KolomLembar[] = [
      { header: 'No', key: 'no', width: 5 },
      { header: 'Nama', key: 'nama', width: 24 },
      { header: 'Tanggal', key: 'tanggal', width: 12 },
      { header: 'Area', key: 'area', width: 20 },
      ...(pakaiFoto
        ? [
            { header: 'Foto Sebelum', key: 'sebelum', width: 14 },
            { header: 'Foto Sesudah', key: 'sesudah', width: 14 },
          ]
        : []),
      { header: 'Mulai', key: 'mulai', width: 9 },
      { header: 'Selesai', key: 'selesai', width: 9 },
      { header: 'Lama (menit)', key: 'lama', width: 13 },
      { header: 'Catatan', key: 'catatan', width: 34 },
    ]
    siapkanLembar(wp, kolomKerja, kop('LAPORAN PEKERJAAN AREA'))
    pekerjaan.forEach((k, i) => {
      const nomor = BARIS_HEADER + 1 + i
      const row = wp.getRow(nomor)
      row.values = {
        no: i + 1,
        nama: k.nama,
        tanggal: formatTanggal(k.tanggal_dinas),
        area: k.nama_area,
        mulai: formatJam(k.jam_mulai),
        selesai: k.jam_selesai ? formatJam(k.jam_selesai) : 'Tidak ada',
        lama: k.lama_menit ?? '-',
        catatan: k.catatan ?? '',
      }
      row.alignment = { vertical: 'middle', wrapText: true }
      for (const key of ['no', 'tanggal', 'mulai', 'selesai', 'lama']) row.getCell(key).alignment = { vertical: 'middle', horizontal: 'center' }
      if (!k.jam_selesai) row.getCell('selesai').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } }
      if (modeFoto === 'gambar') row.height = TINGGI_BARIS_FOTO
      if (pakaiFoto) {
        isiFoto(wp, nomor, 4, k.foto_sebelum)
        isiFoto(wp, nomor, 5, k.foto_sesudah)
      }
    })
    beriGaris(wp, pekerjaan.length, kolomKerja.length)
  }

  // ---------- Detail absensi ----------
  const ws = wb.addWorksheet('Detail Absensi', HALAMAN)

  const kolom: KolomLembar[] = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Nama', key: 'nama', width: 24 },
    { header: 'Tanggal', key: 'tanggal', width: 12 },
    ...(cs ? [] : [{ header: 'Shift', key: 'shift', width: 9 }]),
    { header: 'Jam Datang', key: 'jam_datang', width: 11 },
    ...(pakaiFoto ? [{ header: 'Foto Datang', key: 'foto_datang', width: 14 }] : []),
    { header: 'Jam Pulang', key: 'jam_pulang', width: 11 },
    ...(pakaiFoto ? [{ header: 'Foto Pulang', key: 'foto_pulang', width: 14 }] : []),
    ...(pakaiFoto && !cs ? [{ header: 'Foto Kegiatan', key: 'foto_kegiatan', width: 14 }] : []),
    ...(cs ? [{ header: 'Area Selesai', key: 'area', width: 11 }] : []),
    { header: 'Status', key: 'status', width: 34 },
    { header: 'Keterangan', key: 'ket', width: 26 },
  ]
  const nKolom = kolom.length
  siapkanLembar(ws, kolom, kop('LAPORAN ABSENSI'))

  rows.forEach((r, i) => {
    const nomorBaris = BARIS_HEADER + 1 + i
    const row = ws.getRow(nomorBaris)
    row.getCell('no').value = i + 1
    row.getCell('nama').value = r.nama
    row.getCell('tanggal').value = formatTanggal(r.tanggal_dinas)
    if (cs) row.getCell('area').value = jumlahAreaSelesai(pekerjaan.filter((k) => k.absensi_id === r.id))
    else row.getCell('shift').value = `Shift ${r.nama_shift}`
    row.getCell('jam_datang').value = formatJam(r.jam_datang)
    row.getCell('jam_pulang').value = formatJam(r.jam_pulang)
    row.getCell('status').value = labelStatus(r)
    row.getCell('ket').value = [
      r.catatan,
      r.jam_kegiatan ? `Kegiatan ${formatJam(r.jam_kegiatan)}${r.catatan_kegiatan ? `: ${r.catatan_kegiatan}` : ''}` : null,
      r.dikoreksi ? `Dikoreksi admin${r.alasan_koreksi ? `: ${r.alasan_koreksi}` : ''}` : null]
      .filter(Boolean)
      .join('; ')

    for (const key of ['foto_datang', 'foto_pulang', 'foto_kegiatan'] as const) {
      const kolomKe = kolom.findIndex((k) => k.key === key)
      if (kolomKe >= 0) isiFoto(ws, nomorBaris, kolomKe, r[key])
    }

    row.alignment = { vertical: 'middle', wrapText: true }
    if (modeFoto === 'gambar') row.height = TINGGI_BARIS_FOTO
    ;['no', 'tanggal', cs ? 'area' : 'shift', 'jam_datang', 'jam_pulang'].forEach((k) => {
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
        t.ws.addImage(id, {
          tl: { col: t.col + 0.15, row: t.row - 1 + 0.08 },
          ext: { width: UKURAN_FOTO, height: UKURAN_FOTO },
          editAs: 'oneCell',
        })
      }
      onProgress?.(++selesai, tugasFoto.length)
    })
  }

  beriGaris(ws, rows.length, nKolom)

  // Kolom tanda tangan
  const ttd = BARIS_HEADER + rows.length + 3
  const kolTtd = Math.max(1, nKolom - 2)
  ws.getCell(ttd, kolTtd).value = 'Mengetahui,'
  ws.getCell(ttd + 1, kolTtd).value = cs ? 'Atasan Cleaning Service' : 'Atasan Satpam'
  ws.getCell(ttd + 5, kolTtd).value = '(..............................)'

  // ---------- Rekap ----------
  const selesai = selesaiPerPetugas(pekerjaan)
  const wr = wb.addWorksheet(cs ? 'Rekap per Petugas' : 'Rekap per Satpam')
  wr.columns = [
    { header: 'No', key: 'no', width: 5 },
    { header: 'Nama', key: 'nama', width: 26 },
    { header: 'No. REG/KTA', key: 'nip', width: 16 }, // kolom profiles.nip berisi No. REG/KTA
    { header: cs ? 'Hari Kerja' : 'Hari Dinas', key: 'hari_dinas', width: 11 },
    { header: 'Hadir', key: 'hadir', width: 8 },
    { header: 'Tepat Waktu', key: 'tepat_waktu', width: 12 },
    { header: 'Terlambat (kali)', key: 'terlambat_kali', width: 15 },
    { header: 'Terlambat (menit)', key: 'terlambat_menit', width: 16 },
    { header: 'Pulang Cepat', key: 'pulang_cepat', width: 13 },
    { header: 'Tidak Absen Pulang', key: 'tidak_absen_pulang', width: 18 },
    { header: 'Tidak Hadir', key: 'tidak_hadir', width: 11 },
    cs ? { header: 'Area Dibersihkan (kali)', key: 'area', width: 16 } : { header: 'Foto Kegiatan', key: 'kegiatan', width: 13 },
    { header: '% Hadir', key: 'persen_hadir', width: 9 },
  ]
  wr.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } }
  wr.getRow(1).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
  wr.getRow(1).height = 30
  wr.getRow(1).eachCell((c) => {
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A5F' } }
  })
  rekapPerSatpam(rows).forEach((x, i) => wr.addRow({ no: i + 1, ...x, nip: x.nip ?? '-', area: selesai.get(x.user_id) ?? 0 }))
  wr.eachRow((row) => row.eachCell((c) => (c.border = garis)))

  const buffer = await wb.xlsx.writeBuffer()
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

export function namaFileLaporan(dari: string, sampai: string, peran: Peran = 'satpam') {
  const nama = `Absensi ${NAMA_PERAN[peran]} ${dari}`
  return dari === sampai ? `${nama}.xlsx` : `${nama} sd ${sampai}.xlsx`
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

interface KolomLembar {
  header: string
  key: string
  width: number
}
interface TugasFoto {
  ws: ExcelJS.Worksheet
  path: string
  row: number
  col: number // 0-based
}

const BARIS_HEADER = 5
const HALAMAN: Partial<ExcelJS.AddWorksheetOptions> = {
  pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
}
const huruf = (i: number) => String.fromCharCode(64 + i) // 1 -> A (cukup untuk < 26 kolom)

/** Kop tiga baris + baris judul kolom di BARIS_HEADER */
function siapkanLembar(ws: ExcelJS.Worksheet, kolom: KolomLembar[], kop: { judul: string; periode: string }) {
  const akhir = huruf(kolom.length)
  ws.mergeCells(`A1:${akhir}1`)
  ws.getCell('A1').value = kop.judul
  ws.getCell('A1').font = { bold: true, size: 14 }
  ws.getCell('A1').alignment = { horizontal: 'center' }
  ws.mergeCells(`A2:${akhir}2`)
  ws.getCell('A2').value = kop.periode
  ws.getCell('A2').alignment = { horizontal: 'center' }
  ws.mergeCells(`A3:${akhir}3`)
  ws.getCell('A3').value = `Dicetak ${formatTanggal(new Date())} ${formatJam(new Date())} WIB`
  ws.getCell('A3').font = { italic: true, size: 9, color: { argb: 'FF666666' } }
  ws.getCell('A3').alignment = { horizontal: 'center' }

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
}

function beriGaris(ws: ExcelJS.Worksheet, jumlahBaris: number, jumlahKolom: number) {
  for (let r = BARIS_HEADER; r <= BARIS_HEADER + jumlahBaris; r++) {
    for (let c = 1; c <= jumlahKolom; c++) ws.getRow(r).getCell(c).border = garis
  }
}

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
