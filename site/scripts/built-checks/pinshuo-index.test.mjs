// Runs after pnpm run build (see the verify script): the Pinshuo theme index and theme files the Pinshuo client downloads
// (src/lib/pinshuo-index.ts; contract with the pinshuo repository, decision 0075 there).
import assert from "node:assert/strict"
import test from "node:test"

import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const repoRoot = path.resolve(siteRoot, "..")
const dist = path.join(siteRoot, "dist")

const ID = /^[a-z0-9][a-z0-9_-]{0,31}$/
const HEX = /^#[0-9a-f]{6}$/
const RESERVED = new Set(["system", "dai", "indigo", "amber", "rouge", "moss"])

void test("the index lists every theme once with a file that is the repository's Pinshuo theme file", async () => {
  const index = JSON.parse(await readFile(path.join(dist, "pinshuo/themes.json"), "utf8"))
  assert.equal(index.format, "pinshuo-theme-index")
  assert.equal(index.version, 1)
  const site = new URL(index.site)
  const ids = JSON.parse(await readFile(path.join(siteRoot, "src/data/themes.json"), "utf8")).themes.map((t) => t.id)
  assert.deepEqual(
    index.themes.map((t) => t.id),
    ids,
  )
  for (const entry of index.themes) {
    assert.match(entry.id, ID, entry.id)
    assert.ok(!RESERVED.has(entry.id), `${entry.id} clashes with a Pinshuo built-in id`)
    assert.ok(entry.name && [...entry.theme.name].length <= 24, `${entry.id}: name`)
    for (const key of ["nameEn", "author", "license", "hue"]) assert.equal(typeof entry[key], "string", `${entry.id}: ${key}`)
    for (const v of ["dark", "light"]) for (const b of ["surface", "text", "accent"]) assert.match(entry.theme[v][b], HEX, `${entry.id}.${v}.${b}`)
    const file = new URL(entry.file)
    assert.equal(file.origin, site.origin, `${entry.id}: file on another origin`)
    assert.equal(file.pathname, `/pinshuo/themes/${entry.id}.json`)
    const built = await readFile(path.join(dist, file.pathname), "utf8")
    assert.equal(built, await readFile(path.join(repoRoot, "pinshuo", `${entry.id}.json`), "utf8"), `${entry.id}: differs from pinshuo/${entry.id}.json`)
    assert.deepEqual(JSON.parse(built), entry.theme, `${entry.id}: index and file disagree`)
  }
  const files = (await readdir(path.join(dist, "pinshuo/themes"))).sort()
  assert.deepEqual(files, ids.map((id) => `${id}.json`).sort())
})
