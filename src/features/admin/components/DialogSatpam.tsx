import { useState, type FormEvent, type ReactNode } from 'react'
import { ArrowsClockwise } from '@phosphor-icons/react'
import { Dialog, kelasKolom, kelasTombolSekunder, kelasTombolUtama } from '../../../components/ui/Dialog'
import { useKonfirmasi } from '../../../components/ui/Konfirmasi'
import { buatPasswordAcak, type RingkasSatpam } from '../../../lib/satpam'
import { usernameLogin } from '../../../lib/instansi'

function Kolom({ label, catatan, children }: { label: string; catatan?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-[13px] font-medium text-redup">{label}</span>
      {children}
      {catatan && <span className="mt-1 block text-[12.5px] text-redup">{catatan}</span>}
    </label>
  )
}

function KolomPassword({ nilai, onUbah }: { nilai: string; onUbah: (v: string) => void }) {
  return (
    <div className="mt-1.5 flex gap-2">
      <input
        value={nilai}
        onChange={(e) => onUbah(e.target.value)}
        autoComplete="new-password"
        spellCheck={false}
        placeholder="Minimal 8 karakter"
        aria-label="Password"
        className="h-11 w-full rounded-xl border-0 bg-kertas px-4 font-mono text-[15px] text-tinta placeholder:font-sans placeholder:text-redup/60"
        minLength={8}
      />
      <button
        type="button"
        onClick={() => onUbah(buatPasswordAcak())}
        className="grid size-11 shrink-0 place-items-center rounded-xl bg-kertas text-dinas hover:bg-[#e9ecf1]"
        aria-label="Buat password acak"
        title="Buat password acak"
      >
        <ArrowsClockwise size={18} />
      </button>
    </div>
  )
}

function PesanError({ pesan }: { pesan: string | null }) {
  if (!pesan) return null
  return (
    <p role="alert" className="mt-4 rounded-xl bg-bahaya-muda px-4 py-3 text-[14px] font-medium text-bahaya">
      {pesan}
    </p>
  )
}

/** Tambah akun petugas. Username default = No. REG/KTA (seperti akun pegawai asli). */
export function DialogTambahSatpam(props: {
  sebutan: 'satpam' | 'petugas'
  onTutup: () => void
  onSimpan: (p: { nama: string; nip: string; username: string; password: string; no_hp: string }) => Promise<void>
}) {
  const [nama, setNama] = useState('')
  const [nip, setNip] = useState('')
  const [username, setUsername] = useState('')
  const [usernameDiubah, setUsernameDiubah] = useState(false)
  const [password, setPassword] = useState(buatPasswordAcak)
  const [noHp, setNoHp] = useState('')
  const [menyimpan, setMenyimpan] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const usernameAkhir = (usernameDiubah ? username : nip).trim().toLowerCase()

  async function simpan(e: FormEvent) {
    e.preventDefault()
    setMenyimpan(true)
    setError(null)
    try {
      await props.onSimpan({ nama, nip, username: usernameAkhir, password, no_hp: noHp })
    } catch (err) {
      setError((err as Error).message)
      setMenyimpan(false)
    }
  }

  return (
    <Dialog judul={`Tambah ${props.sebutan}`} keterangan="Akun baru langsung bisa dipakai login dari HP." onTutup={props.onTutup} lebar={520}>
      <form onSubmit={simpan} className="mt-5 space-y-4">
        <Kolom label="Nama lengkap">
          <input value={nama} onChange={(e) => setNama(e.target.value)} required className={kelasKolom} placeholder="Contoh: Kasda" />
        </Kolom>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Kolom label="No. REG/KTA">
            <input
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              inputMode="numeric"
              className={`angka ${kelasKolom}`}
              placeholder="2026020230"
            />
          </Kolom>
          <Kolom
            label="Username akun"
            catatan={`${usernameDiubah ? '' : 'Otomatis sama dengan No. REG/KTA. '}Login: ${usernameLogin(usernameAkhir || '…')}`}
          >
            <input
              value={usernameDiubah ? username : nip}
              onChange={(e) => {
                setUsernameDiubah(true)
                setUsername(e.target.value)
              }}
              autoCapitalize="none"
              spellCheck={false}
              required
              className={`angka ${kelasKolom}`}
            />
          </Kolom>
        </div>
        <Kolom label="No. HP (boleh kosong)">
          <input value={noHp} onChange={(e) => setNoHp(e.target.value)} inputMode="tel" className={`angka ${kelasKolom}`} />
        </Kolom>
        <Kolom label="Password awal" catatan="Minimal 8 karakter. Catat dan berikan ke yang bersangkutan.">
          <KolomPassword nilai={password} onUbah={setPassword} />
        </Kolom>

        <PesanError pesan={error} />

        <div className="flex justify-end gap-3 pt-1">
          <button type="button" onClick={props.onTutup} className={kelasTombolSekunder}>
            Batal
          </button>
          <button
            type="submit"
            disabled={menyimpan || !nama.trim() || usernameAkhir.length < 3 || password.length < 8}
            className={kelasTombolUtama}
          >
            {menyimpan ? 'Menyimpan…' : `Tambah ${props.sebutan}`}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

/** Ubah data, reset password, dan aktif/nonaktif dalam satu dialog */
export function DialogUbahSatpam(props: {
  satpam: RingkasSatpam
  onTutup: () => void
  onSimpanProfil: (p: { nama: string; nip: string; no_hp: string }) => Promise<void>
  onResetPassword: (password: string) => Promise<void>
  onSetAktif: (aktif: boolean) => Promise<void>
}) {
  const s = props.satpam
  const [nama, setNama] = useState(s.nama)
  const [nip, setNip] = useState(s.nip ?? '')
  const [noHp, setNoHp] = useState(s.no_hp ?? '')
  const [password, setPassword] = useState('')
  const [proses, setProses] = useState<'profil' | 'password' | 'aktif' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const konfirmasi = useKonfirmasi()

  async function jalankan(jenis: 'profil' | 'password' | 'aktif', fn: () => Promise<void>, pesanBerhasil?: string) {
    setProses(jenis)
    setError(null)
    setInfo(null)
    try {
      await fn()
      if (pesanBerhasil) setInfo(pesanBerhasil)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setProses(null)
    }
  }

  return (
    <>
      <Dialog judul={s.nama} keterangan={`Username login: ${usernameLogin(s.username)}`} onTutup={props.onTutup} lebar={520}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            jalankan('profil', () => props.onSimpanProfil({ nama, nip, no_hp: noHp }), 'Perubahan data sudah disimpan.')
          }}
          className="mt-5 space-y-4"
        >
          <Kolom label="Nama lengkap">
            <input value={nama} onChange={(e) => setNama(e.target.value)} required className={kelasKolom} />
          </Kolom>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Kolom label="No. REG/KTA">
              <input value={nip} onChange={(e) => setNip(e.target.value)} inputMode="numeric" className={`angka ${kelasKolom}`} />
            </Kolom>
            <Kolom label="No. HP">
              <input value={noHp} onChange={(e) => setNoHp(e.target.value)} inputMode="tel" className={`angka ${kelasKolom}`} />
            </Kolom>
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={proses != null || !nama.trim()} className={kelasTombolUtama}>
              {proses === 'profil' ? 'Menyimpan…' : 'Simpan perubahan'}
            </button>
          </div>
        </form>

        <div className="mt-5 border-t border-garis pt-5">
          <p className="text-[14px] font-semibold text-dinas">Reset password</p>
          <p className="mt-0.5 text-[13px] text-redup">Password lama langsung tidak berlaku. Berikan password baru ke petugas.</p>
          <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <KolomPassword nilai={password} onUbah={setPassword} />
            </div>
            <button
              type="button"
              disabled={proses != null || password.length < 8}
              onClick={async () => {
                const ya = await konfirmasi.tanya({
                  judul: `Ganti password ${s.nama}?`,
                  pesan: 'Password lama langsung tidak berlaku. Pastikan password baru sudah dicatat untuk diberikan ke petugas.',
                  ya: 'Ganti password',
                })
                if (ya) jalankan('password', () => props.onResetPassword(password), `Password ${s.nama} sudah diganti menjadi: ${password}`)
              }}
              className={kelasTombolSekunder}
            >
              {proses === 'password' ? 'Mengganti…' : 'Ganti password'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-3 border-t border-garis pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div>
            <p className="text-[14px] font-semibold text-dinas">{s.aktif ? 'Akun aktif' : 'Akun nonaktif'}</p>
            <p className="mt-0.5 text-[13px] text-redup">
              {s.aktif ? 'Nonaktifkan bila petugas tidak bertugas lagi. Riwayat absennya tetap tersimpan.' : 'Petugas ini tidak bisa login.'}
            </p>
          </div>
          <button
            type="button"
            disabled={proses != null}
            onClick={async () => {
              const ya = await konfirmasi.tanya(
                s.aktif
                  ? {
                      judul: `Nonaktifkan ${s.nama}?`,
                      pesan: 'Petugas ini tidak bisa login sampai diaktifkan lagi. Riwayat absensinya tetap tersimpan.',
                      ya: 'Nonaktifkan',
                      nada: 'bahaya',
                    }
                  : { judul: `Aktifkan lagi ${s.nama}?`, pesan: 'Petugas ini bisa login dan absen lagi.', ya: 'Aktifkan' },
              )
              if (ya) jalankan('aktif', () => props.onSetAktif(!s.aktif))
            }}
            className={`h-11 shrink-0 rounded-xl px-5 text-[14px] font-semibold disabled:opacity-50 ${
              s.aktif ? 'bg-bahaya-muda text-bahaya enabled:hover:bg-[#f3d3d5]' : 'bg-aman-muda text-aman enabled:hover:bg-[#d3e9dd]'
            }`}
          >
            {proses === 'aktif' ? 'Memproses…' : s.aktif ? 'Nonaktifkan' : 'Aktifkan lagi'}
          </button>
        </div>

        <PesanError pesan={error} />
        {info && (
          <p role="status" className="mt-4 rounded-xl bg-aman-muda px-4 py-3 text-[14px] font-medium text-aman">
            {info}
          </p>
        )}
      </Dialog>
      {konfirmasi.elemen}
    </>
  )
}
