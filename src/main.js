import { createApp } from "vue";
import { createI18n } from "vue-i18n";
import ru from "./locales/ru.json";
import en from "./locales/en.json";
import App from "./App.vue";
import "buttshelf-type";
import "./styles.css";
const i18n = createI18n({
  legacy: false,
  locale: "ru",
  fallbackLocale: "ru",
  messages: { ru, en },
});
createApp(App).use(i18n).mount("#app");
