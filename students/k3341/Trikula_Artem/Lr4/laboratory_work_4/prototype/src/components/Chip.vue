<script setup>
import { status } from '../format'
defineProps({ value: String })
</script>
<template>
  <span
    class="chip"
    :style="{
      '--role': 'rgb(var(--v-theme-' + status[value][2] + '))',
      '--soft': 'rgb(var(--v-theme-' + status[value][2] + '-soft))',
    }"
    ><v-icon size="16" :icon="'mdi-' + status[value][1]" />{{ status[value][0] }}</span
  >
</template>
