<script setup>
import { computed, ref } from 'vue'
import { freeSeats } from '../services/desk'
import { money } from '../format'
const props = defineProps({ flight: Object, current: Object, price: Number, locked: Boolean })
const selected = defineModel({ type: Object, default: null })
const focus = ref(null)
const free = computed(() => freeSeats(props.flight))
const legend = {
  available: ['Свободно', 'seat-passenger'],
  occupied: ['Занято', 'close'],
  blocked: ['Заблокировано', 'lock-outline'],
  selected: ['Выбрано', 'check'],
  current: ['Сейчас', 'map-marker-outline'],
  other: ['Другая цена', 'currency-rub'],
}
const rows = computed(() => {
  const groups = new Map()
  for (const seat of props.flight.seats) {
    if (!groups.has(seat.row)) groups.set(seat.row, [])
    groups.get(seat.row).push(seat)
  }
  return [...groups.values()]
    .sort((a, b) => a[0].row - b[0].row)
    .map((r) => r.sort((a, b) => a.label.localeCompare(b.label, 'ru', { numeric: true })))
})
function state(s) {
  if (props.current === s) return 'current'
  if (s.status !== 'available' || !free.value.has(s.seat_id))
    return s.status === 'blocked' ? 'blocked' : 'occupied'
  if (props.price != null && props.price !== s.base_price) return 'other'
  return selected.value === s ? 'selected' : 'available'
}
function label(s) {
  return ['Ряд ' + s.row, s.label, s.seat_class, money(s.base_price), legend[state(s)][0]].join(' · ')
}
function disabled(s) {
  return props.locked || !['available', 'selected'].includes(state(s))
}
function move(e, i, j) {
  const delta = {
    ArrowDown: [1, 0],
    ArrowUp: [-1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
    Home: [0, -Infinity],
    End: [0, Infinity],
  }[e.key]
  if (!delta) return
  e.preventDefault()
  const row = rows.value[i + delta[0]]
  if (row)
    e.target
      .closest('.seats')
      .querySelector(
        '[data-seat="' + row[Math.max(0, Math.min(row.length - 1, j + delta[1]))].seat_id + '"]',
      )
      .focus()
}
</script>
<template>
  <div class="map">
    <div class="legend">
      <template v-for="([title, icon], key) in legend" :key="key"
        ><span v-if="key === 'current' ? current : key === 'other' ? price != null : true"
          ><v-icon
            size="16"
            :color="['selected', 'current', 'available'].includes(key) ? 'primary' : undefined"
            :icon="'mdi-' + icon"
          />{{ title }}</span
        ></template
      >
    </div>
    <div class="seats" role="group" aria-label="Места в салоне">
      <template v-for="(row, i) in rows" :key="row[0].row">
        <small
          v-if="
            i === 0 ||
            rows[i - 1][0].base_price !== row[0].base_price ||
            rows[i - 1][0].seat_class !== row[0].seat_class
          "
          class="mobile"
          >{{ row[0].seat_class }} · {{ money(row[0].base_price) }}</small
        >
        <div class="seatrow">
          <small>Ряд {{ row[0].row }}</small>
          <button
            v-for="(s, j) in row"
            :key="s.seat_id"
            :data-seat="s.seat_id"
            :class="['seat', state(s)]"
            :title="label(s)"
            :aria-label="label(s)"
            :aria-disabled="disabled(s)"
            :aria-pressed="selected === s"
            :tabindex="(focus ?? rows[0][0].seat_id) === s.seat_id ? 0 : -1"
            @focus="focus = s.seat_id"
            @keydown="move($event, i, j)"
            @click="!disabled(s) && (selected = selected === s ? null : s)"
          >
            <v-icon size="16" :icon="'mdi-' + legend[state(s)][1]" />{{ s.label }}
          </button>
          <div
            class="fare"
            v-if="
              row.every((s) => s.base_price === row[0].base_price && s.seat_class === row[0].seat_class)
            "
          >
            {{ row[0].seat_class }}<small>{{ money(row[0].base_price) }}</small>
          </div>
        </div></template
      >
    </div>
  </div>
</template>
