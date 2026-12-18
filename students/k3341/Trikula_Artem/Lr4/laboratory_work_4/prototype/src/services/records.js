import { get, resource } from './api'

const dateFields = ['planned_departure', 'planned_arrival', 'actual_departure', 'actual_arrival', 'arrived_at', 'departed_at', 'booked_at', 'paid_at', 'cancelled_at']
export const cents = (value) => {
  const [whole, fraction = ''] = String(value).split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}
export const decimal = (value) => (value / 100).toFixed(2)
const dates = (row) => Object.fromEntries(dateFields.filter(key => key in row).map(key => [key, row[key] == null ? null : Date.parse(row[key])]))
const seatRecord = row => ({ ...row, base_price: cents(row.base_price) })
// Keep entity identities stable for the draft, selection and shared card views.
export function reconcile(target, records, key, convert = row => row) {
  const existing = new Map(target.map(row => [row[key], row]))
  const next = records.map(raw => {
    const record = convert(raw)
    const current = existing.get(record[key])
    if (!current) return record
    Object.assign(current, record)
    return current
  })
  target.splice(0, target.length, ...next)
  return new Map(target.map(row => [row[key], row]))
}
const collection = path => get(path + '/')
export async function fetchDesk() {
  const names = ['airports', 'companies', 'routes', 'aircraft', 'aircraft-models', 'flights', 'flight-stops', 'flight-seats', 'passengers', 'passenger-passports', 'ticket-offices', 'booking-orders', 'tickets']
  const rows = await Promise.all(names.map(collection))
  return Object.fromEntries(names.map((name, i) => [name, rows[i]]))
}
export function applyDesk(s, data) {
  const airports = reconcile(s.airports, data.airports, 'airport_id', r => ({ ...r, id: r.airport_id }))
  const companies = reconcile(s.companies, data.companies, 'company_id', r => ({ ...r, id: r.company_id }))
  const models = new Map(data['aircraft-models'].map(m => [m.model_id, m]))
  const aircraft = new Map(data.aircraft.map(a => [a.tail_number, a]))
  const routes = reconcile(s.routes, data.routes, 'route_id', r => ({ ...r, origin: airports.get(r.origin), destination: airports.get(r.destination) }))
  const flights = reconcile(s.flights, data.flights, 'flight_number', r => {
    const a = aircraft.get(r.aircraft), m = models.get(a?.model)
    const previous = s.flights.find(f => f.flight_number === r.flight_number)
    return { ...r, ...dates(r), route: routes.get(r.route), company: companies.get(r.company)?.name || 'Неизвестная компания',
      aircraft: { number: a?.tail_number || '—', model: m ? `${m.manufacturer} ${m.model}` : '—' },
      stops: data['flight-stops'].filter(x => x.flight === r.flight_number).sort((a,b) => a.stop_number-b.stop_number).map(x => ({ ...x, ...dates(x), airport: airports.get(x.airport) })),
      seats: previous?.seats || [], freeIds: null }
  })
  const seatMap = new Map()
  for (const f of s.flights) {
    reconcile(f.seats, data['flight-seats'].filter(x => x.flight === f.flight_number), 'seat_id', seatRecord)
    for (const seat of f.seats) seatMap.set(seat.seat_id, seat)
  }
  const people = reconcile(s.people, data.passengers, 'passenger_id', r => ({ ...r, docs: s.people.find(p => p.passenger_id === r.passenger_id)?.docs || [] }))
  const docs = new Map()
  for (const person of s.people) {
    reconcile(person.docs, data['passenger-passports'].filter(x => x.passenger === person.passenger_id), 'passport_id')
    for (const doc of person.docs) docs.set(doc.passport_id, doc)
  }
  const offices = reconcile(s.offices, data['ticket-offices'], 'office_number')
  reconcile(s.orders, data['booking-orders'], 'order_id', r => ({ ...r, ...dates(r), services_cost: cents(r.services_cost), office: offices.get(r.office), tickets: s.orders.find(o=>o.order_id===r.order_id)?.tickets || [] }))
  for (const o of s.orders) {
    reconcile(o.tickets, data.tickets.filter(t => t.order === o.order_id), 'ticket_id', t => {
      const doc = docs.get(t.passenger_passport)
      return { ...t, ...dates(t), price: cents(t.price), discount: cents(t.discount), flight: flights.get(t.flight), seat: seatMap.get(t.seat) || null, passenger_passport: doc, person: people.get(doc?.passenger) }
    })
  }
}
export async function readFlight(f) {
  const id = f.flight_number
  const detail = await get(resource('flights', id))
  Object.assign(f, dates(detail), { status: detail.status, notes: detail.notes })
  reconcile(f.seats, detail.seats, 'seat_id', seatRecord)
  f.freeIds = []
  const available = await get(resource('analytics/flights', id) + 'free-seats/')
  f.freeIds = available.seats.map(s => s.seat_id)
  return f
}
