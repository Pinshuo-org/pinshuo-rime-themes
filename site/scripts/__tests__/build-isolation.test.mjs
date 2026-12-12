// Task 4.6 (helpers): the editor adds nothing to the language pages. The built checks (scripts/built-checks) run the same helpers on
// dist/. Here the fixture and the CSS markers are checked without a build.
import assert from "node:assert/strict"
import test from "node:test"

import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { consentRegion, cssProblems } from "../isolation.mjs"

const fixtureFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures/consent-dialog.json")

void test("the consent fixture holds one baseline region per locale, each from the consent config to the CookieConsent module", async () => {
  const fixture = JSON.parse(await readFile(fixtureFile, "utf8"))
  assert.equal(Object.keys(fixture).length, 10)
  for (const [code, region] of Object.entries(fixture)) {
    assert.ok(region.startsWith('<script type="application/json" id="hagilight-consent-config">'), code)
    assert.ok(region.includes("hagilight-consent-host"), code)
    assert.equal(consentRegion(`<html>${region}<script type="module" src="/_astro/CookieConsent.js"></script></html>`), region, code)
  }
})

void test("the CSS check fails when editor styles reach a language page, and passes the site's own CSS", () => {
  assert.ok(cssProblems(".pinshuo-editor .card{color:red}", "x.css").length > 0)
  assert.ok(cssProblems(":root{--tw-ring-color:#000}", "x.css").length > 0)
  assert.ok(cssProblems(":root{--color-brass:#c08a3e}", "x.css").length > 0)
  assert.deepEqual(cssProblems(".hagilight-consent{color:#1d1d1f}.card{border:1px solid}", "x.css"), [])
})
