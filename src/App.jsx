import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Login from './pages/Login.jsx'
import Layout from './components/layout/Layout.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Santri from './pages/Santri.jsx'
import Tagihan from './pages/Tagihan.jsx'
import Pembayaran from './pages/Pembayaran.jsx'
import Laporan from './pages/Laporan.jsx'
import Riwayat from './pages/Riwayat.jsx'
import CetakBukti from './pages/CetakBukti.jsx'
import Pengaturan from './pages/Pengaturan.jsx'

function Protected({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center">Memuat...</div>
  if (!session) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/cetak/:id" element={<Protected><CetakBukti /></Protected>} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="santri" element={<Santri />} />
        <Route path="tagihan" element={<Tagihan />} />
        <Route path="pembayaran" element={<Pembayaran />} />
        <Route path="laporan" element={<Laporan />} />
        <Route path="riwayat" element={<Riwayat />} />
        <Route path="pengaturan" element={<Pengaturan />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}