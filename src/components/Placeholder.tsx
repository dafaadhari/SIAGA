/** Penanda halaman yang belum dibangun. Hapus setelah semua halaman jadi. */
export function Placeholder({ judul, kode, catatan }: { judul: string; kode: string; catatan: string }) {
  return (
    <div className="mx-auto max-w-xl p-6">
      <p className="text-xs font-medium text-amber-700">BELUM DIBANGUN · {kode}</p>
      <h1 className="mt-1 text-xl font-semibold">{judul}</h1>
      <p className="mt-2 text-sm text-slate-600">{catatan}</p>
    </div>
  )
}
