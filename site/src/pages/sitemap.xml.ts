import type { APIRoute } from "astro"
import { LOCALES, homePath } from "@/i18n"

// One URL per locale, each listing every language as an alternate, so a hand-written sitemap is enough and adds no dependency.
// The root is the noindex transit page and is not listed.
export const GET: APIRoute = ({ site }) => {
  const href = (code: (typeof LOCALES)[number]) => new URL(homePath(code), site).href
  const alternates = LOCALES.map((code) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${href(code)}"/>`).join("\n")
  const urls = LOCALES.map((code) => `  <url>\n    <loc>${href(code)}</loc>\n${alternates}\n  </url>`).join("\n")
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`,
    { headers: { "content-type": "application/xml; charset=utf-8" } },
  )
}
