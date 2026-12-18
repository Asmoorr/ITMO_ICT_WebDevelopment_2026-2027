<script setup>
import { reactive, ref, nextTick } from 'vue'
import { useDesk } from '../services/desk'
import Modal from './Modal.vue'
const { person } = defineProps({ person: Object })
const emit = defineEmits(['saved', 'close'])
const s = useDesk(),
  data = reactive({}),
  form = ref(null),
  warn = ref(false)
const fields = person
  ? [
      ['series', 'Серия', 20],
      ['number', 'Номер', 30],
      ['issued_on', 'Дата выдачи', 10, 'date'],
      ['issued_by', 'Кем выдан', 200],
    ]
  : [
      ['full_name', 'ФИО', 180],
      ['age', 'Возраст', 10, 'number'],
    ]
function rules(k, max) {
  return [
    (v) => !!String(v ?? '').trim() || 'Заполните поле',
    (v) => String(v || '').trim().length <= max || 'Не более ' + max + ' символов',
    (v) =>
      k !== 'age' ||
      (/^\d+$/.test(v) && Number(v) <= 2147483647) ||
      'Введите целое число от 0 до 2 147 483 647',
    (v) =>
      k !== 'issued_on' ||
      (/^\d{4}-\d\d-\d\d$/.test(v) && Number(v.slice(0, 4)) > 0) ||
      'Укажите дату выдачи',
  ]
}
function close() {
  if (warn.value) warn.value = false
  else if (Object.values(data).some(Boolean)) warn.value = true
  else emit('close')
}
async function save() {
  if (!(await form.value.validate()).valid) {
    await nextTick()
    document.querySelector('.v-input--error input')?.focus()
    return
  }
  const values = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, k === 'age' ? Number(v) : v.trim()]),
  )
  emit('saved', person ? s.addDoc(person, values) : s.addPerson(values))
}
</script>
<template>
  <Modal
    :title="warn ? 'Выйти без сохранения?' : person ? 'Добавить паспорт' : 'Добавить пассажира'"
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
      validate-on="blur"
      @submit.prevent="save"
    >
      <b v-if="person">{{ person.full_name }}</b>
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
          :rules="rules(key, max)"
          :validate-on="data[key] != null ? 'input' : 'blur'"
        />
      </div>
    </v-form>
    <template #actions
      ><v-btn variant="outlined" @click="close">{{ warn ? 'Остаться' : 'Назад' }}</v-btn
      ><v-btn v-if="warn" color="error" @click="emit('close')">Выйти без сохранения</v-btn
      ><v-btn v-else type="submit" form="personForm">{{
        person ? 'Сохранить паспорт' : 'Сохранить пассажира'
      }}</v-btn></template
    >
  </Modal>
</template>
