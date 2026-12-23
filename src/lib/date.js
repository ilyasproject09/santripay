// Format tanggal lokal (bukan UTC) agar tidak bergeser satu hari
export const toLocalDate = (d = new Date()) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const toLocalMonth = (d = new Date()) => toLocalDate(d).slice(0, 7)