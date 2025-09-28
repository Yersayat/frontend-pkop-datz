<template>
  <div class="min-h-dvh">
    <TopNav />
    <main class="max-w-5xl mx-auto p-4 sm:p-6">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import TopNav from "./components/TopNav.vue";
</script>
