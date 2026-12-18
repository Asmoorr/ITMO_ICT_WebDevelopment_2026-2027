const fmt = (options) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow', ...options })
const clock = fmt({ hour: '2-digit', minute: '2-digit' })
const day = fmt({ day: 'numeric', month: 'short', year: 'numeric' })
export const time = (t) => clock.format(t)
export const date = (t) => day.format(t).replace(/\./g, '').replace(/\sг$/, '')
export const stamp = (t) => (t ? date(t) + ' · ' + time(t) : '—')
export const iso = (t) => new Date(+t + 10800000).toISOString().slice(0, 10)
const rub = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  useGrouping: 'always',
})
export const money = (n) => (n == null ? '—' : rub.format(n / 100))
export const mask = (d) => '•••• ' + d.number.slice(Math.max(1, d.number.length - 4))
export const normalize = (s) => (s || '').toLowerCase().replace(/\s/g, '')
// A query may contain only a short designator or a prefix of a real flight number.
export function safeFlightSearch(value, flights = []) {
  if (typeof value !== 'string') return undefined
  const text = normalize(value.trim())
  if (!text || text.length > 24) return undefined
  if (/^\d{1,5}$/.test(text)) return text
  if (!/^[a-zа-яё]{1,6}(?:-?\d{0,6})(?:-\d{0,6})?$/i.test(text)) return undefined
  return flights.some(f => normalize(f.flight_number).startsWith(text)) ? text : undefined
}
export const path = (f) => '/flights/' + encodeURIComponent(f.flight_number)
export const status = {
  planned: ['Запланирован', 'clock-outline', 'info'],
  departed: ['Вылетел', 'airplane-takeoff', 'info'],
  arrived: ['Прибыл', 'airplane-landing', 'neutral'],
  cancelled: ['Отменён', 'cancel', 'error'],
  pending: ['Ожидает оплаты', 'clock-outline', 'warning'],
  paid: ['Оплачен', 'check-circle-outline', 'success'],
  refunded: ['Возврат', 'undo', 'neutral'],
  active: ['Действует', 'ticket-outline', 'success'],
}
