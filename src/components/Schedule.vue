<!-- Аккордеон тренировок и отдыха с выбором упражнений. -->
<script setup>
import { computed, nextTick, reactive } from "vue";
import { useI18n } from "vue-i18n";
import { workouts } from "../data/workouts.js";
import Hero from "./Hero.vue";
import ExerciseLabel from "./ExerciseLabel.vue";
import Exercise from "./Exercise.vue";

const props = defineProps({
  desktop: Boolean,
  current: String,
  selection: String,
});
const emit = defineEmits(["toggle", "choose"]);
const { tm } = useI18n();
const gym = computed(() => tm("gym"));
const variants = reactive({});

function selected(workout) {
  return props.selection || (props.desktop ? workout.moves[0].id : null);
}
async function toggleWorkout(workout, event) {
  const button = event.currentTarget;
  emit("toggle", "workout", workout.id);
  await nextTick();
  if (button.getBoundingClientRect().top < 0)
    button.scrollIntoView({ block: "start", behavior: "instant" });
}
function choose(move, id) {
  if (choice(move) === id) return;
  variants[move.id] = id;
  emit("choose", id);
}
function choice(move) {
  return variants[move.id] || move.id;
}
</script>
<template>
  <section
    id="gym"
    class="grid min-h-svh grid-cols-1 content-start py-12 mobile:py-8"
    :aria-label="$t('gym.label')"
  >
    <div
      v-for="(workout, index) in workouts"
      :key="workout.id"
      class="border-0 border-b border-solid border-ink/16"
    >
      <header
        class="relative flex w-full items-center justify-between gap-3 cursor-pointer py-[clamp(18px,2.4vw,32px)] text-left text-disclosure/[1.1] font-bold tracking-tighter text-ink [--heading-color:var(--color-ink)] has-aria-expanded:[--heading-color:var(--color-accent)] has-focus-visible:[--heading-color:var(--color-accent)] hover:[--heading-color:var(--color-accent)]"
      >
        <Hero
          workout
          :title-id="'title-' + workout.id"
          :title="`(${index + 1}) ${gym.workouts[workout.id].title}`"
        />
        <button
          :aria-labelledby="'title-' + workout.id"
          type="button"
          class="absolute inset-0 flex w-full cursor-pointer items-center justify-end border-0 bg-transparent p-0 [font:inherit] text-(--heading-color)"
          :aria-expanded="current === workout.id"
          :aria-controls="'workout-' + workout.id"
          @click="toggleWorkout(workout, $event)"
        >
          <span class="font-normal" aria-hidden="true">{{
            current === workout.id ? "−" : "+"
          }}</span>
        </button>
      </header>
      <article
        :id="'workout-' + workout.id"
        :hidden="current !== workout.id"
        class="pb-7"
        :class="{
          'grid grid-cols-[minmax(0,42fr)_minmax(0,58fr)] items-start gap-x-[clamp(20px,4vw,60px)]':
            desktop && workout.moves && current === workout.id,
        }"
        :aria-labelledby="'title-' + workout.id"
      >
        <template v-if="current === workout.id">
          <p
            v-if="!workout.moves"
            class="m-0 w-fit rounded-xl bg-ink px-4 py-3 text-caption leading-[1.35] text-paper"
          >
            {{ gym.workouts[workout.id].tip }}
          </p>
          <template v-else>
            <span
              class="col-span-full mb-6.5 block text-[clamp(15px,1.4vw,18px)] leading-[1.3] font-bold whitespace-nowrap text-accent"
              >{{ gym.workouts[workout.id].duration }}</span
            >
            <div v-if="desktop" class="grid">
              <button
                v-for="move in workout.moves"
                :key="move.id"
                type="button"
                class="group/list flex items-center gap-2.5 cursor-pointer border-0 bg-transparent px-2.5 py-4.5 text-left font-sans text-[clamp(16px,1.4vw,19px)] leading-[1.2] font-bold tracking-[-0.03em] text-inherit aria-pressed:bg-ink aria-pressed:text-paper hover:not-aria-pressed:inset-ring-2 hover:not-aria-pressed:inset-ring-accent"
                :aria-controls="move.id"
                :aria-pressed="selected(workout) === move.id"
                @click="emit('toggle', 'exercise', move.id, choice(move))"
              >
                <ExerciseLabel
                  :item="gym.exercises[choice(move)]"
                  :pair="gym.exercises[move.id].pair"
                />
              </button>
            </div>
            <Exercise
              v-for="move in workout.moves"
              :key="move.id"
              :desktop="desktop"
              :move="move"
              :choice="choice(move)"
              :expanded="selected(workout) === move.id"
              @toggle="emit('toggle', 'exercise', move.id, choice(move))"
              @choose="choose(move, $event)"
            />
          </template>
        </template>
      </article>
    </div>
  </section>
</template>
