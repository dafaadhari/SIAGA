import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './features/auth/AuthProvider'
import LoginPage from './features/auth/LoginPage'
import { RequireRole } from './components/RequireRole'
import { KerangkaAdmin } from './components/ui/Kerangka'
import BerandaPage from './features/satpam/BerandaPage'
import RiwayatPage from './features/satpam/RiwayatPage'
import PerformaSayaPage from './features/satpam/PerformaSayaPage'

// Halaman admin dimuat terpisah: HP satpam (sinyal sering lemah) tidak perlu mengunduh ExcelJS dll.
const DashboardPage = lazy(() => import('./features/admin/DashboardPage'))
const DataAbsensiPage = lazy(() => import('./features/admin/DataAbsensiPage'))
const LaporanPage = lazy(() => import('./features/admin/LaporanPage'))
const PerformaPage = lazy(() => import('./features/admin/PerformaPage'))
const KelolaSatpamPage = lazy(() => import('./features/admin/KelolaSatpamPage'))
const PengaturanPage = lazy(() => import('./features/admin/PengaturanPage'))

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<KerangkaAdmin />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Satpam — tampilan HP */}
          <Route path="/satpam" element={<RequireRole role="satpam"><BerandaPage /></RequireRole>} />
          <Route path="/satpam/riwayat" element={<RequireRole role="satpam"><RiwayatPage /></RequireRole>} />
          <Route path="/satpam/performa" element={<RequireRole role="satpam"><PerformaSayaPage /></RequireRole>} />

          {/* Cleaning Service: halaman HP yang sama, isinya menyesuaikan peran akun */}
          <Route path="/cs" element={<RequireRole role="cs"><BerandaPage /></RequireRole>} />
          <Route path="/cs/riwayat" element={<RequireRole role="cs"><RiwayatPage /></RequireRole>} />
          <Route path="/cs/performa" element={<RequireRole role="cs"><PerformaSayaPage /></RequireRole>} />

          {/* Admin — tampilan laptop (tetap responsif) */}
          <Route path="/admin" element={<RequireRole role="admin"><DashboardPage /></RequireRole>} />
          <Route path="/admin/absensi" element={<RequireRole role="admin"><DataAbsensiPage /></RequireRole>} />
          <Route path="/admin/laporan" element={<RequireRole role="admin"><LaporanPage /></RequireRole>} />
          <Route path="/admin/performa" element={<RequireRole role="admin"><PerformaPage /></RequireRole>} />
          <Route path="/admin/satpam" element={<RequireRole role="admin"><KelolaSatpamPage /></RequireRole>} />
          <Route path="/admin/pengaturan" element={<RequireRole role="admin"><PengaturanPage /></RequireRole>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  )
}
