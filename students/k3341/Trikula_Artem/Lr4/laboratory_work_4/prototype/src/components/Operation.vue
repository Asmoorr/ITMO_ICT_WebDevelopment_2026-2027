<script setup>
import { computed, ref, onMounted } from 'vue'
import { useDesk, active, total, freeSeats } from '../services/desk'
import { money } from '../format'
import SeatMap from './SeatMap.vue'
import Modal from './Modal.vue'
import RoutePair from './RoutePair.vue'
const { order: o, action, ticket: t } = defineProps({ order: Object, action: String, ticket: Object })
const emit = defineEmits(['close'])
const s = useDesk(),
  seat = ref(null),
  method = ref(''),
  error = ref('')
const pay = action === 'pay',
  cancel = action === 'cancel'
const title = pay
  ? 'Отметить оплату'
  : cancel
    ? 'Отменить билет'
    : t.seat
      ? 'Сменить место'
      : 'Назначить место'
const available = computed(() =>
  t.flight.seats.some((x) => x.base_price === t.price && freeSeats(t.flight).has(x.seat_id)),
)
onMounted(async () => {
  if (!pay && !cancel) {
    try { await s.readFlight(t.flight) } catch(e) { error.value = e.message }
  }
})
async function save() {
  if (s.busy) return
  try {
    await s.update(o, action, t, seat.value, method.value)
    emit('close')
  } catch (e) {
    error.value = e.message
  }
}
</script>
<template>
  <Modal
    :title="title"
    :icon="pay ? 'credit-card-outline' : cancel ? 'alert-outline' : 'seat-passenger'"
    :width="pay || cancel ? 480 : 920"
    @close="emit('close')"
  >
    <template v-if="pay">
      <div class="line">
        <b>Заказ № {{ o.order_id }}</b
        ><strong class="amount">{{ money(total(o)) }}</strong>
      </div>
      <small>Действующих билетов — {{ active(o).length }}</small>
      <div>
        <label for="method">Способ оплаты</label
        ><v-combobox
          id="method"
          v-model="method"
          :items="['Карта', 'Наличные']"
          maxlength="40"
          placeholder="Выберите или введите способ"
        />
      </div>
      <p>Подтвердите, что оплата получена.</p>
    </template>
    <template v-else>
      <div>
        <small>Билет № {{ t.ticket_id }} · {{ t.flight.flight_number }}</small>
        <h3>{{ t.person.full_name }}</h3>
        <RoutePair :flight="t.flight" />
      </div>
      <template v-if="cancel"
        ><p>
          {{ t.seat ? 'Место ' + t.seat.label + ' освободится.' : 'Место не назначено.' }} Восстановить
          билет после отмены нельзя.
        </p>
        <v-alert v-if="o.payment_status === 'paid'" type="warning"
          >Деньги автоматически не вернутся.</v-alert
        ></template
      >
      <div v-else class="split change">
        <SeatMap v-model="seat" :flight="t.flight" :current="t.seat" :price="t.price" />
        <div class="stack">
          <h2>{{ t.seat?.label || '—' }} → {{ seat?.label || '—' }}</h2>
          <strong class="amount">{{ money(t.price) }}</strong>
          <p>
            {{ available ? 'Доступны места по цене билета.' : 'Свободных мест по цене билета нет.' }}
          </p>
        </div>
      </div>
    </template>
    <v-alert v-if="error" type="error">{{ error }}</v-alert>
    <template #actions
      ><v-btn variant="outlined" :disabled="!!s.busy" @click="emit('close')">{{
        cancel ? 'Оставить билет' : 'Назад'
      }}</v-btn
      ><v-btn
        :color="cancel ? 'error' : 'primary'"
        :loading="!!s.busy"
        :disabled="pay ? !method?.trim() || method.length > 40 : !cancel && !seat"
        @click="save"
        >{{ pay || cancel ? title : 'Сохранить место' }}</v-btn
      ></template
    >
  </Modal>
</template>
