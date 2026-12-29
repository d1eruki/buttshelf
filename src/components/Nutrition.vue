<!-- Питание, продуктовые находки и ссылки на источники. -->
<script setup>
import { useI18n } from "vue-i18n";
import Hero from "./Hero.vue";
import Calculator from "./Calculator.vue";
const { tm } = useI18n();
</script>
<template>
  <section id="food" aria-labelledby="nutrition-title">
    <div
      class="grid min-h-svh grid-cols-1 content-center justify-items-center -mx-(--gutter) px-(--gutter) overflow-x-clip text-center gap-y-6"
    >
      <Hero
        title-id="nutrition-title"
        :title="$t('food.calculator.title')"
        :intro="$t('food.intro')"
      />
    </div>
    <div class="grid min-h-svh grid-cols-1 content-start py-12 mobile:py-8">
      <Calculator />
      <div class="grid grid-cols-2 gap-x-[6%] mobile:block">
        <article class="mobile:not-first:mt-9">
          <h3
            class="mt-0 mb-6.5 text-[clamp(28px,3vw,41px)] leading-[1.04] tracking-tighter text-balance"
          >
            {{ $t("food.diet.title") }}
          </h3>
          <p v-for="key in ['breakfast', 'dinner', 'nori']" :key="key">
            {{ $t("food.diet." + key) }}
          </p>
          <i18n-t
            keypath="food.diet.sticks.text"
            data-content="food.diet.sticks.text"
            tag="p"
            scope="global"
            ><template #faq
              ><a href="#faq">{{ $t("food.diet.sticks.faq") }}</a></template
            ></i18n-t
          >
          <i18n-t
            keypath="food.diet.portions.text"
            data-content="food.diet.portions.text"
            tag="p"
            scope="global"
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
        <article class="mobile:not-first:mt-9">
          <h3
            class="mt-0 mb-6.5 text-[clamp(28px,3vw,41px)] leading-[1.04] tracking-tighter text-balance"
          >
            {{ $t("food.finds.title") }}
          </h3>
          <p v-for="(item, id) in tm('food.finds.items')" :key="id">
            <strong class="text-accent">{{ item.title }}</strong>
            {{ item.body }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>
