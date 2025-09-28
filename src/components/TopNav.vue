<template>
  <header class="border-b border-border bg-white/80 backdrop-blur">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
      <router-link to="/" class="font-semibold text-sm">Отчёты</router-link>
      <div class="flex items-center gap-3">
        <span v-if="auth.user" class="text-sm text-muted"> {{ auth.user.username }} </span>
        <button
            v-if="auth.isAuthenticated"
            @click="onLogout"
            class="text-sm px-3 py-1.5 border border-border rounded-lg hover:bg-gray-50">
          Выйти
        </button>
      </div>
    </div>
  </header>
</template>

<script setup>
import { useRouter } from "vue-router";
import { useAuth } from "../composables/useAuth";

const auth = useAuth();
const router = useRouter();

function onLogout() {
  auth.logout();
  router.push({ name: "login" });
}
</script>
