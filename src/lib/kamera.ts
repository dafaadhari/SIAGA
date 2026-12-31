// Kamera langsung dari stream (getUserMedia), TIDAK pakai <input type="file">,
// jadi satpam tidak bisa memilih foto dari galeri.
// Butuh HTTPS (atau localhost) dan izin kamera.

/** 'user' = kamera depan (absen), 'environment' = kamera belakang (foto kegiatan & area) */
export type ArahKamera = 'user' | 'environment'

export async function bukaKamera(video: HTMLVideoElement, arah: ArahKamera = 'user'): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Browser ini tidak mendukung kamera. Gunakan Chrome atau Safari terbaru.')
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: arah, width: { ideal: 1280 }, height: { ideal: 960 } },
      audio: false,
    })
    video.srcObject = stream
    video.setAttribute('playsinline', 'true') // wajib di iPhone
    video.muted = true
    await video.play()
    return stream
  } catch (e) {
    const nama = (e as DOMException)?.name
    if (nama === 'NotAllowedError') throw new Error('Izin kamera ditolak. Aktifkan izin kamera untuk situs ini.')
    if (nama === 'NotFoundError') throw new Error('Kamera tidak ditemukan.')
    throw new Error('Gagal membuka kamera.')
  }
}

export function tutupKamera(stream: MediaStream | null) {
  stream?.getTracks().forEach((t) => t.stop())
}

export interface IsiWatermark {
  nama: string
  jenis: 'DATANG' | 'PULANG' | 'KEGIATAN' | 'SEBELUM' | 'SESUDAH'
  tanggal: string // 'Sabtu, 5 Des 2026'
  jam: string // '06.52.31' (perkiraan jam server)
  lat: number
  lng: number
  akurasi: number
  jarak?: number // meter ke titik kantor (pratinjau)
  lokasi?: string // 'Kantor BPMP'
}

/**
 * Ambil satu frame dari video, perkecil, beri cap teks, lalu jadikan JPEG.
 * Hasil ~100–200 KB, cukup ringan untuk sinyal lemah.
 */
export async function ambilFotoBercap(
  video: HTMLVideoElement,
  cap: IsiWatermark,
  opsi: { sisiTerpanjang?: number; kualitas?: number; cermin?: boolean } = {},
): Promise<{ blob: Blob; dataUrl: string }> {
  const { sisiTerpanjang = 960, kualitas = 0.78, cermin = true } = opsi
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) throw new Error('Kamera belum siap, tunggu sebentar.')

  const skala = Math.min(1, sisiTerpanjang / Math.max(vw, vh))
  const w = Math.round(vw * skala)
  const h = Math.round(vh * skala)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas tidak didukung')

  // Kamera depan biasanya tampil seperti cermin; simpan dengan orientasi yang sama dengan pratinjau
  if (cermin) {
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(video, 0, 0, w, h)
  ctx.setTransform(1, 0, 0, 1, 0, 0)

  await siapkanFontCap()
  gambarCap(ctx, w, h, cap)

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat foto'))), 'image/jpeg', kualitas),
  )
  return { blob, dataUrl: canvas.toDataURL('image/jpeg', 0.6) }
}

/** Font yang sama dengan aplikasi; pastikan sudah termuat sebelum menggambar cap */
export const FONT_CAP = '"Plus Jakarta Sans Variable", system-ui, -apple-system, "Segoe UI", sans-serif'

export async function siapkanFontCap() {
  try {
    await Promise.all([document.fonts.load(`700 48px ${FONT_CAP}`), document.fonts.load(`500 20px ${FONT_CAP}`)])
  } catch {
    /* tetap jalan dengan font sistem */
  }
}

/**
 * Cap geotag di bagian bawah foto, gaya kamera timestamp:
 *
 *   06.52 31 │ Sabtu, 5 Des 2026
 *            │ Absen datang
 *   Ahmad Fauzi
 *   -6.175012, 106.827433  akurasi ±8 m
 *   42 m dari titik Kantor BPMP
 *
 * Latar: gradasi gelap transparan (bukan kotak hitam), jadi foto tetap terlihat.
 */
export function gambarCap(ctx: CanvasRenderingContext2D, w: number, h: number, cap: IsiWatermark) {
  const u = Math.max(12, w / 30) // satuan dasar, ikut lebar foto
  const pad = u * 1.1
  const [jamMenit, detik] = [cap.jam.slice(0, 5), cap.jam.slice(6, 8)]

  const besar = u * 2.7
  const sedang = u * 1.05
  const kecil = u * 0.82
  const jarakBaris = kecil * 1.45

  // Tinggi blok teks dari bawah
  const tinggiBlok = besar + u * 0.9 + sedang * 1.3 + jarakBaris * (cap.jarak != null ? 2 : 1) + pad
  const atas = h - tinggiBlok - u * 0.4

  // Gradasi gelap transparan
  const g = ctx.createLinearGradient(0, atas - u * 3, 0, h)
  g.addColorStop(0, 'rgba(10, 18, 36, 0)')
  g.addColorStop(0.45, 'rgba(10, 18, 36, 0.55)')
  g.addColorStop(1, 'rgba(10, 18, 36, 0.82)')
  ctx.fillStyle = g
  ctx.fillRect(0, atas - u * 3, w, h - atas + u * 3)

  ctx.textBaseline = 'alphabetic'
  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)'
  ctx.shadowBlur = u * 0.25

  // Baris 1: jam besar + detik kecil
  let y = atas + besar * 0.82
  ctx.fillStyle = '#ffffff'
  ctx.font = `700 ${besar}px ${FONT_CAP}`
  ctx.letterSpacing = `${-besar * 0.03}px`
  ctx.fillText(jamMenit, pad, y)
  const lebarJam = ctx.measureText(jamMenit).width
  ctx.letterSpacing = '0px'
  ctx.font = `600 ${sedang}px ${FONT_CAP}`
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)'
  ctx.fillText(detik, pad + lebarJam + u * 0.25, y)
  const lebarDetik = ctx.measureText(detik).width

  // Garis kuningan + tanggal & jenis absen
  const xGaris = pad + lebarJam + u * 0.25 + lebarDetik + u * 0.7
  ctx.shadowBlur = 0
  ctx.fillStyle = '#e6c27a'
  ctx.fillRect(xGaris, y - besar * 0.72, Math.max(2, u * 0.12), besar * 0.74)
  ctx.shadowBlur = u * 0.25
  ctx.fillStyle = '#ffffff'
  ctx.font = `600 ${sedang}px ${FONT_CAP}`
  ctx.fillText(cap.tanggal, xGaris + u * 0.6, y - besar * 0.38)
  ctx.fillStyle = '#e6c27a'
  ctx.font = `600 ${kecil * 1.05}px ${FONT_CAP}`
  const labelJenis = { DATANG: 'Absen datang', PULANG: 'Absen pulang', KEGIATAN: 'Foto kegiatan', SEBELUM: 'Sebelum', SESUDAH: 'Sesudah' }[cap.jenis]
  ctx.fillText(labelJenis, xGaris + u * 0.6, y)

  // Baris 2: nama
  y += u * 0.9 + sedang * 1.1
  ctx.fillStyle = '#ffffff'
  ctx.font = `600 ${sedang}px ${FONT_CAP}`
  ctx.fillText(cap.nama, pad, y)

  // Baris 3–4: koordinat & jarak
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.font = `500 ${kecil}px ${FONT_CAP}`
  y += jarakBaris
  ctx.fillText(`${cap.lat.toFixed(6)}, ${cap.lng.toFixed(6)}   akurasi ±${Math.round(cap.akurasi)} m`, pad, y)
  if (cap.jarak != null) {
    y += jarakBaris
    ctx.fillText(`${Math.round(cap.jarak)} m dari titik ${cap.lokasi ?? 'kantor'}`, pad, y)
  }
  ctx.shadowBlur = 0
}
