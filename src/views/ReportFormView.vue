<template>
  <div v-if="report">
    <h1 class="text-lg font-semibold mb-4">{{ report.title }}</h1>

    <!-- Метаданные -->
    <div class="bg-white border border-border rounded-xl p-4 shadow-card mb-4">
      <div class="flex flex-wrap gap-4">
        <div
            v-for="m in report.meta"
            :key="m.key"
            class="flex-1 min-w-[220px] grid gap-1">
          <label class="text-xs text-muted">{{ m.label }}</label>
          <input
              v-model="meta[m.key]"
              :type="m.type"
              :placeholder="m.placeholder"
              :disabled="!!m.disabled"
          class="border border-border rounded-lg px-3 py-2 text-sm bg-white disabled:bg-gray-50 disabled:text-gray-500" />
        </div>
      </div>
      <p class="text-xs text-muted mt-2">Скопируйте диапазон ячеек в Excel (без заголовков), затем используйте «Вставить».</p>
    </div>

    <DataTransformerPanel
        v-if="Array.isArray(report.transformers) && report.transformers.length"
        :transformers="report.transformers"
        :columns="report.columns"
        @append="appendRows" />

    <!-- Таблица -->
    <EditableTable
        :columns="report.columns"
        v-model="rows"
        @paste="showPaste = true"
        class="mb-4" />

    <div class="flex justify-end">
      <button
          :disabled="sending"
          @click="send"
          class="text-sm px-4 py-2 bg-blue-500 text-white border border-blue-600 rounded-lg hover:bg-blue-600 disabled:opacity-60">
        Отправить
      </button>
    </div>
    <!-- Прогресс/результат -->
    <div v-if="statusText || responseText" class="bg-white border border-border rounded-xl p-4 shadow-card mt-4">
      <div v-if="sending" class="text-sm text-muted">
        Отправка...
        <div class="mt-2 h-2 w-full rounded-full bg-indigo-50 border border-border overflow-hidden relative">
          <div class="absolute h-full w-1/3 -left-1/3 bg-bar animate-[move_1.2s_infinite]"></div>
        </div>
      </div>
      <MessageBar v-if="statusText" :text="statusText" :type="statusType" />
      <pre v-if="responseText" class="mt-2 text-xs border border-dashed border-border rounded-lg p-2 bg-gray-50 max-h-64 overflow-auto whitespace-pre-wrap">{{ responseText }}</pre>
    </div>

    <PasteModal :open="showPaste" @close="showPaste=false" @apply="applyPasted" />
  </div>

  <div v-else>
    <p class="text-sm text-err">Отчёт не найден.</p>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from "vue";
import { useRoute } from "vue-router";
import api from "../services/api";
import EditableTable from "../components/EditableTable.vue";
import PasteModal from "../components/PasteModal.vue";
import MessageBar from "../components/MessageBar.vue";
import DataTransformerPanel from "../components/DataTransformerPanel.vue";
import { getReportByKey } from "../data/reportSchemas";

const route = useRoute();
const report = getReportByKey(route.params.key);

const meta = reactive({});
const rows = ref([]);
const sending = ref(false);
const statusText = ref("");
const statusType = ref("ok");
const responseText = ref("");
const showPaste = ref(false);

onMounted(() => {
  report?.meta?.forEach(m => {
    meta[m.key] = resolveDefault(m);
  });
});

// вычисление значений по умолчанию для meta
function resolveDefault(m) {
  // специальное значение "yesterday" для дат
  if (m.default === "yesterday" && m.type === "date") {
    const d = new Date();
    d.setDate(d.getDate() - 1); // предыдущий день
    return formatDate(d);
  }
  if (typeof m.default === "function") return m.default();
  if (m.default != null) return m.default;

  // дефолты "по-тихому": для дат — сегодня, для текста — пусто
  if (m.type === "date") return formatDate(new Date());
  return "";
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeRow(values) {
  const out = {};
  report.columns.forEach((c, i) => { out[c.key] = values[i] ?? ""; });
  return out;
}

function applyPasted(tsvRows) {
  const newRows = tsvRows.map(normalizeRow);
  rows.value = rows.value.concat(newRows);
  statusType.value = "ok";
  statusText.value = `Добавлено строк: ${tsvRows.length}.`;
  setTimeout(() => (statusText.value = ""), 2000);
}

function appendRows(newRows) {
  console.log(newRows);
  rows.value = rows.value.concat(newRows.map(r => ({ ...r })));
  statusType.value = "ok";
  statusText.value = `Добавлено строк: ${newRows.length}.`;

}

function validateMeta() {
  for (const m of report.meta) {
    const v = (meta[m.key] ?? "").toString().trim();
    if (!v) {
      throw new Error(`Укажите ${m.label}.`);
    }
    if (m.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(v)) {
      throw new Error(`Поле ${m.label}: формат YYYY-MM-DD.`);
    }
  }
}

function buildEndpoint() {
  return report.endpoint({ report_date: meta.report_date, plant_id: meta.plant_id });
}

function buildPayload() {
  if (typeof report.payloadBuilder === "function") {
    return report.payloadBuilder({ meta, rows: rows.value });
  }
  return { ...meta, rows: rows.value };
}

async function send() {
  statusText.value = "";
  responseText.value = "";
  try {
    validateMeta();
    if (!rows.value.length) throw new Error("Нет данных.");
    sending.value = true;

    const url = buildEndpoint();
    const payload = buildPayload();

    const res = await api.post(url, payload, {
      headers: { "Content-Type": "application/json" }
    });

    statusType.value = "ok";
    statusText.value = `Успех${res.status ? ` (${res.status})` : ""}. Данные приняты.`;
    responseText.value = typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2);
  } catch (e) {
    statusType.value = "err";
    const code = e?.data?.error?.code || e?.data?.code || "";
    const suffix = e.status ? ` (${e.status}${code ? `, ${code}` : ""})` : (code ? ` (${code})` : "");
    statusText.value = `Ошибка${suffix}: ${e.message}`;
    responseText.value = e?.data ? JSON.stringify(e.data, null, 2) : "";
  } finally {
    sending.value = false;
  }
}
</script>

<style>
@keyframes move {
  0% { left:-33%; }
  50% { left:50%; }
  100% { left:110%; }
}
</style>
