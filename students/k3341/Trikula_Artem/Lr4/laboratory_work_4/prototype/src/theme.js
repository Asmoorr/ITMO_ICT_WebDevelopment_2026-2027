import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import '@fontsource-variable/inter/index.css'
import { createVuetify } from 'vuetify'
import { ru } from 'vuetify/locale'
const colors = {
  background: '#F3F6FA',
  surface: '#FFFFFF',
  'surface-secondary': '#F3F6FA',
  'surface-elevated': '#FFFFFF',
  primary: '#1849B6',
  'primary-hover': '#133D9C',
  'primary-active': '#10327F',
  'primary-soft': '#EAF1FF',
  secondary: '#0F766E',
  'on-surface': '#162438',
  'on-background': '#162438',
  'on-primary': '#FFFFFF',
  'text-primary': '#162438',
  'text-secondary': '#475569',
  'text-muted': '#52637C',
  'text-disabled': '#69778A',
  border: '#DCE3ED',
  'border-strong': '#768399',
  divider: '#DCE3ED',
  overlay: '#0B1528',
  hover: '#EDF4FF',
  active: '#DBE8FF',
  selected: '#EAF1FF',
  focus: '#1849B6',
  disabled: '#EEF1F5',
}
for (const [role, [main, soft, line]] of Object.entries({
  info: ['174EA6', 'EDF4FF', 'ACC9F5'],
  success: ['086544', 'E6F5EE', 'A4D7C2'],
  warning: ['884600', 'FFF3DF', 'EBC589'],
  error: ['AD2132', 'FDEDEF', 'EAB0B8'],
  neutral: ['475569', 'F3F6FA', 'DCE3ED'],
})) {
  for (const suffix of ['', '-text', '-icon', '-soft', '-border'])
    colors[role + suffix] = '#' + (suffix === '-soft' ? soft : suffix === '-border' ? line : main)
}
const field = { variant: 'outlined', density: 'compact', hideDetails: 'auto', color: 'primary' }
export const vuetify = createVuetify({
  locale: { locale: 'ru', messages: { ru } },
  theme: { themes: { light: { colors } } },
  defaults: {
    VBtn: { variant: 'flat', color: 'primary', height: 44, ripple: false },
    VTextField: field,
    VSelect: field,
    VAutocomplete: field,
    VCombobox: field,
    VCard: { flat: true, border: true },
    VIcon: { size: 20 },
    VDialog: { opacity: 0.35, scrim: 'overlay' },
    VAlert: { variant: 'tonal', density: 'compact' },
  },
})
