<script setup>
defineProps({ flight: Object })
</script>
<template>
  <span class="pair"
    >{{ flight.route.origin.name }} <v-icon size="16">mdi-arrow-right</v-icon>
    {{ flight.route.destination.name }}</span
  >
</template>
