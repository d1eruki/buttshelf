<!-- Питание, продуктовые находки и ссылки на источники. -->
<script setup>
import Hero from "./Hero.vue";
import Calculator from "./Calculator.vue";
</script>
<template>
  <section id="food">
    <div class="hero">
      <Hero id="nutrition-title" :title="$t('food.calculator.title')" />
      <p>{{ $t("food.intro") }}</p>
    </div>
    <Calculator />
    <div class="food-columns grid grid-cols-2">
      <article>
        <h3>{{ $t("food.diet.title") }}</h3>
        <p v-for="key in ['breakfast', 'dinner', 'nori']" :key="key">
          {{ $t("food.diet." + key) }}
        </p>
        <i18n-t keypath="food.diet.sticks.text" tag="p" scope="global"
          ><template #faq
            ><a href="#faq">{{ $t("food.diet.sticks.faq") }}</a></template
          ></i18n-t
        >
        <i18n-t keypath="food.diet.portions.text" tag="p" scope="global"
          ><template #nhs
            ><a
              href="https://www.nhs.uk/live-well/eat-well/how-to-eat-a-balanced-diet/eating-a-balanced-diet/"
              target="_blank"
              rel="noopener noreferrer"
              >{{ $t("food.diet.portions.nhs") }}</a
            ></template
          ></i18n-t
        >
      </article>
      <article>
        <h3>{{ $t("food.finds.title") }}</h3>
        <p v-for="(item, id) in $tm('food.finds.items')" :key="id">
          <strong class="text-accent">{{ item.title }}</strong> {{ item.body }}
        </p>
      </article>
    </div>
  </section>
</template>
