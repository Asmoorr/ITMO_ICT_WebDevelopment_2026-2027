<script setup>
import { money } from '../format'
import Times from './Times.vue'
import RoutePair from './RoutePair.vue'
defineProps({ flight: Object, seat: Object, draft: Object, reason: String })
</script>
<template>
  <aside class="panel pad stack summary">
    <h2>{{ draft ? 'Сводка оформления' : 'Выбор места' }}</h2>
    <div>
      <div class="line">
        <b>{{ flight.flight_number }}</b
        ><small>МСК</small>
      </div>
      <RoutePair :flight="flight" /><Times :flight="flight" />
    </div>
    <div class="rule stack">
      <div class="line">
        <span>Место</span><b>{{ seat ? seat.label + ' · ' + seat.seat_class : 'Выберите место' }}</b>
      </div>
      <template v-if="draft"
        ><div>
          <small>Пассажир</small><b>{{ draft.person?.full_name || 'Не выбран' }}</b>
        </div>
        <div class="line">
          Касса <b>{{ draft.office ? '№ ' + draft.office.office_number : 'Не выбрана' }}</b>
        </div></template
      >
      <small v-else-if="seat">Место ещё не закреплено</small>
    </div>
    <div class="line rule">
      Итого <strong class="amount">{{ money(seat?.base_price) }}</strong>
    </div>
    <v-alert v-if="reason" type="warning">{{ reason }}</v-alert>
    <div class="bottom">
      <b class="mobile">{{ seat?.label || 'Место не выбрано' }} · {{ money(seat?.base_price) }}</b
      ><slot />
    </div>
  </aside>
</template>
