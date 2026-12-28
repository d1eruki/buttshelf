<!-- Секции страницы и общее поведение раскрывающихся блоков. -->
<script setup>
import { ref, onUnmounted } from "vue";
import Hero from "./components/Hero.vue";
import Schedule from "./components/Schedule.vue";
import Nutrition from "./components/Nutrition.vue";
import Faq from "./components/Faq.vue";
const viewport = window.matchMedia("(min-width: 781px)");
const desktop = ref(viewport.matches);
const question = ref(null);
function resize() {
  desktop.value = viewport.matches;
  question.value = null;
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
    <section id="hero" class="hero">
      <Hero :title="$t('hero.title')" primary />
      <p>{{ $t("hero.intro") }}</p>
    </section>
    <Schedule
      :desktop="desktop"
      :question="question"
      @select="question = null"
    />
    <Nutrition />
    <Faq v-model="question" />
  </main>
  <footer class="text-right py-6">
    <a href="#top">{{ $t("footer.top") }}</a>
  </footer>
</template>
