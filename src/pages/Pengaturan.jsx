import { useEffect, useState } from 'react'
import { useGetSettingsQuery, useUpdateSettingsMutation } from '../store/api.js'
import { Save } from 'lucide-react'

export default function Pengaturan() {
  const { data: settings } = useGetSettingsQuery()
  const [updateSettings] = useUpdateSettingsMutation()
  const [nominal, setNominal] = useState(500000)
  const [saved, setSaved] = useState(false)

  useEffect(() => { if (settings) setNominal(settings.nominal_default) }, [settings])

  const save = async (e) => {
    e.preventDefault()
    try {
      await updateSettings({ nominal_default: Number(nominal) }).unwrap()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal menyimpan')
    }
  }

  return (
    <div className="screen-page screen-pengaturan space-y-4">
      <h2 className="text-2xl font-bold text-gray-800">Pengaturan</h2>
      <div className="card p-5 max-w-md">
        <form onSubmit={save} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nominal Default Tagihan (Rp)</label>
            <input type="number" value={nominal} onChange={(e) => setNominal(e.target.value)} className="input" />
          </div>
          <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg text-sm"><Save size={16} /> Simpan</button>
          {saved && <span className="text-sm text-green-600 ml-2">Tersimpan</span>}
        </form>
      </div>
    </div>
  )
}

