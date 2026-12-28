import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import ru from "./src/locales/ru.json" with { type: "json" };
import media from "./src/content/media.json" with { type: "json" };
import { networkInterfaces } from "node:os";
import { readFileSync } from "node:fs";

export default defineConfig({
  base: "./",
  server: { host: true },
  plugins: [
    vue(),
    tailwindcss(),
    {
      name: "mobile-url",
      configureServer(server) {
        server.httpServer?.once("listening", () => {
          const port = server.httpServer.address().port;
          for (const [name, addresses] of Object.entries(networkInterfaces())) {
            if (!/^(en|eth|wl|Wi-Fi|Ethernet)/i.test(name)) continue;
            const ipv4 = addresses?.find(
              (a) => a.family === "IPv4" && !a.internal,
            );
            if (ipv4)
              server.config.logger.info(
                `Mobile: http://${ipv4.address}:${port}/`,
              );
          }
        });
      },
    },
    {
      name: "page-title",
      transformIndexHtml(html) {
        return html.replace("%PAGE_TITLE%", () =>
          ru.metadata.title.replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
        );
      },
    },
    {
      // Classic deferred scripts and relative assets also work from file://.
      name: "offline-page",
      apply: "build",
      buildStart() {
        for (const fileName of Object.values(media.assets)) {
          this.emitFile({
            type: "asset",
            fileName,
            source: readFileSync(fileName),
          });
        }
      },
      transformIndexHtml: {
        order: "post",
        handler(html) {
          return html
            .replace('<script type="module" crossorigin', "<script defer")
            .replace('rel="stylesheet" crossorigin', 'rel="stylesheet"');
        },
      },
    },
  ],
  build: {
    modulePreload: false,
    rolldownOptions: { output: { format: "iife" } },
  },
});
