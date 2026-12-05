import type { ReactNode } from 'react'
import { SignOut } from '@phosphor-icons/react'
import { Emblem } from '../../../components/ui/Emblem'

export type MenuAdmin = 'ringkasan' | 'absensi' | 'laporan' | 'satpam' | 'pengaturan'

const menu: { id: MenuAdmin; label: string; href: string }[] = [
  { id: 'ringkasan', label: 'Hari ini', href: '/admin' },
  { id: 'absensi', label: 'Data absensi', href: '/admin/absensi' },
  { id: 'laporan', label: 'Laporan', href: '/admin/laporan' },
  { id: 'satpam', label: 'Satpam', href: '/admin/satpam' },
  { id: 'pengaturan', label: 'Pengaturan', href: '/admin/pengaturan' },
]

const inisial = (nama: string) =>
  nama
    .split(' ')
    .map((k) => k[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/** Navigasi atas (menu cuma lima, jadi tidak perlu sidebar) */
export function AdminLayout(props: {
  aktif: MenuAdmin
  namaAdmin: string
  instansi: string
  onKeluar?: () => void
  children: ReactNode
}) {
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-garis bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-8 px-8">
          <div className="flex items-center gap-2.5">
            <Emblem className="size-8" />
            <div className="leading-tight">
              <p className="text-[14px] font-semibold tracking-[-0.01em] text-dinas">SIAGA</p>
              <p className="text-[12px] text-redup">{props.instansi}</p>
            </div>
          </div>

          <nav className="flex items-center gap-1" aria-label="Menu admin">
            {menu.map((m) => {
              const aktif = m.id === props.aktif
              return (
                <a
                  key={m.id}
                  href={m.href}
                  aria-current={aktif ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-[14px] ${
                    aktif ? 'bg-dinas font-semibold text-white' : 'text-redup hover:bg-kertas hover:text-tinta'
                  }`}
                >
                  {m.label}
                </a>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="text-right leading-tight">
              <span className="block text-[14px] font-semibold">{props.namaAdmin}</span>
              <span className="block text-[12px] text-redup">Admin</span>
            </span>
            <span className="grid size-9 place-items-center rounded-full bg-dinas text-[13px] font-semibold text-white">
              {inisial(props.namaAdmin)}
            </span>
            <button onClick={props.onKeluar} className="rounded-full p-2 text-redup hover:bg-kertas hover:text-tinta" aria-label="Keluar">
              <SignOut size={18} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1240px] px-8 py-8">{props.children}</main>
    </div>
  )
}
