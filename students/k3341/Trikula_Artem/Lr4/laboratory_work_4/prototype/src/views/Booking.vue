<script setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDesk } from '../services/desk'
import { path, date, money } from '../format'
import Summary from '../components/Summary.vue'
import Modal from '../components/Modal.vue'
import Passenger from '../components/Passenger.vue'
import SeatMap from '../components/SeatMap.vue'
import RoutePair from '../components/RoutePair.vue'
import Times from '../components/Times.vue'
const s = useDesk(),
  d = s.draft,
  f = d.flight,
  router = useRouter()
const steps = ['Пассажир', 'Касса', 'Проверка'],
  closed = computed(() => s.scenario === 'closed'),
  editing = ref(false),
  nextSeat = ref(null),
  stepContent = ref(null)
const nextLabel = computed(() =>
  d.order ? 'Создать билет к заказу № ' + d.order.order_id : 'Создать заказ и билет',
)
const offices = computed(() => (closed.value ? [] : s.offices.filter((o) => o.status === 'open')))
const disabled = computed(
  () => !!s.busy || d.verify || !d.seat || !d.doc || (d.step > 1 && (!d.office || closed.value)),
)
function jump(n) {
  if (!s.busy && !d.verify) {
    d.step = n
    window.scrollTo(0, 0)
  }
}
async function focusStep() {
  await nextTick()
  const heading = stepContent.value?.querySelector('h2')
  if (heading) {
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }
}
watch(() => d.step, focusStep)
onMounted(focusStep)
// A repeated activation key must never trigger the next step or the final action.
function preventRepeatedActivation(event) {
  if (event.repeat && (event.key === 'Enter' || event.key === ' ') && !event.target.matches('input, textarea, [contenteditable]'))
    event.preventDefault()
}
function change() {
  nextSeat.value = d.seat
  editing.value = true
}
async function verifyOrder() { finish(await s.verify()) }
async function confirm() {
  const lostSeat = !d.seat
  d.seat = nextSeat.value
  editing.value = false
  d.error = ''
  if (lostSeat) await focusStep()
}
function proceed() {
  if (!disabled.value && d.step < 3) jump(d.step + 1)
}
async function submit(event) {
  if (disabled.value || d.step !== 3 || event.detail > 1) return
  finish(await s.issue())
}
function finish(order) {
  if (!order) return
  s.recent = d.ticketId || order.tickets[0].ticket_id
  s.toast = 'Билет оформлен · Заказ № ' + order.order_id
  s.draft = null
  router.replace('/orders/' + order.order_id)
}
</script>
<template>
  <h1>Оформление билета</h1>
  <div class="split" @keydown.capture="preventRepeatedActivation">
    <section class="panel pad stack">
      <div class="steps">
        <button
          v-for="(step, i) in steps"
          :key="step"
          :class="{ now: d.step === i + 1, done: d.step > i + 1 }"
          :disabled="d.step <= i + 1 || s.busy !== '' || d.verify"
          @click="jump(i + 1)"
        >
          <span
            ><v-icon v-if="d.step > i + 1" size="16">mdi-check</v-icon
            ><template v-else>{{ i + 1 }}</template></span
          >{{ step }}
        </button>
      </div>
      <v-alert v-if="d.error || d.order" :type="d.error ? 'error' : 'info'"
        ><b v-if="d.order">Заказ № {{ d.order.order_id }}. </b
        >{{ d.error || 'Продолжайте оформление в этом заказе.' }}
        <v-btn v-if="d.verify && !d.order" variant="text" to="/orders">Открыть реестр заказов</v-btn><v-btn v-else-if="d.verify" variant="text" @click="verifyOrder">Сверить заказ</v-btn
        ><v-btn v-else-if="!d.seat && d.step !== 3" variant="text" @click="change">Выбрать место</v-btn></v-alert
      >
      <div ref="stepContent" class="stack formarea" :inert="!!s.busy || d.verify">
        <Passenger v-if="d.step === 1" />
        <template v-else-if="d.step === 2"
          ><h2>Касса оформления</h2>
          <p v-if="d.order">Касса № {{ d.office.office_number }} · {{ d.office.address }}</p>
          <div v-else-if="offices.length" class="choices">
            <button
              v-for="o in offices"
              :key="o.office_number"
              :aria-pressed="d.office === o"
              @click="d.office = o"
            >
              <span
                ><b>Касса № {{ o.office_number }}</b
                ><small>{{ o.address }}</small></span
              ><span
                >Открыта
                <v-icon>{{
                  d.office === o ? 'mdi-radiobox-marked' : 'mdi-radiobox-blank'
                }}</v-icon></span
              >
            </button>
          </div>
          <template v-else
            ><v-alert type="warning">Открытых касс нет. Черновик сохранён.</v-alert
            ><v-btn variant="outlined" @click="s.refresh()">Обновить список</v-btn></template
          ></template
        >
        <template v-else>
          <div class="line">
            <h2>Рейс и место</h2>
            <v-btn v-if="d.seat" variant="text" @click="change">Изменить</v-btn>
          </div>
          <div>
            <b>{{ f.flight_number }} · <RoutePair :flight="f" /></b><Times :flight="f" />
            <small v-if="d.seat">{{ ['МСК', d.seat.label, d.seat.seat_class, d.seat.base_price != null ? money(d.seat.base_price) : null].filter(Boolean).join(' · ') }}</small>
            <template v-else>
              <small>МСК</small>
              <div class="line wrap mt-2">
                <p>Место больше недоступно</p>
                <v-btn variant="outlined" @click="change">Выбрать другое место</v-btn>
              </div>
            </template>
          </div>
          <div class="line rule">
            <h2>Пассажир и паспорт</h2>
            <v-btn variant="text" @click="jump(1)">Изменить</v-btn>
          </div>
          <div>
            <h3>{{ d.person.full_name }}</h3>
            Паспорт {{ d.doc.series }} {{ d.doc.number
            }}<small>Выдан {{ date(Date.parse(d.doc.issued_on)) }} · {{ d.doc.issued_by }}</small>
          </div>
          <div class="line rule">
            <h2>Касса</h2>
            <v-btn v-if="!d.order" variant="text" @click="jump(2)">Изменить</v-btn>
          </div>
          <p>№ {{ d.office.office_number }} · {{ d.office.address }}</p>
        </template>
      </div>
      <div class="line rule wrap">
        <v-btn
          variant="outlined"
          :disabled="!!s.busy || d.verify"
          @click="d.step === 1 ? router.push(path(f)) : jump(d.step - 1)"
          >Назад</v-btn
        >
        <div class="desktop">
          <v-btn v-if="d.step < 3" key="next" type="button" :disabled="disabled" @click="proceed">Далее</v-btn>
          <v-btn v-else key="submit" type="button" class="submit" :loading="!!s.busy" :disabled="disabled" @click="submit">{{ nextLabel }}</v-btn>
        </div>
      </div>
      <small role="status" v-if="s.busy">{{ s.busy }}</small>
    </section>
    <Summary :flight="f" :draft="d" :seat="d.seat"
      ><v-btn v-if="d.step < 3" key="mobile-next" type="button" class="mobile" block :disabled="disabled" @click="proceed">Далее</v-btn>
      <v-btn v-else key="mobile-submit" type="button" class="mobile" block :loading="!!s.busy" :disabled="disabled" @click="submit">{{ nextLabel }}</v-btn></Summary
    >
  </div>
  <Modal
    v-if="editing"
    title="Выберите место"
    icon="seat-passenger"
    :width="920"
    @close="editing = false"
    ><SeatMap v-model="nextSeat" :flight="f" /><template #actions
      ><v-btn variant="outlined" @click="editing = false">Назад</v-btn
      ><v-btn :disabled="!nextSeat" @click="confirm">Выбрать {{ nextSeat?.label }}</v-btn></template
    ></Modal
  >
</template>
