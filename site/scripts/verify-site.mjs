// Checks the built dist/: every language page (/<locale>/) exists with the right <html lang>, canonical and hreflang links, one
// drawer per theme in src/data/themes.json, and ships no tracking. The language pages work without JavaScript; the only scripts
// allowed there are two first-party ones for progressive enhancement (the early light/dark script at /mode.js and the bundled
// finder under /_astro/), never inline and never from another host. The root (/) is Hagilight's RootTransit page, which has its
// own scripts and its splash image by the Hagilight defaults; it is checked separately by verifyTransit. Run after `pnpm run build`.
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { SITE_URL } from "../site.config.mjs"

// Kept in step with LOCALES in src/i18n/index.ts (the site test checks it).
export const LOCALES = ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"]
export const DEFAULT_LOCALE = "en-US"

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

// The root page: Hagilight's transit page. It forwards to the entry locale, is kept out of search, lists every other language as a
// plain link and carries hreflang alternates for all locales.
export function verifyTransit({ html, locales = LOCALES, defaultLocale = DEFAULT_LOCALE, siteUrl = SITE_URL }) {
  const problems = []
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(html.includes("data-hagilight-transit"), "not a Hagilight transit page")
  expect(/<meta name="robots" content="noindex,follow"/u.test(html), "the transit page is not noindex")
  expect(html.includes(`<link rel="canonical" href="${siteUrl}/${defaultLocale}/"`), `canonical is not ${siteUrl}/${defaultLocale}/`)
  expect(html.includes('hreflang="x-default"'), "missing x-default hreflang")
  for (const code of locales) {
    expect(html.includes(`hreflang="${code}"`), `missing hreflang ${code}`)
    expect(html.includes(`href="/${code}/"`), `no link to /${code}/`)
  }
  return { problems }
}

async function main() {
  const themes = JSON.parse(await readFile(path.join(root, "src/data/themes.json"), "utf8")).themes
  const themeIds = themes.map((t) => t.id)
  const familySizes = Object.values(Object.groupBy(themes, (theme) => theme.hue)).map((group) => group.length)
  const unavoidablePairs = Math.max(0, 2 * Math.max(0, ...familySizes) - themes.length - 1)
  const problems = []
  const pages = LOCALES.map((code) => ({ file: `dist/${code}/index.html`, lang: code, canonical: `${SITE_URL}/${code}/` }))
  for (const page of pages) {
    if (!existsSync(path.join(root, page.file))) {
      problems.push(`${page.file}: missing`)
      continue
    }
    const html = await readFile(path.join(root, page.file), "utf8")
    const result = verifyPage({ html, lang: page.lang, canonical: page.canonical, themeIds })
    if (result.drawers !== themeIds.length) problems.push(`${page.file}: ${result.drawers} drawers, themes.json lists ${themeIds.length}`)
    const hues = Array.from(html.matchAll(/<li class="drawer"[^>]* data-hue="([^"]+)"/gu), ([, hue]) => hue)
    if (hues.length !== themeIds.length || hues.filter((hue, i) => hue === hues[i - 1]).length > unavoidablePairs) {
      problems.push(`${page.file}: default order has avoidable same-family pairs`)
    }
    problems.push(...result.problems.map((p) => `${page.file}: ${p}`))
  }
  if (!existsSync(path.join(root, "dist/index.html"))) problems.push("dist/index.html: missing")
  else {
    const html = await readFile(path.join(root, "dist/index.html"), "utf8")
    problems.push(...verifyTransit({ html }).problems.map((p) => `dist/index.html: ${p}`))
  }
  // The old /en/ path is gone on purpose: English lives at /en-US/ like every other locale, with no compatibility page.
  if (existsSync(path.join(root, "dist/en"))) problems.push("dist/en: the old /en/ path must not exist")
  for (const file of ["dist/robots.txt", "dist/sitemap.xml", "dist/favicon.svg"]) {
    if (!existsSync(path.join(root, file))) problems.push(`${file}: missing`)
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`problem: ${problem}`)
    process.exitCode = 1
  } else console.log(`verified ${pages.length} language pages and the transit root, ${themeIds.length} themes`)
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) await main()
