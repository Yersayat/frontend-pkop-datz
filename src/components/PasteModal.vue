<template>
  <div v-if="open" class="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
    <div class="bg-white border border-border rounded-xl p-4 w-[min(800px,92vw)] shadow-lg">
      <div class="flex items-center justify-between mb-2">
        <strong class="text-sm">Вставка данных из Excel</strong>
        <button class="text-sm px-3 py-1 border border-border rounded-lg hover:bg-gray-50" @click="$emit('close')">Закрыть</button>
      </div>
      <textarea
          v-model="text"
          class="w-full h-56 border border-border rounded-lg p-2 font-mono text-xs"
          placeholder="Вставьте значения (TSV)"></textarea>
      <div class="flex justify-end mt-3">
        <button class="text-sm px-3 py-1.5 border bg-green-500 text-white border-green-600 rounded-lg hover:bg-green-600" @click="apply">Применить</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
const props = defineProps({ open: Boolean });
const emit = defineEmits(["close", "apply"]);
const text = ref("");

watch(() => props.open, (v) => { if (!v) text.value = ""; });

function parseTSV(raw) {
  return raw
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => l.split("\t"));
}
function apply() {
  const rows = parseTSV(text.value);
  if (!rows.length) return;
  emit("apply", rows);
  emit("close");
}
</script>
