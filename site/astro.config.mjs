import { defineConfig } from "astro/config"
import { hagilight, hagilightFavicon } from "@hagicode/hagilight/integration"

import { SITE_BASE, SITE_URL } from "./site.config.mjs"

// https://astro.build/config
// A static, JavaScript-free page: no UI framework, no client directive, no analytics.
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: "always",
  build: {
    inlineStylesheets: "never",
  },
  // Hagilight gives the site its sitemap, robots.txt, RSS, llms.txt and the shared footer. The site ships no JavaScript
  // and no tracking (verify-site.mjs checks), so PostHog and its consent popup are off.
  integrations: [hagilight({ analytics: { posthog: { enabled: false } } }), hagilightFavicon()],
  // Hagilight reads the language range from here (sitemap, RSS, llms.txt, site metadata): the ten Hagilight site locales. Every
  // locale has its own /<locale>/ route, and the root is the Hagilight transit page, so Astro must not redirect the root itself.
  i18n: {
    defaultLocale: "en-US",
    locales: ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
})
