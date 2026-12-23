import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { loadDb, saveDb } from '../lib/mockDb.js'

export async function getSettings() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('pengaturan').select('*').limit(1).single()
    if (error) return { nominal_default: 500000 }
    return data
  }
  return loadDb().settings
}

export async function updateSettings(payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('pengaturan').upsert(payload).select().single()
    if (error) throw error
    return data
  }
  const db = loadDb()
  db.settings = { ...db.settings, ...payload }
  saveDb(db)
  return db.settings
}