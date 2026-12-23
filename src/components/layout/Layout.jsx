import { useEffect, useState, useCallback } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import Sidebar from './Sidebar.jsx'
import { useAppSelector } from '../../store/hooks.js'
import { useGenerate12BulananMutation } from '../../store/api.js'
import { LogOut, Bell, Loader2, X, Menu } from 'lucide-react'
import { createPortal } from 'react-dom'

export default function Layout() {
  const { session, logout } = useAuth()
  const [generate12Bulanan] = useGenerate12BulananMutation()
  useEffect(() => {
    generate12Bulanan()
      .unwrap()
      .catch((e) => console.error('Gagal generate 12 bulan:', e))
  }, [generate12Bulanan])
  const navigate = useNavigate()
  const isBusy = useAppSelector((state) => {
    const api = state?.santriPayApi
    if (!api) return false
    const queries = Object.values(api.queries || {})
    const mutations = Object.values(api.mutations || {})
    return queries.some((q) => q?.status === 'pending') || mutations.some((m) => m?.status === 'pending')
  })

  const [showLoading, setShowLoading] = useState(false)
  useEffect(() => {
    if (!isBusy) {
      setShowLoading(false)
      return
    }
    const t = setTimeout(() => setShowLoading(true), 200)
    return () => clearTimeout(t)
  }, [isBusy])

  const [alertMsg, setAlertMsg] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [confirmState, setConfirmState] = useState(null)
  useEffect(() => {
    const originalAlert = window.alert
    const originalConfirm = window.confirm
    window.alert = (msg) => setAlertMsg(String(msg ?? ''))
    window.confirm = (msg) => new Promise((resolve) => {
      setConfirmState({ msg: String(msg ?? ''), resolve })
    })
    return () => { window.alert = originalAlert; window.confirm = originalConfirm }
  }, [])

  const handleConfirm = (value) => {
    if (confirmState?.resolve) confirmState.resolve(value)
    setConfirmState(null)
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen">
      {showLoading && (
        <div className="fixed bottom-6 right-6 z-[100] no-print">
          <div className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-white/90 backdrop-blur-md shadow-2xl border border-green-100 ring-1 ring-green-500/10">
            <div className="relative flex items-center justify-center">
              <span className="absolute inline-flex h-10 w-10 rounded-full bg-green-400/30 animate-ping" />
              <Loader2 size={28} className="animate-spin text-green-600 relative" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-sm font-semibold text-gray-900">Memproses data</span>
              <span className="text-xs text-gray-500">Mohon tunggu sebentar...</span>
            </div>
          </div>
        </div>
      )}
      {alertMsg && createPortal(
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[200] p-4 no-print">
          <div className="card p-6 w-full max-w-sm space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-gray-900">Pemberitahuan</h3>
              <button onClick={() => setAlertMsg(null)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{alertMsg}</p>
            <div className="flex justify-end pt-2">
              <button onClick={() => setAlertMsg(null)} className="btn-primary">OK</button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {confirmState && createPortal(
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-[200] p-4 no-print">
          <div className="card p-6 w-full max-w-sm space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-gray-900">Konfirmasi</h3>
              <button onClick={() => handleConfirm(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <p className="text-sm text-gray-700 whitespace-pre-wrap">{confirmState.msg}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => handleConfirm(false)} className="btn-ghost">Batal</button>
              <button onClick={() => handleConfirm(true)} className="btn-primary">Ya</button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden no-print" onClick={() => setSidebarOpen(false)} />
      )}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="app-header sticky top-0 z-30 glass border-b border-gray-200/60 px-4 sm:px-6 py-4 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100">
              <Menu size={20} />
            </button>
            <div>
              <h1 className="text-lg font-bold text-gray-900 tracking-tight">SantriPay</h1>
              <p className="text-xs text-gray-500">Manajemen pembayaran uang bulanan santri</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors">
              <Bell size={16} />
            </button>
            <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white font-semibold text-sm shadow-md shadow-green-500/20">
                {session?.profile?.nama?.charAt(0) || 'A'}
              </div>
              <div className="hidden sm:block">
                <div className="text-sm font-semibold text-gray-900 leading-tight">{session?.profile?.nama}</div>
                <div className="text-xs text-gray-500">Administrator</div>
              </div>
              <button onClick={handleLogout} className="ml-2 flex items-center gap-1 text-sm text-red-500 hover:text-red-600 transition-colors">
                <LogOut size={14} />
              </button>
            </div>
          </div>
        </header>
        <main className="app-main flex-1 min-w-0 p-4 sm:p-6 overflow-auto">
          <div className="page-content animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
