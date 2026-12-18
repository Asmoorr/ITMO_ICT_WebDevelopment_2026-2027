<script setup>
import { ref, computed } from 'vue'
import { useDesk } from '../services/desk'
import { mask, normalize, date } from '../format'
import PersonForm from './PersonForm.vue'
const s = useDesk(),
  d = s.draft,
  form = ref('')
const matches = computed(() =>
  s.people.filter((p) =>
    [p.full_name, ...p.docs.flatMap((x) => [x.number, x.series + x.number])].some((x) =>
      normalize(x).includes(normalize(d.search)),
    ),
  ),
)
function choose(p) {
  if (d.person !== p) d.doc = null
  d.person = p
}
function saved(x) {
  if (form.value === 'person') {
    choose(x)
    d.search = ''
  } else d.doc = x
  form.value = ''
}
const years = (n) =>
  n + ' ' + { one: 'год', few: 'года', many: 'лет' }[new Intl.PluralRules('ru').select(n)]
</script>
<template>
  <div class="line wrap">
    <h2>Пассажир</h2>
    <v-btn variant="text" prepend-icon="mdi-plus" @click="form = 'person'">Добавить пассажира</v-btn>
  </div>
  <template v-if="!d.person">
    <div>
      <label for="find">ФИО или документ</label
      ><v-text-field
        id="find"
        v-model="d.search"
        clearable
        prepend-inner-icon="mdi-magnify"
        placeholder="Введите фамилию или номер паспорта"
      />
    </div>
    <div v-if="d.search" class="choices">
      <button v-for="p in matches" :key="p.passenger_id" @click="choose(p)">
        <span
          ><b>{{ p.full_name }}</b
          ><small
            >{{ years(p.age) }} · {{ p.docs.map(mask).join(', ') || 'Нет документов' }}</small
          ></span
        ><v-icon>mdi-chevron-right</v-icon>
      </button>
      <p v-if="!matches.length">Пассажир не найден. Добавьте пассажира, чтобы продолжить.</p>
    </div>
    <small v-else>Найдите пассажира или добавьте новую запись.</small>
  </template>
  <template v-else>
    <div class="line wrap">
      <div>
        <h3>{{ d.person.full_name }}</h3>
        <small>{{ years(d.person.age) }}</small>
      </div>
      <v-btn variant="text" @click="choose(null)">Сменить пассажира</v-btn>
    </div>
    <div class="line rule wrap">
      <h2>Паспорт</h2>
      <v-btn variant="text" prepend-icon="mdi-plus" @click="form = 'doc'">Добавить паспорт</v-btn>
    </div>
    <div class="choices">
      <button
        v-for="doc in d.person.docs"
        :key="doc.passport_id"
        :aria-pressed="d.doc === doc"
        @click="d.doc = doc"
      >
        <span
          ><b>Паспорт {{ mask(doc) }}</b
          ><small>Выдан {{ date(Date.parse(doc.issued_on)) }} · {{ doc.issued_by }}</small></span
        ><v-icon>{{ d.doc === doc ? 'mdi-radiobox-marked' : 'mdi-radiobox-blank' }}</v-icon>
      </button>
    </div>
    <small v-if="!d.doc">{{
      d.person.docs.length ? 'Выберите паспорт для оформления билета.' : 'Добавьте паспорт пассажира.'
    }}</small>
  </template>
  <PersonForm
    v-if="form"
    :person="form === 'doc' ? d.person : null"
    @saved="saved"
    @close="form = ''"
  />
</template>
