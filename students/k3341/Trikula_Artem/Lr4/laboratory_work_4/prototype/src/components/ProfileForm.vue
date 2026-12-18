<script setup>
import { reactive, ref, computed, nextTick } from 'vue'
import {
  useAuth,
  usernameError,
  emailError,
  passwordError,
} from '../services/auth'
import AuthField from './AuthField.vue'
const props = defineProps({ kind: String })
const emit = defineEmits(['logout'])
const auth = useAuth(),
  loading = ref(false),
  success = ref('')
const data = reactive({
    username: auth.user.username,
    email: auth.user.email,
    current: '',
    password: '',
    repeat: '',
  }),
  errors = reactive({})
const fields = computed(() =>
  props.kind === 'email'
    ? [['email', 'Новая почта', 'email', 'email']]
    : props.kind === 'username'
      ? [
          ['username', 'Новый логин', 'text', 'username'],
          ['current', 'Текущий пароль', 'password', 'current-password'],
        ]
      : [
          ['current', 'Текущий пароль', 'password', 'current-password'],
          ['password', 'Новый пароль', 'password', 'new-password'],
          ['repeat', 'Повтор пароля', 'password', 'new-password'],
        ],
)
const title = {
  username: 'Изменение логина',
  email: 'Изменение почты',
  password: 'Изменение пароля',
}[props.kind]
function clearError(key) { errors[key] = ""; success.value = "" }
async function submit() {
  if (loading.value || auth.busy) return
  success.value = ''
  Object.keys(errors).forEach((k) => delete errors[k])
  if (props.kind === 'username')
    errors.username = usernameError(data.username.trim())
  if (props.kind === 'email') errors.email = emailError(data.email)
  if (props.kind !== 'email')
    errors.current = data.current ? '' : 'Введите текущий пароль'
  if (props.kind === 'password') {
    errors.password = passwordError(
      data.password,
      auth.user.username,
      auth.user.email,
    )
    errors.repeat = data.password === data.repeat ? '' : 'Пароли не совпадают'
  }
  if (Object.values(errors).some(Boolean)) {
    await focusError()
    return
  }
  loading.value = auth.busy = true
  try {
    await auth.change(props.kind, {
      ...data,
      username: data.username.trim(),
      email: data.email.trim(),
    })
    data.current = data.password = data.repeat = ''
    success.value = 'Изменения сохранены'
    if (props.kind === 'password') emit('logout')
  } catch (e) {
    errors[e.field || fields.value[0][0]] = e.message
    await focusError()
  } finally {
    loading.value = auth.busy = false
  }
}
async function focusError() {
  await nextTick()
  document
    .getElementById(
      props.kind + '-' + Object.keys(errors).find((k) => errors[k]),
    )
    ?.focus()
}
</script>
<template>
  <section class="panel pad stack">
    <h2>{{ title }}</h2>
    <v-form class="stack" novalidate @submit.prevent="submit">
      <AuthField
        v-for="[key, label, type, auto] in fields"
        :key="key"
        :id="kind + '-' + key"
        v-model="data[key]"
        :label="label"
        :type="type"
        :autocomplete="auto"
        :error="errors[key]"
        @update:model-value="clearError(key)"
      />
      <v-alert v-if="kind === 'password'" type="info"
        >После смены пароля потребуется войти заново.</v-alert
      >
      <v-alert v-if="success" type="success" role="status">{{
        success
      }}</v-alert>
      <v-btn type="submit" :loading="loading" :disabled="auth.busy">{{
        kind === 'password' ? 'Сменить пароль' : 'Сохранить'
      }}</v-btn>
    </v-form>
  </section>
</template>
