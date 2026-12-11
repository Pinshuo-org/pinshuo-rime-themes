import type { APIRoute } from "astro"
import { LOCALES, homePath } from "@/i18n"

// Two pages, so a hand-written sitemap is enough and adds no dependency.
export const GET: APIRoute = ({ site }) => {
  const urls = LOCALES.map((code) => `  <url><loc>${new URL(homePath(code), site).href}</loc></url>`).join("\n")
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { "content-type": "application/xml; charset=utf-8" },
  })
}
