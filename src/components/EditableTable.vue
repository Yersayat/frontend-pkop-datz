<template>
  <div class="border border-border rounded-xl bg-white shadow-card">
    <div class="p-3 border-b border-border flex items-center gap-2">
      <button class="text-sm px-3 py-1.5 border bg-green-500 text-white border-green-600 rounded-lg hover:bg-green-600" @click="$emit('paste')">Вставить</button>
      <button class="text-sm px-3 py-1.5 border border-border rounded-lg hover:bg-gray-50" @click="clearTable">Очистить</button>
      <span class="text-sm text-muted" v-if="localRows.length">Строк: {{ localRows.length }}</span>
    </div>

    <div class="overflow-x-auto">
      <table class="min-w-[900px] text-sm">
        <thead class="sticky top-0 bg-gray-50">
        <tr>
          <th v-for="c in columns" :key="c.key" class="border border-border text-left font-medium p-2">
            {{ c.label }}
          </th>
        </tr>
        </thead>
        <tbody>
        <tr v-for="(r, ri) in localRows" :key="ri">
          <td v-for="c in columns" :key="c.key" class="border border-border p-1 align-top">
            <input
                :value="stringify(r[c.key])"
                type="text"
                class="w-full border border-gray-200 rounded-md px-2 py-1 text-sm"
                @input="onCellInput(ri, c.key, $event.target.value, c.type)"
            />
          </td>
        </tr>
        <tr v-if="!localRows.length">
          <td :colspan="columns.length" class="p-6 text-center text-sm text-muted">
            Нет данных. Вставьте из Excel (TSV) или добавьте строки программно.
          </td>
        </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import {ref, watch} from "vue";

const props = defineProps({
  columns: {type: Array, required: true},  // [{ key, label, type }]
  modelValue: {type: Array, default: () => []}
});
const emit = defineEmits(["update:modelValue", "paste", "cleared"]);

// локальная копия без двустороннего вотчинга
const localRows = ref([]);

// синхронизация пропса в локалку (без эмита назад)
watch(
    () => props.modelValue,
    (v) => {
      localRows.value = (v || []).map((r) => ({...r}));
    },
    {immediate: true, deep: true}
);

function stringify(v) {
  return v ?? "";
}

// единая точка изменения + эмит наружу (нет рекурсии)
function onCellInput(ri, key, raw, type) {
  const next = localRows.value.map((r, i) =>
      i === ri ? {...r, [key]: coerce(type, raw)} : r
  );
  localRows.value = next;
  emit("update:modelValue", next.map(r => ({...r})));
}

function coerce(type, raw) {
  if (type === "number") {
    if (raw === undefined || raw === null || String(raw).trim() === "") return 0;
    const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
    return Number.isFinite(n) ? n : 0;
  }
  return raw ?? "";
}

function clearTable() {
  localRows.value = [];
  emit("update:modelValue", []);
  emit("cleared");
}
</script>
