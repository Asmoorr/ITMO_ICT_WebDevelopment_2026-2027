<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDesk, active, total, reason } from '../services/desk'
import { money, stamp, path, mask } from '../format'
import Chip from '../components/Chip.vue'
import RoutePair from '../components/RoutePair.vue'
import Times from '../components/Times.vue'
import Operation from '../components/Operation.vue'
const s = useDesk(),
  route = useRoute(),
  router = useRouter()
const o = s.orders.find((x) => String(x.order_id) === route.params.id)
const action = ref(''),
  ticket = ref(null),
  resume = ref(null)
function operate(name, t) {
  ticket.value = t
  action.value = name
}
function continueSale() {
  s.draft = null
  s.start(resume.value, null)
  Object.assign(s.draft, { order: o, office: o.office })
  router.push(path(resume.value))
}
onMounted(() => document.querySelector('.recent h3')?.focus({ preventScroll: true }))
</script>
<template>
  <h1 v-if="!o">Заказ не найден</h1>
  <template v-else>
    <section class="panel pad line wrap">
      <div class="stack">
        <div class="line wrap">
          <h1>Заказ № {{ o.order_id }}</h1>
          <Chip :value="o.payment_status" />
        </div>
        <span class="muted"
          >Создан {{ stamp(o.booked_at) }} МСК · Касса № {{ o.office.office_number }}</span
        >
      </div>
      <div class="stack">
        <div class="line">
          Итого <strong class="amount">{{ money(total(o)) }}</strong>
        </div>
        <v-btn
          v-if="o.payment_status === 'pending' && active(o).length"
          prepend-icon="mdi-credit-card-outline"
          @click="operate('pay', null)"
          >Отметить оплату</v-btn
        >
        <span v-if="o.paid_at">{{ o.payment_method }} · {{ stamp(o.paid_at) }} МСК</span>
      </div>
    </section>
    <div class="heading">
      <h2>Билеты</h2>
      <span class="count">{{ o.tickets.length }}</span
      ><small v-if="o.tickets.length && !active(o).length">Все билеты отменены</small>
    </div>
    <section v-if="!o.tickets.length && o.payment_status === 'pending' && o.office?.status === 'open'" class="panel pad stack">
      <h2>Без билетов</h2>
      <div class="formarea">
        <label for="resume">Выберите рейс</label
        ><v-select
          id="resume"
          v-model="resume"
          :items="s.flights.filter((f) => !reason(f, s.now))"
          :item-title="
            (f) => f.flight_number + ' · ' + f.route.origin.name + ' → ' + f.route.destination.name
          "
          item-value="flight_number"
          return-object
        />
      </div>
      <v-btn style="align-self: start" :disabled="!resume" @click="continueSale"
        >Продолжить оформление</v-btn
      >
    </section>
    <article
      v-for="t in o.tickets"
      :key="t.ticket_id"
      class="panel pad stack"
      :class="{ recent: s.recent === t.ticket_id }"
    >
      <div class="line">
        <h3 tabindex="-1">
          <v-icon color="primary">mdi-ticket-outline</v-icon> Билет № {{ t.ticket_id }}
        </h3>
        <Chip :value="t.cancelled_at ? 'cancelled' : 'active'" />
      </div>
      <div class="ticket rule">
        <div>
          <small>Пассажир</small>
          <h3>{{ t.person.full_name }}</h3>
          <p>Паспорт {{ mask(t.passenger_passport) }}</p>
        </div>
        <div>
          <small>Рейс · МСК</small
          ><router-link :to="path(t.flight) + '?order=' + o.order_id"
            >{{ t.flight.flight_number }} <v-icon size="16">mdi-chevron-right</v-icon></router-link
          >
          <div><RoutePair :flight="t.flight" /></div>
          <Times :flight="t.flight" />
        </div>
        <div>
          <small>Стоимость</small>
          <h2>{{ money(t.price) }}</h2>
          <p>Место {{ t.cancelled_at ? 'освобождено' : t.seat?.label || '—' }} {{ t.seat?.seat_class }}</p>
        </div>
      </div>
      <small class="rule" v-if="t.cancelled_at">Отменён {{ stamp(t.cancelled_at) }} МСК</small>
      <div v-else class="line rule wrap">
        <small v-if="reason(t.flight, s.now)"
          >{{ reason(t.flight, s.now) }}. Смена места недоступна.</small
        ><v-btn
          v-else
          variant="outlined"
          prepend-icon="mdi-seat-passenger"
          :aria-label="(t.seat ? 'Сменить место' : 'Назначить место') + ' · Билет № ' + t.ticket_id + ', ' + t.person.full_name"
          @click="operate('seat', t)"
          >{{ t.seat ? 'Сменить место' : 'Назначить место' }}</v-btn
        ><v-btn color="error" variant="text" :aria-label="'Отменить билет № ' + t.ticket_id + ', ' + t.person.full_name" @click="operate('cancel', t)">Отменить билет</v-btn>
      </div>
    </article>
    <Operation v-if="action" :action="action" :order="o" :ticket="ticket" @close="action = ''" />
  </template>
</template>
