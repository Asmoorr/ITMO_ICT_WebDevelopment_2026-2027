<script setup>
import { ref } from 'vue'
const value = defineModel({ type: String, default: '' })
defineProps({
  id: String,
  label: String,
  type: { type: String, default: 'text' },
  autocomplete: String,
  error: String,
  hint: String,
  disabled: Boolean,
})
const visible = ref(false)
</script>
<template>
  <div>
    <label :for="id">{{ label }}</label>
    <v-text-field
      :id="id"
      v-model="value"
      :type="
        type === 'password' && !visible
          ? 'password'
          : type === 'password'
            ? 'text'
            : type
      "
      :autocomplete="autocomplete"
      :disabled="disabled"
      :error-messages="error ? [error] : []"
      :hint="error ? undefined : hint"
      :persistent-hint="!!hint && !error"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? id + '-messages' : undefined"
    >
      <template v-if="type === 'password'" #append-inner>
        <v-btn
          icon
          variant="text"
          size="small"
          :aria-label="
            (visible ? 'Скрыть ' : 'Показать ') + label.toLowerCase()
          "
          @click="visible = !visible"
        >
          <v-icon :icon="visible ? 'mdi-eye-off-outline' : 'mdi-eye-outline'" />
        </v-btn>
      </template>
    </v-text-field>
  </div>
</template>
