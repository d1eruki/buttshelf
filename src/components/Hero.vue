<!-- Объёмный заголовок и вводный текст раздела. -->
<script setup>
defineProps({
  title: { type: String, required: true },
  primary: Boolean,
  workout: Boolean,
  intro: String,
  titleId: String,
});
// Each element paints two consecutive layers with its pseudo-elements.
const layers = Array.from({ length: 30 }, (_, i) => ({
  "--start": (0.108 * (2 * i + 1)) / 60 + "em",
  "--end": (0.108 * (2 * i + 2)) / 60 + "em",
}));
</script>
<template>
  <component
    :is="primary ? 'h1' : 'h2'"
    :id="titleId"
    class="m-0 font-display font-normal tracking-normal text-paper text-balance"
    :class="
      workout
        ? 'max-w-[calc(100%-1em)] text-left wrap-anywhere text-[clamp(30px,5vw,64px)] leading-[1.02] mobile:text-[9vw]'
        : [
            '@container -rotate-8 text-center whitespace-nowrap text-[1em] leading-none',
            primary
              ? 'row-start-2 w-[min(92%,133svh)]'
              : 'w-[min(100%,145svh)]',
            'has-[>span:nth-child(3)]:w-[min(100%,92svh)] has-[>span:nth-child(3)]:mb-[min(6vw,6svh)]',
          ]
    "
  >
    <span
      v-for="(line, index) in title.split('\n')"
      :key="index"
      class="block pr-[0.15em]"
      :class="{
        'text-[12.3cqi] last:text-[24.6cqi] last:mt-[1.8cqi] last:pb-[0.18em]':
          !workout,
      }"
      ><template v-for="(part, i) in intro ? [line] : line.split(' ')" :key="i"
        >{{ index || i ? " " : ""
        }}<span class="heading-part relative isolate inline-block max-w-full"
          >{{ part
          }}<span
            v-for="(layer, step) in layers"
            :key="step"
            class="heading-shadow absolute inset-0 -z-1 pointer-events-none select-none text-[color:var(--heading-color,var(--color-accent))]"
            aria-hidden="true"
            :data-text="part"
            :style="layer"
          ></span></span></template
    ></span>
  </component>
  <p
    v-if="intro"
    class="m-0 max-w-[40ch] text-balance font-serif text-[clamp(20px,2vw,27px)] leading-[1.15] tracking-tight italic"
    :class="{ 'row-start-3': primary }"
  >
    {{ intro }}
  </p>
</template>
