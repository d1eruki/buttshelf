<!-- Название упражнения, повторения и подпись суперсета. -->
<script setup>
defineProps({ item: { type: Object, required: true }, pair: String });
</script>
<template>
  <span class="flex-1 wrap-anywhere"
    ><span
      v-if="pair"
      class="mb-1.25 block text-xs leading-[1.3] font-bold tracking-[0.04em] uppercase text-accent group-aria-pressed/list:text-paper"
      >{{ pair }}</span
    >{{ item.name }}</span
  ><b
    class="max-w-[37%] text-sm leading-[inherit] tabular-nums text-accent group-aria-pressed/list:text-paper in-[button]:text-right in-[button]:tracking-normal"
    >{{ item.count }}</b
  >
</template>
