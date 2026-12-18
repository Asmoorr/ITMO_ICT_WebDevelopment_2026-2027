<script setup>
import { time, date } from '../format'
defineProps({ flight: Object })
</script>
<template>
  <div class="times">
    <span v-for="t in [flight.planned_departure, flight.planned_arrival]" :key="t"
      ><strong>{{ time(t) }}</strong
      ><small>{{ date(t) }}</small></span
    >
  </div>
</template>
