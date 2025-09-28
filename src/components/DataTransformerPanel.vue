<!-- src/components/DataTransformerPanel.vue -->
<template>
  <div v-if="Array.isArray(transformers) && transformers.length" class="mb-4 space-y-4">
    <div
        v-for="(t, idx) in transformers"
        :key="idx"
        class="bg-white border border-border rounded-xl shadow-card">

      <!-- Заголовок -->
      <div class="px-4 py-3 border-b border-border flex items-center justify-between">
        <div class="text-sm font-medium">{{ t.title || defaultTitle(t.type) }}</div>
        <div v-if="lastInfo[idx]" class="text-xs text-muted">{{ lastInfo[idx] }}</div>
      </div>

      <!-- Универсальный UI -->
      <div class="p-3 space-y-3">
        <!-- Кнопки (например, продукты) -->
        <div v-if="t.ui?.buttons?.options?.length" class="flex flex-wrap gap-2">
          <button
              v-for="(opt, i) in t.ui.buttons.options"
              :key="i"
              class="text-sm px-3 py-1.5 border border-border rounded-lg hover:bg-gray-50"
              @click="onButtonClick(idx, t, opt)">
            {{ opt.label ?? opt.name ?? opt.code ?? `Опция ${i+1}` }}
          </button>
        </div>

        <!-- Инпуты (могут отсутствовать) -->
        <div v-if="t.ui?.inputs?.length" class="flex flex-wrap items-end gap-3">
          <div v-for="(input, i) in t.ui.inputs" :key="i" class="grid gap-1">
            <label class="text-xs text-muted">{{ input.label || input.key }}</label>

            <select
                v-if="input.type === 'select'"
                :value="getInput(idx, input.key)"
                @change="setInput(idx, input.key, $event.target.value)"
                class="border border-border rounded-lg px-3 py-2 text-sm bg-white">
              <option v-for="(o, j) in (input.options || [])" :key="j" :value="o.value ?? o">
                {{ o.label ?? o.value ?? o }}
              </option>
            </select>

            <input
                v-else
                :type="input.type || 'text'"
                :placeholder="input.placeholder"
                :value="getInput(idx, input.key)"
                @input="setInput(idx, input.key, $event.target.value)"
                class="border border-border rounded-lg px-3 py-2 text-sm bg-white" />
          </div>
        </div>

        <!-- Кнопка "Вставить" (показываем независимо от наличия инпутов) -->
        <div v-if="t.ui?.pasteButton || t.ui?.showStandalonePaste" class="pt-1">
          <button
              class="text-sm px-3 py-2 border border-border rounded-lg hover:bg-gray-50"
              @click="openPaste(idx, t)">
            {{ t.ui?.pasteButton?.label || 'Вставить' }}
          </button>
        </div>

        <MessageBar v-if="msgs[idx]" :text="msgs[idx].text" :type="msgs[idx].type" />
      </div>

      <!-- Модалка вставки -->
      <PasteModal
          :open="modal.open && modal.ownerIdx === idx"
          @close="modal.open=false"
          @apply="(rows) => onPasteApply(idx, t, rows)" />
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from "vue";
import PasteModal from "./PasteModal.vue";
import MessageBar from "./MessageBar.vue";

const props = defineProps({
  transformers: { type: Array, default: () => [] },
  columns: { type: Array, default: () => [] }
});
const emit = defineEmits(["append"]);

const defaultTitle = (type) => {
  if (type === "paste") return "Преобразователь (вставка)";
  if (type === "productPaste") return "Ввод по продуктам";
  if (type === "periodPaste") return "Ввод по периоду";
  return "Преобразователь";
};

const state  = reactive({});   // локальные параметры/инпуты по индексу трансформера
const shared = reactive({});   // ❗ общий стор параметров между всеми трансформерами панели
const lastInfo = reactive({}); // индекс → строка статуса
const msgs = reactive({});     // индекс → { text, type }
const modal = reactive({ open:false, ownerIdx:-1, conf:null });

// Инициализируем стейт под каждый трансформер
watch(
    () => props.transformers,
    (list) => { (list || []).forEach((_, i) => ensureState(i)); },
    { immediate: true, deep: false }
);

function ensureState(idx) { if (!state[idx]) state[idx] = { inputs: {}, params: {} }; }

// Безопасные геттер/сеттеры
function getInput(idx, key) { return state[idx]?.inputs?.[key] ?? ""; }
function setInput(idx, key, val) { ensureState(idx); state[idx].inputs[key] = val; }

// Утилиты
function toast(idx, text, type="ok") { msgs[idx] = { text, type }; setTimeout(() => { if (msgs[idx]?.text === text) delete msgs[idx]; }, 3000); }
function toNumber(raw, def = 0) { if (raw == null || String(raw).trim()==="") return def; const n=parseFloat(String(raw).replace(/\s/g,"").replace(",", ".")); return Number.isFinite(n)?n:def; }
function toBoolean(v) { if (typeof v==="boolean") return v; const s=String(v).toLowerCase().trim(); return ["1","true","yes","y","да"].includes(s); }
function getByPath(root, path) { return String(path).split(".").reduce((acc,k)=>(acc!=null?acc[k]:undefined), root); }
function setField(obj, key, val) { obj[key] = val; return obj; }
function pick(obj, keys) { const out={}; keys.forEach(k=>{out[k]=obj[k];}); return out; }
function template(str, ctx){ return String(str).replace(/\{\{\s*([^}]+)\s*\}\}/g,(_,e)=>{const v=getByPath(ctx,e.trim());return v==null?"":String(v);}); }

// Адаптер старых типов (оставил без изменений)
function adaptTransformer(t) {
  if (t.type === "paste") return t;
  if (t.type === "productPaste") {
    return {
      type: "paste",
      title: t.title || "Ввод по продуктам",
      ui: {
        buttons: { param: "product", openOnClick: true, options: (t.products || []).map(p => ({ label: p.name ?? p.code, value: p })) },
        pasteButton: { label: "Вставить" }
      },
      paste: { columns: [ { key:"supplier_name", fromCol:0, type:"string" }, { key:"value", fromCol:1, type:"number" } ] },
      pipeline: [
        ...(t.map?.product_code ? [{ op:"assignFrom", to:"product_code", from:`params.product.${t.map.product_code}` }] : []),
        ...(t.map?.product_name ? [{ op:"assignFrom", to:"product_name", from:`params.product.${t.map.product_name}` }] : []),
        ...(t.constants ? Object.entries(t.constants).map(([k,v]) => ({ op:"assign", to:k, value:v })) : [])
      ],
      aggregate: t.supplierField ? null : {
        groupBy: [
          ...(t.map?.product_code ? ["product_code"] : []),
          ...(t.map?.product_name ? ["product_name"] : []),
          ...Object.keys(t.constants || {})
        ],
        metrics: [{ field: t.valueField || "value", from: "value", agg: "sum" }]
      },
      output: { pick: t.supplierField ? [ ...(t.map?.product_code?["product_code"]:[]), ...(t.map?.product_name?["product_name"]:[]), t.supplierField, t.valueField || "value", ...Object.keys(t.constants || {}) ]
            : [ ...(t.map?.product_code?["product_code"]:[]), ...(t.map?.product_name?["product_name"]:[]), t.valueField || "value", ...Object.keys(t.constants || {}) ] },
      toRows: t.toRows
    };
  }
  if (t.type === "periodPaste") {
    return {
      type: "paste",
      title: t.title || "Ввод по периоду",
      ui: { inputs: [ { key:"start", type:"date", label:"Период с" }, { key:"end", type:"date", label:"по" } ], pasteButton: { label:"Вставить" } },
      paste: { columns: t.paste?.columns || [] },
      pipeline: [ ...(t.periodField ? [{ op:"template", to:t.periodField, template:"{{inputs.start}}..{{inputs.end}}" }] : []) ],
      output: { pick: t.output?.pick },
      toRows: t.toRows
    };
  }
  return t;
}

function onButtonClick(idx, conf, opt) {
  ensureState(idx);
  const paramName = conf.ui?.buttons?.param || "selected";
  state[idx].params[paramName] = opt.value ?? opt;
  if (conf.ui?.buttons?.openOnClick !== false) openPaste(idx, conf);
}
function openPaste(idx, conf) { modal.open = true; modal.ownerIdx = idx; modal.conf = conf; }

function onPasteApply(idx, confRaw, rowsAoA) {
  const conf = adaptTransformer(confRaw);
  try {
    ensureState(idx);
    // ❗ объединяем глобальные и локальные параметры (локальные имеют приоритет)
    const mergedParams = { ...shared, ...(state[idx].params || {}) };
    const ctx = { params: mergedParams, inputs: state[idx].inputs || {} };

    // 1) TSV -> записи
    let records = mapPasteRows(rowsAoA, conf.paste);

    // 1.1) storeAsParam: сохраняем и в локальные, и в shared
    const storeParam = conf.paste?.storeAsParam;
    if (storeParam) {
      const storeField = conf.paste?.storeField || (conf.paste?.columns?.[0]?.key ?? "c0");
      const list = records.map(r => r[storeField]).filter(v => String(v ?? "").trim() !== "");
      state[idx].params[storeParam] = list;
      shared[storeParam] = list; // 🔧 вот это и позволяет второму трансформеру увидеть names
      lastInfo[idx] = `Сохранено: ${list.length}`;
      toast(idx, `Сохранено записей: ${list.length}`);
      modal.open = false;
      return;
    }

    // 2) Кастомный toRows — приоритет
    if (typeof conf.toRows === "function") {
      records = conf.toRows({ params: ctx.params, inputs: ctx.inputs, records, helpers: { toNumber, toBoolean, template, pick } }) || [];
    } else {
      // 3) Pipeline
      records = records.map((row) => applyPipeline(row, ctx, conf.pipeline || []));
      // 4) Aggregate
      if (conf.aggregate && conf.aggregate.groupBy?.length && conf.aggregate.metrics?.length) {
        records = aggregateRecords(records, conf.aggregate);
      }
      // 5) Output.pick
      if (conf.output?.pick?.length) {
        records = records.map(r => pick(r, conf.output.pick));
      }
    }

    if (!Array.isArray(records) || !records.length) {
      toast(idx, "Нет валидных данных для добавления", "warn");
      return;
    }

    emit("append", records);
    lastInfo[idx] = `Добавлено строк: ${records.length}`;
    toast(idx, "Готово");
  } catch (e) {
    toast(idx, `Ошибка: ${e?.message || e}`, "err");
  } finally {
    modal.open = false;
  }
}

function mapPasteRows(rowsAoA, pasteConf = {}) {
  const cols = pasteConf.columns || [];
  if (!cols.length) {
    // fallback: c0, c1, ...
    return rowsAoA.map(arr => arr.reduce((acc, v, i) => { acc[`c${i}`] = (v ?? "").toString().trim(); return acc; }, {}))
        .filter(r => Object.values(r).some(v => String(v ?? "").trim() !== ""));
  }
  return rowsAoA
      .map(arr => {
        const row = {};
        cols.forEach(col => {
          const raw = arr[col.fromCol];
          const t = (col.type || "string").toLowerCase();
          let v = raw;
          if (t === "number") v = toNumber(raw, 0);
          else if (t === "boolean") v = toBoolean(raw);
          else v = (raw ?? "").toString().trim();
          row[col.key] = v;
        });
        return row;
      })
      .filter(r => Object.values(r).some(v => String(v ?? "").trim() !== ""));
}

function applyPipeline(row, ctx, steps) {
  let out = { ...row };
  for (const step of steps || []) {
    if (!step?.op) continue;
    switch (step.op) {
      case "assign":     out = setField(out, step.to, step.value); break;
      case "assignFrom": out = setField(out, step.to, getByPath({ row: out, ...ctx }, step.from)); break;
      case "number":     out = setField(out, step.field, toNumber(out[step.field], step.default ?? 0)); break;
      case "string":     out = setField(out, step.field, (out[step.field] ?? "").toString()); break;
      case "template":   out = setField(out, step.to, template(step.template || "", { row: out, ...ctx })); break;
      default: break;
    }
  }
  return out;
}

function aggregateRecords(rows, agg) {
  const keyOf = (r) => JSON.stringify(agg.groupBy.map(k => r[k] ?? null));
  const buckets = new Map();
  for (const r of rows) { const k = keyOf(r); if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(r); }

  const result = [];
  for (const [, arr] of buckets.entries()) {
    const out = {};
    agg.groupBy.forEach(k => { out[k] = arr[0][k]; });
    for (const m of agg.metrics) {
      const from = m.from || m.field;
      const values = arr.map(x => toNumber(x[from], 0));
      let val = 0;
      switch ((m.agg || "sum").toLowerCase()) {
        case "sum":  val = values.reduce((a,b)=>a+b,0); break;
        case "min":  val = Math.min(...values); break;
        case "max":  val = Math.max(...values); break;
        case "avg":
        case "mean": val = values.reduce((a,b)=>a+b,0) / (values.length || 1); break;
        case "count":val = arr.length; break;
        default:     val = values.reduce((a,b)=>a+b,0); break;
      }
      out[m.field] = val;
    }
    result.push(out);
  }
  return result;
}
</script>
