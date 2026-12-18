<script setup>
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useDesk, active } from '../services/desk'
import { normalize, iso, date, time } from '../format'
import Chip from '../components/Chip.vue'
const s = useDesk(),
  route = useRoute(),
  router = useRouter()
const search = ref(s.orderSearch),
  loading = ref(true),
  error = ref('')
watch(search, (v) => {
  s.orderSearch = v ?? ''
  change('page', undefined)
})
const passenger = computed(() =>
  s.people.find((p) => p.passenger_id === s.orderPassenger),
)
const flights = s.flights.map((f) => f.flight_number)
const dates = computed(() =>
  [...new Set(s.orders.map((o) => iso(o.booked_at)))]
    .sort()
    .reverse()
    .map((v) => ({ title: date(Date.parse(v)), value: v })),
)
const fields = computed(() => [
  ['flight', 'Рейс', 'Все рейсы', flights],
  ['office', 'Касса', 'Все кассы', s.offices.map((o) => o.office_number)],
  ['date', 'Дата создания', 'Все даты', dates.value],
  [
    'payment',
    'Оплата',
    'Все состояния',
    [
      { title: 'Ожидает оплаты', value: 'pending' },
      { title: 'Оплачен', value: 'paid' },
      { title: 'Возврат', value: 'refunded' },
    ],
  ],
])
const rows = computed(() =>
  s.orders
    .filter((o) => {
      const q = route.query
      const p = passenger.value
      const people = o.tickets.map((t) => t.person.full_name)
      return (
        (!search.value ||
          [
            String(o.order_id),
            ...o.tickets.map((t) => String(t.ticket_id)),
            ...people,
          ].some((x) => normalize(x).includes(normalize(search.value)))) &&
        (!q.flight ||
          o.tickets.some((t) => t.flight.flight_number === q.flight)) &&
        (!q.office || o.office.office_number === q.office) &&
        (!q.date || iso(o.booked_at) === q.date) &&
        (!q.payment || o.payment_status === q.payment) &&
        (!q.empty || !o.tickets.length) &&
        (!p ||
          o.tickets.some(
            (t) => t.passenger_passport.passenger === p.passenger_id,
          ))
      )
    })
    .sort((a, b) => {
      const key = route.query.sort === 'id' ? 'order_id' : 'booked_at'
      return (
        (route.query.asc ? 1 : -1) *
        (a[key] - b[key] || a.order_id - b.order_id)
      )
    }),
)
const page = computed(() =>
  Math.max(
    1,
    Math.min(Math.ceil(rows.value.length / 25), Number(route.query.page) || 1),
  ),
)
const visible = computed(() =>
  rows.value.slice((page.value - 1) * 25, page.value * 25),
)
function change(k, v) {
  router.replace({
    query: { ...route.query, page: undefined, [k]: v || undefined },
  })
}
function reset() {
  s.orderPassenger = null
  search.value = ''
  router.replace('/orders')
}
function sort(k) {
  router.replace({
    query: {
      ...route.query,
      sort: k,
      asc: route.query.sort === k && !route.query.asc ? '1' : undefined,
      page: undefined,
    },
  })
}
function open(o) {
  s.ordersReturn = {
    url: route.fullPath,
    id: o.order_id,
    scroll: window.scrollY,
  }
  router.push('/orders/' + o.order_id)
}
async function reload() {
  loading.value = true
  error.value = ''
  try {
    await s.readOrders()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
onBeforeRouteLeave((to) => {
  if (to.name === 'order' && !s.ordersReturn)
    s.ordersReturn = {
      url: route.fullPath,
      id: Number(to.params.id),
      scroll: window.scrollY,
    }
})
onMounted(async () => {
  await reload()
  const ctx = s.ordersReturn
  if (ctx?.url === route.fullPath) {
    await nextTick()
    setTimeout(() => {
      const el = [
        ...document.querySelectorAll('[data-order="' + ctx.id + '"]'),
      ].find((e) => e.getClientRects().length)
      window.scrollTo(0, ctx.scroll)
      el?.focus({ preventScroll: true })
    }, 50)
  }
})
</script>
<template>
  <div class="heading">
    <h1>Заказы</h1>
    <span class="count">{{ error || loading ? '—' : rows.length }}</span><v-spacer /><small
      >Дата создания · МСК</small
    >
  </div>
  <section class="panel">
    <div class="order-filters">
      <div>
        <label for="order-search">Поиск заказа</label
        ><v-text-field
          id="order-search"
          v-model="search"
          placeholder="№ заказа, билета или ФИО"
          prepend-inner-icon="mdi-magnify"
          clearable
        />
      </div>
      <div v-for="[key, title, placeholder, items] in fields" :key="key">
        <label :for="'order-' + key">{{ title }}</label><v-select
          :id="'order-' + key"
          :items="items"
          :placeholder="placeholder"
          :model-value="route.query[key]"
          clearable
          @update:model-value="change(key, $event)"
        />
      </div>
      <v-checkbox
        label="Без билетов"
        :model-value="route.query.empty === '1'"
        hide-details
        @update:model-value="change('empty', $event ? '1' : undefined)"
      />
      <v-btn variant="text" prepend-icon="mdi-restore" @click="reset"
        >Сбросить</v-btn
      >
      <div v-if="passenger" class="selected-condition">
        <v-chip closable color="primary" @click:close="s.orderPassenger = null"
          >Пассажир: {{ passenger.full_name }}</v-chip
        >
      </div>
    </div>
    <div v-if="loading" class="empty">
      <v-progress-circular
        indeterminate
        color="primary"
        aria-label="Загрузка заказов"
      />
    </div>
    <div v-else-if="error" class="empty">
      <v-alert type="error">{{error}}</v-alert
      ><v-btn :loading="loading" @click="reload">Повторить</v-btn>
    </div>
    <div v-else-if="!rows.length" class="empty">
      <v-icon size="36">mdi-ticket-outline</v-icon>
      <h3>Заказы не найдены</h3>
      <span>Измените условия поиска.</span
      ><v-btn variant="outlined" @click="reset">Сбросить фильтры</v-btn>
    </div>
    <template v-else>
      <table class="registry-table desktop">
        <thead>
          <tr>
            <th>
              <button @click="sort('id')">
                Заказ <v-icon size="16">mdi-swap-vertical</v-icon>
              </button>
            </th>
            <th>
              <button @click="sort('date')">
                Дата создания <v-icon size="16">mdi-swap-vertical</v-icon>
              </button>
            </th>
            <th>Касса</th>
            <th>Билеты</th>
            <th>Оплата</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in visible" :key="o.order_id">
            <td>
              <b>№ {{ o.order_id }}</b>
            </td>
            <td>
              <strong>{{ time(o.booked_at) }}</strong><small>{{
                date(o.booked_at)
              }}</small>
            </td>
            <td>№ {{ o.office.office_number }}</td>
            <td>
              {{ active(o).length
              }}<small v-if="!o.tickets.length">Без билетов</small
              ><small v-else-if="!active(o).length">Все отменены</small>
            </td>
            <td><Chip :value="o.payment_status" /></td>
            <td>
              <v-btn
                variant="text"
                :data-order="o.order_id"
                :aria-label="'Открыть заказ № ' + o.order_id"
                append-icon="mdi-chevron-right"
                @click="open(o)"
                >Открыть</v-btn
              >
            </td>
          </tr>
        </tbody>
      </table>
      <div class="mobile">
        <article v-for="o in visible" :key="o.order_id" class="record stack">
          <div class="line wrap">
            <b>Заказ № {{ o.order_id }}</b
            ><Chip :value="o.payment_status" />
          </div>
          <small
            >{{ date(o.booked_at) }} · {{ time(o.booked_at) }} · Касса №
            {{ o.office.office_number }}</small
          >
          <div class="line wrap">
            <span>{{
              !o.tickets.length
                ? 'Без билетов'
                : active(o).length
                  ? 'Действующих: ' + active(o).length
                  : 'Все билеты отменены'
            }}</span><v-btn
              variant="text"
              :data-order="o.order_id"
              :aria-label="'Открыть заказ № ' + o.order_id"
              @click="open(o)"
              >Открыть</v-btn
            >
          </div>
        </article>
      </div>
      <div class="pager line">
        <span>{{ rows.length }} записей</span
        ><v-pagination
          v-if="rows.length > 25"
          :model-value="page"
          :length="Math.ceil(rows.length / 25)"
          @update:model-value="change('page', $event)"
          density="compact"
        />
      </div>
    </template>
  </section>
</template>
