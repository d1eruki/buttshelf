<!-- Аккордеон недели с упражнениями и днями отдыха. -->
<script setup>
import { computed, nextTick, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { week } from "../data/workouts.js";
import Hero from "./Hero.vue";
import Exercise from "./Exercise.vue";

const props = defineProps({ desktop: Boolean, question: String });
const emit = defineEmits(["select"]);
const { tm } = useI18n();
const gym = computed(() => tm("gym"));
const today = week[(new Date().getDay() + 6) % 7];
const current = ref(today.id);
const selections = reactive({});
const variants = reactive({});

function selected(day) {
  return selections[day.id] || (props.desktop ? day.moves[0].id : null);
}
async function toggleDay(day, event) {
  const button = event.currentTarget;
  emit("select");
  current.value = current.value === day.id ? null : day.id;
  await nextTick();
  if (button.getBoundingClientRect().top < 0)
    button.scrollIntoView({ block: "start", behavior: "instant" });
}
function chooseMove(day, id) {
  emit("select");
  selections[day.id] = !props.desktop && selected(day) === id ? null : id;
}
watch(
  () => props.question,
  (question) => {
    if (question && !props.desktop && current.value)
      selections[current.value] = null;
  },
);
function choice(move) {
  return variants[move.id] || move.id;
}
function label(move) {
  return gym.value.exercises[choice(move)];
}
</script>
<template>
  <section id="gym" class="schedule" :aria-label="gym.week">
    <div v-for="day in week" :key="day.id" class="day">
      <button
        type="button"
        class="day-toggle"
        :aria-current="day.id === today.id ? 'date' : null"
        :aria-expanded="current === day.id"
        :aria-controls="'workout-' + day.id"
        @click="toggleDay(day, $event)"
      >
        {{ gym.days[day.id].name }}
        <span aria-hidden="true">{{ current === day.id ? "−" : "+" }}</span>
      </button>
      <article
        :id="'workout-' + day.id"
        :hidden="current !== day.id"
        :class="{ split: desktop && day.moves }"
        :aria-label="gym.days[day.id].name"
      >
        <template v-if="current === day.id">
          <p v-if="!day.moves" class="rest-tip">{{ gym.days[day.id].tip }}</p>
          <template v-else>
            <header class="flex items-center justify-between flex-wrap">
              <Hero :title="gym.days[day.id].title" />
              <span class="duration">{{ gym.days[day.id].duration }}</span>
            </header>
            <div v-if="desktop" class="exercise-list grid">
              <button
                v-for="move in day.moves"
                :key="move.id"
                type="button"
                :aria-controls="move.id"
                :aria-pressed="selected(day) === move.id"
                @click="chooseMove(day, move.id)"
              >
                <span :data-pair="gym.exercises[move.id].pair">{{
                  label(move).name
                }}</span><b>{{ label(move).count }}</b>
              </button>
            </div>
            <Exercise
              v-for="move in day.moves"
              :key="move.id"
              :move="move"
              :choice="choice(move)"
              :expanded="selected(day) === move.id"
              @toggle="chooseMove(day, move.id)"
              @choose="variants[move.id] = $event"
            />
          </template>
        </template>
      </article>
    </div>
  </section>
</template>
