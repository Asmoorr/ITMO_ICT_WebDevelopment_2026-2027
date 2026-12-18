import { defineStore } from 'pinia'
import { assertValidRecord, personFields, passportFields } from '../validation'
import { get, post, patch, resource, sessionRevision } from './api'
import { fetchDesk, applyDesk, readFlight, decimal } from './records'
export { pause } from './delay'
export const freeSeats = (f) => new Set(f.seats.filter(s => s.status === 'available' && (f.freeIds == null || f.freeIds.includes(s.seat_id))).map(s => s.seat_id))
export const reason = (f, now = Date.now()) =>
  ({
    cancelled: 'Рейс отменён',
    arrived: 'Рейс завершён',
    departed: 'Самолёт уже вылетел',
  })[f.status] ||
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
    airports: [], companies: [], routes: [], flights: [], offices: [], people: [], orders: [],
    loaded: false, loadError: '', loading: false,
    now: Date.now(),
    draft: null,
    formDirty: false,
    board: '/flights',
    scroll: 0,
    boardReturn: null,
    toast: '',
    busy: '',
    recent: null,
    orderSearch: '',
    orderPassenger: null,
    ordersReturn: null,
    passengerSearch: '',
    selectedPassenger: null,
    passengerScroll: 0,
    passengerListScroll: 0,
    flightOrdersReturn: null,
    passengerOrdersReturn: false,
    analyticsReturn: null,
    scenario: null,
  }),
  actions: {
    clearContext() {
      Object.assign(this, {
        draft: null,
        formDirty: false,
        board: '/flights',
        boardReturn: null,
        recent: null,
        toast: '',
        orderSearch: '',
        orderPassenger: null,
        ordersReturn: null,
        passengerSearch: '',
        selectedPassenger: null,
        passengerScroll: 0,
        passengerListScroll: 0,
        flightOrdersReturn: null,
        passengerOrdersReturn: false,
        analyticsReturn: null,
      })
    },
    resetSession() {
      this.$reset()
    },
    take() { return false },
    async refresh() {
      const session = sessionRevision()
      this.loading = true
      try {
        const data = await fetchDesk()
        if (session !== sessionRevision()) return
        applyDesk(this, data)
        this.loaded = true
        this.loadError = ''
      } catch (error) {
        if (session === sessionRevision()) this.loadError = error.message
        throw error
      } finally {
        if (session === sessionRevision()) this.loading = false
      }
    },
    async readOrders() { await this.refresh(); return this.orders },
    async readPeople() { await this.refresh(); return this.people },
    async readDocuments(person) {
      const docs = await get('passenger-passports/')
      const current = new Map(person.docs.map(d => [d.passport_id, d]))
      person.docs = docs.filter(d => d.passenger === person.passenger_id).map(d => current.has(d.passport_id) ? Object.assign(current.get(d.passport_id), d) : d)
      return person.docs
    },
    async readFlight(f) { return readFlight(f) },
    async savePerson(person, record, values) {
      if (this.busy) return
      this.busy = 'Сохраняем'
      try {
        assertValidRecord(person ? passportFields : personFields, values)
        const name = person ? 'passenger-passports' : 'passengers'
        const key = person ? 'passport_id' : 'passenger_id'
        const payload = person ? { ...values, passenger: person.passenger_id } : values
        const saved = record ? await patch(resource(name, record[key]), payload) : await post(name + '/', payload)
        try { await this.refresh() } catch { this.toast = 'Запись сохранена. Обновите список.' }
        const list = person ? person.docs : this.people
        let result = list.find(r => r[key] === saved[key])
        if (!result) { list.unshift(person ? saved : { ...saved, docs: [] }); result = list[0] }
        return result
      } catch (error) {
        if (error.uncertain) error.message += ' Результат записи неизвестен. Сверьте реестр перед повтором.'
        throw error
      } finally { this.busy = '' }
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
    async issue() {
      const d = this.draft
      if (this.busy || !d || d.verify || !d.person || !d.doc || !d.office || !d.seat) return
      let writing = false
      try {
        d.error = ''
        this.busy = 'Проверяем место'
        const chosen = d.seat.seat_id, price = d.seat.base_price
        await this.readFlight(d.flight)
        const seat = d.flight.seats.find(s => s.seat_id === chosen)
        if (reason(d.flight) || !freeSeats(d.flight).has(chosen)) {
          d.seat = null; d.error = 'Место недоступно. Выберите другое место.'; return
        }
        d.seat = seat
        if (price !== seat.base_price) { d.error = 'Цена изменилась. Проверьте сумму и подтвердите ещё раз.'; return }
        const [office, doc] = await Promise.all([get(resource('ticket-offices', d.office.office_number)), get(resource('passenger-passports', d.doc.passport_id))])
        if (office.status !== 'open' || doc.passenger !== d.person.passenger_id) throw new Error('Проверьте кассу и документ пассажира.')
        if (!d.order) {
          this.busy = 'Создаём заказ'; writing = true
          const raw = await post('booking-orders/', { office: office.office_number, booked_at: new Date().toISOString(), payment_status: 'pending', services_cost: '0.00' })
          writing = false
          d.order = { ...raw, office: d.office, booked_at: Date.parse(raw.booked_at), tickets: [], services_cost: 0 }
          this.orders.push(d.order)
        } else {
          const [current, tickets] = await Promise.all([get(resource('booking-orders', d.order.order_id)), get('tickets/')])
          if (current.payment_status !== 'pending' || current.office !== office.office_number || tickets.some(t => t.order === current.order_id)) throw new Error('Заказ уже изменён. Проверьте его в реестре.')
        }
        this.busy = 'Создаём билет'; writing = true
        d.expected = { order: d.order.order_id, passenger_passport: d.doc.passport_id, flight: d.flight.flight_number, seat: chosen, price: decimal(price), discount: '0.00' }
        const ticket = await post('tickets/', d.expected)
        writing = false
        d.ticketId = ticket.ticket_id
        try { await this.refresh() } catch { d.verify = true; d.error = 'Билет сохранён. Обновите заказ перед продолжением.'; return }
        return this.orders.find(o => o.order_id === d.order.order_id)
      } catch (error) {
        d.error = error.message
        if (writing && error.uncertain) { d.verify = true; d.error += ' Результат неизвестен. Сверьте заказ перед продолжением.' }
        if (writing && !error.uncertain && d.order) {
          try { await this.readFlight(d.flight); if (!freeSeats(d.flight).has(d.seat?.seat_id)) d.seat = null } catch { /* Retry reading from the screen. */ }
        }
      } finally { this.busy = '' }
    },
    async verify() {
      const d = this.draft
      if (!d?.order) { d.error = 'Номер заказа неизвестен. Найдите возможную запись в реестре и продолжите оформлением к ней.'; return }
      try {
        await this.refresh()
        const order = this.orders.find(o=>o.order_id===d.order.order_id)
        if (!order) throw Error('Заказ не найден.')
        d.order = order
        const matching = order.tickets.filter(t => t.ticket_id === d.ticketId || (t.flight.flight_number === d.expected?.flight && t.passenger_passport.passport_id === d.expected?.passenger_passport && t.seat?.seat_id === d.expected?.seat && decimal(t.price) === d.expected?.price))
        if (matching.length === 1) return order
        if (order.tickets.length) { d.error = 'В заказе есть другие билеты. Требуется ручная сверка.'; return }
        d.verify = false; d.error = 'Заказ найден без билетов. Подтвердите повторное создание билета.'
      } catch (error) { d.error = error.message }
    },
    async update(o, action, t, seat, method) {
      if (this.busy) return
      this.busy = 'Сохраняем'
      try {
        const current = await get(resource('booking-orders', o.order_id))
        if (action === 'pay') {
          if (current.payment_status !== 'pending' || !active(o).length || !method?.trim() || method.trim().length > 40) throw Error('Проверьте статус и способ оплаты.')
          await patch(resource('booking-orders', o.order_id), { payment_status: 'paid', paid_at: new Date().toISOString(), payment_method: method.trim() })
          this.toast = 'Оплата зарегистрирована'
        } else {
          const ticket = await get(resource('tickets', t.ticket_id))
          if (ticket.cancelled_at) throw Error('Билет уже отменён.')
          if (action === 'seat') {
            await this.readFlight(t.flight)
            if (reason(t.flight) || !seat || !freeSeats(t.flight).has(seat.seat_id) || seat.base_price !== t.price) throw Error('Место недоступно. Выберите другое.')
            await post(resource('tickets', t.ticket_id) + 'assign-seat/', { seat: seat.seat_id })
            this.toast = 'Место назначено'
          } else {
            await post(resource('tickets', t.ticket_id) + 'cancel/')
            this.toast = 'Билет отменён'
          }
        }
        await this.refresh()
        if (t) await this.readFlight(t.flight)
      } catch (error) {
        if (error.uncertain) {
          try { await this.refresh() } catch { /* Keep the uncertain result visible. */ }
          error.message += ' Проверьте состояние заказа перед повтором.'
        }
        throw error
      } finally { this.busy = '' }
    },
  },
})
