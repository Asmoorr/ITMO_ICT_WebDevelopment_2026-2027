<script setup>
import DraftGuard from './components/DraftGuard.vue'
import { computed, ref, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useDesk } from './services/desk'
import { stamp, time } from './format'
const s = useDesk(),
  route = useRoute(),
  { width } = useDisplay()
const timer = setInterval(() => (s.now = Date.now()), 10000)
onUnmounted(() => clearInterval(timer))
const open = ref(false),
  collapsed = ref(false)
const rail = computed(() => width.value >= 960 && (width.value < 1280 || collapsed.value))
const links = [
  ['Рейсы', 'airplane'],
  ['Заказы', 'ticket-outline'],
  ['Пассажиры', 'account-group-outline'],
  ['Аналитика', 'chart-bar'],
]
const back = computed(() =>
  route.name === 'booking'
    ? ['К местам · ' + route.params.number, { name: 'flight', params: route.params }]
    : route.name === 'flight' && route.query.order
      ? ['К заказу № ' + route.query.order, '/orders/' + route.query.order]
      : ['К табло рейсов', s.board],
)
</script>
<template>
  <v-app
    ><DraftGuard />
    <a class="skip" href="#main">К содержанию</a>
    <v-navigation-drawer
      :model-value="width >= 960 || open"
      @update:model-value="open = width < 960 && $event"
      :permanent="width >= 960"
      :temporary="width < 960"
      :width="width < 960 ? 280 : 216"
      :rail="rail"
      :rail-width="72"
      :mobile-breakpoint="960"
    >
      <div class="brand">
        <span><v-icon size="24">mdi-airplane</v-icon></span
        ><strong v-if="!rail">Аэропорт</strong>
      </div>
      <nav class="links">
        <v-btn
          v-for="([name, icon], i) in links"
          :key="name"
          block
          variant="text"
          :aria-label="name"
          :title="name"
          :to="i ? undefined : s.board"
          :disabled="!!i"
          :class="{ chosen: i === (route.name === 'order' ? 1 : 0) }"
          @click="open = false"
          ><v-icon :icon="'mdi-' + icon" /><span v-if="!rail">{{ name }}</span></v-btn
        >
      </nav>
      <template #append
        ><v-btn
          v-if="width >= 1280"
          variant="text"
          block
          :aria-label="collapsed ? 'Развернуть меню' : 'Свернуть меню'"
          @click="collapsed = !collapsed"
          ><v-icon :icon="collapsed ? 'mdi-chevron-double-right' : 'mdi-chevron-double-left'" />{{
            collapsed ? '' : 'Свернуть меню'
          }}</v-btn
        ></template
      >
    </v-navigation-drawer>
    <v-app-bar flat height="56"
      ><v-btn
        v-if="width < 960"
        icon="mdi-menu"
        variant="text"
        aria-label="Меню"
        @click="open = true"
      />
      <template v-if="route.name === 'board'"
        ><b class="desktop">Рабочее место оператора</b><b class="mobile">Аэропорт</b></template
      >
      <router-link v-else :to="back[1]"><v-icon>mdi-arrow-left</v-icon> {{ back[0] }}</router-link>
      <v-spacer /><span class="clock"
        ><v-icon size="16">mdi-clock-outline</v-icon>
        {{ width < 700 ? time(s.now) : stamp(s.now) }} МСК</span
      ><span class="avatar" title="a.kozlova">АК</span><b class="desktop">a.kozlova</b>
    </v-app-bar>
    <v-main tag="div"
      ><main id="main" tabindex="-1"><router-view :key="route.path" /></main
    ></v-main>
    <v-snackbar
      :model-value="!!s.toast"
      @update:model-value="s.toast = ''"
      timeout="5000"
      location="bottom right"
      color="success"
      ><v-icon>mdi-check-circle-outline</v-icon> {{ s.toast
      }}<template #actions
        ><v-btn
          variant="text"
          color="white"
          icon="mdi-close"
          aria-label="Закрыть"
          @click="s.toast = ''" /></template
    ></v-snackbar>
  </v-app>
</template>
