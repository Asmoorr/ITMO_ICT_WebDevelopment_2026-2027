import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Board from './views/Board.vue'
import Flight from './views/Flight.vue'
import Booking from './views/Booking.vue'
import Order from './views/Order.vue'
import Orders from './views/Orders.vue'
import Passengers from './views/Passengers.vue'
import Analytics from './views/Analytics.vue'
import Auth from './views/Auth.vue'
import Profile from './views/Profile.vue'
import { useAuth } from './services/auth'
import { useDesk } from './services/desk'
import { onExpired, get, resource } from './services/api'
import { vuetify } from './theme'
import { safeFlightSearch, iso } from './format'
import './style.css'
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/flights' },
    { path: '/flights', component: Board, name: 'board' },
    { path: '/flights/:number', component: Flight, name: 'flight' },
    { path: '/flights/:number/booking', component: Booking, name: 'booking' },
    { path: '/orders/:id', component: Order, name: 'order' },
    { path: '/orders', component: Orders, name: 'orders' },
    { path: '/passengers', component: Passengers, name: 'passengers' },
    { path: '/analytics', component: Analytics, name: 'analytics' },
    { path: '/profile', component: Profile, name: 'profile' },
    { path: '/login', component: Auth, name: 'login', meta: { public: true } },
    {
      path: '/register',
      component: Auth,
      name: 'register',
      meta: { public: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/flights' },
  ],
  scrollBehavior(to, from, saved) {
    if (to.path === from.path) return false
    const desk = useDesk()
    if (to.name === 'board' && desk.boardReturn) {
      const context = desk.boardReturn
      desk.boardReturn = null
      const link = [...document.querySelectorAll('.board [data-flight]')].find(
        (el) =>
          el.dataset.flight === context.number && el.getClientRects().length,
      )
      if (link) {
        window.scrollTo(0, context.scroll)
        link.focus({ preventScroll: true })
        const bounds = link.getBoundingClientRect()
        if (bounds.top < 96 || bounds.bottom > window.innerHeight)
          link.scrollIntoView({ block: 'center' })
      } else {
        window.scrollTo(0, 0)
        document.getElementById('board-heading')?.focus({ preventScroll: true })
      }
      return false
    }
    return saved || { top: 0 }
  },
})
router.beforeEach(async (to, from) => {
  const s = useDesk()
  if (s.busy) return false
  const auth = useAuth()
  if (!to.meta.public && !auth.user) {
    auth.target = to.fullPath
    return { name: 'login', replace: true }
  }
  if (to.meta.public && auth.user && !auth.leaving) return { name: 'board' }
  if (
    to.name === 'profile' &&
    !['login', 'register', 'profile'].includes(router.currentRoute.value.name)
  )
    auth.previous = router.currentRoute.value.fullPath
  if (!to.meta.public && auth.user && (!s.loaded || to.path !== from.path)) {
    try {
      await s.refresh()
      if (to.name === 'profile') await auth.refresh()
      if (to.name === 'flight' || to.name === 'booking') {
        const f = s.flights.find(f => f.flight_number === to.params.number)
        if (f) await s.readFlight(f)
      }
      if (to.name === 'order') {
        const order = s.orders.find(o => String(o.order_id) === to.params.id)
        if (order) await get(resource('booking-orders', order.order_id))
      }
    } catch (error) {
      if (!auth.user) return { name: 'login' }
      s.loadError = error.message
      return
    }
  }
  const q = to.query
  const clean = {}
  const allow = (key, valid) => {
    if (typeof q[key] === 'string' && valid(q[key])) clean[key] = q[key]
  }
  const inList = (values) => (value) => values.includes(value)
  const page = (value) => /^[1-9]\d{0,3}$/.test(value)
  if (to.name === 'board') {
    const search = safeFlightSearch(q.search, s.flights)
    if (search) clean.search = search
    allow('from', inList(s.airports.map((a) => a.name)))
    allow('to', inList(s.airports.map((a) => a.name)))
    allow('date', inList(s.flights.map((f) => iso(f.planned_departure))))
    allow('status', inList(['planned', 'departed', 'arrived', 'cancelled']))
    allow('route', (v) => s.routes.some((r) => String(r.route_id) === v))
    allow(
      'sort',
      inList(['flight_number', 'planned_departure', 'planned_arrival']),
    )
    allow('desc', (v) => v === '1')
    allow('page', page)
  } else if (to.name === 'orders') {
    allow('flight', inList(s.flights.map((f) => f.flight_number)))
    allow('office', inList(s.offices.map((o) => o.office_number)))
    allow('date', inList(s.orders.map((o) => iso(o.booked_at))))
    allow('payment', inList(['pending', 'paid', 'refunded']))
    allow('sort', inList(['id', 'date']))
    allow('asc', (v) => v === '1')
    allow('empty', (v) => v === '1')
    allow('page', page)
  } else if (to.name === 'analytics') {
    allow('tab', inList(['routes', 'companies']))
    allow('percent', (v) => /^\d{1,3}(\.\d{1,4})?$/.test(v) && Number(v) <= 100)
    allow('route', (v) => s.routes.some((r) => String(r.route_id) === v))
    allow('company', (v) => s.companies.some((c) => String(c.id) === v))
  } else if (to.name === 'flight') {
    allow('order', (v) => s.orders.some((o) => String(o.order_id) === v))
  }
  if (s.scenario) allow(
    'case',
    inList([
      'read',
      'select',
      'closed',
      'conflict',
      'ticket',
      'order',
      'lost',
      'error',
      'analytics-read',
      'models-read',
      'fleet-read',
      'repair-read',
      'employees-read',
      'orders-read',
      'passengers-read',
      'documents-read',
      'person-error',
    ]),
  )
  if (!to.meta.public && JSON.stringify(q) !== JSON.stringify(clean)) {
    if (
      Object.keys(q).some((k) => q[k] !== clean[k]) ||
      Object.keys(q).length !== Object.keys(clean).length
    )
      return { path: to.path, query: clean, replace: true }
  }
  if (
    to.name === 'booking' &&
    (!s.draft?.seat || s.draft.flight.flight_number !== to.params.number)
  )
    return { name: 'flight', params: to.params }
})
const pinia = createPinia()
const app = createApp(App).use(pinia)
onExpired(() => {
  const auth = useAuth(pinia)
  auth.clear()
  useDesk(pinia).resetSession()
  auth.notice = 'Сеанс завершён. Войдите заново.'
  router.replace('/login')
})
app.use(router).use(vuetify).mount('#app')
