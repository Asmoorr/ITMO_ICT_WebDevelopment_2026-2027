<script setup>
const value = defineModel({ type: String, default: '' })
defineProps({ id: { type: String, default: 'find' } })
</script>
<template>
  <div>
    <label :for="id">ФИО или документ</label
    ><v-text-field
      :id="id"
      v-model="value"
      clearable
      prepend-inner-icon="mdi-magnify"
      placeholder="Фамилия или № паспорта"
    />
  </div>
</template>
