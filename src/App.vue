<!-- Секции страницы и общее поведение раскрывающихся блоков. -->
<script setup>
import { reactive, ref, onUnmounted } from "vue";
import { workouts } from "./data/workouts.js";
import Hero from "./components/Hero.vue";
import Mascot from "./components/Mascot.vue";
import Schedule from "./components/Schedule.vue";
import Nutrition from "./components/Nutrition.vue";
import Faq from "./components/Faq.vue";
const viewport = window.matchMedia("(min-width: 781px)");
const desktop = ref(viewport.matches);
const active = reactive({ workout: workouts[0].id, question: null });
const selections = reactive({});
const mascot = ref(null);

function toggle(group, id, choice = id) {
  const workout = active.workout;
  if (group === "exercise") {
    selections[workout] =
      !desktop.value && selections[workout] === id ? null : id;
  } else {
    active[group] = active[group] === id ? null : id;
  }
  const opened = group === "exercise" ? selections[workout] : active[group];
  if (opened) mascot.value?.respond(group, choice);
  if (group !== "question") active.question = null;
  else if (active.question && !desktop.value && workout)
    selections[workout] = null;
}

function resize() {
  desktop.value = viewport.matches;
  active.question = null;
}
viewport.addEventListener("change", resize);
onUnmounted(() => viewport.removeEventListener("change", resize));
function keepPosition(event) {
  const summary = event.target.closest("summary");
  if (!summary) return;
  const before = summary.getBoundingClientRect().top;
  requestAnimationFrame(() => {
    if (summary.getClientRects().length)
      window.scrollBy({
        top: summary.getBoundingClientRect().top - before,
        behavior: "instant",
      });
  });
}
</script>
<template>
  <main @click.capture="keepPosition">
    <section
      id="hero"
      class="relative grid min-h-svh grid-cols-[min(100%,131svh)] justify-center content-center py-[3svh] [@media(max-height:500px)]:grid-cols-[min(100%,108svh)] justify-items-center -mx-(--gutter) px-(--gutter) overflow-x-clip text-center items-start [&>p]:mt-[min(24px,5svh)]"
    >
      <Mascot ref="mascot" />
      <Hero :title="$t('hero.title')" :intro="$t('hero.intro')" primary />
    </section>
    <Schedule
      :desktop="desktop"
      :current="active.workout"
      :selection="selections[active.workout]"
      @toggle="toggle"
      @choose="mascot?.respond('variant', $event)"
    />
    <Nutrition />
    <Faq :active="active.question" @toggle="toggle('question', $event)" />
  </main>
  <footer class="text-right py-6">
    <a
      class="text-inherit no-underline hover:text-accent hover:underline"
      href="#top"
      >{{ $t("footer.top") }}</a
    >
  </footer>
</template>
