import { useState } from 'react'

/**
 * Logo RCP di halaman login.
 * Begitu file logo asli disimpan di public/logo-rcp.png, gambar itu yang tampil;
 * sebelum itu tampil lencana teks "RCP" (sementara).
 */
export function LogoRcp({ className = '' }: { className?: string }) {
  const [gagal, setGagal] = useState(false)

  if (!gagal) {
    return <img src="/logo-rcp.png" alt="Logo RCP" onError={() => setGagal(true)} className={`object-contain ${className}`} />
  }

  return (
    <span role="img" aria-label="Logo RCP" className={`grid place-items-center ${className}`}>
      <span className="flex flex-col items-center leading-none">
        <span className="text-[15px] font-extrabold tracking-[0.04em] text-dinas md:text-[19px]">RCP</span>
        <span className="mt-[3px] h-[3px] w-full rounded-full bg-kuningan" aria-hidden="true" />
      </span>
    </span>
  )
}
