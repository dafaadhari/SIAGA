/** Tanda aplikasi: perisai sederhana bergaris kuningan (bukan logo resmi instansi) */
export function Emblem({ className = 'size-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 2.5 4.5 6.8v8.4c0 7.1 4.8 12.6 11.5 14.3 6.7-1.7 11.5-7.2 11.5-14.3V6.8L16 2.5Z" fill="var(--color-dinas)" />
      <path
        d="M16 6.2 8 9.2v6c0 5 3.2 8.9 8 10.3 4.8-1.4 8-5.3 8-10.3v-6l-8-3Z"
        fill="none"
        stroke="var(--color-kuningan)"
        strokeWidth="1.6"
      />
      <path d="m12.2 15.6 2.7 2.7 5-5.2" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
