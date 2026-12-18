import { defineStore } from 'pinia'
import { get, post, patch, setToken } from './api'

export const usernameError = (v) =>
  !v
    ? 'Введите логин'
    : !/^[\p{L}\p{N}@.+_-]{1,150}$/u.test(v)
      ? 'До 150 букв, цифр или знаков @ . + - _'
      : ''
export const emailError = (v) =>
  v && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || v.length > 254)
    ? 'Введите корректную почту'
    : ''
export function passwordError(v, user = '', email = '') {
  if (!v || v.length < 8) return 'Не менее 8 символов'
  if (/^\d+$/.test(v) || /^(password|qwerty|12345678|пароль)\d*$/i.test(v))
    return 'Выберите более сложный пароль'
  if (
    [user, email.split('@')[0]].some(
      (x) => x.length >= 4 && v.toLowerCase().includes(x.toLowerCase()),
    )
  )
    return 'Пароль слишком похож на данные учётной записи'
  return ''
}
export const useAuth = defineStore('auth', {
  state: () => ({ user: null, target: '/flights', loginName: '', notice: '', previous: '/flights', busy: false, leaving: false }),
  actions: {
    async login({ username, password }) {
      try {
        const { auth_token } = await post('auth/token/login/', { username, password }, { authentication: true })
        const user = await get('auth/users/me/', { token: auth_token, authentication: true })
        setToken(auth_token)
        this.user = user
      } catch (error) {
        setToken(null)
        if (error.fields?.non_field_errors) error.field = 'password'
        throw error
      }
    },
    async register({ username, email, password }) {
      await post('auth/users/', { username, email, password }, { authentication: true })
      this.loginName = username
      this.notice = 'Учётная запись создана. Войдите в систему.'
    },
    async refresh() { this.user = await get('auth/users/me/') },
    async change(kind, values) {
      try {
        if (kind === 'email') await patch('auth/users/me/', { email: values.email })
        else if (kind === 'username') await post('auth/users/set_username/', { current_password: values.current, new_username: values.username })
        else await post('auth/users/set_password/', { current_password: values.current, new_password: values.password })
        if (kind !== 'password') await this.refresh()
        else setToken(null)
      } catch (error) {
        error.field = { current_password: 'current', new_username: 'username', new_password: 'password' }[error.field] || error.field
        throw error
      }
    },
    clear() {
      setToken(null)
      Object.assign(this, { user: null, target: '/flights', previous: '/flights', loginName: '', notice: '' })
    },
    async logout(changed = false) {
      let message = changed ? 'Пароль изменён. Войдите заново.' : ''
      if (!changed) {
        try { await post('auth/token/logout/') }
        catch (error) { if (error.status !== 401) message = 'Сеанс закрыт локально. Выход на сервере не подтверждён.' }
      }
      this.clear()
      this.notice = message
    },
  },
})
