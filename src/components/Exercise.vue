<!-- Техника движения, схема и переключение вариантов упражнения. -->
<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import ExerciseLabel from "./ExerciseLabel.vue";
import media from "../content/media.json";
const props = defineProps({
  desktop: Boolean,
  move: Object,
  choice: String,
  expanded: Boolean,
});
defineEmits(["toggle", "choose"]);
const { tm } = useI18n();
const exercises = computed(() => tm("gym.exercises"));
const item = computed(() => exercises.value[props.choice]);
const illustration = computed(() => {
  const url = media.assets["image.gym.exercises." + props.choice];
  return url?.startsWith(__SITE_ROOT__ + "assets/images/exercises/")
    ? url.slice(__SITE_ROOT__.length)
    : url;
});
</script>
<template>
  <details
    class="group"
    :class="{ hidden: desktop && !expanded, 'pt-3.75': desktop && expanded }"
    :id="move.id"
    :open="expanded"
  >
    <summary
      class="items-center gap-2.5 mobile:gap-1.5 cursor-pointer py-4 font-bold leading-tight hover:text-accent hover:underline group-open:text-accent group-open:underline after:text-2xl after:leading-none list-none after:content-['+'] after:text-accent group-open:after:content-['−']"
      :class="desktop ? 'hidden' : 'flex'"
      @click.prevent="$emit('toggle')"
    >
      <ExerciseLabel :item="item" :pair="exercises[move.id].pair" />
    </summary>
    <h3
      v-if="desktop"
      class="mt-0 mb-4 text-[clamp(26px,2.4vw,34px)] leading-[1.04] tracking-tighter text-balance"
    >
      {{ item.name }}
    </h3>
    <div
      v-if="move.choices.length > 1"
      class="mb-4.5 flex flex-wrap gap-[clamp(4px,1vw,14px)]"
      role="group"
      :aria-label="$t('gym.variants')"
    >
      <button
        v-for="id in move.choices"
        :key="id"
        type="button"
        class="min-h-12 mobile:min-h-10.5 min-w-0 flex-[1_1_164px] cursor-pointer rounded-full border border-solid border-ink bg-paper px-4 py-2 text-balance wrap-anywhere font-sans text-caption leading-[1.2] font-bold text-ink hover:not-aria-pressed:bg-ink hover:text-paper aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-paper"
        :aria-pressed="choice === id"
        :aria-controls="move.id + '-content'"
        @click="$emit('choose', id)"
      >
        {{ exercises[id].name }}
      </button>
    </div>
    <div
      :id="move.id + '-content'"
      :class="{
        'mb-5': !desktop && move.choices.length > 1,
        '[&>:last-child]:mb-0': desktop || move.choices.length > 1,
      }"
    >
      <img
        v-if="illustration"
        data-content="image.gym.exercises.*"
        :key="choice"
        class="mx-auto mb-4 block h-auto w-full rounded-[14px]"
        :src="illustration"
        width="360"
        height="240"
        :alt="item.alt ?? ''"
      />
      <em
        class="block font-serif text-[23px] leading-[1.17] tracking-[-0.02em] text-accent"
        v-if="item.aside"
        >{{ item.aside }}</em
      >
      <p>{{ item.technique }}</p>
      <p v-if="item.detail">{{ item.detail }}</p>
      <p v-if="item.superset">{{ item.superset }}</p>
    </div>
  </details>
</template>
