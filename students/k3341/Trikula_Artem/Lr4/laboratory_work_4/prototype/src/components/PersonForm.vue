<script setup>
import { reactive, ref, computed, nextTick, watch, onUnmounted } from 'vue'
import { personFields, passportFields, validateRecord } from '../validation'
import { useDesk } from '../services/desk'
import { iso } from '../format'
import Modal from './Modal.vue'
const { person, record } = defineProps({ person: Object, record: Object })
const emit = defineEmits(['saved', 'close'])
const s = useDesk(),
  data = reactive(
    Object.fromEntries(
      (person ? passportFields : personFields).map(([key]) => [
        key,
        record?.[key] ?? '',
      ]),
    ),
  ),
  error = ref(''),
  form = ref(null),
  warn = ref(false),
  touched = reactive({}),
  serverErrors = reactive({}),
  submitted = ref(false)
const fields = person ? passportFields : personFields
const original = JSON.stringify(data)
watch(
  data,
  () => {
    s.formDirty = JSON.stringify(data) !== original
  },
  { deep: true },
)
onUnmounted(() => {
  s.formDirty = false
})
const linked =
  record &&
  person &&
  s.orders.some((o) =>
    o.tickets.some(
      (t) => t.passenger_passport.passport_id === record.passport_id,
    ),
  )
const errors = computed(() => validateRecord(fields, data, iso(s.now)))
const visibleError = (key) =>
  serverErrors[key] || (submitted.value || touched[key] ? errors.value[key] : '')

function close() {
  if (s.busy) return
  if (warn.value) warn.value = false
  else if (JSON.stringify(data) !== original) warn.value = true
  else emit('close')
}
async function save() {
  if (s.busy) return
  error.value = ''
  Object.keys(serverErrors).forEach(key => delete serverErrors[key])
  s.now = Date.now()
  submitted.value = true
  const invalid = Object.values(errors.value).some(Boolean)
  if (invalid) {
    await nextTick()
    form.value?.$el.querySelector('input[aria-invalid="true"]')?.focus()
    return
  }
  const values = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [
      k,
      k === 'age' ? Number(v) : v.trim(),
    ]),
  )
  try {
    const saved = await s.savePerson(person, record, values)
    if (saved) {
      s.formDirty = false
      emit('saved', saved)
    }
  } catch (e) {
    Object.assign(serverErrors, e.fields || {})
    error.value = e.message
    await nextTick()
    form.value?.$el.querySelector('input[aria-invalid="true"]')?.focus()
  }
}
</script>
<template>
  <Modal
    :title="
      warn
        ? 'Выйти без сохранения?'
        : person
          ? record
            ? 'Редактировать паспорт'
            : 'Добавить паспорт'
          : record
            ? 'Редактировать пассажира'
            : 'Добавить пассажира'
    "
    :icon="person ? 'passport' : 'account-plus-outline'"
    :width="warn ? 480 : person ? 640 : 560"
    @close="close"
  >
    <p v-if="warn">Введённые данные будут потеряны.</p>
    <v-form
      v-else
      novalidate
      ref="form"
      id="personForm"
      class="stack personForm"
      @submit.prevent="save"
    >
      <b v-if="person">{{ person.full_name }}</b>
      <v-alert v-if="linked" type="warning"
        >Изменения реквизитов отразятся в связанных билетах. Проверьте данные
        перед сохранением.</v-alert
      >
      <v-alert v-if="error" type="error">{{ error }}</v-alert>
      <div
        v-for="([key, title, max, type], i) in fields"
        :key="key"
        :data-key="key"
        :style="{ maxWidth: key === 'age' ? '160px' : undefined }"
      >
        <label :for="key">{{ title }}</label><v-text-field
          :id="key"
          v-model="data[key]"
          :type="type || 'text'"
          :autofocus="!i"
          :disabled="!!s.busy"
          :error-messages="visibleError(key) ? [visibleError(key)] : []"
          :aria-invalid="visibleError(key) ? 'true' : undefined"
          :aria-describedby="visibleError(key) ? key + '-messages' : undefined"
          @blur="touched[key] = true"
        />
      </div>
    </v-form>
    <template #actions
      ><v-btn variant="outlined" @click="close">{{
        warn ? 'Остаться' : 'Назад'
      }}</v-btn
      ><v-btn v-if="warn" color="error" @click="emit('close')"
        >Выйти без сохранения</v-btn
      ><v-btn
        v-else
        type="submit"
        form="personForm"
        :loading="!!s.busy"
        :disabled="!!s.busy"
        >{{ person ? 'Сохранить паспорт' : 'Сохранить пассажира' }}</v-btn
      ></template
    >
  </Modal>
</template>
