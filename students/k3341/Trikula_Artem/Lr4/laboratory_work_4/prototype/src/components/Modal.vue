<script setup>
import { onUnmounted, onMounted, ref } from 'vue'
import { useDesk } from '../services/desk'
defineProps({ title: String, width: { type: Number, default: 480 }, icon: String })
const emit = defineEmits(['close'])
const s = useDesk(),
  trigger = document.activeElement
const root = ref(null)
onMounted(() => {
  if (!root.value?.querySelector('input'))
    root.value?.querySelector('.actions button')?.focus({ preventScroll: true })
})
onUnmounted(() => trigger?.focus?.({ preventScroll: true }))
</script>
<template>
  <v-dialog
    model-value
    :width="width"
    :aria-label="title"
    :fullscreen="$vuetify.display.width < 600"
    :persistent="!!s.busy"
    @update:model-value="emit('close')"
  >
    <div ref="root" class="modal panel">
      <h2><v-icon size="24" :icon="'mdi-' + icon" /> {{ title }}</h2>
      <div class="body stack"><slot /></div>
      <div class="actions"><slot name="actions" /></div></div
  ></v-dialog>
</template>
