// Checks the built dist/: both language pages exist with the right <html lang>, canonical and hreflang links, one card
// per theme in src/data/themes.json, every preview <img> points at an AVIF file listed in src/data/previews.json,
// and nothing that needs JavaScript or tracking is shipped. Run after `pnpm run build`.
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { SITE_URL } from "../site.config.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

export function verifyPage({ html, lang, canonical, themeIds, previewKeys }) {
  const problems = []
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(html.includes(`<html lang="${lang}"`), `html lang is not ${lang}`)
  expect(html.includes(`<link rel="canonical" href="${canonical}"`), `canonical link is not ${canonical}`)
  expect(html.includes('hreflang="x-default"'), "missing x-default hreflang")
  for (const id of themeIds) expect(html.includes(`id="${id}"`), `no card for theme ${id}`)
  expect(!/<script[\s>]/u.test(html), "the page ships a <script>; it must work without JavaScript")
  expect(!/googletagmanager|google-analytics|posthog|plausible|umami|clarity\.ms/iu.test(html), "analytics or tracking found")
  const imgs = [...html.matchAll(/<img[^>]+src="([^"]+)"/gu)].map((m) => m[1]).filter((src) => !src.startsWith("/"))
  for (const src of imgs) {
    expect(src.endsWith(".avif"), `preview ${src} is not AVIF`)
    expect(previewKeys.some((key) => src.endsWith(`/${key}`)), `preview ${src} is not listed in src/data/previews.json`)
  }
  return { problems, previewCount: imgs.length }
}

async function main() {
  const themes = JSON.parse(await readFile(path.join(root, "src/data/themes.json"), "utf8")).themes
  const previews = JSON.parse(await readFile(path.join(root, "src/data/previews.json"), "utf8"))
  const previewKeys = Object.values(previews.entries).map((entry) => entry.key)
  const themeIds = themes.map((t) => t.id)
  const problems = []
  const pages = [
    { file: "dist/index.html", lang: "zh-CN", canonical: `${SITE_URL}/` },
    { file: "dist/en/index.html", lang: "en-US", canonical: `${SITE_URL}/en/` },
  ]
  for (const page of pages) {
    if (!existsSync(path.join(root, page.file))) {
      problems.push(`${page.file}: missing`)
      continue
    }
    const html = await readFile(path.join(root, page.file), "utf8")
    const result = verifyPage({ html, lang: page.lang, canonical: page.canonical, themeIds, previewKeys })
    // Exactly the previews in the manifest are shown: each listed key appears once per page.
    if (result.previewCount !== previewKeys.length) problems.push(`${page.file}: ${result.previewCount} preview images, manifest lists ${previewKeys.length}`)
    problems.push(...result.problems.map((p) => `${page.file}: ${p}`))
  }
  for (const file of ["dist/robots.txt", "dist/sitemap.xml", "dist/favicon.svg"]) {
    if (!existsSync(path.join(root, file))) problems.push(`${file}: missing`)
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`problem: ${problem}`)
    process.exitCode = 1
  } else console.log(`verified ${pages.length} pages, ${themeIds.length} themes, ${previewKeys.length} previews per page`)
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) await main()
