// Uploads the AVIF files built by `pnpm previews` to the R2 bucket with Cloudflare's `cf` CLI, then writes
// src/data/previews.json, the list of previews that are really in R2. The site shows a picture only when it is listed
// there, so run this, check with `pnpm previews:check`, and commit the manifest.
//
// Usage: node scripts/upload-previews.mjs [--bucket <name>] [--dry-run]
//   --bucket   the R2 bucket behind the preview host. Default: env R2_BUCKET, else "pinshuo-rime-themes".
//   --dry-run  print what would be uploaded; change nothing.
// Needs `cf auth login` once. Keys are content-hashed (previews/<id>-<mode>.<hash8>.avif), so a changed picture is a new
// object and nothing is overwritten. (`r2u` is not used: its server has no target for this bucket.)
import { execFileSync } from "node:child_process"
import { readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const avifDir = path.join(root, ".previews", "avif")
const localManifest = path.join(root, ".previews", "manifest.local.json")
const siteManifest = path.join(root, "src", "data", "previews.json")

export function parseArgs(argv, env = process.env) {
  const args = [...argv]
  const out = { bucket: env.R2_BUCKET || "pinshuo-rime-themes", dryRun: false }
  while (args.length > 0) {
    const current = args.shift()
    if (current === "--dry-run") out.dryRun = true
    else if (current === "--bucket") {
      const value = args.shift()
      if (!value) throw new Error("Missing value for --bucket")
      out.bucket = value
    } else throw new Error(`Unknown argument: ${current}`)
  }
  return out
}

function cf(args) {
  return execFileSync("cf", args, { encoding: "utf8" })
}

async function main() {
  const { bucket, dryRun } = parseArgs(process.argv.slice(2))
  const manifest = JSON.parse(await readFile(localManifest, "utf8"))
  const buckets = JSON.parse(cf(["r2", "buckets", "list"])).buckets.map((entry) => entry.name)
  if (!buckets.includes(bucket)) throw new Error(`There is no R2 bucket "${bucket}" (the account has: ${buckets.join(", ")}). Pass --bucket.`)

  for (const [name, entry] of Object.entries(manifest.entries)) {
    const file = path.join(avifDir, path.basename(entry.key))
    console.log(`${dryRun ? "would upload" : "uploading"} ${name} -> ${bucket}/${entry.key} (${entry.bytes} bytes)`)
    if (!dryRun) cf(["r2", "buckets", "objects", "upload", entry.key, "--bucket-name", bucket, "--file", file, "--content-type", "image/avif"])
  }

  if (dryRun) return console.log("Dry run: nothing uploaded, manifest not written.")
  await writeFile(siteManifest, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log(`Wrote ${path.relative(root, siteManifest)}. Run pnpm previews:check, then commit it.`)
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
