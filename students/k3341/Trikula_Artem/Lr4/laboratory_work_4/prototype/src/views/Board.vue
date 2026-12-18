<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import { useDesk } from '../services/desk'
import { status, path, iso, normalize, date, time, safeFlightSearch } from '../format'
import Chip from '../components/Chip.vue'
import RoutePair from '../components/RoutePair.vue'
import Times from '../components/Times.vue'
const route = useRoute(),
  router = useRouter(),
  s = useDesk()
const q = computed(() =>
    Object.fromEntries(Object.entries(route.query).filter(([, v]) => typeof v === 'string')),
  ),
  expand = ref(false),
  loading = ref(false),
  error = ref(s.take('read')),
  search = ref(q.value.search || '')
const searchHint = computed(() => search.value.trim() && !safeFlightSearch(search.value, s.flights) ? 'Ищите по номеру рейса, например СВ 214.' : '')
async function reload() {
  loading.value = true
  try { await s.refresh(); error.value = false } catch { error.value = true }
  loading.value = false
}
watch(q, () => (s.board = route.fullPath), { immediate: true })
onBeforeRouteLeave((to) => {
  s.scroll = window.scrollY
  s.boardReturn = to.name === 'flight' ? { number: to.params.number, scroll: s.scroll } : null
})
watch(() => q.value.search, (value) => {
  if (value !== safeFlightSearch(search.value, s.flights)) search.value = value || ''
})
function searchFor(value) {
  search.value = value ?? ''
  change('search', safeFlightSearch(search.value, s.flights))
}
function reset() {
  search.value = ''
  router.replace('/flights')
}
const airports = s.airports.map((a) => a.name)
const states = Object.keys(status)
  .slice(0, 4)
  .map((value) => ({ value, title: status[value][0] }))
const dates = [...new Set(s.flights.map((f) => iso(f.planned_departure)))]
  .sort()
  .map((value) => ({ title: date(Date.parse(value)), value }))
const headers = [
  ['Рейс', 'flight_number'],
  ['Направление'],
  ['Вылет', 'planned_departure'],
  ['Прилёт', 'planned_arrival'],
  ['Компания'],
  ['Статус'],
  [''],
]
const count = computed(() => ['from', 'to', 'date', 'status'].filter((k) => q.value[k]).length)
const rows = computed(() => {
  const { from, to, date, status, sort, desc, route: exact } = q.value
  return s.flights
    .filter(
      (f) =>
        normalize(f.flight_number).includes(normalize(search.value)) &&
        (!exact || String(f.route.route_id) === exact) &&
        (!from || from === f.route.origin.name) &&
        (!to || to === f.route.destination.name) &&
        (!date || date === iso(f.planned_departure)) &&
        (!status || status === f.status),
    )
    .sort((a, b) => {
      if (headers.some((h) => h[1] && h[1] === sort))
        return (
          (desc ? -1 : 1) *
          (sort === 'flight_number'
            ? a[sort].localeCompare(b[sort], 'ru', { numeric: true })
            : a[sort] - b[sort])
        )
      const key = (f) =>
        f.status === 'planned' && f.planned_departure > s.now
          ? f.planned_departure
          : 1e13 - f.planned_departure
      return key(a) - key(b)
    })
})
const pages = computed(() => Math.ceil(rows.value.length / 25))
const page = computed(() => Math.max(1, Math.min(pages.value, Math.max(1, parseInt(q.value.page) || 1))))
const visible = computed(() => rows.value.slice((page.value - 1) * 25, page.value * 25))
function change(k, v) {
  router.replace({ query: { ...q.value, ...(k === "from" || k === "to" ? {route:undefined} : {}), search: safeFlightSearch(search.value, s.flights), page: undefined, [k]: v ? String(v) : undefined } })
  if (k === 'page') window.scrollTo(0, 0)
}
function sortBy(k) {
  router.replace({
    query: {
      ...q.value,
      search: safeFlightSearch(search.value, s.flights),
      page: undefined,
      sort: k,
      desc: q.value.sort === k && !q.value.desc ? '1' : undefined,
    },
  })
}
function go(f) {
  if (!window.getSelection().toString()) router.push(path(f))
}
</script>
<template>
  <div class="heading">
    <h1 tabindex="-1" id="board-heading">Табло рейсов</h1>
    <span class="count" aria-live="polite">{{ rows.length }}</span
    ><v-spacer /><small>Время вылета и прилёта · МСК</small>
  </div>
  <section class="panel board">
    <div class="filters" :class="{ expand }">
      <div>
        <label for="number">Номер рейса</label
        ><v-text-field
          id="number"
          placeholder="Поиск"
          prepend-inner-icon="mdi-magnify"
          :model-value="search"
          :aria-describedby="searchHint ? 'search-hint' : undefined"
          @update:model-value="searchFor"
          clearable
        />
      </div>
      <v-btn class="mobile" variant="outlined" @click="expand = !expand" :aria-expanded="expand"
        >Фильтры ({{ count }})<v-icon :icon="expand ? 'mdi-chevron-up' : 'mdi-chevron-down'"
      /></v-btn>
      <div
        v-for="[key, title, placeholder, items] in [
          ['from', 'Откуда', 'Все аэропорты', airports],
          ['to', 'Куда', 'Все аэропорты', airports],
          ['date', 'Дата вылета', 'Все даты', dates],
          ['status', 'Статус', 'Все статусы', states],
        ]"
        :key="key"
      >
        <label :for="key">{{ title }}</label
        ><v-select
          :id="key"
          :items="items"
          :placeholder="placeholder"
          :model-value="q[key]"
          :clearable="!!q[key]"
          menu-icon="mdi-chevron-down"
          @update:model-value="change(key, $event)"
        />
      </div>
      <v-btn variant="text" prepend-icon="mdi-restore" @click="reset"
        >Сбросить</v-btn
      >
      <small v-if="searchHint" id="search-hint" class="search-hint" role="status">{{ searchHint }}</small>
    </div>
    <div class="mobile sorts">
      <v-btn
        v-for="[name, key] in headers.filter((h) => h[1])"
        :key="key"
        variant="text"
        @click="sortBy(key)"
        >{{ name }} {{ q.sort === key ? (q.desc ? '↓' : '↑') : '' }}</v-btn
      >
    </div>
    <v-progress-linear v-if="loading" indeterminate />
    <div v-else-if="error || !rows.length" class="empty">
      <v-icon size="36">{{ error ? 'mdi-alert-circle-outline' : 'mdi-magnify' }}</v-icon>
      <h2>
        {{
          error
            ? 'Не удалось загрузить расписание'
            : s.flights.length
              ? 'Рейсы не найдены'
              : 'Расписание пока пусто'
        }}
      </h2>
      <v-btn
        variant="outlined"
        @click="error || !s.flights.length ? reload() : reset()"
        >{{ error || !s.flights.length ? 'Повторить' : 'Сбросить фильтры' }}</v-btn
      >
    </div>
    <template v-else>
      <table class="desktop">
        <thead>
          <tr>
            <th
              v-for="([name, key], i) in headers"
              :key="i"
              :aria-sort="key && q.sort === key ? (q.desc ? 'descending' : 'ascending') : undefined"
            >
              <button v-if="key" @click="sortBy(key)">
                {{ name }}
                <v-icon size="16" :style="{ opacity: q.sort === key ? 1 : 0 }">{{
                  q.desc ? 'mdi-arrow-down' : 'mdi-arrow-up'
                }}</v-icon></button
              ><template v-else>{{ name }}</template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in visible" :key="f.flight_number" @click="go(f)">
            <td>
              <router-link :to="path(f)" :data-flight="f.flight_number" @click.stop :aria-label="'Открыть рейс ' + f.flight_number">{{
                f.flight_number
              }}</router-link>
            </td>
            <td><RoutePair :flight="f" /></td>
            <td v-for="t in [f.planned_departure, f.planned_arrival]" :key="t">
              <strong>{{ time(t) }}</strong
              ><small>{{ date(t) }}</small>
            </td>
            <td class="muted">{{ f.company }}</td>
            <td><Chip :value="f.status" /></td>
            <td aria-hidden="true">Открыть <v-icon size="16">mdi-chevron-right</v-icon></td>
          </tr>
        </tbody>
      </table>
      <router-link class="mobile record" v-for="f in visible" :key="f.flight_number" :to="path(f)" :data-flight="f.flight_number"
        ><div class="line">{{ f.flight_number }}<Chip :value="f.status" /></div>
        <RoutePair :flight="f" /><Times :flight="f" />
        <div class="line">{{ f.company }} <span>Открыть ›</span></div></router-link
      >
      <div class="line pager">
        {{ (page - 1) * 25 + 1 }}–{{ Math.min(page * 25, rows.length) }} из {{ rows.length
        }}<v-pagination
          v-if="pages > 1"
          :length="pages"
          :model-value="page"
          density="compact"
          @update:model-value="change('page', $event)"
        />
      </div>
    </template>
  </section>
</template>
