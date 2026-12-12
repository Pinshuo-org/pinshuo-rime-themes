import assert from "node:assert/strict"
import test from "node:test"

import { readdir, readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { networkProblems, serverProblems } from "../static-output.mjs"

const siteRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

async function files(dir, pattern) {
  const out = []
  for (const entry of await readdir(path.join(siteRoot, dir), { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !pattern.test(entry.name)) continue
    const rel = path.join(entry.parentPath ?? entry.path, entry.name)
    out.push({ path: path.relative(siteRoot, rel), text: await readFile(rel, "utf8") })
  }
  return out
}

const SOURCE = /\.(?:astro|ts|tsx|js|mjs)$/u
const config = await readFile(path.join(siteRoot, "astro.config.mjs"), "utf8")

void test("the site config has no adapter and no server output, and the source has no server code", async () => {
  const sources = [...(await files("src", SOURCE))]
  assert.deepEqual(serverProblems({ config, sources }), [])
})

void test("the editor's sources make no network call on generate or download", async () => {
  // 测试文件不进浏览器(测试里要 spy 这些接口);发布的代码由 built-checks 在构建产物上再查一遍。
  const shipped = (file) => !file.path.includes("__tests__")
  const editor = [...(await files("src/editor", SOURCE)), ...(await files("src/lib/theme-engine", SOURCE)), ...(await files("src/pages/editor", SOURCE))].filter(shipped)
  assert.ok(editor.length > 0)
  assert.deepEqual(networkProblems(editor), [])
})

void test("the checks fail when an adapter, a request endpoint or a network call is added", () => {
  assert.ok(serverProblems({ config: `${config}\nadapter: node({ mode: "standalone" })` }).some((p) => p.includes("adapter")))
  assert.ok(serverProblems({ config: `${config}\noutput: "server"` }).some((p) => p.includes("server output")))
  const endpoint = { path: "src/pages/api/themes.ts", text: "export async function GET({ request }) { return new Response(request.url) }" }
  assert.ok(serverProblems({ config, sources: [endpoint] }).some((p) => p.includes("server code")))
  const post = { path: "src/pages/api/save.ts", text: 'export const POST: APIRoute = async () => new Response("ok")' }
  assert.ok(serverProblems({ config, sources: [post] }).some((p) => p.includes("server code")))
  const astroRequest = { path: "src/pages/y.astro", text: "const q = Astro.request.url" }
  assert.ok(serverProblems({ config, sources: [astroRequest] }).some((p) => p.includes("server code")))
  const prerender = { path: "src/pages/x.astro", text: "export const prerender = false" }
  assert.ok(serverProblems({ config, sources: [prerender] }).some((p) => p.includes("server code")))
  const staticGet = { path: "src/pages/robots.txt.ts", text: "export const GET: APIRoute = ({ site }) => new Response(String(site))" }
  assert.deepEqual(serverProblems({ config, sources: [staticGet] }), [])
  assert.ok(serverProblems({ config, distEntries: ["en-US", "server"] }).some((p) => p.includes("dist/server")))
  const upload = { path: "src/editor/Export.tsx", text: 'await fetch("https://example.test/save", { method: "POST" })' }
  assert.deepEqual(networkProblems([upload]), ["src/editor/Export.tsx calls a network API"])
  const beacon = { path: "src/editor/App.tsx", text: "navigator.sendBeacon('/x', data)" }
  assert.equal(networkProblems([beacon]).length, 1)
  assert.deepEqual(networkProblems([{ path: "src/editor/Download.tsx", text: "URL.createObjectURL(new Blob([text]))" }]), [])
})
