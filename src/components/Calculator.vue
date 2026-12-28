<!-- Расчёт КБЖУ с проверкой полей и локальным сохранением. -->
<script setup>
import { computed, reactive, ref } from "vue";
import { useI18n } from "vue-i18n";
const { tm } = useI18n();
const copy = computed(() => tm("food.calculator"));
const storageKey = "buttshelf.nutrition";
const defaults = {
  sex: "female",
  age: "",
  height: "",
  weight: "",
  activity: "low",
  goal: "maintain",
};
const fields = reactive({ ...defaults });
const canReset = computed(() =>
  Object.keys(defaults).some((key) => fields[key] !== defaults[key]),
);
const activityHint = computed(() => copy.value.hints[fields.activity]);
const storageError = ref(false);
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  for (const key of Object.keys(fields)) {
    const options = copy.value.fields[key].options;
    const value = saved?.[key];
    if (
      typeof value === "string" &&
      (!options || Object.hasOwn(options, value))
    )
      fields[key] = value;
  }
} catch {
  // Local files can have storage disabled.
}
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(fields));
    storageError.value = false;
  } catch {
    storageError.value = true;
  }
}
function reset() {
  Object.assign(fields, defaults);
  try {
    localStorage.removeItem(storageKey);
    storageError.value = false;
  } catch {
    storageError.value = true;
  }
}
// Health Canada adult EER: intercept, age, height and weight coefficients.
const equations = {
  female: {
    inactive: [584.9, -7.01, 5.72, 11.71],
    low: [575.77, -7.01, 6.6, 12.14],
    active: [710.25, -7.01, 6.54, 12.34],
    veryActive: [511.83, -7.01, 9.07, 12.56],
  },
  male: {
    inactive: [753.07, -10.83, 6.5, 14.1],
    low: [581.47, -10.83, 8.3, 14.94],
    active: [1004.82, -10.83, 6.52, 15.91],
    veryActive: [-517.88, -10.83, 15.61, 19.11],
  },
};

const limits = { age: [19, 120], height: [80, 260], weight: [25, 500] };
const result = computed(() => {
  const numbers = {},
    invalid = {};
  const errors = copy.value.errors;
  for (const [name, [min, max]] of Object.entries(limits)) {
    const raw = fields[name].trim().replace(",", ".");
    const value = Number(raw);
    const valid =
      /^\d+(\.\d+)?$/.test(raw) &&
      value >= min &&
      value <= max &&
      (name !== "age" || Number.isInteger(value));
    invalid[name] = Boolean(raw) && !valid;
    if (valid) numbers[name] = value;
  }
  const { age, height, weight } = numbers;
  const { sex, activity, goal } = fields;
  const error = Object.keys(invalid).find((key) => invalid[key]);
  if (!age || !height || !weight)
    return { invalid, message: error ? errors[error] : "" };
  const [base, a, h, w] = equations[sex][activity];
  const maintenance = base + a * age + h * height + w * weight;
  const calories = maintenance * { lose: 0.9, maintain: 1, gain: 1.05 }[goal];
  const protein = 1.6 * weight;
  const fat = (calories * 0.3) / 9;
  const carbs = (calories * 0.7 - protein * 4) / 4;
  if (goal === "lose" && weight / (height / 100) ** 2 < 18.5)
    return { invalid, message: errors.lowWeight };
  if (carbs <= 0 || calories < 1000)
    return { invalid, message: errors.invalid };
  return {
    invalid,
    values: { calories, protein, fat, carbs },
    message: storageError.value ? errors.storage : "",
  };
});
</script>
<template>
  <form
    class="nutrition"
    aria-labelledby="nutrition-title"
    autocomplete="off"
    @submit.prevent
    @reset.prevent="reset"
  >
    <p>{{ copy.intro }}</p>
    <div class="parameters grid grid-cols-4 gap-4">
      <label v-for="(field, key) in copy.fields" :key="key"
        >{{ field.label
        }}<select
          v-if="field.options"
          v-model="fields[key]"
          :name="key"
          :aria-describedby="
            key === 'activity' && activityHint ? 'activity-help' : null
          "
          @change="save"
        >
          <option
            v-for="(label, value) in field.options"
            :key="value"
            :value="value"
          >
            {{ label }}
          </option></select
        ><input
          v-else
          v-model="fields[key]"
          :name="key"
          :inputmode="key === 'age' ? 'numeric' : 'decimal'"
          required
          :placeholder="field.placeholder"
          :aria-invalid="result.invalid[key]"
          @input="save"
      /></label>
    </div>
    <p v-if="activityHint" id="activity-help">{{ activityHint }}</p>
    <output class="grid grid-cols-4 text-center" aria-atomic="true"
      ><span v-for="(title, key) in copy.result" :key="key"
        >{{ title
        }}<strong>{{
          result.values ? Math.round(result.values[key]) : "?"
        }}</strong></span
      ></output
    >
    <div class="feedback flex items-center justify-between text-accent">
      <span role="status">{{ result.message }}</span><button
        type="reset"
        :disabled="!canReset"
      >
        {{ copy.reset }}
      </button>
    </div>
    <i18n-t keypath="food.calculator.text" scope="global" tag="small">
      <template #eer
        ><a
          href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html"
          >{{ copy.eer }}</a
        ></template
      >
      <template #protein
        ><a href="https://pubmed.ncbi.nlm.nih.gov/28698222/">{{
          copy.protein
        }}</a></template
      >
    </i18n-t>
  </form>
</template>
