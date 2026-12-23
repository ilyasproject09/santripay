import { useEffect, useState, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import * as XLSX from 'xlsx'
import { useGetSantriQuery, useCreateSantriMutation, useUpdateSantriMutation, useDeleteSantriMutation, useGenerate12BulananMutation } from '../store/api.js'
import { Plus, Pencil, Trash2, Search, Filter, Users, GraduationCap, Home, CheckCircle2, XCircle, ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Upload, Download } from 'lucide-react'

const PAGE_SIZE = 8

export default function Santri() {
  const { data: items = [], isLoading, error: qError, refetch } = useGetSantriQuery()
  const [createSantri, { isLoading: creating }] = useCreateSantriMutation()
  const [updateSantri, { isLoading: updating }] = useUpdateSantriMutation()
  const [deleteSantri, { isLoading: deleting }] = useDeleteSantriMutation()
  const [generate12Bulanan] = useGenerate12BulananMutation()
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [filterKelas, setFilterKelas] = useState('')
  const [filterAsrama, setFilterAsrama] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [modal, setModal] = useState(null)
  const [form, setForm] = useState({ nama: '', nis: '', kelas: '', asrama: '', status: 'aktif' })
  const [sortKey, setSortKey] = useState('nama')
  const [sortDir, setSortDir] = useState('asc')
  const [page, setPage] = useState(1)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  useEffect(() => {
    if (qError) setError(qError?.data?.message || 'Gagal memuat data')
    else setError(null)
  }, [qError])

  const kelasOptions = useMemo(() => [...new Set(items.map((s) => s.kelas).filter(Boolean))].sort(), [items])
  const asramaOptions = useMemo(() => [...new Set(items.map((s) => s.asrama).filter(Boolean))].sort(), [items])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return items.filter((s) => {
      const matchSearch = !q || s.nama.toLowerCase().includes(q) || s.nis.includes(q)
      const matchKelas = !filterKelas || s.kelas === filterKelas
      const matchAsrama = !filterAsrama || s.asrama === filterAsrama
      const matchStatus = !filterStatus || s.status === filterStatus
      return matchSearch && matchKelas && matchAsrama && matchStatus
    })
  }, [items, search, filterKelas, filterAsrama, filterStatus])

  const sorted = useMemo(() => {
    const arr = [...filtered]
    arr.sort((a, b) => {
      const va = (a[sortKey] || '').toString().toLowerCase()
      const vb = (b[sortKey] || '').toString().toLowerCase()
      if (va < vb) return sortDir === 'asc' ? -1 : 1
      if (va > vb) return sortDir === 'asc' ? 1 : -1
      return 0
    })
    return arr
  }, [filtered, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const paged = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  useEffect(() => { setPage(1) }, [search, filterKelas, filterAsrama, filterStatus])

  const stats = {
    total: items.length,
    aktif: items.filter((s) => s.status === 'aktif').length,
    nonaktif: items.filter((s) => s.status !== 'aktif').length,
  }

  const openAdd = () => { setForm({ nama: '', nis: '', kelas: '', asrama: '', status: 'aktif' }); setModal('add') }
  const openEdit = (it) => { setForm({ ...it }); setModal(it) }

  const save = async (e) => {
    e.preventDefault()
    try {
      if (modal === 'add') await createSantri(form).unwrap()
      else await updateSantri({ id: modal.id, ...form }).unwrap()
      generate12Bulanan().unwrap().catch(() => {})
      setModal(null)
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal menyimpan')
    }
  }

  const remove = async (id) => {
    if (!(await confirm('Hapus santri ini?'))) return
    try {
      await deleteSantri(id).unwrap()
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal menghapus')
    }
  }

  const resetFilters = () => { setSearch(''); setFilterKelas(''); setFilterAsrama(''); setFilterStatus('') }

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      { nama: 'Ahmad Fauzi', nis: '2024001', kelas: '7A', asrama: 'Asrama A', status: 'aktif' },
    ])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Santri')
    XLSX.writeFile(wb, 'template-santri.xlsx')
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const data = await file.arrayBuffer()
      const wb = XLSX.read(data)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws)
      for (const r of rows) {
        await createSantri({
          nama: r.nama || r.Nama || '',
          nis: String(r.nis || r.NIS || ''),
          kelas: r.kelas || r.Kelas || '',
          asrama: r.asrama || r.Asrama || '',
          status: r.status || r.Status || 'aktif',
        }).unwrap()
      }
      generate12Bulanan().unwrap().catch(() => {})
      alert('Upload selesai: ' + rows.length + ' data')
    } catch (err) {
      alert(err?.data?.message || err?.message || 'Gagal upload')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }
  const hasFilter = search || filterKelas || filterAsrama || filterStatus

  const toggleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  const SortIcon = ({ col }) => {
    if (sortKey !== col) return <ArrowUpDown size={12} className="opacity-40" />
    return sortDir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />
  }

  return (
    <div className="screen-page screen-santri space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Data Santri</h2>
          <p className="text-sm text-gray-500 mt-0.5">Kelola data santri pesantren</p>
        </div>
        <div className="page-actions flex gap-2">
          <button onClick={downloadTemplate} className="btn-ghost">
            <Download size={16} /> Unduh Template
          </button>
          <button onClick={() => fileRef.current?.click()} className="btn-ghost" disabled={uploading}>
            <Upload size={16} /> {uploading ? 'Mengupload...' : 'Upload Excel'}
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleUpload} />
          <button onClick={openAdd} className="btn-primary">
            <Plus size={16} /> Tambah Santri
          </button>
        </div>
      </div>

      {error && (
        <div className="card p-4 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">Gagal memuat data santri</p>
          <p className="text-xs text-red-600 mt-1">{error}</p>
          <p className="text-xs text-gray-500 mt-2">Pastikan tabel Supabase sudah dibuat (jalankan supabase/schema.sql) dan RLS mengizinkan akses.</p>
          <button onClick={() => refetch()} className="btn-primary mt-3 text-xs">Coba Lagi</button>
        </div>
      )}

      {isLoading && <div className="text-sm text-gray-400">Memuat...</div>}
      <div className="summary-grid grid grid-cols-3 gap-3">
        <StatCard icon={Users} label="Total Santri" value={stats.total} gradient="from-blue-500 to-indigo-600" />
        <StatCard icon={CheckCircle2} label="Aktif" value={stats.aktif} gradient="from-green-500 to-emerald-600" />
        <StatCard icon={XCircle} label="Nonaktif" value={stats.nonaktif} gradient="from-gray-500 to-slate-600" />
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-gray-700">
          <Filter size={16} className="text-green-600" /> Filter & Pencarian
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau NIS..." className="input pl-9" />
          </div>
          <select value={filterKelas} onChange={(e) => setFilterKelas(e.target.value)} className="input">
            <option value="">Semua Kelas</option>
            {kelasOptions.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <select value={filterAsrama} onChange={(e) => setFilterAsrama(e.target.value)} className="input">
            <option value="">Semua Asrama</option>
            {asramaOptions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input">
            <option value="">Semua Status</option>
            <option value="aktif">Aktif</option>
            <option value="nonaktif">Nonaktif</option>
          </select>
        </div>
        {hasFilter && (
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-gray-500">Menampilkan {filtered.length} dari {items.length} santri</span>
            <button onClick={resetFilters} className="text-xs text-green-600 hover:underline font-medium">Reset filter</button>
          </div>
        )}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-gray-100">
                {[
                  { key: 'nama', label: 'Santri' },
                  { key: 'nis', label: 'NIS' },
                  { key: 'kelas', label: 'Kelas' },
                  { key: 'asrama', label: 'Asrama' },
                  { key: 'status', label: 'Status' },
                ].map((col) => (
                  <th key={col.key} className="py-3.5 px-4 text-left">
                    <button onClick={() => toggleSort(col.key)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hover:text-green-600 transition-colors">
                      {col.label} <SortIcon col={col.key} />
                    </button>
                  </th>
                ))}
                <th className="py-3.5 px-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paged.map((s) => (
                <tr key={s.id} className="hover:bg-green-50/40 transition-colors group">
                  <td data-label="Santri" className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-green-400 to-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-sm shadow-green-500/20">
                        {s.nama?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                      <div>
                        <div className="font-semibold text-gray-900">{s.nama}</div>
                      </div>
                    </div>
                  </td>
                  <td data-label="NIS" className="py-3 px-4 text-gray-600 font-mono text-xs">{s.nis}</td>
                  <td data-label="Kelas" className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-medium">
                      <GraduationCap size={12} /> {s.kelas}
                    </span>
                  </td>
                  <td data-label="Asrama" className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-purple-50 text-purple-700 text-xs font-medium">
                      <Home size={12} /> {s.asrama}
                    </span>
                  </td>
                  <td data-label="Status" className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                      s.status === 'aktif' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {s.status === 'aktif' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {s.status}
                    </span>
                  </td>
                  <td data-label="Aksi" className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(s)} className="p-2 rounded-lg text-gray-500 hover:text-green-600 hover:bg-green-50 transition-colors" title="Edit">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => remove(s.id)} className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors" title="Hapus">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paged.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                      <Users size={32} className="opacity-30" />
                      <p className="text-sm">{hasFilter ? 'Tidak ada santri yang cocok dengan filter' : 'Belum ada data santri'}</p>
                      {hasFilter && <button onClick={resetFilters} className="text-xs text-green-600 hover:underline font-medium mt-1">Reset filter</button>}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {sorted.length > PAGE_SIZE && (
          <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Halaman {currentPage} dari {totalPages} • {sorted.length} data
            </span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronLeft size={16} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button key={n} onClick={() => setPage(n)} className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${n === currentPage ? 'bg-green-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}>
                  {n}
                </button>
              ))}
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {modal && createPortal(
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <form onSubmit={save} className="dialog-panel card p-6 w-full max-w-md space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-gray-900">{modal === 'add' ? 'Tambah Santri' : 'Edit Santri'}</h3>
              <button type="button" onClick={() => setModal(null)} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <XCircle size={18} />
              </button>
            </div>
            {[
              { key: 'nama', label: 'Nama Lengkap', placeholder: 'Ahmad Fauzi' },
              { key: 'nis', label: 'NIS', placeholder: '2024001' },
              { key: 'kelas', label: 'Kelas', placeholder: '7A' },
              { key: 'asrama', label: 'Asrama', placeholder: 'Asrama A' },
            ].map((f) => (
              <div key={f.key}>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{f.label}</label>
                <input value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} placeholder={f.placeholder} className="input" required />
              </div>
            ))}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input">
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Nonaktif</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModal(null)} className="btn-ghost">Batal</button>
              <button type="submit" disabled={creating || updating} className="btn-primary">{creating || updating ? 'Menyimpan...' : 'Simpan'}</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, gradient }) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center text-white shadow-md`}>
        <Icon size={18} />
      </div>
      <div>
        <div className="text-xs text-gray-500 font-medium">{label}</div>
        <div className="text-xl font-bold text-gray-900">{value}</div>
      </div>
    </div>
  )
}



