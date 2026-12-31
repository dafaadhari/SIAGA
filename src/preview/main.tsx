// Halaman pratinjau desain dengan data contoh. Buka: /preview.html?layar=beranda|kamera|berhasil|dashboard|laporan
// Cleaning Service (mockup): cs | cs-dashboard | cs-laporan
// Tidak tersambung ke Supabase. Hapus folder src/preview & preview.html bila tidak diperlukan lagi.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../index.css'
import PreviewApp from './PreviewApp'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* AdminLayout memakai Link; di pratinjau menunya tidak berpindah halaman */}
    <MemoryRouter>
      <PreviewApp />
    </MemoryRouter>
  </StrictMode>,
)
