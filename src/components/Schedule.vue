<!-- Выбор дня, подсказки об отдыхе и активное упражнение. -->
<script setup>
import { computed, ref, reactive, watch, onUnmounted, nextTick } from "vue";
import { useI18n } from "vue-i18n";
import { week } from "../data/workouts.js";
import Hero from "./Hero.vue";
import Exercise from "./Exercise.vue";
const props = defineProps({ desktop: Boolean, question: String });
const emit = defineEmits(["select"]);
const { tm } = useI18n();
const gym = computed(() => tm("gym"));
const today = (new Date().getDay() + 6) % 7;
const first =
  week.slice(today).find((d) => d.moves) || week.find((d) => d.moves);
const current = ref(first);
const selected = ref(props.desktop ? first.moves[0].id : null);
const variants = reactive({});
const previous = reactive({});
const tip = ref(null);
const popup = ref(null);
const strip = ref(null);
function chooseDay(day) {
  if (!day.moves) return;
  tip.value = null;
  emit("select");
  current.value = day;
  selected.value = props.desktop ? previous[day.id] || day.moves[0].id : null;
}
function chooseMove(id) {
  emit("select");
  selected.value = !props.desktop && selected.value === id ? null : id;
  previous[current.value.id] = selected.value;
}
watch(
  () => props.question,
  (q) => {
    if (q && !props.desktop) selected.value = null;
  },
);
watch(
  () => props.desktop,
  (wide) => {
    if (wide && !selected.value) selected.value = current.value.moves[0].id;
  },
);
function choice(move) {
  return variants[move.id] || move.id;
}
function label(move) {
  return gym.value.exercises[choice(move)];
}
async function showTip(day, event) {
  if (day.moves) return;
  const button = event.currentTarget;
  const pointer = event.pointerType === "mouse";
  if (event.type.startsWith("pointer") && !pointer) return;
  if (event.type === "focus" && !button.matches(":focus-visible")) return;
  if (event.type === "pointermove" && tip.value !== day.id) return;
  tip.value = day.id;
  await nextTick();
  if (tip.value !== day.id) return;
  const el = popup.value;
  const rect = button.getBoundingClientRect();
  const x = pointer
    ? event.clientX + 12
    : rect.left + (rect.width - el.offsetWidth) / 2;
  el.style.left =
    Math.max(8, Math.min(x, innerWidth - el.offsetWidth - 8)) + "px";
  el.style.top =
    (rect.bottom + 10 + el.offsetHeight <= innerHeight - 8
      ? rect.bottom + 10
      : Math.max(8, rect.top - el.offsetHeight - 10)) + "px";
}
function activate(day, event) {
  if (day.moves) return chooseDay(day);
  if (event.pointerType === "mouse") return;
  if (tip.value === day.id) tip.value = null;
  else showTip(day, event);
}
function hide() {
  tip.value = null;
}
function outside(e) {
  if (!strip.value.contains(e.target)) hide();
}
function escape(e) {
  if (e.key === "Escape") hide();
}
const events = {
  scroll: hide,
  resize: hide,
  keydown: escape,
  pointerdown: outside,
};
for (const [key, handler] of Object.entries(events))
  window.addEventListener(key, handler);
onUnmounted(() => {
  for (const [key, handler] of Object.entries(events))
    window.removeEventListener(key, handler);
});
</script>
<template>
  <section id="gym">
    <Hero :title="gym.title" />
    <div
      ref="strip"
      class="week grid grid-cols-7"
      role="group"
      :aria-label="gym.week"
    >
      <button
        v-for="(day, index) in week"
        :key="day.id"
        type="button"
        :aria-label="gym.days[day.id].name"
        :aria-current="index === today ? 'date' : null"
        :aria-controls="day.moves ? 'workout' : null"
        :aria-pressed="day.moves ? current.id === day.id : null"
        :aria-disabled="day.moves ? null : true"
        :aria-describedby="tip === day.id ? 'rest-' + day.id : null"
        @click="activate(day, $event)"
        @pointerenter="showTip(day, $event)"
        @pointermove="showTip(day, $event)"
        @pointerleave="$event.pointerType === 'mouse' && hide()"
        @focus="showTip(day, $event)"
        @blur="tip === day.id && hide()"
      >
        {{ gym.days[day.id].short }}
      </button>
    </div>
    <p
      v-if="tip"
      :id="'rest-' + tip"
      ref="popup"
      role="tooltip"
      class="rest-tip"
    >
      {{ gym.days[tip].tip }}
    </p>
    <div id="workout" class="schedule" aria-live="polite">
      <article
        :key="current.id"
        :id="'workout-' + current.id"
        :class="{ split: desktop }"
        :aria-label="gym.days[current.id].name"
      >
        <h3 class="flex items-baseline justify-between flex-wrap">
          {{ gym.days[current.id].title
          }}<span class="duration">{{ gym.days[current.id].duration }}</span>
        </h3>
        <div v-if="desktop" class="exercise-list grid">
          <button
            v-for="move in current.moves"
            :key="move.id"
            type="button"
            :aria-controls="move.id"
            :aria-pressed="selected === move.id"
            @click="chooseMove(move.id)"
          >
            <span :data-pair="gym.exercises[move.id].pair">{{
              label(move).name
            }}</span><b>{{ label(move).count }}</b>
          </button>
        </div>
        <Exercise
          v-for="move in current.moves"
          :key="move.id"
          :move="move"
          :choice="choice(move)"
          :expanded="selected === move.id"
          @toggle="chooseMove(move.id)"
          @choose="variants[move.id] = $event"
        />
      </article>
    </div>
  </section>
</template>
