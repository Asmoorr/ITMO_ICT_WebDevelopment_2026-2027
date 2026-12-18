import { analyticsSeed } from "./analytics"

const airports = [
  'Пулково|Санкт-Петербург',
  'Шереметьево|Москва',
  'Казань|Казань',
  'Сочи|Сочи',
  'Внуково|Москва',
  'Кольцово|Екатеринбург',
  'Толмачёво|Новосибирск',
  'Домодедово|Москва',
  'Стригино|Нижний Новгород',
  'Курумоч|Самара',
  'Международный аэропорт Красноярск|Красноярск',
].map((s, id) => {
  const [name, city] = s.split('|')
  return { id, name, city }
})
const companies = ['Север', 'Волга', 'Горизонт', 'Альтаир', 'Восточные авиалинии']
const routes = [
  [0, 1, 95],
  [2, 3, 200],
  [4, 5, 145],
  [0, 6, 355],
  [0, 2, 130],
  [7, 0, 95],
  [3, 1, 215],
  [5, 0, 180],
  [8, 3, 205],
  [6, 4, 255],
  [0, 10, 310],
  [9, 0, 160],
].map(([a, b, minutes], route_id) => ({
  route_id,
  origin: airports[a],
  destination: airports[b],
  minutes,
}))
const minute = 60000
function flight(i, now) {
  const route = routes[i % routes.length],
    c = i % 5
  const flight_number =
    ['СВ', 'ВЛ', 'ГР', 'АТ', 'ВС'][c] + ' ' + ([214, 832, 426, 718, 105, 312, 406][i] || 500 + i)
  const status = i < 28 ? 'planned' : i < 32 ? 'cancelled' : i < 35 ? 'departed' : 'arrived'
  const planned_departure =
    Math.ceil(now / (15 * minute)) * 15 * minute +
    minute * (i < 32 ? 90 + i * 105 : i < 35 ? -45 - (i - 32) * 15 : -480 - (i - 35) * 85)
  const planned_arrival = planned_departure + route.minutes * minute
  const stops =
    i % 12 === 3
      ? [
          {
            stop_number: 1,
            airport: airports[5],
            arrived_at: planned_departure + 160 * minute,
            departed_at: planned_departure + 205 * minute,
          },
        ]
      : []
  const seats = []
  for (let row = 1; row <= 16 && i !== 5; row++) {
    const business = row <= 2
    for (const [k, l] of [...(business ? 'ACDF' : 'ABCDEF')].entries()) {
      const index = seats.length,
        seed = (index * 17 + row * 7 + i) % 31
      seats.push({
        seat_id: i * 100 + index + 1,
        flight: flight_number,
        row,
        label: row + l,
        seat_class: business ? 'Бизнес' : 'Эконом',
        base_price: (business ? 14500 : 3200) * 100 + i * 15000,
        status:
          i === 4
            ? 'occupied'
            : seed === 3 || (row === 2 && k === 1)
              ? 'blocked'
              : seed < (i === 6 ? 1 : 12)
                ? 'occupied'
                : 'available',
      })
    }
  }
  return {
    flight_number,
    route,
    company: companies[c],
    aircraft: { number: 'RA-' + (73010 + i), model: 'Embraer 190' },
    status,
    planned_departure,
    planned_arrival,
    actual_departure: ['departed', 'arrived'].includes(status) ? planned_departure + 5 * minute : null,
    actual_arrival: status === 'arrived' ? planned_arrival + 3 * minute : null,
    notes: stops.length ? 'Промежуточная посадка в Екатеринбурге.' : '',
    stops,
    seats,
  }
}
export function seed() {
  const now = Date.now(),
    flights = Array.from({ length: 42 }, (_, i) => flight(i, now))
  const people = [
    'Соколова Анна Игоревна',
    'Соколова Анна Ильинична',
    'Мельников Кирилл Павлович',
    'Орлова Дарья Андреевна',
    'Белов Матвей Сергеевич',
    'Ёлкина-Рождественская Алёна Александровна',
    'Котов Артём Олегович',
    'Смирнова Алиса Львовна',
    'Морозов Егор Борисович',
    'Захарова Мария Максимовна',
    'Климов Иван Романович',
    'Павлова Елена Игоревна',
  ].map((full_name, i) => ({
    passenger_id: i + 1,
    full_name,
    age: 26 + i * 3,
    docs: Array.from({ length: i % 4 ? 1 : 2 }, (_, j) => ({
      passport_id: i * 2 + j + 1,
      passenger: i + 1,
      series: '00' + (11 + i),
      number: String(100234 + i * 100 + j * 215),
      issued_on: 2018 + j * 6 + '-04-15',
      issued_by: 'Отдел выдачи № ' + (12 + i),
    })),
  }))
  const offices = [
    'Пулково, терминал 1, зал вылета',
    'Пулково, терминал 1, центральный вход',
    'Пулково, терминал 1, стойка 24',
    'Пулково, зал прилёта',
  ].map((address, i) => ({
    office_number: '0' + (i + 1),
    address,
    status: i === 3 ? 'closed' : 'open',
  }))
  let id = 7500
  const orders = [1, 2, 0, 1, 1, 1].map((count, i) => {
    const order_id = 318 + i,
      paid = i === 1 || i === 3,
      booked_at = now - (i + 1) * 86400000
    const tickets = Array.from({ length: count }, (_, j) => {
      const f = flights[i === 5 ? 36 : i === 4 ? 6 : i],
        person = people[i * 2 + j],
        seat = [3, 4].includes(i) ? null : f.seats.find((s) => s.row >= 3 && s.status === 'available')
      if (seat) seat.status = 'occupied'
      return {
        ticket_id: ++id,
        order: order_id,
        flight: f,
        person,
        passenger_passport: person.docs[0],
        seat,
        price: f.seats[8].base_price,
        discount: 0,
        cancelled_at: i === 3 ? booked_at + 60 * minute : null,
      }
    })
    return {
      order_id,
      office: offices[i % 3],
      booked_at,
      payment_status: paid ? 'paid' : 'pending',
      paid_at: paid ? booked_at + minute : null,
      payment_method: paid ? 'Карта' : '',
      services_cost: 0,
      tickets,
    }
  })
  return { airports, flights, people, offices, orders, ...analyticsSeed(flights, companies, routes, now) }
}
