<!-- Вопросы и таблица пищевой ценности продуктов. -->
<script setup>
import { useI18n } from "vue-i18n";
import Hero from "./Hero.vue";
defineProps({ active: String });
defineEmits(["toggle"]);
const { tm } = useI18n();
</script>
<template>
  <section id="faq" aria-labelledby="faq-title">
    <div
      class="grid min-h-svh grid-cols-1 content-center justify-items-center -mx-(--gutter) px-(--gutter) overflow-x-clip text-center gap-y-6"
    >
      <Hero title-id="faq-title" :title="$t('faq.title')" />
    </div>
    <div class="grid min-h-svh grid-cols-1 content-start py-12 mobile:py-8">
      <details
        v-for="key in ['load', 'legs', 'nutrition']"
        :key="key"
        class="group border-0 border-b border-solid border-ink/16 open:pb-7 [&>p]:max-w-[74ch] [&>p:nth-child(2)]:mt-0 [&>p:last-child]:mb-0"
        :open="active === key"
      >
        <summary
          class="flex w-full items-center justify-between gap-3 cursor-pointer py-[clamp(18px,2.4vw,32px)] text-left text-disclosure/[1.1] font-bold tracking-tighter text-ink list-none after:content-['+'] after:text-accent group-open:after:content-['−'] hover:text-accent group-open:text-accent after:font-normal"
          @click.prevent="$emit('toggle', key)"
        >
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
          <table
            class="w-full max-w-[74ch] border-collapse text-[clamp(14px,2vw,16px)] tabular-nums"
          >
            <thead>
              <tr>
                <th
                  v-for="(title, id) in tm('faq.nutrition.columns')"
                  :key="id"
                  class="px-1 py-2.5 text-right align-top whitespace-nowrap first:pl-0 first:text-left first:whitespace-normal first:wrap-anywhere"
                  scope="col"
                >
                  {{ title }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, id) in tm('faq.nutrition.rows')" :key="id">
                <th
                  class="py-2.5 pr-1 pl-0 text-left align-top font-normal wrap-anywhere"
                  scope="row"
                >
                  {{ row.product }}
                </th>
                <td
                  class="px-1 py-2.5 text-right align-top whitespace-nowrap"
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
    </div>
  </section>
</template>
