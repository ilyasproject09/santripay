import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useGetPembayaranQuery } from '../store/api.js'
import { useGetTagihanQuery } from '../store/api.js'
import { useGetSantriQuery } from '../store/api.js'
import { getSession } from '../services/authService.js'
import { Printer } from 'lucide-react'

const fmt = (n) => new Intl.NumberFormat('id-ID').format(n || 0)

export default function CetakBukti() {
  const { id } = useParams()
  const { data: payments = [] } = useGetPembayaranQuery()
  const { data: tagihan = [] } = useGetTagihanQuery()
  const { data: santri = [] } = useGetSantriQuery()
  const [data, setData] = useState(null)

  useEffect(() => {
    const p = payments.find((x) => x.id === id)
    const t = tagihan.find((x) => x.id === p?.tagihan_id)
    const s = santri.find((x) => x.id === t?.santri_id) || t?.santri
    const allPay = payments.filter((x) => x.tagihan_id === p?.tagihan_id)
    const total = allPay.reduce((a, b) => a + Number(b.jumlah), 0)
    const session = getSession()
    setData({ p, t, s, total, admin: session?.profile?.nama || 'Admin' })
  }, [id, payments, tagihan, santri])

  if (!data || !data.p) return <div className="p-8">Memuat...</div>
  const { p, t, s, total, admin } = data

  return (
    <div className="min-h-screen bg-gray-100 p-6">
      <div className="max-w-md mx-auto card p-8 print-area">
        <div className="text-center border-b pb-4 mb-4">
          <h1 className="text-xl font-bold text-green-700">BUKTI PEMBAYARAN</h1>
          <p className="text-sm text-gray-500">SantriPay — Uang Bulanan Santri</p>
        </div>
        <div className="space-y-2 text-sm">
          <Row label="No. Kwitansi" value={p.id.slice(0, 8).toUpperCase()} />
          <Row label="Nama Santri" value={s?.nama || '-'} />
          <Row label="NIS" value={s?.nis || '-'} />
          <Row label="Kelas" value={s?.kelas || '-'} />
          <Row label="Asrama" value={s?.asrama || '-'} />
          <Row label="Bulan Tagihan" value={t?.bulan?.slice(0, 7)} />
          <Row label="Nominal Tagihan" value={`Rp ${fmt(Number(t?.nominal) + total)}`} />
          <Row label="Jumlah Dibayar" value={`Rp ${fmt(p.jumlah)}`} />
          <Row label="Total Terbayar" value={`Rp ${fmt(total)}`} />
          <Row label="Sisa" value={`Rp ${fmt(Math.max(0, Number(t?.nominal)))}`} />
          <Row label="Metode" value={p.metode} />
          <Row label="Tanggal Bayar" value={p.tanggal_bayar} />
          <Row label="Catatan" value={p.catatan || '-'} />
          <Row label="Diterima oleh" value={admin} />
        </div>
        <div className="mt-6 text-center">
          <button onClick={() => window.print()} className="no-print inline-flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg text-sm"><Printer size={16} /> Cetak</button>
        </div>
        <p className="mt-4 text-xs text-gray-400 text-center">Terima kasih. Simpan bukti ini sebagai tanda pembayaran.</p>
        <div className="mt-8 flex justify-end">
          <div className="text-center w-40">
            <p className="text-xs text-gray-500 mb-10">Tanda tangan</p>
            <div className="border-t border-gray-400 pt-1">
              <p className="text-xs font-semibold text-gray-700">Bendahara</p>
              <p className="text-xs text-gray-500">{admin}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b border-dashed border-gray-200 py-1">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium text-gray-800">{value}</span>
    </div>
  )
}