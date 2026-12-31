import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  ChartBar,
  ClipboardText,
  FileText,
  GearSix,
  List,
  SignOut,
  SquaresFour,
  UsersThree,
  X,
  type Icon,
} from '@phosphor-icons/react'
import { Emblem } from '../../../components/ui/Emblem'
import { useKonfirmasi } from '../../../components/ui/Konfirmasi'

export type MenuAdmin = 'ringkasan' | 'absensi' | 'laporan' | 'performa' | 'satpam' | 'pengaturan'

const menu: { id: MenuAdmin; label: string; href: string; ikon: Icon }[] = [
  { id: 'ringkasan', label: 'Hari ini', href: '/admin', ikon: SquaresFour },
  { id: 'absensi', label: 'Data absensi', href: '/admin/absensi', ikon: ClipboardText },
  { id: 'laporan', label: 'Laporan', href: '/admin/laporan', ikon: FileText },
  { id: 'performa', label: 'Performa', href: '/admin/performa', ikon: ChartBar },
  { id: 'satpam', label: 'Petugas', href: '/admin/satpam', ikon: UsersThree },
  { id: 'pengaturan', label: 'Pengaturan', href: '/admin/pengaturan', ikon: GearSix },
]

const inisial = (nama: string) =>
  nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function Merek({ instansi }: { instansi: string }) {
  return (
    <Link to="/admin" className="flex items-center gap-2.5 rounded-xl">
      <Emblem className="size-8" />
      <span className="leading-tight">
        <span className="block text-[14px] font-semibold tracking-[-0.01em] text-dinas">SIAGA</span>
        <span className="block text-[12px] text-redup">{instansi}</span>
      </span>
    </Link>
  )
}

/**
 * Laptop: navigasi atas (menu cuma enam, jadi tidak perlu sidebar).
 * HP & tablet: tombol menu membuka sidebar kiri; tertutup otomatis saat pindah halaman,
 * klik latar, atau Escape.
 */
export function AdminLayout(props: {
  aktif: MenuAdmin
  namaAdmin: string
  instansi: string
  onKeluar?: () => void
  children: ReactNode
}) {
  const [bukaMenu, setBukaMenu] = useState(false)
  const lokasi = useLocation()
  const konfirmasi = useKonfirmasi()

  // Tutup sidebar setiap kali halaman berganti
  useEffect(() => setBukaMenu(false), [lokasi.pathname])

  // Saat sidebar terbuka: Escape menutup, halaman di belakang tidak ikut tergulir
  useEffect(() => {
    if (!bukaMenu) return
    const tombol = (e: KeyboardEvent) => e.key === 'Escape' && setBukaMenu(false)
    document.addEventListener('keydown', tombol)
    const lama = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tombol)
      document.body.style.overflow = lama
    }
  }, [bukaMenu])

  async function keluar() {
    setBukaMenu(false)
    const ya = await konfirmasi.tanya({
      judul: 'Keluar dari SIAGA?',
      pesan: 'Anda perlu masuk lagi dengan username dan password untuk membuka halaman admin.',
      ya: 'Keluar',
      nada: 'bahaya',
    })
    if (ya) props.onKeluar?.()
  }

  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-garis bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:h-16 lg:gap-8 lg:px-8">
          <button
            onClick={() => setBukaMenu(true)}
            className="-ml-1 grid size-10 place-items-center rounded-xl text-dinas hover:bg-kertas lg:hidden"
            aria-label="Buka menu"
            aria-expanded={bukaMenu}
            aria-controls="sidebar-admin"
          >
            <List size={22} weight="bold" />
          </button>

          <Merek instansi={props.instansi} />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Menu admin">
            {menu.map((m) => {
              const aktif = m.id === props.aktif
              return (
                <Link
                  key={m.id}
                  to={m.href}
                  aria-current={aktif ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-[14px] whitespace-nowrap ${
                    aktif ? 'bg-dinas font-semibold text-white' : 'text-redup hover:bg-kertas hover:text-tinta'
                  }`}
                >
                  {m.label}
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right leading-tight sm:block">
              <span className="block text-[14px] font-semibold">{props.namaAdmin}</span>
              <span className="block text-[12px] text-redup">Admin</span>
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-dinas text-[13px] font-semibold text-white" aria-hidden="true">
              {inisial(props.namaAdmin)}
            </span>
            <button
              onClick={keluar}
              className="hidden size-9 place-items-center rounded-full text-redup hover:bg-kertas hover:text-bahaya lg:grid"
              aria-label="Keluar"
              title="Keluar"
            >
              <SignOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar HP & tablet */}
      <div className={`fixed inset-0 z-40 lg:hidden ${bukaMenu ? '' : 'pointer-events-none'}`} aria-hidden={!bukaMenu}>
        <div
          onClick={() => setBukaMenu(false)}
          className={`absolute inset-0 bg-dinas/40 backdrop-blur-sm transition-opacity duration-200 ${bukaMenu ? 'opacity-100' : 'opacity-0'}`}
        />
        <aside
          id="sidebar-admin"
          role="dialog"
          aria-modal="true"
          aria-label="Menu admin"
          inert={!bukaMenu}
          className={`absolute inset-y-0 left-0 flex w-[min(300px,86vw)] flex-col bg-white shadow-[12px_0_40px_rgb(22_35_63/0.18)] transition-transform duration-250 ease-out ${
            bukaMenu ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex h-14 items-center justify-between border-b border-garis px-4">
            <Merek instansi={props.instansi} />
            <button
              onClick={() => setBukaMenu(false)}
              className="grid size-10 place-items-center rounded-xl text-redup hover:bg-kertas hover:text-tinta"
              aria-label="Tutup menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Menu admin">
            {menu.map((m) => {
              const aktif = m.id === props.aktif
              const Ikon = m.ikon
              return (
                <Link
                  key={m.id}
                  to={m.href}
                  onClick={() => setBukaMenu(false)}
                  aria-current={aktif ? 'page' : undefined}
                  className={`flex h-12 items-center gap-3 rounded-2xl px-4 text-[15px] ${
                    aktif ? 'bg-dinas font-semibold text-white' : 'text-tinta hover:bg-kertas'
                  }`}
                >
                  <Ikon size={20} weight={aktif ? 'fill' : 'regular'} className={aktif ? 'text-[#e6c27a]' : 'text-redup'} />
                  {m.label}
                </Link>
              )
            })}
          </nav>

          <div className="border-t border-garis p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center gap-3 rounded-2xl bg-kertas p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-dinas text-[13px] font-semibold text-white" aria-hidden="true">
                {inisial(props.namaAdmin)}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[14px] font-semibold">{props.namaAdmin}</span>
                <span className="block text-[12.5px] text-redup">Admin</span>
              </span>
              <button
                onClick={keluar}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-white px-3 text-[13px] font-semibold text-bahaya ring-1 ring-garis hover:bg-bahaya-muda"
              >
                <SignOut size={16} /> Keluar
              </button>
            </div>
          </div>
        </aside>
      </div>

      <main className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">{props.children}</main>
      {konfirmasi.elemen}
    </div>
  )
}
