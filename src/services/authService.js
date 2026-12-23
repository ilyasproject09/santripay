import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { loadDb, saveDb } from '../lib/mockDb.js'

const DEMO_EMAIL = 'admin@santripay.id'
const DEMO_PASSWORD = 'admin123'

export async function login(email, password) {
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single()
      // ensure profile exists
      if (!profile) {
        await supabase.from('profiles').insert({ id: data.user.id, nama: email.split('@')[0], role: 'admin' })
      }
      const finalProfile = profile || { id: data.user.id, nama: email.split('@')[0], role: 'admin' }
      return { user: data.user, profile: finalProfile, mode: 'supabase' }
    } catch (err) {
      const msg = (err?.message || '').toLowerCase()
      if (msg.includes('invalid login credentials') || msg.includes('invalid credentials')) {
        throw new Error('Email atau password salah')
      }
      if (msg.includes('email not confirmed')) {
        throw new Error('Email belum dikonfirmasi. Cek kotak masuk email Anda.')
      }
      throw new Error(err.message || 'Gagal login. Coba lagi.')
    }
  }
  const db = loadDb()
  const u = db.users.find((x) => x.email === email && x.password === password)
  if (!u) throw new Error('Email atau password salah')
  const session = { user: { id: u.id, email: u.email }, profile: { id: u.id, nama: u.nama, role: u.role }, mode: 'demo' }
  localStorage.setItem('santripay_session', JSON.stringify(session))
  return session
}

export async function logout() {
  if (isSupabaseConfigured) {
    try { await supabase.auth.signOut() } catch {}
  }
  localStorage.removeItem('santripay_session')
}

export function getSession() {
  if (isSupabaseConfigured) {
    // Abaikan session demo dari localStorage saat Supabase aktif
    return null
  }
  try {
    const raw = localStorage.getItem('santripay_session')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export async function getCurrentProfile() {
  if (isSupabaseConfigured) {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        return { user, profile: profile || { id: user.id, nama: user.email?.split('@')[0], role: 'admin' }, mode: 'supabase' }
      }
    } catch {}
    return null
  }
  return getSession()
}