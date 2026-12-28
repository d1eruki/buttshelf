<!-- Заголовок с объёмной обводкой и переносами из словаря. -->
<script setup>
defineProps({ title: { type: String, required: true }, primary: Boolean });
</script>
<template>
  <component :is="primary ? 'h1' : 'h2'"
    ><span v-for="(line, index) in title.split('\n')" :key="index"
      >{{ index ? " " + line : line
      }}<span
        v-for="step in 60"
        :key="step"
        class="heading-shadow"
        aria-hidden="true"
        :data-text="line"
        :style="{ '--offset': (0.108 * step) / 60 + 'em' }"
      ></span></span
  ></component>
</template>
