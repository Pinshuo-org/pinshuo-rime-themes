import assert from "node:assert/strict"
import test from "node:test"

import { parseArgs } from "../upload-previews.mjs"
import { verifyPage } from "../verify-site.mjs"
import { checkRemote } from "../check-previews-remote.mjs"

const page = (extra = "") =>
  `<html lang="zh-CN"><head><link rel="canonical" href="https://x.test/"><link hreflang="x-default"></head><body><article id="dai"></article>${extra}</body></html>`
const base = { lang: "zh-CN", canonical: "https://x.test/", themeIds: ["dai"], previewKeys: ["previews/dai-light.abcd1234.avif"] }

void test("verifyPage accepts a page with a listed AVIF preview", () => {
  const html = page('<img src="https://img.test/previews/dai-light.abcd1234.avif">')
  assert.deepEqual(verifyPage({ ...base, html }).problems, [])
})

void test("verifyPage rejects scripts, tracking, unlisted or non-AVIF previews and missing cards", () => {
  assert.ok(verifyPage({ ...base, html: page("<script>1</script>") }).problems.some((p) => p.includes("<script>")))
  assert.ok(verifyPage({ ...base, html: page('<img src="https://img.test/previews/dai-light.zzzz9999.avif">') }).problems.some((p) => p.includes("not listed")))
  assert.ok(verifyPage({ ...base, html: page('<img src="https://img.test/previews/dai-light.abcd1234.png">') }).problems.some((p) => p.includes("not AVIF")))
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
