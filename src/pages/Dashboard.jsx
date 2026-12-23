import { useEffect, useState } from 'react'
import { useGetSantriQuery, useGetTagihanQuery, useGetPembayaranQuery, useGenerateBulananMutation } from '../store/api.js'
import { toLocalMonth } from '../lib/date.js'
import { RefreshCw, Users, Wallet, CheckCircle2, Clock, AlertTriangle, TrendingUp } from 'lucide-react'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

const cardData = (santri, tagihanAll, pembayaran) => {
  const lunas = tagihanAll.filter((t) => t.status === 'lunas').length
  const belum = tagihanAll.filter((t) => t.status !== 'lunas').length
  const terlambat = tagihanAll.filter((t) => t.status === 'terlambat').length
  const totalNominal = tagihanAll.reduce((a, b) => a + Number(b.nominal), 0)
  const totalBayar = pembayaran.filter((p) => tagihanAll.some((t) => t.id === p.tagihan_id)).reduce((a, b) => a + Number(b.jumlah), 0)
  return [
    { label: 'Santri Aktif', value: santri.filter((s) => s.status === 'aktif').length, icon: Users, gradient: 'from-blue-500 to-indigo-600', bg: 'bg-blue-50' },
    { label: 'Total Tagihan', value: 'Rp ' + fmt(totalNominal), icon: Wallet, gradient: 'from-green-500 to-emerald-600', bg: 'bg-green-50' },
    { label: 'Sudah Lunas', value: lunas, icon: CheckCircle2, gradient: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50' },
    { label: 'Belum Bayar', value: belum, icon: Clock, gradient: 'from-amber-500 to-orange-600', bg: 'bg-amber-50' },
    { label: 'Terlambat', value: terlambat, icon: AlertTriangle, gradient: 'from-red-500 to-rose-600', bg: 'bg-red-50' },
    { label: 'Terkumpul', value: 'Rp ' + fmt(totalBayar), icon: TrendingUp, gradient: 'from-green-600 to-green-800', bg: 'bg-green-50' },
  ]
}

export default function Dashboard() {
  const { data: santri = [], error: e1, isLoading: l1 } = useGetSantriQuery()
  const { data: tagihan = [], error: e2, isLoading: l2 } = useGetTagihanQuery()
  const { data: pembayaran = [], error: e3, isLoading: l3 } = useGetPembayaranQuery()
  const [generateBulanan] = useGenerateBulananMutation()
  const loading = l1 || l2 || l3
  const error = e1 || e2 || e3 ? ((e1 || e2 || e3)?.data?.message || 'Gagal memuat data') : null

  const refetchAll = () => { /* RTK Query auto-caches; mutations invalidate */ }

  const bulanIni = toLocalMonth(new Date())
  const tagihanBulanIni = tagihan.filter((t) => t.bulan?.slice(0, 7) === bulanIni)
  const registeredIds = new Set(santri.map((s) => String(s.id)))
  const santriByTagihan = new Map(tagihan.map((t) => [String(t.id), String(t.santri_id)]))
  const paidIds = new Set()
  for (const p of pembayaran) {
    if (p.tanggal_bayar?.slice(0, 7) !== bulanIni) continue
    const santriId = santriByTagihan.get(String(p.tagihan_id))
    if (registeredIds.has(santriId)) paidIds.add(santriId)
  }
  const totalSantri = registeredIds.size
  const belumBayar = totalSantri - paidIds.size
  const paidPercent = totalSantri ? (paidIds.size / totalSantri) * 100 : 0
  const percentLabel = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(paidPercent)
  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date())

  const months = []
  for (let i = 5; i >= 0; i--) {
    const d = new Date(); d.setMonth(d.getMonth() - i)
    months.push(toLocalMonth(d))
  }
  const trend = months.map((m) => {
    const ts = tagihan.filter((t) => t.bulan?.slice(0, 7) === m)
    const paid = pembayaran.filter((p) => ts.some((t) => t.id === p.tagihan_id)).reduce((a, b) => a + Number(b.jumlah), 0)
    return { m, total: ts.reduce((a, b) => a + Number(b.nominal), 0), paid }
  })
  const maxTrend = Math.max(...trend.map((t) => t.total), 1)

  const handleGenerate = async () => {
    try {
      await generateBulanan().unwrap()
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal generate tagihan')
    }
  }

  const cards = cardData(santri, tagihan, pembayaran)

  if (error && !santri.length && !tagihan.length) return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h2>
      <div className="card p-6 border-red-200 bg-red-50">
        <p className="text-sm font-semibold text-red-700">Gagal memuat data</p>
        <p className="text-xs text-red-600 mt-1">{error}</p>
        <p className="text-xs text-gray-500 mt-3">Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql).</p>
      </div>
    </div>
  )
  if (error) return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h2>
      <div className="card p-6 border-red-200 bg-red-50">
        <div className="flex items-start gap-3">
          <div className="text-red-600 font-semibold">Gagal memuat data</div>
        </div>
        <p className="text-sm text-red-600 mt-2">{error}</p>
        <p className="text-xs text-gray-500 mt-3">
          Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql) dan RLS mengizinkan akses.
        </p>
        <button onClick={load} className="btn-primary mt-4">Coba Lagi</button>
      </div>
    </div>
  )

  return (
    <div className="screen-page screen-dashboard space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h2>
          <p className="text-sm text-gray-500 mt-0.5">Ringkasan pembayaran seluruh tagihan (12 bulan)</p>
        </div>
        <button onClick={handleGenerate} className="btn-primary">
          <RefreshCw size={16} /> Generate Tagihan
        </button>
      </div>

      <div className="summary-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon
          return (
            <div key={c.label} className={`card card-hover p-5 animate-fade-in`} style={{ animationDelay: `${i * 0.05}s` }}>
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${c.gradient} flex items-center justify-center text-white shadow-lg shadow-green-500/20`}>
                <Icon size={20} />
              </div>
              <div className="mt-4">
                <div className="text-sm text-gray-500 font-medium">{c.label}</div>
                <div className={`text-2xl font-bold mt-1 bg-gradient-to-br ${c.gradient} bg-clip-text text-transparent`}>{c.value}</div>
              </div>
            </div>
          )
        })}
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="payment-progress-title">
        <div className="mb-4">
          <h3 id="payment-progress-title" className="font-bold text-gray-900">Persentase Pembayaran Bulan Ini</h3>
          <p className="text-sm text-gray-500 mt-1">{monthLabel} · Berdasarkan tanggal pembayaran, termasuk cicilan.</p>
        </div>
        {loading ? (
          <p className="text-sm text-gray-500">Memuat ringkasan pembayaran...</p>
        ) : (
          <div className="payment-progress">
            <div
              className="payment-donut"
              style={{ '--paid-percent': `${paidPercent}%` }}
              role="img"
              aria-label={`${percentLabel}% santri membayar, ${paidIds.size} dari ${totalSantri} santri`}
            >
              <div className="payment-donut-center" aria-hidden="true">
                <strong>{percentLabel}%</strong>
                <span>Membayar</span>
              </div>
            </div>
            <div className="payment-legend">
              <div><span className="payment-dot paid" /> <span>Sudah membayar</span><strong>{fmt(paidIds.size)} santri</strong></div>
              <div><span className="payment-dot unpaid" /> <span>Belum membayar</span><strong>{fmt(belumBayar)} santri</strong></div>
              <div className="payment-total"><span>Total terdaftar</span><strong>{fmt(totalSantri)} santri</strong></div>
            </div>
          </div>
        )}
      </section>

      {/* fix icon rendering: use solid icon with gradient bg instead */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900">Tren Pembayaran 6 Bulan</h3>
            <span className="text-xs text-gray-400">Tagihan vs Terkumpul</span>
          </div>
          <div className="flex items-end gap-3 h-52">
            {trend.map((t) => (
              <div key={t.m} className="flex-1 flex flex-col items-center gap-2">
                <div className="w-full flex gap-1.5 items-end h-44">
                  <div className="flex-1 bg-gray-100 rounded-lg relative overflow-hidden group" style={{ height: `${(t.total / maxTrend) * 100}%` }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-300 to-gray-200" />
                  </div>
                  <div className="flex-1 rounded-lg relative overflow-hidden" style={{ height: `${(t.paid / maxTrend) * 100}%` }}>
                    <div className="absolute inset-0 bg-gradient-to-t from-green-600 to-green-400" />
                  </div>
                </div>
                <div className="text-xs text-gray-500 font-medium">{t.m.slice(5)}</div>
              </div>
            ))}
          </div>
          <div className="flex gap-5 mt-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-gray-300 rounded" /> Tagihan</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-3 bg-green-500 rounded" /> Terkumpul</span>
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-bold text-gray-900 mb-4">Tagihan Bulan Ini</h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {tagihanBulanIni.length === 0 && <div className="text-center text-gray-400 py-8 text-sm">Belum ada tagihan. Klik Generate.</div>}
            {tagihanBulanIni.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 hover:bg-green-50/50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white text-xs font-bold">
                    {t.santri?.nama?.charAt(0) || '?'}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{t.santri?.nama || '-'}</div>
                    <div className="text-xs text-gray-500">{t.santri?.kelas} • {t.santri?.asrama}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-gray-900">Rp {fmt(t.nominal)}</div>
                  <StatusBadge status={t.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const map = {
    lunas: 'bg-green-100 text-green-700',
    belum_bayar: 'bg-amber-100 text-amber-700',
    parsial: 'bg-blue-100 text-blue-700',
    terlambat: 'bg-red-100 text-red-700',
  }
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${map[status] || 'bg-gray-100'}`}>{status.replace('_', ' ')}</span>
}


