// Runs after pnpm run build (see the verify script): the built editor page passes the editor-pages scope.
import assert from "node:assert/strict"
import test from "node:test"

import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { verifyEditorPage } from "../verify-site.mjs"

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../dist")

void test("the built editor page passes the editor scope with the pinned bootstraps", async () => {
  const html = await readFile(path.join(dist, "editor/en-US/index.html"), "utf8")
  assert.deepEqual(verifyEditorPage({ html, lang: "en-US" }).problems, [])
})
