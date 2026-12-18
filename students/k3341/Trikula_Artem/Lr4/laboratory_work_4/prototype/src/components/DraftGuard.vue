<script setup>
import { ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useDesk } from '../services/desk'
import Modal from './Modal.vue'
const s = useDesk(),
  leaving = ref(null)
function dirty() {
  const d = s.draft
  return s.formDirty || (d && (d.person || d.search || d.order || d.verify))
}
const remove = useRouter().beforeEach((to, from) => {
  if (!dirty() || to.path === from.path) return true
  if (
    !s.formDirty &&
    s.draft &&
    to.params.number === s.draft.flight.flight_number &&
    !s.draft.verify
  )
    return true
  if (leaving.value) return false
  return new Promise((resolve) => {
    leaving.value = (ok) => {
      if (ok) {
        s.draft = null
        s.formDirty = false
      }
      leaving.value = null
      resolve(ok)
    }
  })
})
function unload(e) {
  if (dirty()) {
    e.preventDefault()
    e.returnValue = ''
  }
}
window.addEventListener('beforeunload', unload)
onUnmounted(() => {
  remove()
  window.removeEventListener('beforeunload', unload)
})
</script>
<template>
  <Modal
    v-if="leaving"
    title="Выйти без сохранения?"
    icon="alert-outline"
    @close="leaving(false)"
    >{{
      s.formDirty
        ? 'Введённые данные формы будут потеряны.'
        : 'Черновик оформления будет потерян.'
    }}<template #actions
      ><v-btn variant="outlined" @click="leaving(false)">Остаться</v-btn
      ><v-btn color="error" @click="leaving(true)"
        >Выйти без сохранения</v-btn
      ></template
    ></Modal
  >
</template>
