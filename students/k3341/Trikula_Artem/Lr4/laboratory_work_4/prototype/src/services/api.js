import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/airport/',
  timeout: 15000,
})
let token = null
let revision = 0
let expired = () => {}
export const sessionRevision = () => revision
export function setToken(value) {
  token = value
  revision++
}
export function onExpired(handler) { expired = handler }
export const resource = (name, id) => `${name}/${encodeURIComponent(id)}/`

function normalize(error) {
  const status = error.response?.status
  const data = error.response?.data
  const fields = {}
  const words = (value) => Array.isArray(value) ? value.filter(v => typeof v === 'string').join(' ') : typeof value === 'string' ? value : ''
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const [key, value] of Object.entries(data)) {
      const message = words(value)
      if (message) fields[key] = message
    }
  }
  const field = Object.keys(fields).find(k => !['detail', 'non_field_errors'].includes(k))
  const fallback = { 401: 'Сеанс завершён или неверны учётные данные.', 403: 'Недостаточно прав.', 404: 'Запись не найдена.', 405: 'Операция недоступна.' }
  const message = fields.non_field_errors || fields.detail || fields[field] || (Array.isArray(data) && words(data)) || fallback[status] || (status ? `Ошибка сервера (${status}).` : 'Не удалось связаться с сервером.')
  return Object.assign(new Error(message), { status, fields, field, uncertain: !status || status >= 500 })
}
export async function request(method, url, data, options = {}) {
  const started = revision
  const credential = options.token ?? token
  try {
    const response = await client.request({ method, url, data, params: options.params, signal: options.signal,
      headers: credential ? { Authorization: `Token ${credential}` } : {} })
    if (started !== revision) throw new Error('Сеанс изменился.')
    return response.data
  } catch (error) {
    if (started !== revision) throw new Error('Сеанс изменился.')
    const result = normalize(error)
    if (result.status === 401 && credential && !options.authentication) expired()
    throw result
  }
}
export const get = (url, options) => request('GET', url, undefined, options)
export const post = (url, data, options) => request('POST', url, data, options)
export const patch = (url, data, options) => request('PATCH', url, data, options)
