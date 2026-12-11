// Fetches every preview listed in src/data/previews.json from the public host and fails when one is missing,
// is not AVIF, or has a different size than the manifest says. Run after the upload and before a deploy.
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { PREVIEW_BASE_URL } from "../site.config.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

export async function checkRemote({ base = process.env.PUBLIC_PREVIEW_BASE_URL || PREVIEW_BASE_URL, fetchImpl = fetch, manifest = null } = {}) {
  manifest ??= JSON.parse(await readFile(path.join(root, "src", "data", "previews.json"), "utf8"))
  const problems = []
  for (const [name, entry] of Object.entries(manifest.entries)) {
    const url = `${base.replace(/\/+$/u, "")}/${entry.key}`
    try {
      const response = await fetchImpl(url, { signal: AbortSignal.timeout(15000) })
      const type = response.headers.get("content-type") ?? ""
      const bytes = response.ok ? (await response.arrayBuffer()).byteLength : 0
      if (!response.ok) problems.push(`${name}: HTTP ${response.status} for ${url}`)
      else if (!type.includes("avif")) problems.push(`${name}: content-type is "${type}", expected image/avif (${url})`)
      else if (bytes !== entry.bytes) problems.push(`${name}: ${bytes} bytes, manifest says ${entry.bytes} (${url})`)
    } catch (error) {
      problems.push(`${name}: ${error instanceof Error ? error.message : String(error)} (${url})`)
    }
  }
  return { count: Object.keys(manifest.entries).length, problems }
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  const { count, problems } = await checkRemote()
  if (problems.length > 0) {
    for (const problem of problems) console.error(`problem: ${problem}`)
    process.exitCode = 1
  } else console.log(`${count} preview files reachable as AVIF with the expected size`)
}
