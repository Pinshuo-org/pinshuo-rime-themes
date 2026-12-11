import assert from "node:assert/strict"
import test from "node:test"

import { readFile } from "node:fs/promises"

import { DEFAULT_LOCALE, LOCALES, verifyPage, verifyTransit } from "../verify-site.mjs"

const page = (extra = "") =>
  `<html lang="zh-CN"><head><link rel="canonical" href="https://x.test/"><link hreflang="x-default"></head><body><ul><li class="drawer" data-id="dai"></li></ul>${extra}</body></html>`
const base = { lang: "zh-CN", canonical: "https://x.test/", themeIds: ["dai"] }

void test("verifyPage accepts a page with its own two scripts", () => {
  const html = page('<script src="/mode.js"></script><script type="module" src="/_astro/finder.abc123.js"></script>')
  const result = verifyPage({ ...base, html })
  assert.deepEqual(result.problems, [])
  assert.equal(result.drawers, 1)
})

void test("verifyPage accepts Hagilight's PostHog bootstrap as the only inline script", () => {
  const bootstrap = `<script>(function(){document.head.insertAdjacentHTML('beforeend', '<script type="application/json" data-hagilight-analytics="posthog">{}</script>')})()</script>`
  const result = verifyPage({ ...base, html: page(`<script src="/mode.js"></script>${bootstrap}`) })
  assert.deepEqual(result.problems, [])
})

void test("verifyPage rejects other inline or foreign scripts, a fourth script, tracking, remote images and missing drawers", () => {
  assert.ok(verifyPage({ ...base, html: page("<script>1</script>") }).problems.some((p) => p.includes("inline")))
  assert.ok(verifyPage({ ...base, html: page('<script src="https://cdn.test/x.js"></script>') }).problems.some((p) => p.includes("own files")))
  assert.ok(verifyPage({ ...base, html: page('<script src="/mode.js"></script><script src="/_astro/a.js"></script><script src="/_astro/b.js"></script><script src="/_astro/c.js"></script>') }).problems.some((p) => p.includes("at most 3")))
  assert.ok(verifyPage({ ...base, html: page("<p>googletagmanager</p>") }).problems.some((p) => p.includes("tracking")))
  assert.ok(verifyPage({ ...base, html: page("<p>posthog</p>") }).problems.some((p) => p.includes("tracking")))
  assert.ok(verifyPage({ ...base, html: page('<img src="https://img.test/a.avif">') }).problems.some((p) => p.includes("another host")))
  assert.ok(verifyPage({ ...base, themeIds: ["dai", "moss"], html: page() }).problems.some((p) => p.includes("moss")))
})

void test("the verify script and the site agree on the locale range", async () => {
  const source = await readFile(new URL("../../src/i18n/index.ts", import.meta.url), "utf8")
  const declared = /export const LOCALES = \[([^\]]+)\]/u.exec(source)?.[1].match(/"[^"]+"/gu)?.map((x) => x.slice(1, -1))
  assert.deepEqual(declared, LOCALES)
  assert.match(source, new RegExp(`DEFAULT_LOCALE: Locale = "${DEFAULT_LOCALE}"`, "u"))
})

void test("every locale has the four YAML files of the baseline, and hagi18n.yaml lists every target", async () => {
  const { readdir } = await import("node:fs/promises")
  const base = new URL("../../src/i18n/locales/", import.meta.url)
  const files = (await readdir(new URL("en-US/", base))).sort()
  for (const code of LOCALES) assert.deepEqual((await readdir(new URL(`${code}/`, base))).sort(), files, code)
  const config = await readFile(new URL("../../hagi18n.yaml", import.meta.url), "utf8")
  for (const code of LOCALES.filter((c) => c !== DEFAULT_LOCALE)) assert.ok(config.includes(`  - ${code}\n`), `hagi18n.yaml lacks ${code}`)
})

const transit = (extra = "") =>
  `<html data-hagilight-transit><head><meta name="robots" content="noindex,follow"><link rel="canonical" href="https://x.test/en-US/">${LOCALES.map((c) => `<link rel="alternate" hreflang="${c}" href="https://x.test/${c}/">`).join("")}<link rel="alternate" hreflang="x-default" href="https://x.test/en-US/"></head><body>${LOCALES.map((c) => `<a href="/${c}/"></a>`).join("")}${extra}</body></html>`

void test("verifyTransit accepts the transit root and rejects a page that is indexable or misses a language", () => {
  const options = { siteUrl: "https://x.test" }
  assert.deepEqual(verifyTransit({ ...options, html: transit() }).problems, [])
  assert.ok(verifyTransit({ ...options, html: transit().replace("noindex", "index") }).problems.some((p) => p.includes("noindex")))
  assert.ok(verifyTransit({ ...options, html: transit().replace('href="/ru-RU/"', "") }).problems.some((p) => p.includes("ru-RU")))
  assert.ok(verifyTransit({ ...options, html: "<html></html>" }).problems.some((p) => p.includes("transit")))
})
