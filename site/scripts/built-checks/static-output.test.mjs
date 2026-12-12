// Runs after pnpm run build (see the verify script): the built output has no server artifacts (task 4.5).
import assert from "node:assert/strict"
import test from "node:test"

import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { serverProblems } from "../static-output.mjs"

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

void test("the built output has no server artifacts and the config has no adapter", async () => {
  const config = await readFile(path.join(siteRoot, "astro.config.mjs"), "utf8")
  const distEntries = await readdir(path.join(siteRoot, "dist"))
  assert.deepEqual(serverProblems({ config, distEntries }), [])
})
