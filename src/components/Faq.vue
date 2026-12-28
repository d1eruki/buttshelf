<!-- Вопросы и таблица пищевой ценности продуктов. -->
<script setup>
import Hero from "./Hero.vue";
const active = defineModel({ type: String, default: null });
</script>
<template>
  <section id="faq">
    <Hero :title="$t('faq.title')" />
    <details
      v-for="key in ['load', 'legs', 'nutrition']"
      :key="key"
      class="note"
      :open="active === key"
    >
      <summary @click.prevent="active = active === key ? null : key">
        {{ $t("faq." + key + ".title") }}
      </summary>
      <template v-if="key === 'load'"
        ><p>{{ $t("faq.load.weight") }}</p>
        <p>{{ $t("faq.load.rest") }}</p></template
      >
      <template v-else-if="key === 'legs'"
        ><p>{{ $t("faq.legs.plan") }}</p>
        <p>{{ $t("faq.legs.aside") }}</p></template
      >
      <template v-else>
        <p>{{ $t("faq.nutrition.intro") }}</p>
        <table class="w-full border-collapse">
          <thead>
            <tr>
              <th
                v-for="(title, id) in $tm('faq.nutrition.columns')"
                :key="id"
                scope="col"
              >
                {{ title }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, id) in $tm('faq.nutrition.rows')" :key="id">
              <th scope="row">{{ row.product }}</th>
              <td
                v-for="field in ['calories', 'protein', 'fat', 'carbs']"
                :key="field"
              >
                {{ row[field] }}
              </td>
            </tr>
          </tbody>
        </table>
      </template>
    </details>
  </section>
</template>
