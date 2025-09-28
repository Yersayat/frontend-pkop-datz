// src/data/reportSchemas.js
// Определения отчётов. Каждый отчёт описывается схемой.
// Добавляйте новые записи в массив REPORTS.

export const REPORTS = [
  // 1) Поставка сырья — дневной
  {
    key: "crude-supply-daily",
    title: "Поставка сырья ",
    meta: [
      {
        key: "plant_id",
        label: "Идентификатор предприятия (plant_id)",
        type: "text",
        placeholder: "например, ANPZ",
        default: "PKOP",
        disabled: true
      },
      {
        key: "report_date",
        label: "Дата отчёта (report_date)",
        type: "date",
        default: "yesterday"
      }
    ],
    columns: [
      { key: "producer_name", label: "Наименование недропользователей РК", type: "string" },
      { key: "supplier_name", label: "Наименование поставщиков на  НПЗ РК", type: "string" },
      { key: "supply_plan_month", label: "План на месяц", type: "number" },
      { key: "supply_plan_to_date", label: "План на текущую дату", type: "number" },
      { key: "supply_actual_daily", label: "Факт за сутки", type: "number" },
      { key: "supply_actual_to_date", label: "Факт на текущую дату", type: "number" },
      { key: "deviation_tonnes", label: "откл., тыс. тонн ", type: "number" },
      { key: "deviation_percent", label: "откл., %", type: "number" },
      { key: "confirmed_crude_volume", label: "Объем нефти, подтвержден-ный недрополь-зователями", type: "number" },
      { key: "mne_approved_schedule", label: "Отклонение между графиком и подтвержденным объемом", type: "number" },
      { key: "plan_primary", label: "План основной", type: "number" },
      { key: "plan_additional", label: "План дополнительный", type: "number" },
      { key: "plan_total", label: "План всего", type: "number" },
      { key: "note", label: "Примечание", type: "string" }
    ],
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/crude-supply/daily?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,
    payloadBuilder: ({ meta, rows }) => {
      const coerce = (type, raw) => {
        if (type === "number") {
          if (raw === undefined || raw === null || String(raw).trim() === "") return 0;
          const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
          return Number.isFinite(n) ? n : 0;
        }
        return (raw ?? "").toString();
      };
      const columns = [
        "producer_name","supplier_name",
        "supply_plan_month","supply_plan_to_date",
        "supply_actual_daily","supply_actual_to_date",
        "deviation_tonnes","deviation_percent",
        "confirmed_crude_volume","mne_approved_schedule",
        "plan_primary","plan_additional","plan_total","note"
      ];
      const typed = rows.map((r) => {
        const out = {};
        columns.forEach((k) => {
          const isString = ["note","producer_name","supplier_name"].includes(k);
          out[k] = coerce(isString ? "string" : "number", r[k]);
        });
        return out;
      });
      return {
        plant_id: meta.plant_id,
        report_date: meta.report_date,
        rows: typed
      };
    }
  },

  // 3) Остатки на конец суток — дневной (НОВЫЙ)
  // Спецификация: GET /stocks/closing?date=[date]
  // Нормализованный вид строки = продукт:
  // {
  //   "row_no": 1,
  //   "supplier_name": null,
  //   "product_code": "A92",
  //   "product_name": "Бензин АИ-92",
  //   "stock_closing_qty": 1234.5,
  //   "uom": "t"
  // }

  {
    key: "stocks-closing-daily",
    title: "Остатки нефтепродуктов",
    meta: [
      {
        key: "plant_id",
        label: "plant_id",
        type: "text",
        default: "PKOP",
        disabled: true
      },
      {
        key: "report_date",
        label: "Дата отчёта (report_date)",
        type: "date",
        default: "yesterday"
      }
    ],
    columns: [
      { key: "row_no", label: "№", type: "number" },
      { key: "supplier_name", label: "Поставщики нефти", type: "string" }, // пустое -> null
      { key: "product_code", label: "Код продукта", type: "string" },
      { key: "product_name", label: "Наименование продукта", type: "string" },
      { key: "stock_closing_qty", label: "Остатки", type: "number" },
      { key: "uom", label: "Ед. изм.", type: "string" } // по умолчанию "t"
    ],
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/stocks/closing?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,
    payloadBuilder: ({ meta, rows }) => {
      const toNumber = (raw, def = 0) => {
        if (raw === undefined || raw === null || String(raw).trim() === "") return def;
        const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
        return Number.isFinite(n) ? n : def;
      };
      const toInt = (raw, def = null) => {
        const n = parseInt(String(raw).replace(/[^\d-]/g, ""), 10);
        return Number.isFinite(n) ? n : def;
      };
      const toStringOrNull = (raw) => {
        const s = (raw ?? "").toString().trim();
        return s === "" ? null : s;
      };
      const toStringOrDefault = (raw, def) => {
        const s = (raw ?? "").toString().trim();
        return s === "" ? def : s;
      };

      const typed = rows.map((r, idx) => ({
        row_no: toInt(r.row_no, idx + 1),
        supplier_name: toStringOrNull(r.supplier_name),
        product_code: toStringOrDefault(r.product_code, ""),
        product_name: toStringOrDefault(r.product_name, ""),
        stock_closing_qty: toNumber(r.stock_closing_qty, 0),
        uom: toStringOrDefault(r.uom, "t")
      }));

      return {
        plant_id: meta.plant_id,
        report_date: meta.report_date,
        rows: typed
      };
    }
  },
  {
    key: "processing-monthly",
    title: "Информация по переработке сырья на НПЗ",
    meta: [
      {
        key: "plant_id",
        label: "plant_id",
        type: "text",
        default: "PKOP",
        disabled: true
      },
      {
        key: "report_date",          // используется в query (?date=...), сервер сам поймёт месяц
        label: "Дата отчёта (report_date)",
        type: "date",
        default: "yesterday"
      },
    ],
    columns: [
      { key: "producer_name", label: "Наименование недропользователей РК", type: "string" },
      { key: "supplier_name", label: "Наименование поставщиков нефти", type: "string" },

      { key: "months_jan_fact_tonnes", label: "Январь", type: "number" },
      { key: "months_feb_fact_tonnes", label: "Февраль", type: "number" },
      { key: "months_mar_fact_tonnes", label: "Март", type: "number" },
      { key: "months_apr_fact_tonnes", label: "Апрель", type: "number" },
      { key: "months_may_fact_tonnes", label: "Май", type: "number" },
      { key: "months_jun_fact_tonnes", label: "Июнь", type: "number" },
      { key: "months_jul_fact_tonnes", label: "Июль", type: "number" },
      { key: "months_aug_fact_tonnes", label: "Август", type: "number" },
      { key: "months_sep_fact_tonnes", label: "Сентябрь", type: "number" },
      { key: "months_oct_fact_tonnes", label: "Октябрь", type: "number" },
      { key: "months_nov_fact_tonnes", label: "Ноябрь", type: "number" },
      { key: "months_dec_fact_tonnes", label: "Декабрь", type: "number" },

      { key: "total_fact_tonnes", label: "ИТОГО", type: "number" }
    ],
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/processing/monthly?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,
    payloadBuilder: ({ meta, rows }) => {
      const toNumber = (raw, def = 0) => {
        if (raw === undefined || raw === null || String(raw).trim() === "") return def;
        const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
        return Number.isFinite(n) ? n : def;
      };
      const toString = (raw) => (raw ?? "").toString();

      const monthKeys = [
        ["jan","months_jan_fact_tonnes"],
        ["feb","months_feb_fact_tonnes"],
        ["mar","months_mar_fact_tonnes"],
        ["apr","months_apr_fact_tonnes"],
        ["may","months_may_fact_tonnes"],
        ["jun","months_jun_fact_tonnes"],
        ["jul","months_jul_fact_tonnes"],
        ["aug","months_aug_fact_tonnes"],
        ["sep","months_sep_fact_tonnes"],
        ["oct","months_oct_fact_tonnes"],
        ["nov","months_nov_fact_tonnes"],
        ["dec","months_dec_fact_tonnes"]
      ];

      return {
        plant_id: meta.plant_id,
        report_date: meta.report_date,
        rows: rows.map(r => {
          const months = {};
          for (const [mKey, flatKey] of monthKeys) {
            months[mKey] = { fact_tonnes: toNumber(r[flatKey]) };
          }
          const sum = Object.values(months).reduce((acc, m) => acc + (m.fact_tonnes || 0), 0);
          const total = toNumber(r.total_fact_tonnes, sum); // если пусто — посчитаем суммой

          return {
            producer_name: toString(r.producer_name),
            supplier_name: toString(r.supplier_name),
            months,
            total_fact_tonnes: total
          };
        })
      };
    }
  },

  {
    key: "units-utilization-daily",
    title: "Сведения о работе технологических установок",
    meta: [
      {
        key: "plant_id",
        label: "plant_id",
        type: "text",
        default: "PKOP",
        disabled: true
      },
      {
        key: "report_date",
        label: "Дата отчёта (report_date)",
        type: "date",
        default: "yesterday"
      }
    ],
    columns: [
      { key: "unit_name",              label: "Наименование",              type: "string" },
      { key: "design_capacity",        label: "Проектная мощность",        type: "number" },
      { key: "achieved_capacity_max",  label: "Достигнутая мощность - макс",  type: "number" },
      { key: "achieved_capacity_min",  label: "Достигнутая мощность - мин",  type: "number" },
      { key: "spiral_load",            label: "Загрузка по Spiral",            type: "number" },
      { key: "productivity",           label: "Производительность",           type: "number" },
      { key: "productivity_pct",       label: "(+/-) от плана Spiral",       type: "number" },
      { key: "status",                 label: "Статус",                 type: "string" }
    ],
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/units/utilization?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,
    payloadBuilder: ({ meta, rows }) => {
      const toNumber = (raw, def = 0) => {
        if (raw === undefined || raw === null || String(raw).trim() === "") return def;
        const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
        return Number.isFinite(n) ? n : def;
      };
      const toString = (raw) => (raw ?? "").toString();

      return {
        plant_id: meta.plant_id,
        report_date: meta.report_date,
        rows: rows.map(r => ({
          unit_name: toString(r.unit_name),
          design_capacity: toNumber(r.design_capacity),
          achieved_capacity_max: toNumber(r.achieved_capacity_max),
          achieved_capacity_min: toNumber(r.achieved_capacity_min),
          spiral_load: toNumber(r.spiral_load),
          productivity: toNumber(r.productivity),
          productivity_pct: toNumber(r.productivity_pct),
          status: toString(r.status)
        }))
      };
    }
  },
  {
    key: "products-passport-daily",             // можно оставить прежний ключ
    title: "Паспорта по продуктам — по поставщикам (дневной)",
    meta: [
      { key: "plant_id", label: "plant_id", type: "text", default: "PKOP", disabled: true },
      { key: "report_date", label: "Дата отчёта (report_date)", type: "date", default: "yesterday" }
    ],
    // ❗️Таблица теперь ровно такая, как вы хотите
    columns: [
      { key: "product_name",  label: "Наименование продукта",  type: "string" },
      { key: "supplier",      label: "Поставщики нефти",      type: "string" },
      { key: "passport_qty",  label: "Кол-во",  type: "number" },
      { key: "uom",           label: "Ед. изм",           type: "string" }
    ],

    // 🔧 Преобразователь: кнопки продуктов → вставка TSV (Поставщик \t Значение) → много строк без агрегации
    transformers: [
      {
        type: "paste",
        title: "Вставка по продуктам",
        ui: {
          buttons: {
            param: "product",          // выбранный продукт попадёт в params.product
            openOnClick: true,
            options: [
              { label: "АИ-92", value: { product_name: "АИ-92" } },
              { label: "АИ-95", value: { product_name: "АИ-95" } },
              { label: "ДТ",   value: { product_name: "ДТ" } }
            ]
          }
        },
        // ожидаем строки вида: "Standart Petroleum<TAB>183"
        paste: {
          columns: [
            { key: "supplier",     fromCol: 0, type: "string" },
            { key: "passport_qty", fromCol: 1, type: "number" }
          ]
        },
        // Для каждой строки присваиваем product_name и uom, НИКАКОЙ агрегации
        pipeline: [
          { op: "assignFrom", to: "product_name", from: "params.product.product_name" },
          { op: "assign",     to: "uom",          value: "t" }
        ],
        // Оставляем только нужные поля
        output: { pick: ["product_name", "supplier", "passport_qty", "uom"] }
      }
    ],

    // endpoint можно оставить как есть / поменять под себя — тут логика «не по эндпоинту», как просили
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/products/passport?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,

    // Пэйлоад отправляем в ровно таком виде
    payloadBuilder: ({ meta, rows }) => ({
      plant_id: meta.plant_id,
      report_date: meta.report_date,
      rows: rows.map(r => ({
        product_name: String(r.product_name ?? ""),
        supplier: String(r.supplier ?? ""),
        passport_qty: Number(String(r.passport_qty ?? "").replace(",", ".") || 0) || 0,
        uom: String(r.uom ?? "t")
      }))
    })
  },

  {
    key: "names-by-period-daily",
    title: "Значения по наименованиям и периодам — дневной",
    meta: [
      { key: "plant_id", label: "plant_id", type: "text", default: "PKOP", disabled: true },
      { key: "report_date", label: "report_date", type: "date", default: "yesterday" }
    ],
    // Плоская таблица: одна строка = одно имя + один период
    columns: [
      { key: "name",         label: "name",          type: "string" },
      { key: "period_label", label: "period_label",  type: "string" }, // "01-28"
      { key: "value",        label: "value",         type: "number" }
    ],

    transformers: [
      // 1) Вставка наименований. Результат сохраняем как параметр, в таблицу не добавляем.
      {
        type: "paste",
        title: "Вставка наименований",
        ui: {

          pasteButton: { label: "Вставить наименования" } },
        paste: {
          columns: [ { key: "name", fromCol: 0, type: "string" } ],
          // НОВОЕ: сохраняем в param "names", чтобы использовать в шаге 2
          storeAsParam: "names",
          storeField: "name"
        }
      },

      // 2) Для указанного периода вставляем значения, сопоставляя их по порядку с ранее вставленными именами
      {
        type: "paste",
        title: "Вставка значений за период",
        ui: {
          inputs: [
            { key: "start", type: "date", label: "Период с" },
            { key: "end",   type: "date", label: "по" }
          ],
          pasteButton: { label: "Вставить значения" }
        },
        paste: {
          columns: [ { key: "value", fromCol: 0, type: "number" } ] // одна колонка: значение
        },
        // Своя сборка строк: на основе params.names и введённого периода
        toRows: ({ params, inputs, records, helpers }) => {
          const names = (params?.names || []).map(s => String(s).trim()).filter(Boolean);
          const values = (records || []).map(r => helpers.toNumber(r.value, 0));

          const dd = (iso) => {
            const d = new Date(iso);
            if (isNaN(d)) return "";
            return String(d.getDate()).padStart(2, "0");
          };
          const label = `${dd(inputs?.start)}-${dd(inputs?.end)}`;

          const n = Math.min(names.length, values.length);
          const out = [];
          for (let i = 0; i < n; i++) {
            out.push({
              name: names[i],
              period_label: label,
              value: values[i]
            });
          }
          return out;
        },
        output: { pick: ["name", "period_label", "value"] }
      }
    ],

    // Эндпоинт — пример, при необходимости поменяйте
    endpoint: ({ report_date, plant_id }) =>
      `/api/v1/names-by-period?date=${report_date}&plant_id=${encodeURIComponent(plant_id)}`,

    // Преобразуем плоские строки в требуемую вложенную структуру rows[]
    payloadBuilder: ({ meta, rows }) => {
      const toNumber = (raw, def = 0) => {
        if (raw === undefined || raw === null || String(raw).trim() === "") return def;
        const n = parseFloat(String(raw).replace(/\s/g, "").replace(",", "."));
        return Number.isFinite(n) ? n : def;
      };

      const byName = new Map();
      for (const r of rows) {
        const name = String(r.name ?? "").trim();
        const label = String(r.period_label ?? "").trim();
        if (!name || !label) continue;
        const value = toNumber(r.value, 0);

        if (!byName.has(name)) byName.set(name, { name, work_periods: {} });
        byName.get(name).work_periods[label] = { value };
      }

      return {
        plant_id: meta.plant_id,
        report_date: meta.report_date,
        rows: Array.from(byName.values())
      };
    }
  }



];

export function getReportByKey(key) {
  return REPORTS.find(r => r.key === key);
}
