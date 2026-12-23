import { createContext, useContext, useEffect, useState } from 'react'
import { login as doLogin, logout as doLogout, getCurrentProfile } from '../services/authService.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    if (isSupabaseConfigured) {
      (async () => {
        try {
          const { data } = await supabase.auth.getSession()
          if (data?.session) {
            const p = await getCurrentProfile()
            if (mounted) setSession(p)
          } else {
            // Tidak percaya session demo dari localStorage saat Supabase aktif
            if (mounted) setSession(null)
          }
        } catch (e) {
          if (mounted) setSession(null)
        } finally {
          if (mounted) setLoading(false)
        }
      })()
      let sub
      try {
        const res = supabase.auth.onAuthStateChange(async () => {
          try {
            const p = await getCurrentProfile()
            if (p && mounted) setSession(p)
          } catch {}
        })
        sub = res?.data?.subscription
      } catch {}
      return () => { mounted = false; sub?.unsubscribe?.() }
    } else {
      setSession(getSession())
      setLoading(false)
      return () => { mounted = false }
    }
  }, [])

  const login = async (email, password) => {
    const s = await doLogin(email, password)
    setSession(s)
    return s
  }
  const logout = async () => {
    await doLogout()
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ session, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)