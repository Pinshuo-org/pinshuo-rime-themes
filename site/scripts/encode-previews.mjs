// Encodes the preview SVG files (written by ../scripts/previews.py) to AVIF at 2x.
// Writes .previews/avif/<id>-<light|dark>.<hash8>.avif and .previews/manifest.local.json.
// The hash is the first 8 hex digits of the AVIF's SHA-256, so a changed picture gets a new key and the CDN never serves a stale one.
import { createHash } from "node:crypto"
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const svgDir = path.join(root, ".previews", "svg")
const avifDir = path.join(root, ".previews", "avif")
const SCALE = 2
// effort 6 is slow but these are ten small flat-colour pictures; quality 60 is plenty for flat colour and text.
const AVIF_OPTIONS = { quality: 60, effort: 6 }

export const PREVIEW_NAME = /^([a-z][a-z0-9-]*)-(light|dark)\.svg$/u

export async function encodeAll({ svgDir: from = svgDir, avifDir: to = avifDir } = {}) {
  const names = (await readdir(from)).filter((name) => PREVIEW_NAME.test(name)).sort()
  if (names.length === 0) throw new Error(`No preview SVG in ${from}. Run python3 ../scripts/previews.py first.`)
  await rm(to, { recursive: true, force: true })
  await mkdir(to, { recursive: true })

  const entries = {}
  for (const name of names) {
    const [, id, mode] = PREVIEW_NAME.exec(name)
    const svg = await readFile(path.join(from, name))
    const meta = await sharp(svg).metadata()
    const width = Math.round((meta.width ?? 0) * SCALE)
    const height = Math.round((meta.height ?? 0) * SCALE)
    const data = await sharp(svg, { density: 72 * SCALE }).resize(width, height).avif(AVIF_OPTIONS).toBuffer()
    const hash = createHash("sha256").update(data).digest("hex").slice(0, 8)
    const file = `${id}-${mode}.${hash}.avif`
    await writeFile(path.join(to, file), data)
    entries[`${id}/${mode}`] = { key: `previews/${file}`, width, height, bytes: data.length }
  }
  return entries
}

export function manifestOf(entries) {
  return { version: 1, format: "avif", entries }
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) {
  const entries = await encodeAll()
  await writeFile(path.join(root, ".previews", "manifest.local.json"), `${JSON.stringify(manifestOf(entries), null, 2)}\n`)
  const total = Object.values(entries).reduce((sum, e) => sum + e.bytes, 0)
  console.log(`Encoded ${Object.keys(entries).length} AVIF files, ${(total / 1024).toFixed(1)} KiB in total, to ${avifDir}`)
}
