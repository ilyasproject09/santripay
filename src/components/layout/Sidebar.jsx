import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, Receipt, CreditCard, BarChart3, History, Settings, Banknote } from 'lucide-react'

const items = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/santri', label: 'Santri', icon: Users },
  { to: '/tagihan', label: 'Tagihan', icon: Receipt },
  { to: '/pembayaran', label: 'Pembayaran', icon: CreditCard },
  { to: '/laporan', label: 'Laporan', icon: BarChart3 },
  { to: '/riwayat', label: 'Riwayat', icon: History },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
]

export default function Sidebar({ open = false, onClose }) {
  return (
    <aside className={`w-64 h-dvh fixed lg:sticky top-0 left-0 z-40 bg-gradient-to-b from-sidebar to-[#070d18] text-white flex flex-col no-print overflow-hidden shrink-0 transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
      <div className="absolute -top-24 -right-24 w-48 h-48 bg-green-500/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl" />
      <div className="relative px-6 py-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-green-400 via-green-500 to-emerald-600 flex items-center justify-center font-bold shadow-lg shadow-green-500/30">
            <Banknote size={23} />
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight">SantriPay</div>
            <div className="text-xs text-slate-400">Manajemen Uang Bulanan</div>
          </div>
        </div>
      </div>
      <nav className="relative flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((it) => {
          const Icon = it.icon
          return (
            <NavLink
              key={it.to}
              to={it.to}
              onClick={() => onClose && onClose()}
              end={it.to === '/'}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg shadow-green-500/25'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon size={18} className="transition-transform group-hover:scale-110" />
              <span className="font-medium">{it.label}</span>
            </NavLink>
          )
        })}
      </nav>
      <div className="relative px-6 py-4 text-xs text-slate-500 border-t border-white/5">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Sistem aktif
        </div>
      </div>
    </aside>
  )
}
