// 编辑器文案的键(任务 6.1):十种语言的键集合相同、占位符相同;代码里用到的每个键都存在;en-US 没有无用的键。
// 键从代码里读:字面量 "section.x" 直接取,模板键(如 `colors.${variant}`)按它们能取的值展开。
import { readdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

import { parse } from "yaml"
import { describe, expect, it } from "vitest"

import { BASES, GROUP_ORDER, PLATFORMS, VARIANTS, groupOptions } from "../model.ts"

const SITE = resolve(".")
const LOCALES_DIR = resolve(SITE, "src/i18n/locales")
const EDITOR_DIR = resolve(SITE, "src/editor")

// 语言范围以 hagi18n.yaml 为准(与 src/i18n/index.ts 的 LOCALES 一致,那里另有测试)。
const hagi = parse(readFileSync(resolve(SITE, "hagi18n.yaml"), "utf8")) as { baseLocale: string; targetLocales: string[] }
const LOCALES = [hagi.baseLocale, ...hagi.targetLocales]

const load = (locale: string): Record<string, string> => parse(readFileSync(resolve(LOCALES_DIR, locale, "editor.yml"), "utf8")) as Record<string, string>
const EN = load("en-US")
const EN_KEYS = Object.keys(EN).sort()

const placeholders = (text: string) => [...text.matchAll(/\{([A-Za-z]+)\}/gu)].map((m) => m[1]).sort()

// 代码里的源文件(不含测试)。
function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = resolve(dir, e.name)
    if (e.isDirectory()) return e.name === "__tests__" ? [] : sources(p)
    return /\.tsx?$/u.test(e.name) ? [p] : []
  })
}
const PAGE = resolve(SITE, "src/pages/editor/[locale]/index.astro")
const CODE = [...sources(EDITOR_DIR), ...sources(resolve(SITE, "src/lib/theme-engine")), PAGE].map((p) => readFileSync(p, "utf8")).join("\n")

// 引擎里的问题键(source.ts / storage.ts 的 key: "…")。
const engineKeys = (file: string) => [...readFileSync(resolve(SITE, "src/lib/theme-engine", file), "utf8").matchAll(/key: "([A-Za-z0-9]+)"/gu)].map((m) => m[1])

// 模板键能取到的值,全部展开。
function expandedKeys(): string[] {
  const out: string[] = []
  for (const v of VARIANTS) out.push(`colors.${v}`, `contrast.${v}`, `previews.${v}`)
  for (const b of BASES) out.push(`colors.${b}`)
  for (const g of GROUP_ORDER) {
    out.push(`presets.group.${g}`)
    for (const o of groupOptions(g)) out.push(`presets.option.${o}`)
  }
  for (const s of ["supported", "unsupported", "unverified"]) out.push(`presets.support.${s}`)
  for (const pair of ["candidate", "preedit", "hlCandidate", "hlPreedit", "comment", "hlComment", "label"]) out.push(`contrast.pair.${pair}`)
  for (const p of PLATFORMS) out.push(`previews.${p}`, `export.where.${p}`)
  out.push("export.where.pinshuo", "export.where.source")
  for (const id of ["weasel", "squirrel", "fcitx5Light", "fcitx5Dark", "pinshuo", "source"]) out.push(`export.file.${id}`)
  for (const id of ["start", "edit", "check", "export"]) out.push(`guide.step.${id}`)
  for (const k of engineKeys("source.ts")) out.push(`error.${k}`)
  // writeFailed 是保存失败的原因(显示为 saved.reasonWriteFailed),不是存储通知,所以不展开为 storage.*。
  for (const k of engineKeys("storage.ts").filter((k) => k !== "writeFailed")) out.push(`storage.${k}`)
  return out
}

// 字面量键:代码里形如 "namespace.key" 的字符串(命名空间取自英文字典的第一段),加上 t("title") 这类顶层键和页面上的 messages.editor.x。
function literalKeys(): string[] {
  const namespaces = new Set(EN_KEYS.map((k) => k.split(".")[0]))
  const dotted = [...CODE.matchAll(/"([a-zA-Z]+(?:\.[a-zA-Z0-9]+)+)"/gu)].map((m) => m[1]).filter((k) => namespaces.has(k.split(".")[0]))
  const top = [...CODE.matchAll(/\bt\(\s*"([a-zA-Z]+)"/gu)].map((m) => m[1])
  const page = [...CODE.matchAll(/messages\.editor\.([a-zA-Z]+)/gu)].map((m) => m[1])
  return [...dotted, ...top, ...page]
}

describe("editor strings in every locale (6.1)", () => {
  it("every locale has exactly the English key set", () => {
    for (const locale of LOCALES) {
      const keys = Object.keys(load(locale)).sort()
      expect({ locale, missing: EN_KEYS.filter((k) => !keys.includes(k)), extra: keys.filter((k) => !EN_KEYS.includes(k)) }).toEqual({ locale, missing: [], extra: [] })
    }
  })

  it("every locale uses the same {placeholders} as English for each key", () => {
    for (const locale of LOCALES) {
      const dict = load(locale)
      for (const key of EN_KEYS) {
        expect({ locale, key, ph: placeholders(dict[key] ?? "") }).toEqual({ locale, key, ph: placeholders(EN[key]) })
      }
    }
  })

  it("every value is a non-empty string", () => {
    for (const locale of LOCALES) {
      for (const [key, value] of Object.entries(load(locale))) expect({ locale, key, ok: typeof value === "string" && value.trim() !== "" }).toEqual({ locale, key, ok: true })
    }
  })

  it("every key the editor code uses exists in English", () => {
    const used = new Set([...literalKeys(), ...expandedKeys()])
    const missing = [...used].filter((k) => !(k in EN))
    expect(missing).toEqual([])
  })

  it("every English key is used by the code (no dead strings)", () => {
    const used = new Set([...literalKeys(), ...expandedKeys()])
    const dead = EN_KEYS.filter((k) => !used.has(k))
    expect(dead).toEqual([])
  })
})
