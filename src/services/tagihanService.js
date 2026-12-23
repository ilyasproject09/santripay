import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { loadDb, saveDb, uid } from '../lib/mockDb.js'
import { getSettings } from './settingsService.js'
import { toLocalDate, toLocalMonth } from '../lib/date.js'

export async function listTagihan(bulan) {
  if (isSupabaseConfigured) {
    let q = supabase.from('tagihan').select('*, santri(nama, nis, kelas, asrama)').order('created_at', { ascending: false })
    if (bulan) q = q.eq('bulan', bulan)
    const { data, error } = await q
    if (error) throw error
    return data
  }
  const db = loadDb()
  let rows = db.tagihan.map((t) => ({
    ...t,
    santri: db.santri.find((s) => s.id === t.santri_id),
  }))
  if (bulan) rows = rows.filter((t) => t.bulan === bulan)
  return rows
}

export async function createTagihan(payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('tagihan').insert(payload).select().single()
    if (error) throw error
    return data
  }
  const db = loadDb()
  const item = { id: uid(), status: 'belum_bayar', created_at: new Date().toISOString(), ...payload }
  db.tagihan.push(item)
  saveDb(db)
  return item
}

export async function lunasiTagihan(ids) {
  if (isSupabaseConfigured) {
    if (ids.length === 0) return ids
    const { error } = await supabase.from('tagihan').update({ status: 'lunas', nominal: 0 }).in('id', ids)
    if (error) throw error
    return ids
  }
  const db = loadDb()
  for (const id of ids) {
    const idx = db.tagihan.findIndex((x) => x.id === id)
    if (idx !== -1) {
      db.tagihan[idx].status = 'lunas'
      db.tagihan[idx].nominal = 0
    }
  }
  saveDb(db)
  return ids
}

export async function updateTagihan(id, payload) {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.from('tagihan').update(payload).eq('id', id).select().single()
    if (error) throw error
    return data
  }
  const db = loadDb()
  const idx = db.tagihan.findIndex((x) => x.id === id)
  if (idx === -1) throw new Error('Tagihan tidak ditemukan')
  db.tagihan[idx] = { ...db.tagihan[idx], ...payload }
  saveDb(db)
  return db.tagihan[idx]
}

// Simulasi cron tanggal 1: buat tagihan bulan berjalan + tandai terlambat bulan lalu
export async function generateBulanan() {
  const settings = await getSettings()
  const nominal = Number(settings.nominal_default || 500000)
  const now = new Date()
  const bulanIni = toLocalDate(new Date(now.getFullYear(), now.getMonth(), 1))
  const bulanLaluDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const bulanLalu = toLocalDate(bulanLaluDate)
  const jatuhTempo = toLocalDate(new Date(now.getFullYear(), now.getMonth(), 15))

  if (isSupabaseConfigured) {
    const { data: santri } = await supabase.from('santri').select('id').eq('status', 'aktif')
    const ids = (santri || []).map((s) => s.id)
    if (ids.length > 0) {
      const { data: existing } = await supabase.from('tagihan').select('santri_id').eq('bulan', bulanIni).in('santri_id', ids)
      const existingSet = new Set((existing || []).map((e) => e.santri_id))
      const toInsert = ids.filter((id) => !existingSet.has(id)).map((id) => ({ santri_id: id, bulan: bulanIni, nominal, status: 'belum_bayar', jatuh_tempo: jatuhTempo }))
      if (toInsert.length > 0) {
        const { error } = await supabase.from('tagihan').insert(toInsert)
        if (error) throw error
      }
    }
    await supabase.from('tagihan').update({ status: 'terlambat' }).eq('status', 'belum_bayar').lt('jatuh_tempo', toLocalDate(new Date())).eq('bulan', bulanLalu)
    return { bulan: bulanIni }
  }

  const db = loadDb()
  const aktif = db.santri.filter((s) => s.status === 'aktif')
  for (const s of aktif) {
    const exists = db.tagihan.find((t) => t.santri_id === s.id && t.bulan === bulanIni)
    if (!exists) {
      db.tagihan.push({ id: uid(), santri_id: s.id, bulan: bulanIni, nominal, status: 'belum_bayar', jatuh_tempo: jatuhTempo, created_at: new Date().toISOString() })
    }
  }
  // mark terlambat
  const today = toLocalDate(new Date())
  db.tagihan.forEach((t) => {
    if (t.status === 'belum_bayar' && t.jatuh_tempo < today && t.bulan === bulanLalu) {
      t.status = 'terlambat'
    }
  })
  saveDb(db)
  return { bulan: bulanIni }
}

// Generate tagihan untuk 12 bulan ke belakang (dari bulan sekarang) untuk santri aktif
export async function generate12Bulanan() {
  const settings = await getSettings()
  const nominal = Number(settings.nominal_default || 500000)
  const now = new Date()
  const today = toLocalDate(now)
  const months = []
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({ bulan: toLocalDate(d), jatuhTempo: toLocalDate(new Date(d.getFullYear(), d.getMonth(), 15)) })
  }

  if (isSupabaseConfigured) {
    const { data: santri } = await supabase.from('santri').select('id').eq('status', 'aktif')
    const santriIds = (santri || []).map((s) => s.id)
    if (santriIds.length === 0) return { months: months.map((m) => m.bulan) }
    const monthStrings = months.map((m) => m.bulan)
    const { data: existing } = await supabase.from('tagihan').select('santri_id, bulan').in('santri_id', santriIds).in('bulan', monthStrings)
    const existingSet = new Set((existing || []).map((e) => e.santri_id + '|' + e.bulan))
    const toInsert = []
    for (const m of months) {
      for (const id of santriIds) {
        if (!existingSet.has(id + '|' + m.bulan)) {
          toInsert.push({ santri_id: id, bulan: m.bulan, nominal, status: 'belum_bayar', jatuh_tempo: m.jatuhTempo })
        }
      }
    }
    const chunkSize = 500
    for (let i = 0; i < toInsert.length; i += chunkSize) {
      const { error } = await supabase.from('tagihan').insert(toInsert.slice(i, i + chunkSize))
      if (error) throw error
    }
    for (const m of months) {
      await supabase.from('tagihan').update({ status: 'terlambat' })
        .in('status', ['belum_bayar', 'parsial'])
        .lt('jatuh_tempo', today)
        .eq('bulan', m.bulan)
    }
    return { months: monthStrings }
  }

  const db = loadDb()
  const aktif = db.santri.filter((s) => s.status === 'aktif')
  for (const m of months) {
    for (const s of aktif) {
      const exists = db.tagihan.find((t) => t.santri_id === s.id && t.bulan === m.bulan)
      if (!exists) {
        db.tagihan.push({ id: uid(), santri_id: s.id, bulan: m.bulan, nominal, status: 'belum_bayar', jatuh_tempo: m.jatuhTempo, created_at: new Date().toISOString() })
      }
    }
  }
  db.tagihan.forEach((t) => {
    if ((t.status === 'belum_bayar' || t.status === 'parsial') && t.jatuh_tempo < today && months.some((m) => m.bulan === t.bulan)) {
      t.status = 'terlambat'
    }
  })
  saveDb(db)
  return { months: months.map((m) => m.bulan) }
}
