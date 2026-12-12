// 源文件 theme.yaml 的写出与导入(任务 3.4)。导入只认源文件,不认平台文件:平台文件有损,推导的角色无法可靠地反推基色。
// 导入是纯函数:出错时返回错误列表,不修改任何东西,调用方的当前编辑保持不变。
// 错误用编号(key)加参数表示,不写死中文,界面用 hagi18n 的文案显示(任务 5.2 / 6.1)。
import { parse } from "yaml"

import { lum, parseHex, type DeriveRules } from "./color.ts"
import { GROUP_ORDER, type GroupName, type ThemeSource } from "./export.ts"

const HEX = /^#[0-9a-f]{6}$/
const ID = /^[a-z][a-z0-9-]*$/
const BASES = ["surface", "text", "accent"] as const
const VARIANTS = ["light", "dark"] as const
const KNOWN_KEYS = ["id", "name", "name_en", "author", "license", "style", "light", "dark"]

export interface GroupRules {
  groups: Record<GroupName, { default: string; options: Record<string, unknown> }>
}

// 一条问题:key 是固定编号,params 是要填进文案的值。
export interface Problem {
  key: string
  params?: Record<string, string | number>
}

export function validateStyle(style: unknown, rules: GroupRules): Problem[] {
  const p: Problem[] = []
  if (style === undefined || style === null) return p
  if (typeof style !== "object" || Array.isArray(style)) return [{ key: "styleNotMap" }]
  for (const [g, name] of Object.entries(style as Record<string, unknown>)) {
    if (!(GROUP_ORDER as readonly string[]).includes(g)) {
      p.push({ key: "styleUnknownGroup", params: { group: g } })
    } else if (typeof name !== "string") {
      p.push({ key: "styleNotName", params: { group: g } })
    } else if (!(name in rules.groups[g as GroupName].options)) {
      p.push({ key: "styleUnknownPreset", params: { group: g, name, options: Object.keys(rules.groups[g as GroupName].options).join(", ") } })
    }
  }
  return p
}

export function validateSource(t: unknown, rules: DeriveRules & GroupRules): Problem[] {
  const p: Problem[] = []
  if (typeof t !== "object" || t === null || Array.isArray(t)) return [{ key: "notMap" }]
  const o = t as Record<string, unknown>
  for (const k of ["id", "name", "name_en", "author", "license"]) {
    if (typeof o[k] !== "string" || !(o[k] as string).trim()) p.push({ key: "missing", params: { field: k } })
  }
  if (typeof o.id === "string" && !ID.test(o.id)) p.push({ key: "idFormat" })
  for (const v of VARIANTS) {
    const block = o[v]
    if (typeof block !== "object" || block === null) {
      p.push({ key: "missingVariant", params: { variant: v } })
      continue
    }
    for (const b of BASES) {
      const val = (block as Record<string, unknown>)[b]
      if (typeof val !== "string" || !HEX.test(val)) p.push({ key: "hexFormat", params: { field: `${v}.${b}`, value: String(val) } })
    }
  }
  for (const k of Object.keys(o)) if (!KNOWN_KEYS.includes(k)) p.push({ key: "extraKey", params: { field: k } })
  p.push(...validateStyle(o.style, rules))
  if (p.length === 0) {
    const below = rules.derive.darkBelowLuminance
    const dark = o.dark as { surface: string }
    const light = o.light as { surface: string }
    if (lum(parseHex(dark.surface)) >= below) p.push({ key: "toneDark" })
    if (lum(parseHex(light.surface)) < below) p.push({ key: "toneLight" })
  }
  return p
}

// 存储读取时用:任何输入都返回布尔值,不抛错。
export function isValidSource(t: unknown, rules: DeriveRules & GroupRules): boolean {
  try {
    return validateSource(t, rules).length === 0
  } catch {
    return false
  }
}

export type ImportResult = { ok: true; theme: ThemeSource } | { ok: false; errors: Problem[] }

// 解析并校验一份 theme.yaml 文本。纯函数,不修改输入。
export function importSource(text: string, rules: DeriveRules & GroupRules): ImportResult {
  let doc: unknown
  try {
    doc = parse(text)
  } catch (e) {
    return { ok: false, errors: [{ key: "yamlParse", params: { message: e instanceof Error ? e.message : String(e) } }] }
  }
  const errors = validateSource(doc, rules)
  if (errors.length > 0) return { ok: false, errors }
  const d = doc as ThemeSource
  const theme: ThemeSource = {
    id: d.id,
    name: d.name,
    name_en: d.name_en,
    author: d.author,
    license: d.license,
    light: { surface: d.light.surface, text: d.light.text, accent: d.light.accent },
    dark: { surface: d.dark.surface, text: d.dark.text, accent: d.dark.accent },
  }
  if (d.style) theme.style = { ...d.style }
  return { ok: true, theme }
}

// 写出源文件。格式固定,字符串用 JSON 双引号(YAML 也认),所以导入后再导出得到同一份文本。
export function writeSource(t: ThemeSource): string {
  const q = (s: string) => JSON.stringify(s)
  const lines = [
    "# 主题源:与平台无关。改这里,再运行 scripts/generate.py,不要直接改生成的产物。",
    `id: ${q(t.id)}`,
    `name: ${q(t.name)}`,
    `name_en: ${q(t.name_en)}`,
    `author: ${q(t.author)}`,
    `license: ${q(t.license)}`,
  ]
  for (const v of ["dark", "light"] as const) {
    lines.push(`${v}:`)
    for (const b of ["surface", "text", "accent"] as const) lines.push(`  ${b}: ${q(t[v][b])}`)
  }
  const chosen = Object.entries(t.style ?? {}).filter(([, name]) => name && name !== "standard" && name !== "horizontal")
  if (chosen.length > 0) {
    lines.push("style:")
    for (const [g, name] of chosen) lines.push(`  ${g}: ${q(name as string)}`)
  }
  return lines.join("\n") + "\n"
}
