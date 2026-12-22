import { parse } from "yaml"

import { fmt } from "./format.ts"
import { CANDIDATES, COMMENTS } from "./samples.ts"

// The locale range follows Hagilight's ten site locales (see @hagicode/hagilight-core, root-transit-locale), so every language the
// HagiCode sites offer is offered here too. The copy lives in YAML under ./locales/<locale>/ and is maintained with hagi18n.
export const LOCALES = ["en-US", "zh-CN", "zh-Hant", "ja-JP", "ko-KR", "de-DE", "fr-FR", "es-ES", "pt-BR", "ru-RU"] as const
export type Locale = (typeof LOCALES)[number]

// The entry locale: where the root transit page forwards to, and the hreflang x-default (the Hagilight default).
export const DEFAULT_LOCALE: Locale = "en-US"

export interface LocaleMeta {
  /** The language's own name, shown in the language chooser. */
  label: string
  /** `og:locale` value. */
  og: string
  /** Chinese locales show the Chinese theme names (vertical slips); every other locale shows the English names. */
  themeNames: "zh" | "en"
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  "en-US": { label: "English", og: "en_US", themeNames: "en" },
  "zh-CN": { label: "简体中文", og: "zh_CN", themeNames: "zh" },
  "zh-Hant": { label: "繁體中文", og: "zh_TW", themeNames: "zh" },
  "ja-JP": { label: "日本語", og: "ja_JP", themeNames: "en" },
  "ko-KR": { label: "한국어", og: "ko_KR", themeNames: "en" },
  "de-DE": { label: "Deutsch", og: "de_DE", themeNames: "en" },
  "fr-FR": { label: "Français", og: "fr_FR", themeNames: "en" },
  "es-ES": { label: "Español", og: "es_ES", themeNames: "en" },
  "pt-BR": { label: "Português (Brasil)", og: "pt_BR", themeNames: "en" },
  "ru-RU": { label: "Русский", og: "ru_RU", themeNames: "en" },
}

// Every locale has its own route, `/<locale>/`, as on the other Hagilight sites. The root `/` is the transit page.
export const homePath = (locale: Locale) => `/${locale}/`
export const editorPath = (locale: Locale) => `/editor/${locale}/`

export const isLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value)

export interface Messages {
  lang: string
  siteTitle: string
  siteDescription: (count: number) => string
  nav: { themes: string; install: string; docs: string; source: string; language: string; editor: string }
  hero: { title: string; lead: (count: number) => string }
  finder: {
    label: string
    placeholder: string
    pickColor: string
    hueGroup: string
    hues: Record<string, string>
    sort: string
    sorts: { mixed: string; hue: string; name: string; contrast: string }
    appearance: string
    light: string
    dark: string
    shownAll: string
    shownSome: string
    byColor: string
    emptyTitle: string
    emptyHint: string
    reset: string
    guide: { try: string; next: string }
  }
  wall: { label: string; add: string; open: string; contrast: string; contrastShort: string; downloads: string; edit: string; editShort: string }
  detail: {
    close: string
    prev: string
    next: string
    previewNote: string
    roles: string
    copy: string
    copied: string
    textContrast: string
    highlightContrast: string
    candidates: string[]
    comments: string[]
    roleNames: Record<string, string>
    download: string
    windows: string
    macos: string
    linuxLight: string
    linuxDark: string
    pinshuo: string
    installTitle: string
    openInEditor: string
    shareLink: string
    yours: string
  }
  install: {
    title: string
    lead: string
    unverified: string
    steps: { platform: string; frontend: string; items: string[] }[]
  }
  footer: { license: string; org: string; issues: string }
  // The editor strings: flat dotted keys (e.g. "colors.invalid") with {placeholders}; the same key set in every locale (a test checks it).
  editor: Record<string, string>
}

// Fills {placeholders} in a message template. The same templates reach the browser script as data attributes.
export { fmt }


const files = import.meta.glob<string>("./locales/*/*.yml", { query: "?raw", import: "default", eager: true })

const read = (locale: Locale, file: string): Record<string, any> => {
  const raw = files[`./locales/${locale}/${file}.yml`]
  if (raw === undefined) throw new Error(`Missing locale file src/i18n/locales/${locale}/${file}.yml`)
  return parse(raw) as Record<string, any>
}

const build = (locale: Locale): Messages => {
  const site = read(locale, "site")
  const finder = read(locale, "finder")
  const detail = read(locale, "detail")
  const install = read(locale, "install")
  const editor = read(locale, "editor")
  return {
    lang: locale,
    siteTitle: site.siteTitle,
    siteDescription: (n) => fmt(site.siteDescription, { n }),
    nav: site.nav,
    hero: { title: site.hero.title, lead: (n) => fmt(site.hero.lead, { n }) },
    finder: finder as Messages["finder"],
    wall: detail.wall,
    editor: editor as Record<string, string>,
    detail: { ...detail.detail, candidates: CANDIDATES, comments: COMMENTS },
    install: install as Messages["install"],
    footer: site.footer,
  }
}

export const MESSAGES = Object.fromEntries(LOCALES.map((locale) => [locale, build(locale)])) as Record<Locale, Messages>
