import assert from "node:assert/strict"
import test from "node:test"

import { WARMUP_CONFIG, WarmupRunError, WORKERS_DEV_DOMAIN, renderWarmupSummary, runWarmup } from "../warm-deployment-domains.mjs"

const logger = { log() {}, warn() {}, error() {} }
const [workersDevDomain, customDomain] = WARMUP_CONFIG.domains
const urlOf = (domain) => `https://${domain}/`

void test("warmup targets the workers.dev address and the site domain from site.config.mjs", () => {
  assert.equal(workersDevDomain, WORKERS_DEV_DOMAIN)
  assert.match(workersDevDomain, /^pinshuo-rime-themes\.\d+\.workers\.dev$/u)
  assert.equal(WARMUP_CONFIG.domains.length, 2)
  assert.ok(customDomain && customDomain !== workersDevDomain)
})

void test("warmup retries a transient failure and summarizes both domains", async () => {
  const calls = []
  const waits = []
  let first = true
  const fetchImpl = async (url) => {
    calls.push(String(url))
    if (String(url) === urlOf(workersDevDomain) && first) {
      first = false
      return new Response("warming", { status: 503 })
    }
    return new Response("ok", { status: 200 })
  }

  const result = await runWarmup({ fetchImpl, wait: async (ms) => waits.push(ms), logger })

  assert.equal(result.successCount, 2)
  assert.equal(result.failureCount, 0)
  assert.equal(result.domainResults[0].retriesUsed, 1)
  assert.deepEqual(waits, [WARMUP_CONFIG.retryDelayMs])
  assert.deepEqual(calls, [urlOf(workersDevDomain), urlOf(workersDevDomain), urlOf(customDomain)])
  const summary = renderWarmupSummary(result)
  assert.match(summary, new RegExp(`\`${workersDevDomain.replaceAll(".", "\\.")}\``, "u"))
  assert.match(summary, new RegExp(`\`${customDomain.replaceAll(".", "\\.")}\``, "u"))
})

void test("warmup fails after exhausting retries and names the failing domain", async () => {
  const fetchImpl = async (url) => (String(url) === urlOf(workersDevDomain) ? new Response("bad gateway", { status: 502 }) : new Response("ok", { status: 200 }))

  await assert.rejects(
    runWarmup({ fetchImpl, wait: async () => {}, logger }),
    (error) => {
      assert.ok(error instanceof WarmupRunError)
      assert.equal(error.result.failureCount, 1)
      assert.equal(error.result.domainResults[0].attempts.length, WARMUP_CONFIG.maxAttempts)
      assert.match(error.message, new RegExp(workersDevDomain.replaceAll(".", "\\."), "u"))
      return true
    },
  )
})
