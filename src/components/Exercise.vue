<!-- Техника движения, схема и переключение вариантов упражнения. -->
<script setup>
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import media from "../content/media.json";
const props = defineProps({ move: Object, choice: String, expanded: Boolean });
defineEmits(["toggle", "choose"]);
const { tm } = useI18n();
const exercises = computed(() => tm("gym.exercises"));
const item = computed(() => exercises.value[props.choice]);
</script>
<template>
  <details :id="move.id" :open="expanded">
    <summary @click.prevent="$emit('toggle')">
      <span :data-pair="exercises[move.id].pair">{{ item.name }}</span><b>{{
        item.count
      }}</b>
    </summary>
    <h3 class="exercise-title">
      <span>{{ item.name }}</span><b>{{ item.count }}</b>
    </h3>
    <div
      v-if="move.choices.length > 1"
      class="variants flex flex-wrap"
      role="group"
      :aria-label="$t('gym.variants')"
    >
      <button
        v-for="id in move.choices"
        :key="id"
        type="button"
        :aria-pressed="choice === id"
        :aria-controls="move.id + '-content'"
        @click="$emit('choose', id)"
      >
        {{ exercises[id].name }}
      </button>
    </div>
    <div
      :id="move.id + '-content'"
      :class="{ variant: move.choices.length > 1 }"
    >
      <img
        v-if="media.alt[choice]"
        class="diagram block w-full h-auto"
        :src="media.assets.exercises + '#' + choice"
        width="360"
        height="240"
        :alt="$t(media.alt[choice])"
      />
      <em v-if="item.aside">{{ item.aside }}</em>
      <p>{{ item.technique }}</p>
      <p v-if="item.detail">{{ item.detail }}</p>
      <p v-if="item.superset">{{ item.superset }}</p>
    </div>
  </details>
</template>
