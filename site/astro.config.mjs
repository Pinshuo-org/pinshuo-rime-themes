import { defineConfig } from "astro/config"
import react from "@astrojs/react"
import tailwindcss from "@tailwindcss/vite"
import { hagilight, hagilightFavicon } from "@hagicode/hagilight/integration"

import { SITE_BASE, SITE_URL } from "./site.config.mjs"

// https://astro.build/config
// A static site. React islands are used only by the editor route (/editor/<locale>/, client:only); other pages ship no React.
// Tailwind is a Vite plugin with no global preflight: its CSS is imported only by the editor stylesheet. Analytics follow the Hagilight defaults.
export default defineConfig({
  site: SITE_URL,
  base: SITE_BASE,
  trailingSlash: "always",
  build: {
    inlineStylesheets: "never",
  },
  // Hagilight gives the site its sitemap, robots.txt, RSS, llms.txt and the shared footer. Analytics are composed in BaseLayout.astro
  // (PostHog, Google Analytics, 51LA, one consent popup), so the integration's own PostHog and popup are off here.
  integrations: [hagilight({ analytics: { posthog: { enabled: false } } }), hagilightFavicon(), react()],
  vite: {
    plugins: [tailwindcss()],
  },
  // Hagilight reads the language range from here (sitemap, RSS, llms.txt, site metadata): the ten Hagilight site locales. Every
  // locale has its own /<locale>/ route, and the root is the Hagilight transit page, so Astro must not redirect the root itself.
  i18n: {
    defaultLocale: "en-US",
    locales: ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
})
