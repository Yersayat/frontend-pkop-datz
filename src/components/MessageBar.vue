<template>
  <p v-if="text" :class="['text-sm my-2',
    type==='ok' && 'text-ok',
    type==='err' && 'text-err',
    type==='warn' && 'text-warn'
  ]">
    {{ text }}
  </p>
</template>

<script setup>
defineProps({
  text: { type: String, default: "" },
  type: { type: String, default: "ok" } // ok | err | warn
});
</script>
