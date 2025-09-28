<template>
  <div>
    <h1 class="text-lg font-semibold mb-4">Доступные отчёты</h1>

    <p v-if="deniedKey" class="text-sm text-warn mb-3">
      Нет доступа к отчёту: <span class="font-medium">{{ deniedKey }}</span>.
    </p>

    <div v-if="visibleReports.length" class="grid sm:grid-cols-2 gap-4">
      <router-link
          v-for="r in visibleReports"
          :key="r.key"
          :to="{ name:'report', params:{ key:r.key }}"
          class="block bg-white border border-border rounded-xl p-4 shadow-card hover:shadow transition">
        <div class="text-sm font-medium">{{ r.title }}</div>
        <div class="text-xs text-muted mt-1 break-words">/{{ r.key }}</div>
      </router-link>
    </div>

    <div v-else class="text-sm text-muted">
      Для вашего пользователя пока нет доступных отчётов.
    </div>
  </div>
</template>

<script setup>
import { computed } from "vue";
import { useRoute } from "vue-router";
import { REPORTS } from "../data/reportSchemas";
import { useAuth } from "../composables/useAuth";

const auth = useAuth();
const route = useRoute();

const allowed = computed(() => auth.getAllowedReports());
const visibleReports = computed(() => REPORTS.filter(r => allowed.value.includes(r.key)));
const deniedKey = computed(() => route.query.denied || "");
</script>
