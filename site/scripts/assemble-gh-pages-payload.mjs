// Stages the gh-pages publication payload: wrangler.jsonc and the built dist/. Run after `pnpm run build`.
// The repository keeps the Worker config in ../.github/gh-pages/, one level above this site.
import { existsSync } from "node:fs"
import { cp, mkdir, rm } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
export const DEFAULT_PAYLOAD_DIR = path.join(root, ".deploy", "gh-pages")

export async function assembleGhPagesPayload({ sourceRoot = root, outputDir = DEFAULT_PAYLOAD_DIR } = {}) {
  const wrangler = path.join(sourceRoot, "..", ".github", "gh-pages", "wrangler.jsonc")
  const required = [wrangler, path.join(sourceRoot, "dist", "index.html")]
  const missing = required.filter((file) => !existsSync(file))
  // Check before removing anything, so a failed run leaves the previous payload in place.
  if (missing.length > 0) throw new Error(`Cannot assemble gh-pages payload, missing: ${missing.join(", ")}`)

  await rm(outputDir, { recursive: true, force: true })
  await mkdir(outputDir, { recursive: true })
  await cp(wrangler, path.join(outputDir, "wrangler.jsonc"))
  await cp(path.join(sourceRoot, "dist"), path.join(outputDir, "dist"), { recursive: true })
  return outputDir
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [outputArg] = process.argv.slice(2)
  assembleGhPagesPayload({ outputDir: outputArg ? path.resolve(outputArg) : DEFAULT_PAYLOAD_DIR })
    .then((dir) => console.log(`Assembled gh-pages payload in ${dir}`))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error))
      process.exitCode = 1
    })
}
