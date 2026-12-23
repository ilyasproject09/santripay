import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { loadDb, saveDb, uid } from '../lib/mockDb.js'

export async function listSantri() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('santri').select('*').order('created_at', { ascending: false })
    if (error) throw error
    return data
  }
  return loadDb().santri
}

export async function createSantri(payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('santri').insert(payload).select().single()
    if (error) throw error
    return data
  }
  const db = loadDb()
  const item = { id: uid(), status: 'aktif', created_at: new Date().toISOString(), ...payload }
  db.santri.push(item)
  saveDb(db)
  return item
}

export async function updateSantri(id, payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('santri').update(payload).eq('id', id).select().single()
    if (error) throw error
    return data
  }
  const db = loadDb()
  const idx = db.santri.findIndex((x) => x.id === id)
  if (idx === -1) throw new Error('Santri tidak ditemukan')
  db.santri[idx] = { ...db.santri[idx], ...payload }
  saveDb(db)
  return db.santri[idx]
}

export async function deleteSantri(id) {
  if (isSupabaseConfigured) {
    const { error } = await supabase.from('santri').delete().eq('id', id)
    if (error) throw error
    return
  }
  const db = loadDb()
  db.santri = db.santri.filter((x) => x.id !== id)
  saveDb(db)
}