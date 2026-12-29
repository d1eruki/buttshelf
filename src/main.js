import { createApp } from "vue";
import { createI18n } from "vue-i18n";
import ru from "./locales/ru.json";
import en from "./locales/en.json";
import App from "./App.vue";
import "buttshelf-type";
import "./styles.css";

let saved;
try {
  saved = localStorage.getItem("buttshelf.locale");
} catch {}
const available = Object.keys(en).length ? ["ru", "en"] : ["ru"];
const locale =
  [saved, ...navigator.languages]
    .map((value) => value?.toLowerCase().split("-")[0])
    .find((value) => available.includes(value)) ?? "ru";

// tm() returns a complete collection, so fill missing nested fields before mounting.
function translated(source, override) {
  if (typeof source === "string") return override ?? source;
  const result = Array.isArray(source) ? [] : {};
  for (const [key, value] of Object.entries(source)) {
    result[key] =
      key === "alt"
        ? (override?.[key] ?? "")
        : translated(value, override?.[key]);
  }
  return result;
}
const messages = { ru, en: locale === "en" ? translated(ru, en) : en };
document.documentElement.lang = locale;
const i18n = createI18n({
  legacy: false,
  locale,
  fallbackLocale: "ru",
  messages,
  // Only named slots supplied by i18n-t can insert markup.
  messageCompiler: (text) => (ctx) =>
    ctx.normalize(
      text
        .split(/(\{\w+\})/g)
        .map((part, index) =>
          index % 2 ? (ctx.named(part.slice(1, -1)) ?? part) : part,
        ),
    ),
});
document.title = i18n.global.t("metadata.title");
createApp(App).use(i18n).mount("#app");
