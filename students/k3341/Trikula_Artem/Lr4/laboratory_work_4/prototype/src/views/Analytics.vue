<script setup>
import { computed, ref, reactive, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDesk } from '../services/desk'
import {
  belowLoad,
  mostFlown,
  repairCount,
  companyFleet,
  employeeCount,
} from '../services/analytics'
const s = useDesk(),
  route = useRoute(),
  router = useRouter()
const tab = computed(() =>
  route.query.tab === 'companies' ? 'companies' : 'routes',
)
const applied = computed(() =>
  route.query.percent === undefined ? 50 : Number(route.query.percent),
)
const percent = ref(String(applied.value)),
  invalid = ref('')
const selected = computed(
  () =>
    s.routes.find((r) => String(r.route_id) === route.query.route) ||
    s.routes[0],
)
const company = computed(
  () =>
    s.companies.find((c) => String(c.id) === route.query.company) ||
    s.companies[0],
)
const title = (r) => r.origin.name + ' → ' + r.destination.name
function query(values) {
  return router.replace({ query: { ...route.query, ...values } })
}
function apply() {
  const v = String(percent.value ?? '')
    .trim()
    .replace(',', '.')
  if (!/^\d{1,3}(\.\d{1,4})?$/.test(v) || Number(v) > 100) {
    invalid.value = 'Введите число от 0 до 100 (до 4 знаков после запятой)'
    return
  }
  invalid.value = ''
  if (Number(v) === applied.value) loadRoutes()
  else query({ percent: String(Number(v)) })
}
function block() {
  return reactive({ data: null, error: '', loading: false, revision: 0 })
}
const routes = block(),
  models = block(),
  repair = block(),
  fleet = block(),
  employees = block()
async function load(target, operation) {
  const revision = ++target.revision
  target.loading = true
  target.error = ''
  target.data = null
  try {
    const result = await operation()
    if (revision === target.revision) target.data = result
  } catch (e) {
    if (revision === target.revision) target.error = e.message
  } finally {
    if (revision === target.revision) target.loading = false
  }
}
const loadRoutes = () => load(routes, () => belowLoad(s, applied.value))
const loadModels = () =>
  load(models, () => selected.value ? mostFlown(s, selected.value.route_id) : Promise.resolve({models: []}))
const loadRepair = () => load(repair, () => repairCount(s))
const loadFleet = () => load(fleet, () => company.value ? companyFleet(s, company.value.id) : Promise.resolve({total: 0, models: []}))
const loadEmployees = () =>
  load(employees, () => company.value ? employeeCount(s, company.value.id) : Promise.resolve({count: 0}))
watch(
  applied,
  (v) => {
    percent.value = String(v)
    loadRoutes()
  },
  { immediate: true },
)
watch(selected, loadModels, { immediate: true })
watch(
  company,
  () => {
    loadFleet()
    loadEmployees()
  },
  { immediate: true },
)
loadRepair()
watch(
  () =>
    s.orders
      .map((o) =>
        [o.paid_at, ...o.tickets.map((t) => t.cancelled_at)].join(':'),
      )
      .join('|'),
  loadRoutes,
)
function board(r) {
  s.analyticsReturn = {
    url: route.fullPath,
    scroll: window.scrollY,
    route: r.route_id,
  }
  router.push({
    name: 'board',
    query: {
      route: String(r.route_id),
      from: r.origin.name,
      to: r.destination.name,
    },
  })
}
watch(
  () => routes.loading,
  async (loading) => {
    const context = s.analyticsReturn
    if (loading || context?.url !== route.fullPath) return
    await nextTick()
    window.scrollTo(0, context.scroll)
    document
      .getElementById('analytics-route-' + context.route)
      ?.focus({ preventScroll: true })
    s.analyticsReturn = null
  },
)
async function showModels(r) {
  await query({ route: String(r.route_id) })
  if (innerWidth < 960) {
    await nextTick()
    document.getElementById('models-heading')?.focus()
  }
}
const matching = computed(() =>
  s.routes.filter((r) => routes.data?.route_ids.includes(r.route_id)),
)
</script>
<template>
  <div class="heading"><h1>Аналитика</h1></div>
  <v-tabs
    :model-value="tab"
    color="primary"
    @update:model-value="query({ tab: $event })"
    ><v-tab value="routes">Маршруты</v-tab
    ><v-tab value="companies">Компании</v-tab></v-tabs
  >
  <div v-if="tab === 'routes'" class="analytics-grid">
    <section class="panel stack">
      <div class="pad stack">
        <h2>Маршруты с низкой загрузкой</h2>
        <v-form class="threshold" novalidate @submit.prevent="apply"
          ><div>
            <label for="percent">Порог загрузки, %</label
            ><v-text-field
              id="percent"
              v-model="percent"
              inputmode="decimal"
              :error-messages="invalid ? [invalid] : []"
              :aria-invalid="invalid ? 'true' : undefined"
              :aria-describedby="invalid ? 'percent-messages' : undefined"
              @update:model-value="invalid = ''"
            />
          </div>
          <v-btn type="submit">Показать</v-btn></v-form
        >
      </div>
      <div v-if="routes.loading" class="empty">
        <v-progress-circular indeterminate color="primary" />
      </div>
      <div v-else-if="routes.error" class="empty">
        <p>{{ routes.error }}</p>
        <v-btn variant="outlined" @click="loadRoutes">Повторить</v-btn>
      </div>
      <template v-else
        ><div class="subheading">
          Найдено направлений <b>{{ matching.length }}</b>
        </div>
        <div v-if="!matching.length" class="empty">
          Нет маршрутов ниже {{ applied }} %. Измените порог.
        </div>
        <div v-for="r in matching" :key="r.route_id" class="analytics-route">
          <b>{{ title(r) }}</b>
          <div class="line wrap">
            <v-btn
              variant="text"
              @click="board(r)"
              :id="'analytics-route-' + r.route_id"
              :aria-label="'Все рейсы маршрута ' + title(r)"
              >Все рейсы маршрута</v-btn
            ><v-btn
              variant="text"
              @click="showModels(r)"
              :aria-label="'Частые модели ' + title(r)"
              >Частые модели</v-btn
            >
          </div>
        </div></template
      >
    </section>
    <section class="panel stack">
      <div class="pad stack">
        <h2 id="models-heading" tabindex="-1">Частые модели самолётов</h2>
        <div>
          <label for="model-route">Маршрут</label
          ><v-select
            id="model-route"
            :items="s.routes"
            :item-title="title"
            item-value="route_id"
            :model-value="selected.route_id"
            @update:model-value="query({ route: String($event) })"
          />
        </div>
      </div>
      <div v-if="models.loading" class="empty">
        <v-progress-circular indeterminate color="primary" />
      </div>
      <div v-else-if="models.error" class="empty">
        {{ models.error
        }}<v-btn variant="outlined" @click="loadModels">Повторить</v-btn>
      </div>
      <div v-else-if="!models.data?.models.length" class="empty">
        Нет фактических вылетов с известной моделью
      </div>
      <table v-else class="analysis-table">
        <thead>
          <tr>
            <th>Производитель</th>
            <th>Модель</th>
            <th>Вылетов</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in models.data.models" :key="m.model_id">
            <td>{{ m.manufacturer }}</td>
            <td>{{ m.model_name }}</td>
            <td>
              <b>{{ m.flight_count }}</b>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
  <template v-else>
    <section class="panel pad metric repair">
      <div>
        <small>В ремонте по всему аэропорту</small
        ><span v-if="repair.error"
          >{{ repair.error }}
          <v-btn variant="text" @click="loadRepair">Повторить</v-btn></span
        ><strong v-else>{{
          repair.loading ? '…' : (repair.data?.count ?? '—')
        }}</strong>
      </div>
      <v-icon size="28" color="primary">mdi-wrench-outline</v-icon>
    </section>
    <section class="panel stack">
      <div class="pad stack">
        <div class="formarea">
          <label for="company">Компания</label
          ><v-select
            id="company"
            :items="s.companies"
            item-title="name"
            item-value="id"
            :model-value="company.id"
            @update:model-value="query({ company: String($event) })"
          />
        </div>
        <div class="company-metrics">
          <div class="metric">
            <small>Действующие сотрудники</small
            ><span v-if="employees.error"
              >{{ employees.error }}
              <v-btn variant="text" @click="loadEmployees"
                >Повторить</v-btn
              ></span
            ><strong v-else>{{
              employees.loading ? '…' : (employees.data?.count ?? '—')
            }}</strong>
          </div>
          <div class="metric">
            <small>Всего бортов</small
            ><strong>{{
              fleet.loading ? '…' : (fleet.data?.total ?? '—')
            }}</strong>
          </div>
        </div>
        <h2>Модели воздушных судов</h2>
      </div>
      <div v-if="fleet.loading" class="empty">
        <v-progress-circular indeterminate color="primary" />
      </div>
      <div v-else-if="fleet.error" class="empty">
        {{ fleet.error
        }}<v-btn variant="outlined" @click="loadFleet">Повторить</v-btn>
      </div>
      <div v-else-if="!fleet.data?.models.length" class="empty">
        У компании нет бортов
      </div>
      <table v-else class="analysis-table fleet-table">
        <thead>
          <tr>
            <th>Модель</th>
            <th>Количество</th>
            <th>Вместимость, мест</th>
            <th>Скорость, км/ч</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in fleet.data.models" :key="m.model_id ?? 'none'">
            <td>
              <b>{{
                m.manufacturer
                  ? m.manufacturer + ' ' + m.model_name
                  : 'Модель не указана'
              }}</b>
            </td>
            <td>
              <b>{{ m.count }}</b><v-progress-linear
                :model-value="(m.count / fleet.data.total) * 100"
                color="primary"
                height="4"
                rounded
              />
            </td>
            <td>{{ m.nominal_capacity ?? '—' }}</td>
            <td>{{ m.cruise_speed ?? '—' }}</td>
          </tr>
        </tbody>
      </table>
    </section>
  </template>
</template>
