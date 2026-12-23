import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { isSupabaseConfigured } from '../lib/supabase.js'
import { Banknote, Mail, Lock, ArrowRight, Eye, EyeOff, Database } from 'lucide-react'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Gagal login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-screen min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-white via-gray-50 to-emerald-50">
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-100/60 rounded-full blur-3xl" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-green-100/60 rounded-full blur-3xl" />

      <div className="relative w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded-3xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-green-500/25">
            <Banknote size={30} />
          </div>
          <h1 className="mt-4 text-3xl font-bold text-gray-900 tracking-tight">SantriPay</h1>
          <p className="text-sm text-gray-600 mt-1">Manajemen Pembayaran Uang Bulanan Santri</p>
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-xs text-green-700 border border-green-100">
            <Database size={12} />
            {isSupabaseConfigured ? 'Terhubung ke Supabase' : 'Mode Demo (localStorage)'}
          </div>
        </div>

        <div className="login-panel bg-white/95 backdrop-blur-xl rounded-3xl shadow-xl shadow-gray-200/60 p-8 border border-gray-100">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" className="input pl-11" placeholder="admin@santripay.id" required />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPwd ? 'text' : 'password'} className="input pl-11 pr-11" placeholder="••••••••" required />
                <button type="button" onClick={() => setShowPwd((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1">
                  {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            {error && (
              <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-4 py-3 space-y-1">
                <div className="font-medium">{error}</div>
                {isSupabaseConfigured && (
                  <div className="text-xs text-red-500">
                    Pastikan user admin sudah dibuat di Supabase (Authentication → Users) dan terdaftar di tabel profiles.
                  </div>
                )}
              </div>
            )}
            <button disabled={loading} className="btn-primary w-full justify-center">
              {loading ? 'Memproses...' : (<>Masuk <ArrowRight size={16} /></>)}
            </button>
          </form>
          <div className="mt-6 pt-6 border-t border-gray-100 text-center space-y-1">
            <p className="text-xs text-gray-400">Demo: admin@santripay.id / admin123</p>
            {isSupabaseConfigured && (
              <p className="text-xs text-gray-400">Jika Supabase user belum ada, login demo tetap bisa digunakan.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
