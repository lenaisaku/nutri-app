const pad = n => String(n).padStart(2, '0')

export const toISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const todayISO = () => toISO(new Date())

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(iso, n) {
  const d = parseISO(iso)
  d.setDate(d.getDate() + n)
  return toISO(d)
}


export function weekStartISO(iso) {
  const d = parseISO(iso)
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
  return toISO(d)
}

export const formatLong = iso =>
  parseISO(iso).toLocaleDateString('sr-Latn-RS', { weekday: 'long', day: 'numeric', month: 'long' })

export const formatShort = iso =>
  parseISO(iso).toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'numeric' })

export const weekdayShort = iso =>
  parseISO(iso).toLocaleDateString('sr-Latn-RS', { weekday: 'short' })
