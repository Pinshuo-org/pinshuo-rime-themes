import assert from "node:assert/strict"
import test from "node:test"

import { parseArgs } from "../upload-previews.mjs"
import { verifyPage } from "../verify-site.mjs"
import { checkRemote } from "../check-previews-remote.mjs"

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

void test("upload-previews reads --bucket, --dry-run and R2_BUCKET, and rejects unknown flags", () => {
  assert.deepEqual(parseArgs([], {}), { bucket: "pinshuo-rime-themes", dryRun: false })
  assert.deepEqual(parseArgs(["--bucket", "b", "--dry-run"], {}), { bucket: "b", dryRun: true })
  assert.equal(parseArgs([], { R2_BUCKET: "env" }).bucket, "env")
  assert.throws(() => parseArgs(["--nope"], {}), /Unknown argument/u)
  assert.throws(() => parseArgs(["--bucket"], {}), /Missing value/u)
})

const manifest = { entries: { "dai/light": { key: "previews/dai-light.abcd1234.avif", bytes: 4 } } }
const respond = (status, type, body = "abcd") => async () => new Response(body, { status, headers: { "content-type": type } })

void test("checkRemote passes for a reachable AVIF of the listed size", async () => {
  const { count, problems } = await checkRemote({ base: "https://img.test/", manifest, fetchImpl: respond(200, "image/avif") })
  assert.equal(count, 1)
  assert.deepEqual(problems, [])
})

void test("checkRemote reports a missing object, a wrong type and a wrong size", async () => {
  assert.match((await checkRemote({ base: "https://img.test", manifest, fetchImpl: respond(404, "text/plain", "no") })).problems[0], /HTTP 404/u)
  assert.match((await checkRemote({ base: "https://img.test", manifest, fetchImpl: respond(200, "image/png") })).problems[0], /expected image\/avif/u)
  assert.match((await checkRemote({ base: "https://img.test", manifest, fetchImpl: respond(200, "image/avif", "abcdef") })).problems[0], /6 bytes/u)
})

void test("checkRemote with an empty manifest makes no request", async () => {
  const { count, problems } = await checkRemote({ manifest: { entries: {} }, fetchImpl: () => assert.fail("no request expected") })
  assert.equal(count, 0)
  assert.deepEqual(problems, [])
})
