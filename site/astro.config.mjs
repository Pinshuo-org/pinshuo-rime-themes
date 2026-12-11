import { defineConfig } from "astro/config"
import { hagilight, hagilightFavicon } from "@hagicode/hagilight/integration"

import { SITE_BASE, SITE_URL } from "./site.config.mjs"

// https://astro.build/config
// A static page: no UI framework and no client directive. Analytics follow the Hagilight defaults.
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: "always",
  build: {
    inlineStylesheets: "never",
  },
  // Hagilight gives the site its sitemap, robots.txt, RSS, llms.txt and the shared footer. PostHog is on by default, behind
  // Hagilight's strict prior consent popup (analytics load only after the visitor accepts).
  integrations: [hagilight(), hagilightFavicon()],
  // Hagilight reads the language range from here (sitemap, RSS, llms.txt, site metadata): the ten Hagilight site locales. Every
  // locale has its own /<locale>/ route, and the root is the Hagilight transit page, so Astro must not redirect the root itself.
  i18n: {
    defaultLocale: "en-US",
    locales: ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
})
