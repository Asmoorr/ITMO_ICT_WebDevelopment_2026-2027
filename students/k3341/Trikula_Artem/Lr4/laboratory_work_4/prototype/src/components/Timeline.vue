<script setup>
import { computed } from 'vue'
import RoutePair from './RoutePair.vue'
import { stamp } from '../format'
const { flight: f } = defineProps({ flight: Object })
const minutes = (f.planned_arrival - f.planned_departure) / 60000
const points = computed(() => [
  [f.route.origin, 'airplane-takeoff', 'План', f.planned_departure, 'Факт', f.actual_departure],
  ...[...f.stops]
    .sort((a, b) => a.stop_number - b.stop_number)
    .map((s) => [
      s.airport,
      'map-marker-outline',
      'Прибытие',
      s.arrived_at,
      'Отправление',
      s.departed_at,
    ]),
  [f.route.destination, 'airplane-landing', 'План', f.planned_arrival, 'Факт', f.actual_arrival],
])
</script>
<template>
  <section class="panel pad stack routebar">
    <div class="line wrap">
      <h2><RoutePair :flight="f" /></h2>
      <span class="muted">{{ f.company }} · {{ f.aircraft.model }} · {{ f.aircraft.number }}</span>
    </div>
    <div class="timeline" :class="{ vertical: points.length * 220 > $vuetify.display.width - 300 }">
      <div v-for="([a, icon, l1, t1, l2, t2], i) in points" :key="i" class="point">
        <div class="node">
          <v-icon :icon="'mdi-' + icon" color="primary" /> <b>{{ a.name }}</b> <span>{{ a.city }}</span>
        </div>
        <div>
          <small
            >{{ l1 }} &nbsp; <b>{{ stamp(t1) }}</b></small
          ><small>{{ l2 }} &nbsp; {{ stamp(t2) }}</small>
        </div>
      </div>
      <span class="duration"
        ><v-icon size="16">mdi-clock-outline</v-icon> {{ Math.floor(minutes / 60) }} ч
        {{ minutes % 60 }} мин · МСК</span
      >
    </div>
    <small v-if="f.notes">{{ f.notes }}</small>
  </section>
</template>
