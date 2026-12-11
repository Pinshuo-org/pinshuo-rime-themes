import assert from "node:assert/strict"
import test from "node:test"

import { verifyPage } from "../verify-site.mjs"

const page = (extra = "") =>
  `<html lang="zh-CN"><head><link rel="canonical" href="https://x.test/"><link hreflang="x-default"></head><body><ul><li class="drawer" data-id="dai"></li></ul>${extra}</body></html>`
const base = { lang: "zh-CN", canonical: "https://x.test/", themeIds: ["dai"] }

void test("verifyPage accepts a page with its own two scripts", () => {
  const html = page('<script src="/mode.js"></script><script type="module" src="/_astro/finder.abc123.js"></script>')
  const result = verifyPage({ ...base, html })
  assert.deepEqual(result.problems, [])
  assert.equal(result.drawers, 1)
})

void test("verifyPage rejects inline or foreign scripts, a third script, tracking, remote images and missing drawers", () => {
  assert.ok(verifyPage({ ...base, html: page("<script>1</script>") }).problems.some((p) => p.includes("inline")))
  assert.ok(verifyPage({ ...base, html: page('<script src="https://cdn.test/x.js"></script>') }).problems.some((p) => p.includes("own files")))
  assert.ok(verifyPage({ ...base, html: page('<script src="/mode.js"></script><script src="/_astro/a.js"></script><script src="/_astro/b.js"></script>') }).problems.some((p) => p.includes("at most 2")))
  assert.ok(verifyPage({ ...base, html: page("<p>posthog</p>") }).problems.some((p) => p.includes("tracking")))
  assert.ok(verifyPage({ ...base, html: page('<img src="https://img.test/a.avif">') }).problems.some((p) => p.includes("another host")))
  assert.ok(verifyPage({ ...base, themeIds: ["dai", "moss"], html: page() }).problems.some((p) => p.includes("moss")))
})
