import { useEffect, useState } from 'react'
import { useGetTagihanQuery } from '../store/api.js'
import { toLocalMonth } from '../lib/date.js'
import { useGetPembayaranQuery } from '../store/api.js'
import { Download, Printer } from 'lucide-react'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

export default function Laporan() {
  const [bulan, setBulan] = useState(toLocalMonth(new Date()))
  const { data: tagihan = [], error: qTagihanError, refetch: refetchTagihan } = useGetTagihanQuery(bulan + '-01')
  const { data: allTagihan = [] } = useGetTagihanQuery()
  const { data: pembayaran = [], error: qPayError, refetch: refetchPay } = useGetPembayaranQuery()
  const error = qTagihanError || qPayError ? ((qTagihanError || qPayError)?.data?.message || 'Gagal memuat data') : null

  const exportCSV = () => {
    const rows = [['Santri', 'NIS', 'Kelas', 'Bulan', 'Nominal', 'Status', 'Total Dibayar', 'Sisa']]
    tagihan.forEach((t) => {
      const pays = pembayaran.filter((p) => p.tagihan_id === t.id)
      const total = pays.reduce((a, b) => a + Number(b.jumlah), 0)
      rows.push([t.santri?.nama, t.santri?.nis, t.santri?.kelas, t.bulan?.slice(0, 7), t.nominal, t.status, total, Number(t.nominal) - total])
    })
    const csv = rows.map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `laporan-${bulan}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const totalNominal = tagihan.reduce((a, b) => a + Number(b.nominal), 0)
  const totalBayar = tagihan.reduce((a, t) => a + pembayaran.filter((p) => p.tagihan_id === t.id).reduce((x, y) => x + Number(y.jumlah), 0), 0)
  const saldoTagihan = allTagihan.filter((t) => t.status !== 'lunas').reduce((a, t) => a + Number(t.nominal), 0)
  const tunggakanPerTahun = (() => {
    const map = {}
    allTagihan.filter((t) => t.status !== 'lunas').forEach((t) => {
      const y = (t.bulan || '').slice(0, 4)
      map[y] = (map[y] || 0) + Number(t.nominal)
    })
    return Object.keys(map).sort().map((y) => ({ tahun: y, total: map[y] }))
  })()

  return (
    <div className="screen-page screen-laporan space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-800">Laporan</h2>
      </div>
      {error && (
        <div className="card p-4 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">Gagal memuat data laporan</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <p className="text-xs text-gray-500 mt-2">Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql).</p>
          <button onClick={() => { refetchTagihan(); refetchPay() }} className="btn-primary mt-3 text-xs">Coba Lagi</button>
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-2">
        <input type="month" value={bulan} onChange={(e) => setBulan(e.target.value)} className="input" />
        <button onClick={exportCSV} className="flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg text-sm"><Download size={16} /> Export CSV</button>
        <button onClick={() => window.print()} className="flex items-center gap-1 px-4 py-2 bg-gray-700 text-white rounded-lg text-sm no-print"><Printer size={16} /> Cetak</button>
      </div>
      <div className="summary-grid grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="card p-4">
          <div className="text-sm text-gray-500">Total Tagihan</div>
          <div className="text-xl font-bold">Rp {fmt(totalNominal)}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500">Total Terkumpul</div>
          <div className="text-xl font-bold text-green-600">Rp {fmt(totalBayar)}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500">Sisa</div>
          <div className="text-xl font-bold text-red-600">Rp {fmt(totalNominal - totalBayar)}</div>
        </div>
        <div className="card p-4">
          <div className="text-sm text-gray-500">Saldo Tagihan</div>
          <div className="text-xl font-bold text-amber-600">Rp {fmt(saldoTagihan)}</div>
        </div>
      </div>
      {saldoTagihan > 0 && (
        <div className="card p-4 border-red-200 bg-red-50 space-y-1">
          <div className="text-sm font-semibold text-red-700">Rincian Tunggakan per Tahun</div>
          <div className="text-xs text-red-600 space-y-0.5">
            {tunggakanPerTahun.map((t) => (
              <div key={t.tahun}>Tahun {t.tahun}: Rp {fmt(t.total)}</div>
            ))}
          </div>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-gray-500">
              <th className="py-3 px-4">Santri</th>
              <th className="py-3 px-4">NIS</th>
              <th className="py-3 px-4">Kelas</th>
              <th className="py-3 px-4">Nominal</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Terbayar</th>
              <th className="py-3 px-4">Sisa</th>
            </tr>
          </thead>
          <tbody>
            {tagihan.map((t) => {
              const total = pembayaran.filter((p) => p.tagihan_id === t.id).reduce((a, b) => a + Number(b.jumlah), 0)
              return (
                <tr key={t.id} className="border-t">
                  <td data-label="Santri" className="py-3 px-4 font-medium">{t.santri?.nama}</td>
                  <td data-label="NIS" className="py-3 px-4">{t.santri?.nis}</td>
                  <td data-label="Kelas" className="py-3 px-4">{t.santri?.kelas}</td>
                  <td data-label="Nominal" className="py-3 px-4">Rp {fmt(Number(t.nominal) + total)}</td>
                  <td data-label="Status" className="py-3 px-4">{t.status}</td>
                  <td data-label="Terbayar" className="py-3 px-4">Rp {fmt(total)}</td>
                  <td data-label="Sisa" className="py-3 px-4">Rp {fmt(Math.max(0, Number(t.nominal)))}</td>
                </tr>
              )
            })}
            {tagihan.length === 0 && <tr><td colSpan={7} className="py-6 text-center text-gray-400">Tidak ada data</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex justify-end mt-8">
        <div className="text-center w-44">
          <p className="text-xs text-gray-500 mb-10">Tanda tangan</p>
          <div className="border-t border-gray-400 pt-1">
            <p className="text-xs font-semibold text-gray-700">Bendahara</p>
          </div>
        </div>
      </div>
    </div>
  )
}



