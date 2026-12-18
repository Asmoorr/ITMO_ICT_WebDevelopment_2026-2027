import { defineStore } from 'pinia'
import { seed } from './data'
export const pause = () => new Promise((resolve) => setTimeout(resolve, 180))
export const freeSeats = (f) =>
  new Set(f.seats.filter((s) => s.status === 'available').map((s) => s.seat_id))
export const reason = (f, now = Date.now()) =>
  ({ cancelled: 'Рейс отменён', arrived: 'Рейс завершён', departed: 'Самолёт уже вылетел' })[
    f.status
  ] ||
  (f.planned_departure <= now
    ? 'Время вылета прошло'
    : !f.seats.length
      ? 'Схема мест отсутствует'
      : !freeSeats(f).size
        ? 'Свободных мест нет'
        : '')
export const active = (o) => o.tickets.filter((t) => !t.cancelled_at)
export const total = (o) =>
  (o.payment_status === 'paid' ? o.tickets : active(o)).reduce(
    (a, t) => a + t.price - t.discount,
    o.services_cost,
  )
export const useDesk = defineStore('desk', {
  state: () => ({
    ...seed(),
    now: Date.now(),
    draft: null,
    board: '/flights',
    scroll: 0,
    toast: '',
    busy: '',
    recent: null,
    scenario: new URLSearchParams(location.search).get('case'),
  }),
  actions: {
    take(name) {
      if (this.scenario !== name) return false
      this.scenario = null
      return true
    },
    start(f, seat) {
      if (this.draft?.flight === f) {
        this.draft.seat = seat
        return
      }
      this.draft = {
        flight: f,
        seat,
        person: null,
        doc: null,
        office: null,
        order: null,
        step: 1,
        search: '',
        error: '',
        verify: false,
      }
    },
    addPerson(values) {
      this.people.unshift({ ...values, passenger_id: this.people.length + 1, docs: [] })
      return this.people[0]
    },
    addDoc(person, values) {
      person.docs.unshift({
        ...values,
        passenger: person.passenger_id,
        passport_id: 100 + this.people.flatMap((p) => p.docs).length,
      })
      return person.docs[0]
    },
    async issue() {
      const d = this.draft
      if (this.busy || !d || d.verify || !d.person || !d.doc || !d.office || !d.seat) return
      try {
        d.error = ''
        this.busy = 'Проверяем место'
        await pause()
        if (this.take('conflict')) d.seat.status = 'occupied'
        const valid = () => !reason(d.flight) && freeSeats(d.flight).has(d.seat.seat_id)
        if (!valid()) {
          d.seat = null
          d.error = 'Место недоступно. Выберите другое место.'
          return
        }
        if (!d.order) {
          this.busy = 'Создаём заказ'
          await pause()
          this.orders.push({
            order_id: this.orders.at(-1).order_id + 1,
            office: d.office,
            booked_at: Date.now(),
            payment_status: 'pending',
            paid_at: null,
            payment_method: '',
            services_cost: 0,
            tickets: [],
          })
          const order = this.orders.at(-1)
          if (this.take('order')) {
            d.verify = true
            d.lookup = order.order_id
            d.error = 'Ответ о создании заказа не получен. Сверьте запись перед продолжением.'
            return
          }
          d.order = order
        }
        this.busy = 'Создаём билет'
        await pause()
        if (this.take('ticket')) d.seat.status = 'occupied'
        if (!valid()) {
          d.seat = null
          d.error = 'Билет не создан. Выберите другое место для этого заказа.'
          return
        }
        if (!d.order.tickets.length) {
          d.seat.status = 'occupied'
          d.order.tickets.push({
            ticket_id: 1 + Math.max(...this.orders.flatMap((o) => o.tickets.map((t) => t.ticket_id))),
            order: d.order.order_id,
            flight: d.flight,
            seat: d.seat,
            person: d.person,
            passenger_passport: d.doc,
            price: d.seat.base_price,
            discount: 0,
            cancelled_at: null,
          })
        }
        if (this.take('lost')) {
          d.verify = true
          d.error = 'Ответ о создании билета не получен. Сверьте билеты заказа.'
          return
        }
        return d.order
      } finally {
        this.busy = ''
      }
    },
    verify() {
      const d = this.draft
      d.order ??= this.orders.find((o) => o.order_id === d.lookup)
      if (!d.order) return
      d.verify = false
      d.error = ''
      if (d.order.tickets.length) return d.order
      d.error = 'Заказ найден без билетов. Продолжите оформление.'
    },
    async update(o, action, t, seat, method) {
      if (this.busy) return
      this.busy = 'Сохраняем'
      try {
        await pause()
        if (this.take('error')) throw Error('Не удалось сохранить изменения. Повторите попытку.')
        if (action === 'pay') {
          if (
            o.payment_status !== 'pending' ||
            !active(o).length ||
            !method?.trim() ||
            method.trim().length > 40
          )
            throw Error('Проверьте способ и статус оплаты')
          Object.assign(o, {
            payment_method: method.trim(),
            payment_status: 'paid',
            paid_at: Date.now(),
          })
          this.toast = 'Оплата зарегистрирована'
        } else {
          if (t.cancelled_at) throw Error('Билет уже отменён')
          if (action === 'seat') {
            if (
              reason(t.flight) ||
              !seat ||
              !freeSeats(t.flight).has(seat.seat_id) ||
              seat.base_price !== t.price
            )
              throw Error('Место недоступно. Выберите другое.')
            seat.status = 'occupied'
            this.toast = 'Место назначено'
          } else {
            t.cancelled_at = Date.now()
            this.toast = 'Билет отменён'
          }
          if (t.seat) t.seat.status = 'available'
          t.seat = action === 'seat' ? seat : null
        }
      } finally {
        this.busy = ''
      }
    },
  },
})
