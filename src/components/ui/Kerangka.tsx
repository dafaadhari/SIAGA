import { Emblem } from './Emblem'

/**
 * Kerangka tampilan saat data dimuat: bentuknya meniru halaman aslinya,
 * jadi tata letak tidak meloncat ketika data datang.
 */
export function Tulang({ className = '', gelap = false }: { className?: string; gelap?: boolean }) {
  // Sudut bawaan hanya bila className tidak menentukan sendiri (rounded-full dsb.)
  const sudut = /(^|\s)rounded-/.test(className) ? '' : 'rounded-lg'
  return <span aria-hidden="true" className={`block animate-pulse ${sudut} ${gelap ? 'bg-white/[0.12]' : 'bg-[#e9ecf1]'} ${className}`} />
}

/** Teks untuk pembaca layar; kerangkanya sendiri disembunyikan */
function LabelMemuat({ teks = 'Memuat data' }: { teks?: string }) {
  return (
    <span role="status" className="sr-only">
      {teks}
    </span>
  )
}

const KOLOM_LG: Record<number, string> = { 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' }

/** Panel biru: judul, baris filter, lalu sel-sel angka */
export function KerangkaPanel({ sel = 4, filter = true }: { sel?: number; filter?: boolean }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas" aria-hidden="true">
      <div className="absolute -top-28 -left-24 -z-10 size-80 rounded-full bg-kuningan/20 blur-3xl" />
      <div className="px-5 pt-6 sm:px-8 sm:pt-7">
        <Tulang gelap className="h-8 w-44" />
        <Tulang gelap className="mt-3 h-4 w-full max-w-72" />
        {filter && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Tulang gelap className="h-11 w-full rounded-2xl sm:w-80" />
            <Tulang gelap className="h-11 w-full rounded-2xl sm:w-44" />
          </div>
        )}
      </div>
      <div className={`mt-7 grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 ${KOLOM_LG[sel] ?? 'lg:grid-cols-4'}`}>
        {Array.from({ length: sel }, (_, i) => (
          <div key={i} className="bg-dinas/95 px-5 py-4 sm:px-8 sm:py-5">
            <Tulang gelap className="h-3.5 w-24" />
            <Tulang gelap className="mt-2.5 h-7 w-12" />
          </div>
        ))}
      </div>
    </section>
  )
}

/** Baris-baris tabel: avatar + nama, lalu beberapa kolom pendek */
export function KerangkaBaris({ baris = 6, kolom = 3, avatar = true }: { baris?: number; kolom?: number; avatar?: boolean }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: baris }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-t border-garis px-4 py-3.5 sm:px-6">
          {avatar && <Tulang className="size-9 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1">
            <Tulang className="h-4 w-full max-w-40" />
            <Tulang className="mt-2 h-3 w-20 sm:hidden" />
          </div>
          {Array.from({ length: kolom }, (_, k) => (
            <Tulang key={k} className={`h-4 w-12 shrink-0 ${k > 1 ? 'hidden sm:block' : ''}`} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Kartu tabel putih berisi baris kerangka */
export function KerangkaTabel({ baris = 6, kolom = 3 }: { baris?: number; kolom?: number }) {
  return (
    <div className="overflow-hidden rounded-[20px] bg-white shadow-halus ring-1 ring-garis">
      <LabelMemuat />
      <div className="flex gap-6 px-4 pt-4 pb-3 sm:px-6" aria-hidden="true">
        <Tulang className="h-3.5 w-16" />
        <span className="flex-1" />
        <Tulang className="h-3.5 w-12" />
        <Tulang className="h-3.5 w-12" />
      </div>
      <KerangkaBaris baris={baris} kolom={kolom} />
    </div>
  )
}

/** Isi halaman admin standar: panel biru + judul + tabel */
export function KerangkaHalamanAdmin({ sel = 4 }: { sel?: number }) {
  return (
    <div>
      <KerangkaPanel sel={sel} />
      <Tulang className="mt-8 h-6 w-52" />
      <div className="mt-4">
        <KerangkaTabel />
      </div>
    </div>
  )
}

/** Seluruh tampilan admin (sebelum halamannya selesai diunduh / sesi diperiksa) */
export function KerangkaAdmin() {
  return (
    <div className="min-h-full">
      <LabelMemuat teks="Memuat halaman" />
      <header className="sticky top-0 z-20 border-b border-garis bg-white/85 backdrop-blur-md" aria-hidden="true">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center gap-3 px-4 sm:px-6 lg:h-16 lg:gap-8 lg:px-8">
          <Tulang className="size-10 rounded-xl lg:hidden" />
          <div className="flex items-center gap-2.5">
            <Emblem className="size-8" />
            <div className="leading-tight">
              <p className="text-[14px] font-semibold tracking-[-0.01em] text-dinas">SIAGA</p>
              <Tulang className="mt-1 h-2.5 w-10" />
            </div>
          </div>
          <div className="hidden items-center gap-2 lg:flex">
            {['w-16', 'w-24', 'w-16', 'w-20', 'w-14', 'w-20'].map((w, i) => (
              <Tulang key={i} className={`h-8 rounded-full ${w}`} />
            ))}
          </div>
          <Tulang className="ml-auto size-9 rounded-full" />
        </div>
      </header>
      <main className="mx-auto max-w-[1240px] px-4 py-5 sm:px-6 sm:py-8 lg:px-8">
        <KerangkaHalamanAdmin />
      </main>
    </div>
  )
}

/** Tampilan satpam di HP: kepala, Kartu Dinas, dua petak catatan, tombol absen */
export function KerangkaSatpam() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <LabelMemuat teks="Memuat beranda" />
      <div aria-hidden="true" className="flex-1">
        <header className="flex items-center justify-between px-5 pt-6">
          <div className="flex items-center gap-3">
            <Emblem className="size-9" />
            <div>
              <Tulang className="h-3 w-20" />
              <Tulang className="mt-2 h-5 w-36" />
            </div>
          </div>
          <Tulang className="size-11 rounded-full" />
        </header>
        <div className="space-y-4 px-5 pt-6">
          <section className="relative isolate overflow-hidden rounded-[28px] bg-dinas px-6 pt-5 pb-6">
            <div className="absolute -top-24 -right-20 -z-10 size-64 rounded-full bg-kuningan/20 blur-3xl" />
            <div className="flex justify-between">
              <Tulang gelap className="h-7 w-24 rounded-full" />
              <Tulang gelap className="h-4 w-20" />
            </div>
            <Tulang gelap className="mt-7 h-[72px] w-56 rounded-2xl" />
            <Tulang gelap className="mt-4 h-4 w-44" />
            <Tulang gelap className="mt-6 h-12 w-full rounded-2xl" />
          </section>
          <div className="grid grid-cols-2 gap-3">
            {[0, 1].map((i) => (
              <div key={i} className="rounded-[20px] bg-white p-4 shadow-halus ring-1 ring-garis">
                <Tulang className="h-3.5 w-16" />
                <Tulang className="mt-4 h-7 w-20" />
                <Tulang className="mt-2 h-3 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md px-5 pb-6" aria-hidden="true">
        <Tulang className="h-20 w-full rounded-[26px]" />
      </div>
    </div>
  )
}
