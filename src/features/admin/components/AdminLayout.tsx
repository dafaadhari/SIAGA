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

/**
 * Navigasi atas (menu cuma lima, jadi tidak perlu sidebar).
 * Di bawah lebar laptop, menu turun ke baris kedua dan bisa digeser.
 */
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
        <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-x-8 px-4 sm:px-6 lg:h-16 lg:flex-nowrap lg:px-8">
          <div className="flex h-14 items-center gap-2.5 lg:h-auto">
            <Emblem className="size-8" />
            <div className="leading-tight">
              <p className="text-[14px] font-semibold tracking-[-0.01em] text-dinas">SIAGA</p>
              <p className="text-[12px] text-redup">{props.instansi}</p>
            </div>
          </div>

          <nav
            className="order-last -mx-4 flex w-[calc(100%+2rem)] items-center gap-1 overflow-x-auto px-4 pb-2.5 [scrollbar-width:none] sm:-mx-6 sm:w-[calc(100%+3rem)] sm:px-6 lg:order-none lg:mx-0 lg:w-auto lg:overflow-visible lg:p-0"
            aria-label="Menu admin"
          >
            {menu.map((m) => {
              const aktif = m.id === props.aktif
              return (
                <a
                  key={m.id}
                  href={m.href}
                  aria-current={aktif ? 'page' : undefined}
                  // di HP menu bisa digeser: pastikan menu aktif terlihat
                  ref={aktif ? (el) => el?.scrollIntoView({ inline: 'center', block: 'nearest' }) : undefined}
                  className={`shrink-0 rounded-full px-4 py-2 text-[14px] whitespace-nowrap ${
                    aktif ? 'bg-dinas font-semibold text-white' : 'text-redup hover:bg-kertas hover:text-tinta'
                  }`}
                >
                  {m.label}
                </a>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <span className="hidden text-right leading-tight sm:block">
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

      <main className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">{props.children}</main>
    </div>
  )
}
