// Data contoh untuk halaman pratinjau desain (bukan data asli, nama fiktif)
import f1 from '../../scripts/foto-demo/satpam-1.jpg'
import f2 from '../../scripts/foto-demo/satpam-2.jpg'
import f3 from '../../scripts/foto-demo/satpam-3.jpg'
import f4 from '../../scripts/foto-demo/satpam-4.jpg'
import f5 from '../../scripts/foto-demo/satpam-5.jpg'
import f6 from '../../scripts/foto-demo/satpam-6.jpg'
import f7 from '../../scripts/foto-demo/satpam-7.jpg'
import f8 from '../../scripts/foto-demo/satpam-8.jpg'
import type { BarisTabel } from '../features/admin/components/TabelAbsensi'

export const foto = [f1, f2, f3, f4, f5, f6, f7, f8]

export const barisHariIni: BarisTabel[] = [
  { id: '1', nama: 'Ahmad Fauzi', shift: 'Pagi', jamDatang: '06.48', fotoDatang: f1, jamPulang: null, fotoPulang: null, status: 'Sedang bertugas', nada: 'netral' },
  { id: '2', nama: 'Budi Santoso', shift: 'Pagi', jamDatang: '07.18', fotoDatang: f2, jamPulang: null, fotoPulang: null, status: 'Terlambat 18 menit', nada: 'awas' },
  { id: '3', nama: 'Cecep Hidayat', shift: 'Pagi', jamDatang: '06.55', fotoDatang: f3, jamPulang: null, fotoPulang: null, status: 'Sedang bertugas', nada: 'netral' },
  { id: '4', nama: 'Eko Prasetyo', shift: 'Malam', jamDatang: '18.41', fotoDatang: f5, jamPulang: '07.06', fotoPulang: f5, status: 'Tepat waktu', nada: 'aman' },
  { id: '5', nama: 'Fajar Nugroho', shift: 'Malam', jamDatang: '18.52', fotoDatang: f6, jamPulang: '07.02', fotoPulang: f6, status: 'Tepat waktu', nada: 'aman' },
  { id: '6', nama: 'Galih Permana', shift: 'Malam', jamDatang: '19.09', fotoDatang: f7, jamPulang: '06.21', fotoPulang: f7, status: 'Pulang cepat 39 menit', nada: 'awas' },
  { id: '7', nama: 'Hendra Saputra', shift: 'Malam', jamDatang: '18.47', fotoDatang: f8, jamPulang: null, fotoPulang: null, status: 'Tidak absen pulang', nada: 'bahaya' },
]

export interface BarisLaporan {
  no: number
  nama: string
  tanggal: string
  shift: string
  datang: string
  pulang: string
  status: string
  nada: 'aman' | 'awas' | 'bahaya' | 'netral'
  foto: string
  ket: string
}

export const barisLaporan: BarisLaporan[] = [
  { no: 1, nama: 'Ahmad Fauzi', tanggal: '01/12/2026', shift: 'Pagi', datang: '06.41', pulang: '19.08', status: 'Tepat waktu', nada: 'aman', foto: f1, ket: '' },
  { no: 2, nama: 'Budi Santoso', tanggal: '01/12/2026', shift: 'Pagi', datang: '07.22', pulang: '19.03', status: 'Terlambat 22 menit', nada: 'awas', foto: f2, ket: 'Macet di jalan' },
  { no: 3, nama: 'Eko Prasetyo', tanggal: '01/12/2026', shift: 'Malam', datang: '18.37', pulang: '07.11', status: 'Tepat waktu', nada: 'aman', foto: f5, ket: '' },
  { no: 4, nama: 'Fajar Nugroho', tanggal: '01/12/2026', shift: 'Malam', datang: '18.50', pulang: '07.04', status: 'Tepat waktu', nada: 'aman', foto: f6, ket: '' },
  { no: 5, nama: 'Ahmad Fauzi', tanggal: '02/12/2026', shift: 'Pagi', datang: '06.52', pulang: '19.01', status: 'Tepat waktu', nada: 'aman', foto: f1, ket: '' },
  { no: 6, nama: 'Cecep Hidayat', tanggal: '02/12/2026', shift: 'Pagi', datang: '06.58', pulang: '18.22', status: 'Pulang cepat 38 menit', nada: 'awas', foto: f3, ket: 'Izin anak sakit' },
  { no: 7, nama: 'Galih Permana', tanggal: '02/12/2026', shift: 'Malam', datang: '18.44', pulang: '07.15', status: 'Tepat waktu', nada: 'aman', foto: f7, ket: '' },
  { no: 8, nama: 'Hendra Saputra', tanggal: '02/12/2026', shift: 'Malam', datang: '-', pulang: '-', status: 'Tidak hadir', nada: 'bahaya', foto: '', ket: 'Izin sakit (diinput admin)' },
  { no: 9, nama: 'Cecep Hidayat', tanggal: '03/12/2026', shift: 'Pagi', datang: '06.47', pulang: '19.05', status: 'Tepat waktu', nada: 'aman', foto: f3, ket: '' },
  { no: 10, nama: 'Dedi Kurniawan', tanggal: '03/12/2026', shift: 'Pagi', datang: '07.31', pulang: '19.12', status: 'Terlambat 31 menit', nada: 'awas', foto: f4, ket: '' },
]
