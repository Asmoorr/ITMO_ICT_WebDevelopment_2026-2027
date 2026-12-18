import { iso } from './format'

export const personFields = [
  ['full_name', 'ФИО', 180],
  ['age', 'Возраст', 10, 'number'],
]
export const passportFields = [
  ['series', 'Серия', 20],
  ['number', 'Номер', 30],
  ['issued_on', 'Дата выдачи', 10, 'date'],
  ['issued_by', 'Кем выдан', 200],
]

export function fieldError(key, value, max, today = iso(Date.now())) {
  const text = String(value ?? '').trim()
  if (!text) return 'Заполните поле'
  if (key === 'age') {
    if (!/^-?\d+$/.test(text) || !Number.isInteger(Number(text))) return 'Введите целое число'
    if (Number(text) < 0 || Number(text) > 120 || text.length > max)
      return 'Укажите возраст от 0 до 120 лет'
    return ''
  }
  if (key === 'issued_on') {
    const date = new Date(text + 'T00:00:00Z')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || text.startsWith('0000') ||
        !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== text)
      return 'Укажите корректную дату выдачи'
    if (text > today) return 'Дата выдачи не может быть позже сегодняшней'
  }
  return text.length > max ? 'Не более ' + max + ' символов' : ''
}

export function validateRecord(fields, values, today) {
  return Object.fromEntries(fields.map(([key, , max]) => [key, fieldError(key, values[key], max, today)]))
}

export function assertValidRecord(fields, values) {
  const error = Object.values(validateRecord(fields, values)).find(Boolean)
  if (error) throw new Error(error)
}
