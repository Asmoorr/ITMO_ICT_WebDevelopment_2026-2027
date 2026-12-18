<script setup>
import { useAuth } from '../services/auth'
import ProfileForm from '../components/ProfileForm.vue'
const auth = useAuth()
defineEmits(['logout'])
</script>
<template>
  <div class="profile-area stack">
    <div class="heading"><h1>Учётная запись</h1></div>
    <section class="panel pad line wrap">
      <div class="line">
        <span class="profile-avatar"
          ><v-icon size="28">mdi-account-outline</v-icon></span
        >
        <div>
          <h2>{{ auth.user?.username }}</h2>
          <p class="muted">{{ auth.user?.email || 'Почта не указана' }}</p>
        </div>
      </div>
      <v-btn
        variant="outlined"
        color="error"
        prepend-icon="mdi-logout"
        @click="$emit('logout')"
        >Выйти</v-btn
      >
    </section>
    <div class="profile-grid">
      <ProfileForm
        v-for="kind in ['username', 'email', 'password']"
        :key="kind"
        :kind="kind"
        @logout="$emit('logout', true)"
      />
    </div>
  </div>
</template>
