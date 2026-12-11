// Checks the built dist/: both language pages exist with the right <html lang>, canonical and hreflang links, one drawer
// per theme in src/data/themes.json, and the page ships no tracking. The page works without JavaScript; the only scripts
// allowed are two first-party ones for progressive enhancement (the early light/dark script at /mode.js and the bundled
// finder under /_astro/), never inline and never from another host. Run after `pnpm run build`.
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { SITE_URL } from "../site.config.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

export function verifyPage({ html, lang, canonical, themeIds }) {
  const problems = []
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(html.includes(`<html lang="${lang}"`), `html lang is not ${lang}`)
  expect(html.includes(`<link rel="canonical" href="${canonical}"`), `canonical link is not ${canonical}`)
  expect(html.includes('hreflang="x-default"'), "missing x-default hreflang")
  for (const id of themeIds) expect(html.includes(`data-id="${id}"`), `no drawer for theme ${id}`)
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gu)]
  for (const [, attrs, body] of scripts) {
    const src = /\bsrc="([^"]+)"/u.exec(attrs)?.[1]
    expect(Boolean(src) && body.trim() === "", "the page has an inline <script>; scripts must be separate first-party files")
    expect(src === "/mode.js" || /^\/_astro\/[^/]+\.js$/u.test(src ?? ""), `script ${src} is not one of the site's own files`)
  }
  expect(scripts.length <= 2, `the page ships ${scripts.length} scripts; at most 2 are allowed`)
  expect(!/googletagmanager|google-analytics|posthog|plausible|umami|clarity\.ms/iu.test(html), "analytics or tracking found")
  expect(!/<img[^>]+src="https?:\/\//iu.test(html), "the page loads an image from another host")
  return { problems, drawers: (html.match(/class="drawer"/gu) ?? []).length }
}

async function main() {
  const themes = JSON.parse(await readFile(path.join(root, "src/data/themes.json"), "utf8")).themes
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
    const result = verifyPage({ html, lang: page.lang, canonical: page.canonical, themeIds })
    if (result.drawers !== themeIds.length) problems.push(`${page.file}: ${result.drawers} drawers, themes.json lists ${themeIds.length}`)
    problems.push(...result.problems.map((p) => `${page.file}: ${p}`))
  }
  for (const file of ["dist/robots.txt", "dist/sitemap.xml", "dist/favicon.svg"]) {
    if (!existsSync(path.join(root, file))) problems.push(`${file}: missing`)
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`problem: ${problem}`)
    process.exitCode = 1
  } else console.log(`verified ${pages.length} pages, ${themeIds.length} themes`)
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) await main()
