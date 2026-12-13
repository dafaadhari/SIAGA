/** Nama instansi untuk kepala halaman admin & judul laporan. Ganti dengan nama lengkap, mis. 'BPMP Provinsi Jawa Barat'. */
export const NAMA_INSTANSI = 'BPMP'

/**
 * Kode instansi di depan username saat login: <kode>_<username akun>, mis. 1_2026020230.
 * Akun di database tetap tanpa kode (email semu <username>@absensi.internal), jadi kode
 * bisa dikembangkan jadi banyak instansi nanti tanpa membuat ulang akun.
 */
export const KODE_INSTANSI = '1'

/** Username yang diketik saat login, mis. '1_2026020230' */
export const usernameLogin = (username: string) => `${KODE_INSTANSI}_${username}`

/** Pisahkan kode instansi dari isian login; kembalikan username akun. Error siap tampil. */
export function pisahKodeInstansi(isian: string): string {
  const cocok = /^(\d+)_(.+)$/.exec(isian.trim().toLowerCase())
  if (!cocok) throw new Error(`Awali username dengan kode instansi, contoh ${usernameLogin('2026020230')}.`)
  if (cocok[1] !== KODE_INSTANSI) throw new Error('Kode instansi tidak dikenal. Periksa angka sebelum tanda _ lalu coba lagi.')
  return cocok[2]
}
