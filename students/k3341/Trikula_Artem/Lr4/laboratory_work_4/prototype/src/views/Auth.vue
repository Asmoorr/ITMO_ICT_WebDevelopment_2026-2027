<script setup>
import { reactive, ref, computed, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  useAuth,
  usernameError,
  emailError,
  passwordError,
} from '../services/auth'
import AuthField from '../components/AuthField.vue'
const auth = useAuth(),
  router = useRouter(),
  route = useRoute()
const register = computed(() => route.name === 'register')
const data = reactive({
  username: register.value ? '' : auth.loginName,
  email: '',
  password: '',
  repeat: '',
})
const errors = reactive({}),
  loading = ref(false)
const fields = computed(() => [
  ['username', 'Логин', 'text', 'username'],
  ...(register.value
    ? [['email', 'Электронная почта (необязательно)', 'email', 'email']]
    : []),
  [
    'password',
    'Пароль',
    'password',
    register.value ? 'new-password' : 'current-password',
  ],
  ...(register.value
    ? [['repeat', 'Повтор пароля', 'password', 'new-password']]
    : []),
])
async function submit() {
  if (loading.value) return
  Object.keys(errors).forEach((k) => delete errors[k])
  errors.username = register.value
    ? usernameError(data.username.trim())
    : !data.username.trim()
      ? 'Введите логин'
      : ''
  errors.password = register.value
    ? passwordError(data.password, data.username, data.email)
    : !data.password
      ? 'Введите пароль'
      : ''
  if (register.value) {
    errors.email = emailError(data.email)
    errors.repeat =
      data.password !== data.repeat
        ? 'Пароли не совпадают'
        : !data.repeat
          ? 'Повторите пароль'
          : ''
  }
  if (Object.values(errors).some(Boolean)) {
    await focusError()
    return
  }
  loading.value = true
  try {
    if (register.value) {
      await auth.register({
        ...data,
        username: data.username.trim(),
        email: data.email.trim(),
      })
      await router.push('/login')
    } else {
      await auth.login({ ...data, username: data.username.trim() })
      auth.notice = ''
      await router.replace(auth.target || '/flights')
    }
  } catch (e) {
    errors[e.field || 'password'] = e.message
    if (!register.value) data.password = ''
    await focusError()
  } finally {
    loading.value = false
  }
}
async function focusError() {
  await nextTick()
  document
    .getElementById('auth-' + fields.value.find(([k]) => errors[k])?.[0])
    ?.focus()
}
</script>
<template>
  <div id="main" class="auth-page" tabindex="-1">
    <section class="panel auth-card stack">
      <div class="brand auth-brand">
        <span><v-icon size="24">mdi-airplane</v-icon></span
        ><strong>Аэропорт</strong>
      </div>
      <h1>{{ register ? 'Регистрация' : 'Вход' }}</h1>
      <v-alert v-if="!register && auth.notice" type="success" role="status">{{
        auth.notice
      }}</v-alert>
      <v-form class="stack" novalidate @submit.prevent="submit">
        <AuthField
          v-for="[key, label, type, auto] in fields"
          :key="key"
          :id="'auth-' + key"
          v-model="data[key]"
          :label="label"
          :type="type"
          :autocomplete="auto"
          :error="errors[key]"
          :hint="
            register
              ? {
                  username: 'Выберите уникальный логин',
                  email: 'name@example.test',
                  password: 'Не менее 8 символов, избегайте простых комбинаций',
                }[key] || undefined
              : undefined
          "
          @update:model-value="errors[key] = ''"
        />
        <v-btn type="submit" block :loading="loading" :disabled="loading">{{
          loading
            ? register
              ? 'Регистрируем…'
              : 'Входим…'
            : register
              ? 'Зарегистрироваться'
              : 'Войти'
        }}</v-btn>
      </v-form>
      <div class="auth-link">
        {{ register ? 'Уже есть учётная запись?' : 'Нет учётной записи?' }}
        <router-link :to="register ? '/login' : '/register'">{{
          register ? 'Войти' : 'Зарегистрироваться'
        }}</router-link>
      </div>
    </section>
  </div>
</template>
