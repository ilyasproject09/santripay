import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useGetTagihanQuery, useUpdateTagihanMutation, useCreateTagihanMutation, useLunasiTagihanMutation } from '../store/api.js'
import { useGetSantriQuery } from '../store/api.js'
import { toLocalMonth, toLocalDate } from '../lib/date.js'
import { Plus, X } from 'lucide-react'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

export default function Tagihan() {
  const [bulan, setBulan] = useState(toLocalMonth(new Date()))
  const [status, setStatus] = useState('')
  const [filterKelas, setFilterKelas] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('')
  const { data: items = [], error: qError, refetch } = useGetTagihanQuery(bulan + '-01')
  const { data: santri = [] } = useGetSantriQuery()
  const [updateTagihan] = useUpdateTagihanMutation()
  const [createTagihan, { isLoading: savingTagihan }] = useCreateTagihanMutation()
  const [lunasiTagihan, { isLoading: savingLunas }] = useLunasiTagihanMutation()
  const [modal, setModal] = useState(false)
  const [form, setForm] = useState({ santri_id: '', bulan: toLocalMonth(new Date()), nominal: '', jatuh_tempo: '', status: 'belum_bayar' })

  const kelasOptions = [...new Set(santri.map((s) => s.kelas).filter(Boolean))].sort()
  const asramaOptions = [...new Set(santri.map((s) => s.asrama).filter(Boolean))].sort()

  const santriMap = Object.fromEntries(santri.map((s) => [s.id, s]))

  const filtered = (status ? items.filter((t) => t.status === status) : items).filter((t) => {
    const s = t.santri || santriMap[t.santri_id]
    if (filterKelas && s?.kelas !== filterKelas) return false
    if (filterAsrama && s?.asrama !== filterAsrama) return false
    return true
  })
  const error = qError ? (qError?.data?.message || 'Gagal memuat data') : null

  const openAdd = () => {
    setForm({ santri_id: santri[0]?.id || '', bulan: toLocalMonth(new Date()), nominal: '', jatuh_tempo: toLocalDate(new Date()), status: 'belum_bayar' })
    setModal(true)
  }

  const save = async (e) => {
    e.preventDefault()
    try {
      await createTagihan({
        santri_id: form.santri_id,
        bulan: form.bulan + '-01',
        nominal: Number(form.nominal),
        jatuh_tempo: form.jatuh_tempo,
        status: form.status,
      }).unwrap()
      setModal(false)
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal menyimpan tagihan')
    }
  }

  const markLunas = async (id) => {
    try {
      await updateTagihan({ id, status: 'lunas', nominal: 0 }).unwrap()
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal memperbarui')
    }
  }

  const unpaidFiltered = filtered.filter((t) => t.status !== 'lunas')
  const lunasiSemua = async () => {
    if (unpaidFiltered.length === 0) return
    if (!(await window.confirm(`Lunasi ${unpaidFiltered.length} tagihan sesuai filter? Tunggakan akan menjadi 0.`))) return
    try {
      await lunasiTagihan(unpaidFiltered.map((t) => t.id)).unwrap()
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal melunasi tagihan')
    }
  }

  return (
    <div className="screen-page screen-tagihan space-y-4">
      <h2 className="text-2xl font-bold text-gray-800">Tagihan</h2>
      {error && (
        <div className="card p-4 border-red-200 bg-red-50 mt-4">
          <p className="text-sm font-semibold text-red-700">Gagal memuat data tagihan</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <p className="text-xs text-gray-500 mt-2">Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql).</p>
          <button onClick={() => refetch()} className="btn-primary mt-3 text-xs">Coba Lagi</button>
        </div>
      )}
      <div className="filter-bar card p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
        <input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} className="input" />
        <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="input">
          <option value="">Semua Kelas</option>
          {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <select value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} className="input">
          <option value="">Semua Asrama</option>
          {asramaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input">
          <option value="">Semua status</option>
          <option value="belum_bayar">Belum bayar</option>
          <option value="parsial">Belum lunas</option>
          <option value="lunas">Sudah lunas</option>
          <option value="terlambat">Terlambat</option>
        </select>
        <button onClick={openAdd} className="btn-primary ml-auto">
          <Plus size={16} /> Tambah Tagihan
        </button>
        <button onClick={lunasiSemua} disabled={savingLunas || unpaidFiltered.length === 0} className="btn-primary bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50">
          {savingLunas ? 'Memproses...' : `Lunasi Semua (${unpaidFiltered.length})`}
        </button>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-500">
              <th className="py-3 px-4">Santri</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Bulan</th>
              <th className="py-3 px-4">Nominal</th>
              <th className="py-3 px-4">Jatuh Tempo</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((t) => (
              <tr key={t.id} className="border-t">
                <td data-label="Santri" className="py-3 px-4 font-medium">{t.santri?.nama || '-'}</td>
                <td data-label="Kelas" className="py-3 px-4">{t.santri?.kelas || '-'}</td>
                <td data-label="Bulan" className="py-3 px-4">{t.bulan?.slice(0, 7)}</td>
                <td data-label="Nominal" className="py-3 px-4">Rp {fmt(t.nominal)}</td>
                <td data-label="Jatuh Tempo" className="py-3 px-4">{t.jatuh_tempo}</td>
                <td data-label="Status" className="py-3 px-4"><StatusBadge status={t.status} /></td>
                <td data-label="Aksi" className="py-3 px-4">
                  {t.status !== 'lunas' && (
                    <button onClick={() => markLunas(t.id)} className="text-green-600 hover:underline text-xs">Tandai Lunas</button>
                  )}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-gray-400">Tidak ada data</td></tr>}
          </tbody>
        </table>
      </div>

      {modal && createPortal(
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={save} className="dialog-panel card p-6 w-full max-w-md space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-gray-900">Tambah Tagihan</h3>
              <button type="button" onClick={() => setModal(false)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X size={18} />
              </button>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Santri</label>
              <select value={form.santri_id} onChange={(e) => setForm({ ...form, santri_id: e.target.value })} className="input" required>
                {santri.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}
              </select>
              {santriMap[form.santri_id] && (
                <div className="text-xs text-gray-500 bg-gray-50 rounded p-2 mt-1">
                  Kelas: {santriMap[form.santri_id].kelas} • Asrama: {santriMap[form.santri_id].asrama}
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Bulan</label>
              <input type="month" value={form.bulan} onChange={(e) => setForm({ ...form, bulan: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Nominal (Rp)</label>
              <input type="number" value={form.nominal} onChange={(e) => setForm({ ...form, nominal: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Jatuh Tempo</label>
              <input type="date" value={form.jatuh_tempo} onChange={(e) => setForm({ ...form, jatuh_tempo: e.target.value })} className="input" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input">
                <option value="belum_bayar">Belum bayar</option>
                <option value="parsial">Belum lunas</option>
                <option value="lunas">Sudah lunas</option>
                <option value="terlambat">Terlambat</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(false)} className="btn-ghost">Batal</button>
              <button type="submit" disabled={savingTagihan} className="btn-primary">{savingTagihan ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  )
}

function StatusBadge({ status }) {
  const map = { lunas: 'bg-green-100 text-green-700', belum_bayar: 'bg-amber-100 text-amber-700', parsial: 'bg-blue-100 text-blue-700', terlambat: 'bg-red-100 text-red-700' }
  const label = { lunas: 'sudah lunas', belum_bayar: 'belum bayar', parsial: 'belum lunas', terlambat: 'terlambat' }[status] || status
  return <span className={`px-2 py-1 rounded-full text-xs font-medium ${map[status] || 'bg-gray-100'}`}>{label}</span>
}


