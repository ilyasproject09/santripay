import { useEffect, useState } from 'react'
import { useGetTagihanQuery } from '../store/api.js'
import { useGetPembayaranQuery, useCreatePembayaranMutation, useLunasiTagihanMutation } from '../store/api.js'
import { useGetSantriQuery } from '../store/api.js'
import { Save, Printer, Filter } from 'lucide-react'
import { toLocalMonth } from '../lib/date.js'
import { toLocalDate } from '../lib/date.js'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

export default function Pembayaran() {
  const { data: tagihan = [], error: qTagihanError, refetch: refetchTagihan } = useGetTagihanQuery()
  const { data: pembayaran = [], error: qPayError, refetch: refetchPay } = useGetPembayaranQuery()
  const { data: santri = [] } = useGetSantriQuery()
  const [createPembayaran, { isLoading: savingPay }] = useCreatePembayaranMutation()
  const [lunasiTagihan, { isLoading: savingLunas }] = useLunasiTagihanMutation()
  const [error, setError] = useState(null)
  const [filterKelas, setFilterKelas] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('')
  const [filterBulan, setFilterBulan] = useState(toLocalMonth(new Date()))
  const [form, setForm] = useState({ tagihan_id: '', jumlah: '', metode: 'cash', catatan: '', tanggal_bayar: toLocalDate(new Date()) })
  const [lastPrint, setLastPrint] = useState(null)

  const kelasOptions = [...new Set(santri.map((s) => s.kelas).filter(Boolean))].sort()
  const asramaOptions = [...new Set(santri.map((s) => s.asrama).filter(Boolean))].sort()
  const santriMap = Object.fromEntries(santri.map((s) => [s.id, s]))

  const tagihanFiltered = tagihan.filter((t) => {
    const s = t.santri || santriMap[t.santri_id]
    if (filterKelas && s?.kelas !== filterKelas) return false
    if (filterAsrama && s?.asrama !== filterAsrama) return false
    if (filterBulan && t.bulan?.slice(0, 7) !== filterBulan) return false
    return true
  })
  const unpaid = tagihanFiltered.filter((t) => t.status !== 'lunas')

  useEffect(() => {
    const e = qTagihanError || qPayError
    setError(e ? (e?.data?.message || 'Gagal memuat data') : null)
  }, [qTagihanError, qPayError])


  const submit = async (e) => {
    e.preventDefault()
    try {
      const created = await createPembayaran({
        tagihan_id: form.tagihan_id,
        jumlah: Number(form.jumlah),
        metode: form.metode,
        catatan: form.catatan,
        tanggal_bayar: form.tanggal_bayar,
      }).unwrap()
      setLastPrint(created.id)
      setForm({ ...form, jumlah: '', catatan: '' })
    } catch (err) {
      alert(err?.message || 'Gagal menyimpan pembayaran')
    }
  }

  const selected = tagihan.find((t) => t.id === form.tagihan_id)

  const lunasiSemua = async () => {
    if (unpaid.length === 0) return
    if (!(await window.confirm(`Lunasi ${unpaid.length} tagihan sesuai filter? Tunggakan akan menjadi 0.`))) return
    try {
      await lunasiTagihan(unpaid.map((t) => t.id)).unwrap()
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal melunasi tagihan')
    }
  }

  return (
    <div className="screen-page screen-pembayaran space-y-4">
      <h2 className="text-2xl font-bold text-gray-800">Pembayaran</h2>
      {error && (
        <div className="card p-4 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">Gagal memuat data pembayaran</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <p className="text-xs text-gray-500 mt-2">Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql).</p>
          <button onClick={() => { refetchTagihan(); refetchPay() }} className="btn-primary mt-3 text-xs">Coba Lagi</button>
        </div>
      )}
      <div className="filter-bar card p-4 flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
        <Filter size={16} className="text-green-600" />
        <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="input">
          <option value="">Semua Kelas</option>
          {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
        </select>
        <select value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} className="input">
          <option value="">Semua Asrama</option>
          {asramaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <input type="month" value={filterBulan} onChange={(e) => setFilterBulan(e.target.value)} className="input" />
        <button onClick={lunasiSemua} disabled={savingLunas || unpaid.length === 0} className="btn-primary bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 ml-auto">
          {savingLunas ? 'Memproses...' : `Lunasi Semua (${unpaid.length})`}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Input Pembayaran</h3>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tagihan</label>
              <select value={form.tagihan_id} onChange={(e) => setForm({ ...form, tagihan_id: e.target.value })} required className="input">
                <option value="">Pilih tagihan</option>
                {unpaid.map((t) => (
                  <option key={t.id} value={t.id}>{t.santri?.nama} - {t.bulan?.slice(0,7)} (Rp {fmt(t.nominal)})</option>
                ))}
              </select>
            </div>
            {selected && (
              <div className="text-xs text-gray-500 bg-gray-50 rounded p-2">
                {selected.santri?.nama} • {selected.santri?.kelas} • {selected.santri?.asrama} | Nominal: Rp {fmt(selected.nominal)} | Status: {selected.status}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah (Rp)</label>
              <input type="number" value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} required className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal Bayar</label>
              <input type="date" value={form.tanggal_bayar} onChange={(e) => setForm({ ...form, tanggal_bayar: e.target.value })} required className="input" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Metode</label>
              <select value={form.metode} onChange={(e) => setForm({ ...form, metode: e.target.value })} className="input">
                <option value="cash">Cash</option>
                <option value="transfer">Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Catatan</label>
              <input value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} className="input" />
            </div>
            <button type="submit" disabled={savingPay} className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold py-2.5 rounded-lg"><Save size={16} /> {savingPay ? 'Menyimpan...' : 'Simpan Pembayaran'}</button>
          </form>
          {lastPrint && (
            <a href={`/cetak/${lastPrint}`} target="_blank" className="block mt-3 text-center text-sm text-green-600 hover:underline">
              Cetak Bukti Pembayaran Terakhir
            </a>
          )}
        </div>

        <div className="card overflow-x-auto">
          <div className="p-4 border-b font-semibold text-gray-800">Riwayat Pembayaran</div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-500">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Tagihan</th>
                <th className="py-3 px-4">Jumlah</th>
                <th className="py-3 px-4">Metode</th>
                <th className="py-3 px-4">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pembayaran.filter((p) => tagihanFiltered.some((t) => t.id === p.tagihan_id)).map((p) => {
                const t = tagihan.find((x) => x.id === p.tagihan_id)
                return (
                  <tr key={p.id} className="border-t">
                    <td data-label="Tanggal" className="py-3 px-4">{p.tanggal_bayar}</td>
                    <td data-label="Tagihan" className="py-3 px-4">{t?.santri?.nama || '-'} ({t?.bulan?.slice(0, 7)})</td>
                    <td data-label="Jumlah" className="py-3 px-4">Rp {fmt(p.jumlah)}</td>
                    <td data-label="Metode" className="py-3 px-4">{p.metode}</td>
                    <td data-label="Aksi" className="py-3 px-4">
                      <a href={`/cetak/${p.id}`} target="_blank" className="inline-flex items-center gap-1 text-green-600 hover:underline text-xs"><Printer size={12} /> Cetak</a>
                    </td>
                  </tr>
                )
              })}
              {pembayaran.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-gray-400">Belum ada pembayaran</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}


