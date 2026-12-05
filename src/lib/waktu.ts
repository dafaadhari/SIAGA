// Jam resmi absen selalu now() di database. Modul ini hanya untuk TAMPILAN:
// jam di beranda dan cap di foto memakai perkiraan jam server, bukan jam HP,
// supaya satpam yang mengubah jam HP tidak melihat angka yang berbeda.

export const ZONA_WAKTU = 'Asia/Jakarta'

let selisihMs = 0

/** Panggil dengan waktu_server dari RPC status_saya() */
export function sinkronWaktuServer(waktuServerIso: string) {
  selisihMs = new Date(waktuServerIso).getTime() - Date.now()
}

export function waktuServerSekarang(): Date {
  return new Date(Date.now() + selisihMs)
}

const fmt = (opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('id-ID', { timeZone: ZONA_WAKTU, ...opts })

const fmtJam = fmt({ hour: '2-digit', minute: '2-digit', hour12: false })
const fmtJamDetik = fmt({ hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const fmtTanggal = fmt({ day: '2-digit', month: '2-digit', year: 'numeric' })
const fmtTanggalPanjang = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

/** '07.05' */
export const formatJam = (iso: string | Date | null) => (iso ? fmtJam.format(new Date(iso)) : '-')
/** '07.05.12' */
export const formatJamDetik = (iso: string | Date) => fmtJamDetik.format(new Date(iso))
/** '05/12/2026' — terima 'YYYY-MM-DD' atau ISO lengkap */
export const formatTanggal = (tgl: string | Date) =>
  fmtTanggal.format(typeof tgl === 'string' && tgl.length === 10 ? new Date(`${tgl}T12:00:00+07:00`) : new Date(tgl))
/** 'Sabtu, 5 Desember 2026' */
export const formatTanggalPanjang = (tgl: string | Date) =>
  fmtTanggalPanjang.format(typeof tgl === 'string' && tgl.length === 10 ? new Date(`${tgl}T12:00:00+07:00`) : new Date(tgl))

const fmtTanggalCap = fmt({ weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
const fmtJamAngka = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA_WAKTU, hour: '2-digit', hourCycle: 'h23' })

/** 'Sabtu, 5 Des 2026' (untuk cap foto) */
export const formatTanggalCap = (d: Date) => fmtTanggalCap.format(d)

/** 'Selamat pagi' / 'siang' / 'sore' / 'malam' menurut jam WIB */
export function sapaan(d: Date = waktuServerSekarang()): string {
  const jam = Number(fmtJamAngka.format(d))
  if (jam >= 4 && jam < 11) return 'Selamat pagi'
  if (jam >= 11 && jam < 15) return 'Selamat siang'
  if (jam >= 15 && jam < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const fmtTanggalPendek = fmt({ day: 'numeric', month: 'short', year: 'numeric' })
const fmtTanggalSingkat = fmt({ day: 'numeric', month: 'short' })
const fmtJamInput = new Intl.DateTimeFormat('en-GB', { timeZone: ZONA_WAKTU, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const keDate = (tgl: string | Date) =>
  typeof tgl === 'string' && tgl.length === 10 ? new Date(`${tgl}T12:00:00+07:00`) : new Date(tgl)

/** '5 Des 2026' */
export const formatTanggalPendek = (tgl: string | Date) => fmtTanggalPendek.format(keDate(tgl))
const fmtTanggalHari = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
/** 'Jum, 4 Des' */
export const formatTanggalHari = (tgl: string | Date) => fmtTanggalHari.format(keDate(tgl))
/** '5 Des' */
export const formatTanggalSingkat = (tgl: string | Date) => fmtTanggalSingkat.format(keDate(tgl))

/** 'Berakhir 10 jam 46 menit lagi' → bagian '10 jam 46 menit' */
export function formatDurasi(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 60_000))
  const jam = Math.floor(total / 60)
  const menit = total % 60
  if (jam === 0) return `${menit} menit`
  return menit === 0 ? `${jam} jam` : `${jam} jam ${menit} menit`
}

/** ISO → nilai <input type="datetime-local"> dalam WIB ('2026-12-05T07:05') */
export function keInputWaktu(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${tanggalWib(d)}T${fmtJamInput.format(d)}`
}

/** Nilai <input type="datetime-local"> (dibaca sebagai WIB) → ISO, atau null bila kosong */
export function dariInputWaktu(nilai: string): string | null {
  return nilai ? new Date(`${nilai}:00+07:00`).toISOString() : null
}

/** 'YYYY-MM-DD' menurut WIB */
export function tanggalWib(d: Date = waktuServerSekarang()): string {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_WAKTU, year: 'numeric', month: '2-digit', day: '2-digit' })
  return p.format(d)
}

/** '07:00:00' -> '07.00' */
export const formatJamShift = (jam: string) => jam.slice(0, 5).replace(':', '.')
