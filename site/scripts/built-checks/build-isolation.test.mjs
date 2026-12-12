// Runs after pnpm run build (see the verify script). Task 4.6: the language pages' built CSS has no editor style, and their consent
// dialog markup is the baseline captured before the editor (scripts/__tests__/fixtures/consent-dialog.json, one entry per locale).
import assert from "node:assert/strict"
import test from "node:test"

import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { LOCALES } from "../verify-site.mjs"
import { consentRegion, cssProblems, stylesheets } from "../isolation.mjs"

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const dist = path.join(siteRoot, "dist")

void test("the consent dialog markup on every language page is the baseline captured before the editor", async () => {
  const fixture = JSON.parse(await readFile(path.join(siteRoot, "scripts/__tests__/fixtures/consent-dialog.json"), "utf8"))
  assert.deepEqual(Object.keys(fixture).sort(), [...LOCALES].sort())
  for (const code of LOCALES) {
    const html = await readFile(path.join(dist, code, "index.html"), "utf8")
    assert.equal(consentRegion(html), fixture[code], `${code}: the consent dialog markup changed`)
  }
})

void test("the built CSS of every language page has no editor style", async () => {
  const problems = []
  for (const code of LOCALES) {
    const html = await readFile(path.join(dist, code, "index.html"), "utf8")
    const sheets = stylesheets(html)
    assert.ok(sheets.length > 0, `${code}: no stylesheet found`)
    for (const href of sheets) problems.push(...cssProblems(await readFile(path.join(dist, href), "utf8"), `${code} ${href}`))
  }
  assert.deepEqual(problems, [])
})
