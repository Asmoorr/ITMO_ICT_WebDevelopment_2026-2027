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
const unavailable = computed(() => reason(f, s.now))
const orders = computed(() => s.orders.filter((o) => o.tickets.some((t) => t.flight === f)))
function book() {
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
      <v-menu v-if="orders.length"
        ><template #activator="{ props }"
          ><v-btn variant="text" v-bind="props" append-icon="mdi-chevron-down"
            >Заказы рейса</v-btn
          ></template
        >
        <v-list
          ><v-list-item
            v-for="o in orders"
            :key="o.order_id"
            :to="'/orders/' + o.order_id"
            :title="'Заказ № ' + o.order_id" /></v-list
      ></v-menu>
    </div>
    <v-alert v-if="draft?.order" type="info">Оформление к заказу № {{ draft.order.order_id }}</v-alert>

    <Timeline :flight="f" />
    <div class="split">
      <section class="panel">
        <div class="pad line wrap">
          <h2>Места в салоне</h2>
          <span class="muted">Свободно {{ freeSeats(f).size }} из {{ f.seats.length }}</span>
        </div>
        <v-alert v-if="error && !seat" type="warning">{{ error }}</v-alert>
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
