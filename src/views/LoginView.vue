<template>
  <div class="max-w-md mx-auto">
    <h1 class="text-lg font-semibold mb-4">Вход</h1>
    <div class="bg-white border border-border rounded-xl p-4 shadow-card">
      <div class="grid gap-3">
        <div class="grid gap-1">
          <label class="text-xs text-muted">Логин</label>
          <input v-model="username" type="text" class="border border-border rounded-lg px-3 py-2 text-sm" />
        </div>
        <div class="grid gap-1">
          <label class="text-xs text-muted">Пароль</label>
          <input v-model="password" type="password" class="border border-border rounded-lg px-3 py-2 text-sm" />
        </div>
        <MessageBar :text="msg" :type="msgType" />
        <button
            :disabled="loading"
            @click="submit"
            class="text-sm px-4 py-2 border border-border rounded-lg hover:bg-gray-50 disabled:opacity-60">
          Войти
        </button>
        <p class="text-xs text-muted">
          Демо пользователи: <code>admin/admin</code>, <code>planner/planner123</code>, <code>shipper/shipper123</code>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuth } from "../composables/useAuth";
import MessageBar from "../components/MessageBar.vue";

const username = ref("");
const password = ref("");
const msg = ref("");
const msgType = ref("ok");
const loading = ref(false);
const auth = useAuth();
const router = useRouter();
const route = useRoute();

async function submit() {
  msg.value = "";
  try {
    loading.value = true;
    auth.login({username: username.value.trim(), password: password.value.trim()});
    router.replace(route.query.redirect || {name: "reports"});
  } catch (e) {
    msgType.value = "err";
    msg.value = e.message;
  } finally {
    loading.value = false;
  }
}
</script>
