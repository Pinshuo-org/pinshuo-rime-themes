// 四个平台文件和拼说主题文件的导出。逐字节对应 scripts/themelib.py 的 render_rime、style_lines、fcitx5_values、render_fcitx5、render_pinshuo。
// 任何一处字符串拼接不同,金样本测试(site/scripts/__tests__/theme-export.test.mjs)都会失败。
import { contrastHex, derive, parseHex, toHex, type BasePalette, type DeriveRules, type Roles } from "./color.ts"

export const VARIANTS = ["light", "dark"] as const
export type Variant = (typeof VARIANTS)[number]

// 与 Python 的 GROUPS 顺序一致:输出行的顺序依赖它。
export const GROUP_ORDER = ["shape", "density", "text", "shadow", "translucency", "layout"] as const
export type GroupName = (typeof GROUP_ORDER)[number]

export interface ThemeSource {
  id: string
  name: string
  name_en: string
  author: string
  license: string
  light: BasePalette
  dark: BasePalette
  style?: Partial<Record<GroupName, string>> | null
}

export interface OptionEntry {
  support: string
  keys: Record<string, string | number | boolean>
}

export interface ExportRules extends DeriveRules {
  groups: Record<GroupName, { default: string; options: Record<string, Record<"weasel" | "squirrel" | "fcitx5", OptionEntry>> }>
  fcitx5: {
    baseline: Record<string, number>
    margins: Record<string, string>
    factors: Record<string, string>
  }
}

const HEADER = (id: string) => `# 由 scripts/generate.py 从 themes/${id}/theme.yaml 生成,不要直接改。`

// 选中的预设名;没写的组取默认值。
export function resolvedStyle(t: ThemeSource, rules: ExportRules): Record<GroupName, string> {
  const chosen = t.style ?? {}
  const out = {} as Record<GroupName, string>
  for (const g of GROUP_ORDER) out[g] = chosen[g] ?? rules.groups[g].default
  return out
}

function yamlScalar(v: string | number | boolean): string {
  if (typeof v === "boolean") return v ? "true" : "false"
  return String(v)
}

// 预设里该平台已验证支持的键,按预设组顺序输出为 patch 下面的行。
export function styleLines(t: ThemeSource, platform: "weasel" | "squirrel", rules: ExportRules): string[] {
  const rs = resolvedStyle(t, rules)
  const lines: string[] = []
  for (const g of GROUP_ORDER) {
    const entry = rules.groups[g].options[rs[g]][platform]
    if (entry.support !== "supported") continue
    for (const [k, v] of Object.entries(entry.keys)) lines.push(`  ${k}: ${yamlScalar(v)}`)
  }
  return lines
}

// Rime 的 0xBBGGRR:颜色是小写十六进制,按 BBGGRR 顺序拼。
export function toBgr(h: string): string {
  return `0x${h.slice(5, 7)}${h.slice(3, 5)}${h.slice(1, 3)}`
}

function schemeId(t: ThemeSource, variant: Variant): string {
  return `pinshuo_${t.id.replace(/-/g, "_")}_${variant}`
}

function schemeName(t: ThemeSource, variant: Variant): string {
  const zh = variant === "dark" ? "深色" : "浅色"
  const en = variant === "dark" ? "Dark" : "Light"
  return `拼说${t.name}${zh} / Pinshuo ${t.name_en} ${en}`
}

// 与 Python 的 rime_scheme 字典顺序一致。
function rimeScheme(t: ThemeSource, variant: Variant, squirrel: boolean, rules: ExportRules): Array<[string, string]> {
  const r: Roles = derive(t[variant], rules)
  const c: Array<[string, string]> = [
    ["text_color", r.text],
    ["back_color", r.surface],
    ["border_color", r.border],
    ["hilited_text_color", r.hl_text],
    ["hilited_back_color", r.hl],
    ["candidate_text_color", r.text],
    ["candidate_back_color", r.surface],
    ["hilited_candidate_text_color", r.hl_text],
    ["hilited_candidate_back_color", r.hl],
    ["comment_text_color", r.mute],
    ["hilited_comment_text_color", r.hl_mute],
    ["label_color", r.label],
  ]
  if (squirrel) c.push(["hilited_candidate_label_color", r.hl_text])
  return c
}

// 小狼毫或鼠须管的补丁。JSON.stringify 与 Python 的 json.dumps(ensure_ascii=False) 对中文和引号的转义一致。
export function renderRime(t: ThemeSource, squirrel: boolean, rules: ExportRules): string {
  const target = squirrel ? "squirrel.custom.yaml" : "weasel.custom.yaml"
  const lines = [HEADER(t.id)]
  lines.push(`# 用法:把 patch 下面的内容并进你的 ${target}(已有 patch: 就合并,不要写两个),然后重新部署。`)
  lines.push("# 颜色是 BGR 顺序 0xBBGGRR,和常见的 RGB 十六进制相反;换算由生成脚本做,不要手写。")
  lines.push("patch:")
  for (const v of VARIANTS) {
    lines.push(`  "preset_color_schemes/${schemeId(t, v)}":`)
    lines.push(`    name: ${JSON.stringify(schemeName(t, v))}`)
    lines.push(`    author: ${JSON.stringify(t.author)}`)
    for (const [k, hex] of rimeScheme(t, v, squirrel, rules)) lines.push(`    ${k}: ${toBgr(hex)}`)
  }
  if (squirrel) {
    lines.push(`  style/color_scheme: ${schemeId(t, "light")}`)
    lines.push(`  style/color_scheme_dark: ${schemeId(t, "dark")}`)
  } else {
    lines.push(`  style/color_scheme: ${schemeId(t, "light")}  # 想用深色,改成 ${schemeId(t, "dark")}`)
  }
  lines.push(...styleLines(t, squirrel ? "squirrel" : "weasel", rules))
  return lines.join("\n") + "\n"
}

// fcitx5 的边距与字号系数:基线加上选中预设里 fcitx5 已验证支持的键。
export function fcitx5Values(t: ThemeSource, rules: ExportRules): { margins: Record<string, number>; factors: Record<string, number> } {
  const margins: Record<string, number> = { ...rules.fcitx5.baseline }
  const factors: Record<string, number> = {}
  const rs = resolvedStyle(t, rules)
  for (const g of GROUP_ORDER) {
    const entry = rules.groups[g].options[rs[g]].fcitx5
    if (entry.support !== "supported") continue
    for (const [k, v] of Object.entries(entry.keys)) {
      if (k in rules.fcitx5.factors) factors[k] = Number(v)
      else if (k in margins) margins[k] = Number(v)
      else throw new Error(`fcitx5 映射里未知的键 ${k}`)
    }
  }
  return { margins, factors }
}

export function renderFcitx5(t: ThemeSource, variant: Variant, rules: ExportRules): string {
  const r = derive(t[variant], rules)
  const zh = variant === "dark" ? "深色" : "浅色"
  const en = variant === "dark" ? "Dark" : "Light"
  const { margins, factors } = fcitx5Values(t, rules)
  const margin = (key: string) => {
    const n = margins[key]
    return `[${rules.fcitx5.margins[key]}]\nLeft=${n}\nRight=${n}\nTop=${n}\nBottom=${n}\n`
  }
  const factorLines = Object.entries(factors)
    .map(([k, v]) => `${rules.fcitx5.factors[k].split("/").pop()}=${v}\n`)
    .join("")
  const bw = margins.borderWidth
  const parts = [
    `[Metadata]\nName=拼说${t.name}${zh} / Pinshuo ${t.name_en} ${en}\nVersion=1\nAuthor=${t.author}\n` +
      `Description=拼说 Rime 主题 ${t.name}(${zh})。由 scripts/generate.py 生成,不要直接改。\nScaleWithDPI=True\n`,
    `[InputPanel]\nNormalColor=${r.text}\nHighlightColor=${r.hl_text}\n${factorLines}`,
    `[InputPanel/Background]\nColor=${r.surface}\nBorderColor=${r.border}\nBorderWidth=${bw}\n`,
    margin("inputBackgroundMargin"),
    `[InputPanel/Highlight]\nColor=${r.hl}\n`,
    margin("inputHighlightMargin"),
    margin("inputTextMargin"),
    margin("inputContentMargin"),
    `[Menu/Background]\nColor=${r.surface}\nBorderColor=${r.border}\nBorderWidth=${bw}\n`,
    margin("menuBackgroundMargin"),
    margin("menuContentMargin"),
    `[Menu/Highlight]\nColor=${r.hl}\n`,
    margin("menuHighlightMargin"),
    `[Menu/Separator]\nColor=${r.border}\n`,
    margin("menuTextMargin"),
  ]
  return parts.join("\n")
}

// 拼说的主题文件(pinshuo 仓库决策 0073):只有名字和源里的三个基色,其余角色由拼说按同一套规则推出。
// 布局与拼说内置主题文件相同;JSON.stringify 对名字的转义与 Python 的 json.dumps(ensure_ascii=False) 一致。
export function renderPinshuo(t: ThemeSource): string {
  const variant = (v: Variant) => `{ ${(["surface", "text", "accent"] as const).map((b) => `"${b}": "${t[v][b]}"`).join(", ")} }`
  return `{\n  "name": ${JSON.stringify(t.name)},\n  "dark": ${variant("dark")},\n  "light": ${variant("light")}\n}\n`
}

// 全部文件的内容,路径与 generate.py 的一致(相对于一套主题的目录)。
export function exportAll(t: ThemeSource, rules: ExportRules): Record<string, string> {
  return {
    [`weasel/${t.id}.yaml`]: renderRime(t, false, rules),
    [`squirrel/${t.id}.yaml`]: renderRime(t, true, rules),
    [`fcitx5/pinshuo-${t.id}-light/theme.conf`]: renderFcitx5(t, "light", rules),
    [`fcitx5/pinshuo-${t.id}-dark/theme.conf`]: renderFcitx5(t, "dark", rules),
    [`pinshuo/${t.id}.json`]: renderPinshuo(t),
  }
}

export { contrastHex, parseHex, toHex }
