// The Pinshuo theme index: what the Pinshuo settings panel and `pinshuo theme search` download to list, search and install the
// catalogue's themes. Built at build time from src/data/themes.json, so the site stays static.
//
// Served at /pinshuo/themes.json (the index) and /pinshuo/themes/<id>.json (one theme file, byte for byte the repository's
// pinshuo/<id>.json). The format is a contract with the `pinshuo` repository (decision 0075 there); change it only together with
// `crates/pinshuo-config/src/theme_index.rs`, and raise `version` for a change an older client would misread.
import themeData from "@/data/themes.json"
import { CATALOG } from "@/editor/catalog.ts"
import { renderPinshuo, type ThemeSource } from "@/lib/theme-engine/export.ts"

export const INDEX_FORMAT = "pinshuo-theme-index"
export const INDEX_VERSION = 1
export const INDEX_PATH = "/pinshuo/themes.json"
export const themeFilePath = (id: string) => `/pinshuo/themes/${id}.json`

type Variant = { surface: string; text: string; accent: string }

export interface PinshuoIndexEntry {
  id: string
  name: string
  nameEn: string
  author: string
  license: string
  hue: string
  // Absolute URL of the theme file; the same content is inlined in `theme`, so a client can install from the index alone.
  file: string
  theme: { name: string; dark: Variant; light: Variant }
}

export interface PinshuoIndex {
  format: typeof INDEX_FORMAT
  version: typeof INDEX_VERSION
  site: string
  themes: PinshuoIndexEntry[]
}

const hues = new Map((themeData as unknown as { themes: Array<{ id: string; hue: string }> }).themes.map((t) => [t.id, t.hue]))

export function pinshuoThemes(): ThemeSource[] {
  return CATALOG
}

export function pinshuoThemeFile(t: ThemeSource): string {
  return renderPinshuo(t)
}

export function buildPinshuoIndex(site: URL | string, themes: ThemeSource[] = CATALOG): PinshuoIndex {
  const base = new URL("/", site)
  const pick = (v: Variant): Variant => ({ surface: v.surface, text: v.text, accent: v.accent })
  return {
    format: INDEX_FORMAT,
    version: INDEX_VERSION,
    site: base.href,
    themes: themes.map((t) => ({
      id: t.id,
      name: t.name,
      nameEn: t.name_en,
      author: t.author,
      license: t.license,
      hue: hues.get(t.id) ?? "",
      file: new URL(themeFilePath(t.id), base).href,
      theme: { name: t.name, dark: pick(t.dark), light: pick(t.light) },
    })),
  }
}
