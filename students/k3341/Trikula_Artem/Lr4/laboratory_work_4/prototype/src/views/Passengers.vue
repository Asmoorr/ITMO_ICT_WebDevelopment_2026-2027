<script setup>
import { computed, ref, nextTick, onMounted, watch } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import { useDesk } from '../services/desk'
import { mask, normalize, date } from '../format'
import PersonForm from '../components/PersonForm.vue'
import PassengerSearch from '../components/PassengerSearch.vue'
import Modal from '../components/Modal.vue'
const s = useDesk(),
  router = useRouter()
const search = ref(s.passengerSearch),
  selected = ref(s.selectedPassenger),
  form = ref(''),
  doc = ref(null),
  detail = ref(null),
  list = ref(null),
  loading = ref(true),
  listError = ref(''),
  docsLoading = ref(false),
  docsError = ref('')
let docRevision = 0
const person = computed(() =>
  s.people.find((p) => p.passenger_id === selected.value),
)
const matches = computed(() =>
  s.people.filter((p) =>
    [
      p.full_name,
      ...p.docs.flatMap((d) => [d.number, d.series + d.number]),
    ].some((x) => normalize(x).includes(normalize(search.value))),
  ),
)
async function readPeople() {
  loading.value = true
  listError.value = ''
  try {
    await s.readPeople()
  } catch (e) {
    listError.value = e.message
  } finally {
    loading.value = false
  }
}
async function readDocuments() {
  const revision = ++docRevision
  docsError.value = ''
  docsLoading.value = !!person.value
  if (!person.value) return
  try {
    await s.readDocuments(person.value)
  } catch (e) {
    if (docRevision === revision) docsError.value = e.message
  } finally {
    if (docRevision === revision) docsLoading.value = false
  }
}
watch(person, readDocuments, { immediate: true })
async function choose(p) {
  selected.value = p.passenger_id
  await nextTick()
  if (innerWidth < 960) detail.value?.scrollIntoView({ block: 'start' })
}
async function saved(record) {
  const kind = form.value
  form.value = ''
  doc.value = null
  if (kind === 'new') {
    await choose(record)
    search.value = ''
    form.value = 'doc'
  }
}
function orders() {
  s.orderPassenger = person.value.passenger_id
  s.passengerOrdersReturn = true
  s.flightOrdersReturn = null
  s.orderSearch = ''
  router.push('/orders')
}
function showDoc(d) {
  doc.value = d
  form.value = 'view'
}
function closeForm() {
  form.value = ''
  doc.value = null
}
function edit(d) {
  doc.value = d
  form.value = 'editDoc'
}
function back() {
  const id = selected.value
  selected.value = null
  nextTick(() => document.getElementById('person-' + id)?.focus())
}
onBeforeRouteLeave(() => {
  s.passengerSearch = search.value
  s.selectedPassenger = selected.value
  s.passengerScroll = window.scrollY
  s.passengerListScroll = list.value?.scrollTop || 0
})
onMounted(async () => {
  await readPeople()
  setTimeout(() => {
    if (list.value) list.value.scrollTop = s.passengerListScroll || 0
    window.scrollTo(0, s.passengerScroll)
    if (s.passengerOrdersReturn && selected.value)
      document
        .getElementById('person-' + selected.value)
        ?.focus({ preventScroll: true })
  }, 50)
})
</script>
<template>
  <div class="heading">
    <h1>Пассажиры</h1>
    <span class="count">{{ loading || listError ? '—' : matches.length }}</span><v-spacer /><v-btn
      prepend-icon="mdi-plus"
      @click="form = 'new'"
      >Добавить пассажира</v-btn
    >
  </div>
  <div class="passenger-grid">
    <section class="panel passenger-list">
      <div class="pad stack">
        <PassengerSearch id="passenger-search" v-model="search" />
      </div>
      <div v-if="loading" class="empty">
        <v-progress-circular
          indeterminate
          color="primary"
          aria-label="Загрузка пассажиров"
        />
      </div>
      <div v-else-if="listError" class="empty">
        {{ listError
        }}<v-btn variant="outlined" @click="readPeople">Повторить</v-btn>
      </div>
      <div v-else-if="!matches.length" class="empty">Пассажиры не найдены</div>
      <div v-if="!loading && !listError" ref="list" class="passenger-rows">
        <button
          v-for="p in matches"
          :key="p.passenger_id"
          :id="'person-' + p.passenger_id"
          :aria-pressed="selected === p.passenger_id"
          @click="choose(p)"
        >
          <div>
            <b>{{ p.full_name }}</b><small
              >{{ p.age }} лет ·
              {{ p.docs.map(mask).join(', ') || 'Нет документов' }}</small
            >
          </div>
          <v-icon>mdi-chevron-right</v-icon>
        </button>
      </div>
    </section>
    <section ref="detail" class="panel pad stack passenger-detail">
      <div v-if="!person" class="empty">
        <v-icon size="40">mdi-account-outline</v-icon>
        <h2>Выберите пассажира</h2>
        <p>Откройте запись из списка слева.</p>
      </div>
      <template v-else>
        <v-btn
          class="mobile"
          variant="text"
          prepend-icon="mdi-arrow-left"
          @click="back"
          >К списку пассажиров</v-btn
        >
        <div class="line wrap">
          <div>
            <h2>{{ person.full_name }}</h2>
            <small>{{ person.age }} лет · № {{ person.passenger_id }}</small>
          </div>
          <v-btn
            variant="outlined"
            prepend-icon="mdi-pencil-outline"
            @click="form = 'editPerson'"
            >Редактировать</v-btn
          >
        </div>
        <v-btn
          variant="text"
          prepend-icon="mdi-ticket-outline"
          style="align-self: start"
          @click="orders"
          >Заказы пассажира</v-btn
        >
        <div class="line rule wrap">
          <h2>
            Паспорта
            <span class="count">{{
              docsLoading || docsError ? '—' : person.docs.length
            }}</span>
          </h2>
          <v-btn variant="text" prepend-icon="mdi-plus" @click="form = 'doc'"
            >Добавить паспорт</v-btn
          >
        </div>
        <div v-if="docsLoading" class="empty">
          <v-progress-circular
            indeterminate
            color="primary"
            aria-label="Загрузка документов"
          />
        </div>
        <div v-else-if="docsError" class="empty">
          {{ docsError
          }}<v-btn variant="outlined" @click="readDocuments">Повторить</v-btn>
        </div>
        <div v-else-if="!person.docs.length" class="empty">
          Документы отсутствуют
        </div>
        <article
          v-for="d in docsLoading || docsError ? [] : person.docs"
          :key="d.passport_id"
          class="document-card stack"
        >
          <div class="line wrap">
            <h3>
              <v-icon color="primary">mdi-passport</v-icon> Паспорт
              {{ mask(d) }}
            </h3>
            <div class="line">
              <v-btn
                icon
                variant="text"
                :aria-label="'Просмотреть паспорт ' + mask(d)"
                @click="showDoc(d)"
                ><v-icon>mdi-eye-outline</v-icon></v-btn
              ><v-btn
                icon
                variant="text"
                :aria-label="'Редактировать паспорт ' + mask(d)"
                @click="edit(d)"
                ><v-icon>mdi-pencil-outline</v-icon></v-btn
              >
            </div>
          </div>
          <div class="document-meta">
            <div>
              <small>Дата выдачи</small>{{ date(Date.parse(d.issued_on)) }}
            </div>
            <div><small>Кем выдан</small>{{ d.issued_by }}</div>
          </div>
        </article>
      </template>
    </section>
  </div>
  <PersonForm
    v-if="form && form !== 'view'"
    :key="form"
    :person="['doc', 'editDoc'].includes(form) ? person : null"
    :record="form === 'editPerson' ? person : form === 'editDoc' ? doc : null"
    @saved="saved"
    @close="closeForm()"
  />
  <Modal
    v-if="form === 'view'"
    title="Паспорт"
    icon="passport"
    @close="closeForm()"
    ><h3>{{ doc.series }} {{ doc.number }}</h3>
    <p>{{ date(Date.parse(doc.issued_on)) }} · {{ doc.issued_by }}</p>
    <template #actions
      ><v-btn @click="closeForm()">Закрыть</v-btn></template
    ></Modal
  >
</template>
