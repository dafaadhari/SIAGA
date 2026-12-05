/**
 * Data pegawai satpam ASLI dari klien (BPMP).
 * Username login = No. REG/KTA; nomor itu juga disimpan di profiles.nip.
 * Pembagian shift masih sementara (1–5 Pagi, 6–10 Malam); admin menyesuaikan setelah jadwal asli diketahui.
 *
 * Data pribadi: jangan dibagikan ke luar tim / repositori publik.
 */
export const PEGAWAI: { noReg: string; nama: string; shift: 'Pagi' | 'Malam' }[] = [
  { noReg: '2026020230', nama: 'Kasda', shift: 'Pagi' },
  { noReg: '2026020225', nama: 'Aswati', shift: 'Pagi' },
  { noReg: '2026020226', nama: 'Ruswana', shift: 'Pagi' },
  { noReg: '2026020233', nama: 'Asep Sukahar', shift: 'Pagi' },
  { noReg: '2026020227', nama: 'Hermawandi Kusumah', shift: 'Pagi' },
  { noReg: '2026020232', nama: 'Jujun Junaedi', shift: 'Malam' },
  { noReg: '2026020234', nama: 'Yayat Sutaryat', shift: 'Malam' },
  { noReg: '2026020231', nama: 'Uke Prabowo', shift: 'Malam' },
  { noReg: '2026020228', nama: 'Dimas Nur Aziz', shift: 'Malam' },
  { noReg: '2026020221', nama: 'Enday Patoni', shift: 'Malam' },
]
