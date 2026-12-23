import { useEffect, useState, useMemo, Fragment } from 'react'
import { useGetSantriQuery } from '../store/api.js'
import { useGetTagihanQuery } from '../store/api.js'
import { useGetPembayaranQuery } from '../store/api.js'
import { Calendar, Wallet, CheckCircle2, AlertTriangle, ChevronDown, ChevronUp, Download, Printer } from 'lucide-react'
import { toLocalMonth } from '../lib/date.js'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

const last12Months = () => {
  const months = []
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(toLocalMonth(d))
  }
  return months
}

const monthLabel = (m) => {
  const [y, mo] = m.split('-')
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  return names[parseInt(mo, 10) - 1] + ' ' + y
}

export default function Riwayat() {
  const { data: santri = [], error: e1, refetch: r1, isLoading: l1 } = useGetSantriQuery()
  const { data: tagihan = [], error: e2, refetch: r2, isLoading: l2 } = useGetTagihanQuery()
  const { data: pembayaran = [], error: e3, refetch: r3, isLoading: l3 } = useGetPembayaranQuery()
  const [selected, setSelected] = useState('')
  const [expanded, setExpanded] = useState(null)
  const [filterKelas, setFilterKelas] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('')

  useEffect(() => {
    if (!selected && santri.length) setSelected(santri[0].id)
  }, [santri, selected])

  const error = e1 || e2 || e3 ? ((e1 || e2 || e3)?.data?.message || 'Gagal memuat data') : null
  const loading = l1 || l2 || l3

  const kelasOptions = [...new Set(santri.map((s) => s.kelas).filter(Boolean))].sort()
  const asramaOptions = [...new Set(santri.map((s) => s.asrama).filter(Boolean))].sort()
  const filteredSantri = santri.filter((s) => {
    if (filterKelas && s.kelas !== filterKelas) return false
    if (filterAsrama && s.asrama !== filterAsrama) return false
    return true
  })

  const santriTagihan = useMemo(() => {
    if (!selected) return []
    return tagihan.filter((t) => t.santri_id === selected)
  }, [tagihan, selected])

  const months = useMemo(() => last12Months(), [])

  const rows = useMemo(() => {
    return months.map((m) => {
      const t = santriTagihan.find((x) => x.bulan && x.bulan.slice(0, 7) === m)
      const pays = t ? pembayaran.filter((p) => p.tagihan_id === t.id) : []
      const total = pays.reduce((a, b) => a + Number(b.jumlah), 0)
      return {
        bulan: m,
        tagihan: t || null,
        pembayaran: pays,
        total: total,
        sisa: t ? Math.max(0, Number(t.nominal)) : 0,
      }
    })
  }, [months, santriTagihan, pembayaran])

  const summary = useMemo(() => {
    const withTagihan = rows.filter((r) => r.tagihan)
    const totalNominal = withTagihan.reduce((a, r) => a + Number(r.tagihan.nominal), 0)
    const totalBayar = rows.reduce((a, r) => a + r.total, 0)
    const lunas = withTagihan.filter((r) => r.tagihan.status === 'lunas').length
    const terlambat = withTagihan.filter((r) => r.tagihan.status === 'terlambat').length
    const firstMonth = months[0]
    const oldUnpaid = santriTagihan.filter((t) => t.bulan && t.bulan.slice(0, 7) < firstMonth && t.status !== 'lunas')
    const tunggakanLama = oldUnpaid.reduce((a, t) => a + Number(t.nominal), 0)
    const allUnpaid = santriTagihan.filter((t) => t.status !== 'lunas')
    const saldoTunggakan = allUnpaid.reduce((a, t) => a + Number(t.nominal), 0)
    return { totalNominal: totalNominal, totalBayar: totalBayar, lunas: lunas, terlambat: terlambat, count: withTagihan.length, tunggakanLama: tunggakanLama, oldCount: oldUnpaid.length, saldoTunggakan: saldoTunggakan }
  }, [rows, months, santriTagihan])

  const tunggakanPerTahun = useMemo(() => {
    const map = {}
    santriTagihan.filter((t) => t.status !== 'lunas').forEach((t) => {
      const y = (t.bulan || '').slice(0, 4)
      map[y] = (map[y] || 0) + Number(t.nominal)
    })
    return Object.keys(map).sort().map((y) => ({ tahun: y, total: map[y] }))
  }, [santriTagihan])

  const selectedSantri = santri.find((s) => s.id === selected)

  const exportCSV = () => {
    if (!selectedSantri) return
    const csvRows = []
    csvRows.push(['Santri', selectedSantri.nama])
    csvRows.push(['NIS', selectedSantri.nis])
    csvRows.push(['Kelas', selectedSantri.kelas])
    csvRows.push(['Asrama', selectedSantri.asrama])
    csvRows.push([])
    csvRows.push(['Bulan', 'Nominal', 'Status', 'Terbayar', 'Sisa', 'Tanggal Bayar', 'Metode', 'Jumlah', 'Catatan'])
    rows.forEach((r) => {
      if (r.pembayaran.length === 0) {
        csvRows.push([monthLabel(r.bulan), r.tagihan ? r.tagihan.nominal : '', r.tagihan ? r.tagihan.status : '', r.total, r.sisa, '', '', '', ''])
      } else {
        r.pembayaran.forEach((p, idx) => {
          csvRows.push([
            idx === 0 ? monthLabel(r.bulan) : '',
            idx === 0 ? (r.tagihan ? r.tagihan.nominal : '') : '',
            idx === 0 ? (r.tagihan ? r.tagihan.status : '') : '',
            idx === 0 ? r.total : '',
            idx === 0 ? r.sisa : '',
            p.tanggal_bayar,
            p.metode,
            p.jumlah,
            p.catatan || '',
          ])
        })
      }
    })
    if (summary.saldoTunggakan > 0) {
      csvRows.push([])
      csvRows.push(['Saldo Tunggakan', summary.saldoTunggakan])
      tunggakanPerTahun.forEach((t) => csvRows.push(['Tunggakan Tahun ' + t.tahun, t.total]))
    }
    const csv = csvRows.map((r) => r.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `riwayat-${selectedSantri.nama}-${toLocalMonth(new Date())}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const statusBadge = (status) => {
    const map = {
      lunas: 'bg-green-100 text-green-700',
      belum_bayar: 'bg-amber-100 text-amber-700',
      parsial: 'bg-blue-100 text-blue-700',
      terlambat: 'bg-red-100 text-red-700',
    }
    if (!status) return <span className="text-xs text-gray-400">-</span>
    return <span className={'px-2 py-0.5 rounded-full text-[10px] font-semibold ' + (map[status] || 'bg-gray-100')}>{status.replace('_', ' ')}</span>
  }

  if (!santri.length && !tagihan.length && !pembayaran.length && (e1 || e2 || e3)) return <div className="flex items-center justify-center h-64 text-gray-400">Memuat...</div>

  return (
    <div className="screen-page screen-riwayat space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Riwayat Pembayaran</h2>
          <p className="text-sm text-gray-500 mt-0.5">Riwayat pembayaran santri 12 bulan ke belakang</p>
        </div>
        <div className="page-actions flex flex-col sm:flex-row flex-wrap gap-2 no-print">
          <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="input max-w-[140px]">
            <option value="">Semua Kelas</option>
            {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} className="input max-w-[140px]">
            <option value="">Semua Asrama</option>
            {asramaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={selected} onChange={(e) => setSelected(e.target.value)} className="input max-w-xs">
            {filteredSantri.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}
          </select>
          <button onClick={exportCSV} disabled={!selectedSantri} className="btn-ghost flex items-center gap-1">
            <Download size={14} /> Unduh CSV
          </button>
          <button onClick={() => window.print()} className="btn-ghost flex items-center gap-1">
            <Printer size={14} /> Cetak
          </button>
        </div>
      </div>

      {error && (
        <div className="card p-4 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">Gagal memuat data</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <button onClick={() => { r1(); r2(); r3() }} className="btn-primary mt-3 text-xs">Coba Lagi</button>
        </div>
      )}

      {selectedSantri && (
        <div className="card p-5">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-green-500/20">
              {selectedSantri.nama.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="font-bold text-gray-900">{selectedSantri.nama}</div>
              <div className="text-xs text-gray-500">NIS {selectedSantri.nis} - {selectedSantri.kelas} - {selectedSantri.asrama}</div>
            </div>
          </div>
        </div>
      )}

      <div className="summary-grid grid grid-cols-2 sm:grid-cols-4 gap-3 no-print">
        <StatCard icon={Wallet} label="Total Tagihan (12 bln)" value={'Rp ' + fmt(summary.totalNominal)} gradient="from-blue-500 to-indigo-600" />
        <StatCard icon={CheckCircle2} label="Total Terbayar" value={'Rp ' + fmt(summary.totalBayar)} gradient="from-green-500 to-emerald-600" />
        <StatCard icon={Calendar} label="Bulan Lunas" value={summary.lunas} gradient="from-emerald-500 to-teal-600" />
        <StatCard icon={AlertTriangle} label="Terlambat" value={summary.terlambat} gradient="from-red-500 to-rose-600" />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-gray-500">
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Bulan</th>
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Nominal</th>
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Status</th>
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Terbayar</th>
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Sisa</th>
                <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((r) => (
                <Fragment key={r.bulan}>
                  <tr className="hover:bg-green-50/40 transition-colors">
                    <td data-label="Bulan" className="py-3 px-4 font-medium text-gray-900">{monthLabel(r.bulan)}</td>
                    <td data-label="Nominal" className="py-3 px-4 text-gray-700">{r.tagihan ? 'Rp ' + fmt(Number(r.tagihan.nominal) + r.total) : <span className="text-gray-400">-</span>}</td>
                    <td data-label="Status" className="py-3 px-4">{statusBadge(r.tagihan ? r.tagihan.status : null)}</td>
                    <td data-label="Terbayar" className="py-3 px-4 text-green-700 font-medium">{r.tagihan ? 'Rp ' + fmt(r.total) : '-'}</td>
                    <td data-label="Sisa" className="py-3 px-4 text-red-600">{r.tagihan ? 'Rp ' + fmt(r.sisa) : '-'}</td>
                    <td data-label="Pembayaran" className="py-3 px-4">
                      {r.pembayaran.length > 0 ? (
                        <button onClick={() => setExpanded(expanded === r.bulan ? null : r.bulan)} className="inline-flex items-center gap-1 text-xs text-green-600 hover:underline font-medium">
                          {r.pembayaran.length} transaksi {expanded === r.bulan ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400">-</span>
                      )}
                    </td>
                  </tr>
                  {expanded === r.bulan && r.pembayaran.length > 0 && (
                    <tr className="bg-gray-50/60">
                      <td colSpan={6} className="px-4 py-3">
                        <div className="space-y-2">
                          {r.pembayaran.map((p) => (
                            <div key={p.id} className="flex items-center justify-between text-xs bg-white rounded-lg px-3 py-2 border border-gray-100">
                              <div className="flex items-center gap-3">
                                <span className="text-gray-500">{p.tanggal_bayar}</span>
                                <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-medium">{p.metode}</span>
                                {p.catatan && <span className="text-gray-400 italic">{p.catatan}</span>}
                              </div>
                              <span className="font-semibold text-gray-900">Rp {fmt(p.jumlah)}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {summary.saldoTunggakan > 0 && (
        <div className="card p-4 border-red-200 bg-red-50 space-y-2">
          <div className="text-sm font-semibold text-red-700">Saldo Tunggakan: Rp {fmt(summary.saldoTunggakan)}</div>
          {tunggakanPerTahun.length > 0 && (
            <div className="text-xs text-red-600 space-y-0.5">
              {tunggakanPerTahun.map((t) => (
                <div key={t.tahun}>Tahun {t.tahun}: Rp {fmt(t.total)}</div>
              ))}
            </div>
          )}
        </div>
      )}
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

function StatCard({ icon: Icon, label, value, gradient }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={'w-11 h-11 rounded-xl bg-gradient-to-br ' + gradient + ' flex items-center justify-center text-white shadow-md'}>
        <Icon size={18} />
      </div>
      <div>
        <div className="text-xs text-gray-500 font-medium">{label}</div>
        <div className="text-xl font-bold text-gray-900">{value}</div>
      </div>
    </div>
  )
}



