// Checks the built dist/ in two scopes. "locale-pages": every language page (/<locale>/) exists with the right <html lang>, canonical
// and hreflang links, one drawer per theme in src/data/themes.json, and ships only the analytics Hagilight is configured for. The
// language pages work without JavaScript; the first-party scripts there are the early light/dark script at /mode.js, the bundled
// finder and Hagilight's footer module under /_astro/, all from this site and never from another host. The one inline script allowed
// is Hagilight's PostHog bootstrap (analytics are on by default; the consent popup gates them). Any other analytics or tracking fails,
// and no language page may load the theme editor's code. "editor-pages": every /editor/<locale>/ page loads only site-owned /_astro/
// modules, the site's own /mode.js and the two pinned Astro island bootstrap scripts, ships the same Hagilight analytics and consent popup
// as a language page (and no other tracking), and loads nothing from another host; it carries the same head basics (canonical,
// hreflang, icon) and footer as a language page. The root (/) is Hagilight's RootTransit page, checked separately by verifyTransit.
// Run after `pnpm run build`.
import { createHash } from "node:crypto"
import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { SITE_URL } from "../site.config.mjs"

// The inline script Hagilight writes into every page head when PostHog is on (analytics default). Matched by its marker only.
export const HAGILIGHT_POSTHOG_BOOTSTRAP = /data-hagilight-analytics="posthog"/u
// Hagilight's inert consent data: one JSON descriptor per analytics provider, and the consent popup's configuration.
export const HAGILIGHT_DATA_BLOCK = /data-hagilight-analytics="(posthog|googleAnalytics|fiftyOneLa)"|id="hagilight-consent-config"/u
const HAGILIGHT_PROVIDERS = ["posthog", "googleAnalytics", "fiftyOneLa"]
// The editor page has two inline scripts, both written by Astro's island runtime (client:only). Their CSP hashes are pinned: a new
// Astro version that changes them fails here until the pins are checked again (see docs/decisions/0001).
export const EDITOR_INLINE_HASHES = new Set(["Y8t0ntteBwH+PqGKUyjWW3CAk+BNJKSoQc0xZ68FjhM=", "xKBggZ2csD5Lp4tQr9izOLUTCZc1Nf4gged/rUHQ2+Y="])
const SITE_JS = /^\/_astro\/[^/]+\.js$/u
const SITE_CSS = /^\/_astro\/[^/]+\.css$/u
const TRACKING = /googletagmanager|google-analytics|plausible|umami|clarity\.ms|sdk\.51\.la|gtag\s*\(/iu

// Kept in step with LOCALES in src/i18n/index.ts (the site test checks it).
export const LOCALES = ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"]
export const DEFAULT_LOCALE = "en-US"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")

// Scope "locale-pages". editorEntries: the editor island's module URLs (from dist/editor/*); no language page may reference them.
export function verifyPage({ html, lang, canonical, themeIds, editorEntries = [] }) {
  const problems = []
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(html.includes(`<html lang="${lang}"`), `html lang is not ${lang}`)
  expect(html.includes(`<link rel="canonical" href="${canonical}"`), `canonical link is not ${canonical}`)
  expect(html.includes('hreflang="x-default"'), "missing x-default hreflang")
  for (const id of themeIds) expect(html.includes(`data-id="${id}"`), `no drawer for theme ${id}`)
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gu)]
  let ownFiles = 0
  for (const [, attrs, body] of scripts) {
    const src = /\bsrc="([^"]+)"/u.exec(attrs)?.[1]
    if (!src) {
      // Inline is allowed only as Hagilight's own data: a PostHog bootstrap, or the inert consent descriptors (no code).
      const isPostHogBootstrap = HAGILIGHT_POSTHOG_BOOTSTRAP.test(body)
      const isDataBlock = /\btype="application\/json"/u.test(attrs) && HAGILIGHT_DATA_BLOCK.test(attrs)
      expect(isPostHogBootstrap || isDataBlock, "an inline <script> other than Hagilight's analytics data or PostHog bootstrap")
      continue
    }
    ownFiles += 1
    expect(src === "/mode.js" || /^\/_astro\/[^/]+\.js$/u.test(src), `script ${src} is not one of the site's own files`)
  }
  // mode.js, the page module (finder and footer), and Hagilight's own modules: PostHog, Google Analytics, 51LA, the consent popup.
  expect(ownFiles <= 6, `the page ships ${ownFiles} first-party scripts; at most 6 are allowed`)
  const providers = [...html.matchAll(/data-hagilight-analytics="([^"]+)"/gu)].map((match) => match[1])
  for (const provider of providers) expect(HAGILIGHT_PROVIDERS.includes(provider), `analytics descriptor for ${provider} is not an allowed provider`)
  expect(new Set(providers).size === providers.length, "an analytics provider is described more than once")
  // Live tags only: the descriptors' data and the scripts are set aside; the visible markup must not load a tracker itself.
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, "")
  expect(!TRACKING.test(markup), "a live analytics or tracking tag is in the page markup")
  expect(!/<img[^>]+src="https?:\/\//iu.test(html), "the page loads an image from another host")
  // No island and no editor code: a language page never hydrates anything.
  expect(!/<astro-island\b|\bcomponent-url=|\brenderer-url=/u.test(html), "an Astro island (editor code) is on a language page")
  for (const entry of editorEntries) expect(!html.includes(entry), `the editor bundle ${entry} is on a language page`)
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gu)) {
    if (!/\brel="stylesheet"/u.test(tag)) continue
    const href = /\bhref="([^"]+)"/u.exec(tag)?.[1] ?? ""
    expect(SITE_CSS.test(href), `stylesheet ${href} is not one of the site's own files`)
  }
  return { problems, drawers: (html.match(/class="drawer"/gu) ?? []).length }
}

// Scope "editor-pages": /editor/<locale>/. Its only code is the Astro island (App and the island renderer, both under /_astro/), the
// light/dark script /mode.js (the one the language pages use), Hagilight's analytics and consent popup (the same ones the language
// pages ship, consent-gated) and the two pinned inline bootstrap scripts. No other tracking and no third-party resource.
export function verifyEditorPage({ html, lang, canonical }) {
  const problems = []
  const expect = (condition, message) => {
    if (!condition) problems.push(message)
  }
  expect(html.includes(`<html lang="${lang}"`), `html lang is not ${lang}`)
  expect(/<astro-island\b/u.test(html), "the editor island is missing")
  // The same page basics as a language page: canonical, hreflang alternates, the site icon and the shared Hagilight footer.
  if (canonical) expect(html.includes(`<link rel="canonical" href="${canonical}"`), `canonical link is not ${canonical}`)
  expect(html.includes('hreflang="x-default"'), "missing x-default hreflang")
  expect(html.includes('<link rel="icon"'), "the site icon link is missing")
  expect(/<footer\b[^>]*\bclass="hagilight-footer"/u.test(html), "the shared Hagilight footer is missing")
  // Analytics are on, as on a language page, so the consent popup that gates them must be there too.
  expect(html.includes('id="hagilight-consent-config"'), "the consent popup is missing from the editor page")
  const providers = [...html.matchAll(/data-hagilight-analytics="([^"]+)"/gu)].map((match) => match[1])
  for (const provider of providers) expect(HAGILIGHT_PROVIDERS.includes(provider), `analytics descriptor for ${provider} is not an allowed provider`)
  expect(new Set(providers).size === providers.length, "an analytics provider is described more than once")
  for (const [, attrs, body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gu)) {
    const src = /\bsrc="([^"]+)"/u.exec(attrs)?.[1]
    if (src) {
      expect(src === "/mode.js" || SITE_JS.test(src), `script ${src} is not a site-owned /_astro/ module or /mode.js`)
      continue
    }
    // Inline code is only the pinned Astro bootstrap or Hagilight's own inert JSON data blocks (the analytics descriptors and the consent configuration).
    const isHagilightData = /\btype="application\/json"/u.test(attrs) && HAGILIGHT_DATA_BLOCK.test(attrs)
    const hash = createHash("sha256").update(body).digest("base64")
    expect(isHagilightData || EDITOR_INLINE_HASHES.has(hash), `an inline <script> is not a pinned Astro bootstrap or Hagilight's analytics data (sha256-${hash})`)
  }
  for (const [, attr, value] of html.matchAll(/\b(component-url|renderer-url)="([^"]+)"/gu)) {
    expect(SITE_JS.test(value), `${attr} ${value} is not a site-owned /_astro/ module`)
  }
  for (const [tag] of html.matchAll(/<link\b[^>]*>/gu)) {
    const href = /\bhref="([^"]+)"/u.exec(tag)?.[1] ?? ""
    if (/\brel="stylesheet"/u.test(tag)) expect(SITE_CSS.test(href), `stylesheet ${href} is not one of the site's own files`)
    else if (/\brel="(?:canonical|alternate)"/u.test(tag)) expect(href.startsWith(`${SITE_URL}/`), `link ${href} points to another host`)
    else expect(href.startsWith("/") && !href.startsWith("//"), `link ${href} points to another host`)
  }
  for (const [, src] of html.matchAll(/<(?:img|iframe|source)\b[^>]*\bsrc="([^"]+)"/gu)) {
    expect(src.startsWith("/") && !src.startsWith("//"), `${src} loads from another host`)
  }
  const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gu, "")
  expect(!TRACKING.test(markup), "a live analytics or tracking tag is in the editor page")
  return { problems }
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
  // The editor scope first: its island's module URLs are what the language pages must not reference.
  const editorEntries = new Set()
  for (const code of LOCALES) {
    const file = `dist/editor/${code}/index.html`
    if (!existsSync(path.join(root, file))) {
      problems.push(`${file}: missing`)
      continue
    }
    const html = await readFile(path.join(root, file), "utf8")
    problems.push(...verifyEditorPage({ html, lang: code, canonical: `${SITE_URL}/editor/${code}/` }).problems.map((p) => `${file}: ${p}`))
    for (const [, ref] of html.matchAll(/\b(?:component-url|renderer-url)="([^"]+)"/gu)) editorEntries.add(ref)
  }
  const pages = LOCALES.map((code) => ({ file: `dist/${code}/index.html`, lang: code, canonical: `${SITE_URL}/${code}/` }))
  for (const page of pages) {
    if (!existsSync(path.join(root, page.file))) {
      problems.push(`${page.file}: missing`)
      continue
    }
    const html = await readFile(path.join(root, page.file), "utf8")
    const result = verifyPage({ html, lang: page.lang, canonical: page.canonical, themeIds, editorEntries: [...editorEntries] })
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
  } else console.log(`verified ${pages.length} language pages, ${LOCALES.length} editor pages and the transit root, ${themeIds.length} themes`)
}

if (process.argv[1] && import.meta.url === new URL(process.argv[1], "file://").href) await main()
