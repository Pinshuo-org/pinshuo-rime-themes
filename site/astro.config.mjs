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
  i18n: {
    defaultLocale: "zh-CN",
    locales: ["zh-CN", { path: "en", codes: ["en-US", "en"] }],
    routing: { prefixDefaultLocale: false },
  },
})
