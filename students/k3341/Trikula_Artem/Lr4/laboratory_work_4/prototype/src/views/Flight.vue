<script setup>
import { useRoute, useRouter } from 'vue-router'
import { computed, ref } from 'vue'
import { useDesk, reason, freeSeats } from '../services/desk'
import { path } from '../format'

import Chip from '../components/Chip.vue'
import SeatMap from '../components/SeatMap.vue'
import Timeline from '../components/Timeline.vue'
import Summary from '../components/Summary.vue'
const route = useRoute(),
  router = useRouter(),
  s = useDesk()
const f = s.flights.find((x) => x.flight_number === route.params.number)
const draft = s.draft?.flight === f ? s.draft : null
const seat = ref(draft?.seat || null),
  error = ref('')
const unavailable = computed(() => f ? reason(f, s.now) : "")
const orders = computed(() => s.orders.filter((o) => o.tickets.some((t) => t.flight === f)))
async function book() {
  if (!seat.value || s.busy) return
  s.busy = "Проверяем место"
  try { await s.readFlight(f) } catch (e) { error.value = e.message; return } finally { s.busy = "" }
  if (s.take('select')) seat.value.status = 'occupied'
  if (reason(f) || !freeSeats(f).has(seat.value.seat_id)) {
    seat.value = null
    error.value = 'Место стало недоступно. Выберите другое.'
    return
  }
  s.start(f, seat.value)
  router.push(path(f) + '/booking')
}
</script>
<template>
  <h1 v-if="!f">Рейс не найден</h1>
  <template v-else>
    <div class="heading">
      <h1>Рейс {{ f.flight_number }}</h1>
      <Chip :value="f.status" />
      <v-spacer />
      <v-btn variant="text" append-icon="mdi-chevron-right" @click="s.flightOrdersReturn=route.fullPath; s.passengerOrdersReturn=false; s.orderPassenger=null; s.orderSearch=''; router.push({name:'orders',query:{flight:f.flight_number}})">Заказы рейса</v-btn>
    </div>
    <v-alert v-if="draft?.order" type="info">Оформление к заказу № {{ draft.order.order_id }}</v-alert>

    <Timeline :flight="f" />
    <div class="split">
      <section class="panel">
        <div class="pad line wrap">
          <h2>Места в салоне</h2>
          <span class="muted">Свободно {{ freeSeats(f).size }} из {{ f.seats.length }}</span>
        </div>
        <v-alert v-if="error" type="warning">{{ error }}</v-alert>
        <SeatMap v-if="f.seats.length" v-model="seat" :flight="f" :locked="!!unavailable" />
        <div v-else class="empty">Схема мест отсутствует</div>
      </section>
      <Summary :seat="seat" :flight="f" :reason="unavailable"
        ><v-btn block :disabled="!seat || !!unavailable" @click="book">{{
          draft?.person ? 'Продолжить оформление' : 'Оформить билет'
        }}</v-btn></Summary
      >
    </div></template
  >
</template>
