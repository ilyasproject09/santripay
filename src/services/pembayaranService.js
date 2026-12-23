import { supabase, isSupabaseConfigured } from '../lib/supabase.js'
import { loadDb, saveDb, uid } from '../lib/mockDb.js'
import { updateTagihan } from './tagihanService.js'
import { toLocalDate } from '../lib/date.js'

export async function listPembayaran(tagihanId) {
  if (isSupabaseConfigured) {
    let q = supabase.from('pembayaran').select('*').order('created_at', { ascending: false })
    if (tagihanId) q = q.eq('tagihan_id', tagihanId)
    const { data, error } = await q
    if (error) throw error
    return data
  }
  const db = loadDb()
  let rows = db.pembayaran
  if (tagihanId) rows = rows.filter((p) => p.tagihan_id === tagihanId)
  return rows
}

export async function totalForTagihan(tagihanId) {
  const rows = await listPembayaran(tagihanId)
  return rows.reduce((a, b) => a + Number(b.jumlah), 0)
}

async function applyStatus(tagihanId, newRemaining, totalPaid, jatuhTempo) {
  const today = toLocalDate(new Date())
  let status = 'belum_bayar'
  if (newRemaining <= 0) status = 'lunas'
  else if (totalPaid > 0) status = 'parsial'
  if (jatuhTempo && jatuhTempo < today && status !== 'lunas') status = 'terlambat'
  await updateTagihan(tagihanId, { nominal: newRemaining, status })
}

export async function createPembayaran(payload) {
  if (isSupabaseConfigured) {
    // ambil tagihan & total bayar sebelumnya
    const { data: tagihan } = await supabase.from('tagihan').select('*').eq('id', payload.tagihan_id).single()
    const { data: prevPays } = await supabase.from('pembayaran').select('jumlah').eq('tagihan_id', payload.tagihan_id)
    const prevTotal = (prevPays || []).reduce((a, b) => a + Number(b.jumlah), 0)
    const benchmark = Number(tagihan.nominal) + prevTotal

    const { data, error } = await supabase.from('pembayaran').insert(payload).select().single()
    if (error) throw error

    const { data: allPays } = await supabase.from('pembayaran').select('jumlah').eq('tagihan_id', payload.tagihan_id)
    const newTotal = (allPays || []).reduce((a, b) => a + Number(b.jumlah), 0)
    const newRemaining = Math.max(0, benchmark - newTotal)
    await applyStatus(payload.tagihan_id, newRemaining, newTotal, tagihan.jatuh_tempo)
    return data
  }
  const db = loadDb()
  const tagihan = db.tagihan.find((t) => t.id === payload.tagihan_id)
  const prevPays = db.pembayaran.filter((p) => p.tagihan_id === payload.tagihan_id)
  const prevTotal = prevPays.reduce((a, b) => a + Number(b.jumlah), 0)
  const benchmark = Number(tagihan.nominal) + prevTotal

  const item = { id: uid(), created_at: new Date().toISOString(), ...payload }
  db.pembayaran.push(item)
  const allPays = db.pembayaran.filter((p) => p.tagihan_id === payload.tagihan_id)
  const newTotal = allPays.reduce((a, b) => a + Number(b.jumlah), 0)
  const newRemaining = Math.max(0, benchmark - newTotal)
  const idx = db.tagihan.findIndex((t) => t.id === payload.tagihan_id)
  if (idx !== -1) {
    const today = toLocalDate(new Date())
    let status = 'belum_bayar'
    if (newRemaining <= 0) status = 'lunas'
    else if (newTotal > 0) status = 'parsial'
    if (db.tagihan[idx].jatuh_tempo && db.tagihan[idx].jatuh_tempo < today && status !== 'lunas') status = 'terlambat'
    db.tagihan[idx].nominal = newRemaining
    db.tagihan[idx].status = status
  }
  saveDb(db)
  return item
}

export async function deletePembayaran(id) {
  if (isSupabaseConfigured) {
    const { data: p } = await supabase.from('pembayaran').select('tagihan_id, jumlah').eq('id', id).single()
    if (!p) return
    const { data: tagihan } = await supabase.from('tagihan').select('*').eq('id', p.tagihan_id).single()
    const { data: prevPays } = await supabase.from('pembayaran').select('jumlah').eq('tagihan_id', p.tagihan_id)
    const prevTotal = (prevPays || []).reduce((a, b) => a + Number(b.jumlah), 0)
    const benchmark = Number(tagihan.nominal) + prevTotal // includes the one being deleted

    const { error } = await supabase.from('pembayaran').delete().eq('id', id)
    if (error) throw error

    const { data: allPays } = await supabase.from('pembayaran').select('jumlah').eq('tagihan_id', p.tagihan_id)
    const newTotal = (allPays || []).reduce((a, b) => a + Number(b.jumlah), 0)
    const newRemaining = Math.max(0, benchmark - newTotal)
    await applyStatus(p.tagihan_id, newRemaining, newTotal, tagihan.jatuh_tempo)
    return
  }
  const db = loadDb()
  const p = db.pembayaran.find((x) => x.id === id)
  if (!p) return
  const tagihan = db.tagihan.find((t) => t.id === p.tagihan_id)
  const prevPays = db.pembayaran.filter((x) => x.tagihan_id === p.tagihan_id)
  const prevTotal = prevPays.reduce((a, b) => a + Number(b.jumlah), 0)
  const benchmark = Number(tagihan.nominal) + prevTotal

  db.pembayaran = db.pembayaran.filter((x) => x.id !== id)
  const allPays = db.pembayaran.filter((x) => x.tagihan_id === p.tagihan_id)
  const newTotal = allPays.reduce((a, b) => a + Number(b.jumlah), 0)
  const newRemaining = Math.max(0, benchmark - newTotal)
  const idx = db.tagihan.findIndex((t) => t.id === p.tagihan_id)
  if (idx !== -1) {
    const today = toLocalDate(new Date())
    let status = 'belum_bayar'
    if (newRemaining <= 0) status = 'lunas'
    else if (newTotal > 0) status = 'parsial'
    if (db.tagihan[idx].jatuh_tempo && db.tagihan[idx].jatuh_tempo < today && status !== 'lunas') status = 'terlambat'
    db.tagihan[idx].nominal = newRemaining
    db.tagihan[idx].status = status
  }
  saveDb(db)
}