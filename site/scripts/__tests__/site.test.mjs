import assert from "node:assert/strict"
import test from "node:test"

import { readFile } from "node:fs/promises"

import { DEFAULT_LOCALE, EDITOR_INLINE_HASHES, LOCALES, verifyEditorPage, verifyPage, verifyTransit } from "../verify-site.mjs"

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

void test("verifyPage accepts Hagilight's consent descriptors and rejects an unknown provider or a duplicate", () => {
  const descriptor = (provider) => `<script type="application/json" data-hagilight-analytics="${provider}">{}</script>`
  const ok = verifyPage({ ...base, html: page(descriptor("posthog") + descriptor("googleAnalytics") + descriptor("fiftyOneLa")) })
  assert.deepEqual(ok.problems, [])
  assert.ok(verifyPage({ ...base, html: page(descriptor("mystery")) }).problems.some((p) => p.includes("not an allowed provider")))
  assert.ok(verifyPage({ ...base, html: page(descriptor("posthog") + descriptor("posthog")) }).problems.some((p) => p.includes("more than once")))
})

void test("verifyPage rejects other inline or foreign scripts, too many scripts, tracking, remote images and missing drawers", () => {
  assert.ok(verifyPage({ ...base, html: page("<script>1</script>") }).problems.some((p) => p.includes("inline")))
  assert.ok(verifyPage({ ...base, html: page('<script src="https://cdn.test/x.js"></script>') }).problems.some((p) => p.includes("own files")))
  const seven = Array.from({ length: 7 }, (_, i) => `<script src="/_astro/s${i}.js"></script>`).join("")
  assert.ok(verifyPage({ ...base, html: page(seven) }).problems.some((p) => p.includes("at most 6")))
  assert.ok(verifyPage({ ...base, html: page("<p>googletagmanager</p>") }).problems.some((p) => p.includes("tracking")))
  assert.ok(verifyPage({ ...base, html: page('<p>gtag("config")</p>') }).problems.some((p) => p.includes("tracking")))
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

// The first inline bootstrap Astro writes on the editor page; its CSP hash is pinned in EDITOR_INLINE_HASHES.
const PINNED_BOOTSTRAP = `(function(){let e=async e=>{await(await e())()};(self.Astro||(self.Astro={})).only=e,window.dispatchEvent(new Event(\`astro:only\`))})();`
const ISLAND = '<astro-island uid="Z1" component-url="/_astro/App.abc123.js" renderer-url="/_astro/client.def456.js" props="{}"></astro-island>'
const editor = (extra = "", bootstrap = PINNED_BOOTSTRAP) =>
  `<!DOCTYPE html><html lang="zh-CN"><head><title>x</title><link rel="canonical" href="https://rime-themes.hagicode.com/editor/zh-CN/"><link rel="alternate" hreflang="x-default" href="https://rime-themes.hagicode.com/editor/en-US/"><link rel="icon" type="image/svg+xml" href="/favicon.svg"></head><body><noscript>no js</noscript>${ISLAND}<script>${bootstrap}</script><script type="application/json" id="hagilight-consent-config">{}</script><footer class="hagilight-footer"></footer>${extra}</body></html>`

void test("verifyPage rejects an analytics script from another host or an inline analytics call", () => {
  assert.ok(verifyPage({ ...base, html: page('<script src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>') }).problems.some((p) => p.includes("own files")))
  assert.ok(verifyPage({ ...base, html: page("<script>gtag('config', 'G-1')</script>") }).problems.some((p) => p.includes("inline")))
})

void test("verifyPage rejects an editor island or editor bundle on a language page, and foreign stylesheets", () => {
  assert.ok(verifyPage({ ...base, html: page(ISLAND) }).problems.some((p) => p.includes("language page")))
  const entries = ["/_astro/App.abc123.js", "/_astro/client.def456.js"]
  const withBundle = page('<script type="module" src="/_astro/App.abc123.js"></script>')
  assert.ok(verifyPage({ ...base, editorEntries: entries, html: withBundle }).problems.some((p) => p.includes("editor bundle /_astro/App.abc123.js")))
  assert.deepEqual(verifyPage({ ...base, editorEntries: entries, html: page('<script src="/mode.js"></script>') }).problems, [])
  assert.ok(verifyPage({ ...base, html: page('<link rel="stylesheet" href="https://cdn.test/a.css">') }).problems.some((p) => p.includes("stylesheet")))
  assert.deepEqual(verifyPage({ ...base, html: page('<link rel="stylesheet" href="/_astro/index.abc.css">') }).problems, [])
})

void test("verifyEditorPage accepts the editor island with its pinned bootstrap, site modules and Hagilight's analytics data", () => {
  const analytics = '<script type="application/json" data-hagilight-analytics="posthog">{}</script><script type="application/json" data-hagilight-analytics="googleAnalytics">{}</script><script type="application/json" data-hagilight-analytics="fiftyOneLa">{}</script>'
  assert.deepEqual(verifyEditorPage({ lang: "zh-CN", html: editor(analytics) }).problems, [])
  assert.equal(EDITOR_INLINE_HASHES.size, 2)
  assert.deepEqual(verifyEditorPage({ lang: "zh-CN", html: editor('<script type="module" src="/_astro/index.abc.js"></script>') }).problems, [])
})

void test("verifyEditorPage rejects an unpinned inline script, one-character changes to the bootstrap, and foreign or analytics code", () => {
  const lang = "zh-CN"
  assert.ok(verifyEditorPage({ lang, html: editor("<script>alert(1)</script>") }).problems.some((p) => p.includes("pinned")))
  assert.ok(verifyEditorPage({ lang, html: editor("", PINNED_BOOTSTRAP.replace("only=e", "only=e;")) }).problems.some((p) => p.includes("pinned")))
  assert.ok(verifyEditorPage({ lang, html: editor('<script src="https://cdn.test/x.js"></script>') }).problems.some((p) => p.includes("site-owned")))
  assert.deepEqual(verifyEditorPage({ lang, html: editor('<script src="/mode.js"></script>') }).problems, [])
  assert.ok(verifyEditorPage({ lang, html: editor('<script src="/other.js"></script>') }).problems.some((p) => p.includes("site-owned")))
  assert.ok(verifyEditorPage({ lang, html: editor().replace('<footer class="hagilight-footer"></footer>', "") }).problems.some((p) => p.includes("footer")))
  assert.ok(verifyEditorPage({ lang, html: editor().replace('<link rel="icon" type="image/svg+xml" href="/favicon.svg">', "") }).problems.some((p) => p.includes("icon")))
  assert.ok(verifyEditorPage({ lang, canonical: "https://rime-themes.hagicode.com/editor/en-US/", html: editor() }).problems.some((p) => p.includes("canonical")))
  assert.ok(verifyEditorPage({ lang, html: editor('<script type="application/json" data-hagilight-analytics="mixpanel">{}</script>') }).problems.some((p) => p.includes("not an allowed provider")))
  assert.ok(verifyEditorPage({ lang, html: editor('<script data-hagilight-analytics="posthog">alert(1)</script>') }).problems.some((p) => p.includes("pinned")))
  assert.ok(verifyEditorPage({ lang, html: editor().replace('<script type="application/json" id="hagilight-consent-config">{}</script>', "") }).problems.some((p) => p.includes("consent popup")))
  assert.ok(verifyEditorPage({ lang, html: editor('<img src="https://img.test/a.png">') }).problems.some((p) => p.includes("another host")))
  assert.ok(verifyEditorPage({ lang, html: editor('<link rel="stylesheet" href="https://fonts.test/a.css">') }).problems.some((p) => p.includes("stylesheet")))
  assert.ok(verifyEditorPage({ lang, html: editor("<p>googletagmanager</p>") }).problems.some((p) => p.includes("tracking")))
  assert.ok(verifyEditorPage({ lang, html: editor().replace(ISLAND, "") }).problems.some((p) => p.includes("island")))
  assert.ok(verifyEditorPage({ lang, html: editor().replace(ISLAND, ISLAND.replace("/_astro/App.abc123.js", "https://cdn.test/App.js")) }).problems.some((p) => p.includes("component-url")))
  assert.ok(verifyEditorPage({ lang: "ru-RU", html: editor() }).problems.some((p) => p.includes("html lang")))
})
