<script setup>
import DraftGuard from './components/DraftGuard.vue'
import { computed, ref, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from './services/auth'
import { useDisplay } from 'vuetify'
import { useDesk } from './services/desk'
import { stamp, time } from './format'
const s = useDesk(),
  route = useRoute(),
  router = useRouter(),
  auth = useAuth(),
  { width } = useDisplay()
const timer = setInterval(() => (s.now = Date.now()), 10000)
onUnmounted(() => clearInterval(timer))
const open = ref(false),
  collapsed = ref(false)
const rail = computed(
  () => width.value >= 960 && (width.value < 1280 || collapsed.value),
)
const links = [
  ['Рейсы', 'airplane', 'board'],
  ['Заказы', 'ticket-outline', 'orders'],
  ['Пассажиры', 'account-group-outline', 'passengers'],
  ['Аналитика', 'chart-bar', 'analytics'],
]
const section = computed(() =>
  ['flight', 'booking', 'board'].includes(route.name)
    ? 'board'
    : ['order', 'orders'].includes(route.name)
      ? 'orders'
      : route.name,
)
const initials = computed(() =>
  auth.user?.username
    .split(/[._-]/)
    .map((x) => x[0])
    .slice(0, 2)
    .join('')
    .toUpperCase(),
)
async function logout(changed = false) {
  if (s.busy || (auth.busy && changed !== true)) return
  auth.leaving = true
  const navigation = await router.push('/login')
  auth.leaving = false
  if (navigation) return
  await auth.logout(changed === true)
  s.resetSession()
  router.replace('/login')
}
const reloadKey = ref(0)
async function retry() {
  try {
    await s.refresh()
    if (route.name === 'flight' || route.name === 'booking') {
      const f = s.flights.find(f => f.flight_number === route.params.number)
      if (f) await s.readFlight(f)
    }
    reloadKey.value++
  } catch (error) { s.loadError = error.message }
}

function navigateSection(key) {
  open.value = false
  if (key === 'board') s.analyticsReturn = null
  if (key === 'orders') {
    s.flightOrdersReturn = null
    s.passengerOrdersReturn = false
    s.orderPassenger = null
    s.orderSearch = ''
    s.ordersReturn = null
  }
}
const back = computed(() =>
  route.name === 'booking'
    ? [
        'К местам · ' + route.params.number,
        { name: 'flight', params: route.params },
      ]
    : route.name === 'flight' && route.query.order
      ? ['К заказу № ' + route.query.order, '/orders/' + route.query.order]
      : route.name === 'order'
        ? ['К заказам', s.ordersReturn?.url || '/orders']
        : route.name === 'orders' && s.flightOrdersReturn
          ? ['К рейсу', s.flightOrdersReturn]
          : route.name === 'orders' && s.passengerOrdersReturn
            ? ['К пассажиру', '/passengers']
            : route.name === 'board' && s.analyticsReturn
              ? ['К аналитике', s.analyticsReturn.url]
              : route.name === 'profile'
                ? ['К рабочему разделу', auth.previous]
                : ['К табло рейсов', s.board],
)
</script>
<template>
  <v-app
    ><DraftGuard />
    <a class="skip" href="#main">К содержанию</a>
    <template v-if="!route.meta.public">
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
            v-for="[name, icon, key] in links"
            :key="name"
            block
            variant="text"
            :aria-label="name"
            :title="name"
            :to="key === 'board' ? s.board : { name: key }"
            :class="{ chosen: key === section }"
            @click="navigateSection(key)"
            ><v-icon :icon="'mdi-' + icon" /><span v-if="!rail">{{
              name
            }}</span></v-btn
          >
        </nav>
        <template #append
          ><v-btn
            v-if="width >= 1280"
            variant="text"
            block
            :aria-label="collapsed ? 'Развернуть меню' : 'Свернуть меню'"
            @click="collapsed = !collapsed"
            ><v-icon
              :icon="
                collapsed
                  ? 'mdi-chevron-double-right'
                  : 'mdi-chevron-double-left'
              "
            />{{ collapsed ? '' : 'Свернуть меню' }}</v-btn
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
        <template
          v-if="
            ['board', 'orders', 'passengers', 'analytics'].includes(
              route.name,
            ) &&
            !(
              route.name === 'orders' &&
              (s.flightOrdersReturn || s.passengerOrdersReturn)
            ) &&
            !(route.name === 'board' && s.analyticsReturn)
          "
          ><b class="desktop">Рабочее место оператора</b
          ><b class="mobile">Аэропорт</b></template
        >
        <router-link v-else :to="back[1]"
          ><v-icon>mdi-arrow-left</v-icon> {{ back[0] }}</router-link
        >
        <v-spacer /><span class="clock"
          ><v-icon size="16">mdi-clock-outline</v-icon>
          {{ width < 700 ? time(s.now) : stamp(s.now) }} МСК</span
        ><v-menu
          ><template #activator="{ props }"
            ><v-btn
              v-bind="props"
              variant="text"
              class="user-menu"
              aria-label="Меню учётной записи"
              ><span class="avatar">{{ initials }}</span
              ><b class="desktop">{{ auth.user?.username }}</b
              ><v-icon size="18">mdi-chevron-down</v-icon></v-btn
            ></template
          ><v-list
            ><v-list-item
              title="Учётная запись"
              prepend-icon="mdi-account-outline"
              to="/profile" /><v-list-item
              title="Выйти"
              prepend-icon="mdi-logout"
              @click="logout()" /></v-list
        ></v-menu>
      </v-app-bar>
      <v-main tag="div"
        ><main id="main" tabindex="-1">
          <v-alert v-if="s.loadError" type="error" class="mb-4">
            {{ s.loadError }} <v-btn variant="outlined" :loading="s.loading" @click="retry">Повторить запрос</v-btn>
          </v-alert>
          <v-progress-linear v-if="s.loading && !s.loaded" indeterminate />
          <router-view v-if="s.loaded && auth.user" v-slot="{ Component }">
            <component :is="Component" :key="route.path + reloadKey" v-bind="route.name === 'profile' ? { onLogout: logout } : {}" />
          </router-view></main
      ></v-main>
    </template>
    <router-view v-else :key="route.path" />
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
