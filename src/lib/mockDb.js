const KEY = 'santripay_db'

const seed = () => ({
  santri: [],
  tagihan: [],
  pembayaran: [],
  settings: { nominal_default: 500000 },
  users: [{ id: 'u1', email: 'admin@santripay.id', password: 'admin123', nama: 'Administrator', role: 'admin' }],
})

export const loadDb = () => {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      const s = seed()
      localStorage.setItem(KEY, JSON.stringify(s))
      return s
    }
    return JSON.parse(raw)
  } catch {
    const s = seed()
    localStorage.setItem(KEY, JSON.stringify(s))
    return s
  }
}

export const saveDb = (db) => localStorage.setItem(KEY, JSON.stringify(db))

export const uid = () => crypto.randomUUID()