import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Board from './views/Board.vue'
import Flight from './views/Flight.vue'
import Booking from './views/Booking.vue'
import Order from './views/Order.vue'
import { useDesk } from './services/desk'
import { vuetify } from './theme'
import './style.css'
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', redirect: '/flights' },
    { path: '/flights', component: Board, name: 'board' },
    { path: '/flights/:number', component: Flight, name: 'flight' },
    { path: '/flights/:number/booking', component: Booking, name: 'booking' },
    { path: '/orders/:id', component: Order, name: 'order' },
    { path: '/:pathMatch(.*)*', redirect: '/flights' },
  ],
  scrollBehavior(to, from, saved) {
    if (to.path === from.path) return false
    return saved || { top: to.name === 'board' ? useDesk().scroll : 0 }
  },
})
router.beforeEach((to) => {
  const s = useDesk()
  if (s.busy) return false
  if (to.name === 'booking' && (!s.draft?.seat || s.draft.flight.flight_number !== to.params.number))
    return { name: 'flight', params: to.params }
})
createApp(App).use(createPinia()).use(router).use(vuetify).mount('#app')
