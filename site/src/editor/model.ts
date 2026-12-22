// 编辑器的纯逻辑(不依赖 React):状态迁移、对比度行、平台支持、预览的数值、导出文件。
// 所有数值与键都来自 shared/theme-rules.json(经 RULES),这里不写常数。
import { contrastHex, derive, type Roles } from "../lib/theme-engine/color.ts"
import { RULES } from "../lib/theme-engine/rules.ts"
import { exportAll, GROUP_ORDER, resolvedStyle, VARIANTS, type GroupName, type ThemeSource, type Variant } from "../lib/theme-engine/export.ts"
import { importSource, isValidSource, validateSource, writeSource, type Problem } from "../lib/theme-engine/source.ts"
import { loadSaved, saveTheme, type KeyValueStore, type Notice, type SavedTheme } from "../lib/theme-engine/storage.ts"
import { CATALOG } from "./catalog.ts"

export { GROUP_ORDER, VARIANTS }
export type { GroupName, Variant, ThemeSource, SavedTheme, Notice, Problem }

export const PLATFORMS = ["weasel", "squirrel", "fcitx5"] as const
export type Platform = (typeof PLATFORMS)[number]

// 按浏览器所在的操作系统挑默认平台:Windows → Weasel,macOS → Squirrel,Linux → fcitx5。
// 手机、平板和认不出的系统退回 Weasel(Rime 在手机上不用这三个前端,选哪个都不对,取第一个)。
// 只读 navigator 的系统字段,不发请求;Linux 的判断大小写敏感,所以 jsdom 的小写 "(linux)" 不会被当成 Linux;"macOS" 这类写法则忽略大小写。
export type NavigatorLike = { userAgent?: string; platform?: string; userAgentData?: { platform?: string; mobile?: boolean } }
export function detectPlatform(nav: NavigatorLike | undefined = typeof navigator === "undefined" ? undefined : (navigator as NavigatorLike)): Platform {
  if (!nav) return "weasel"
  const ua = nav.userAgent ?? ""
  if (nav.userAgentData?.mobile || /Android|iPhone|iPad|iPod/.test(ua)) return "weasel"
  const os = nav.userAgentData?.platform || nav.platform || ua
  if (/win/i.test(os)) return "weasel"
  if (/mac/i.test(os)) return "squirrel"
  if (/Linux|X11|CrOS/.test(os)) return "fcitx5"
  return "weasel"
}
export type Support = "supported" | "unsupported" | "unverified"
export type Base = "surface" | "text" | "accent"
export const BASES: readonly Base[] = ["surface", "text", "accent"]

const HEX = /^#[0-9a-fA-F]{6}$/

// 颜色输入:只接受 #rrggbb(大小写都行,统一成小写)。不合法返回 null,调用方保留上一个合法值。
export function normalizeColor(input: string): string | null {
  const v = input.trim()
  return HEX.test(v) ? v.toLowerCase() : null
}

// ---- 对比度(与 scripts/check.py 的 7 对一致,阈值来自共享规则) ----

export type PairId = "candidate" | "preedit" | "hlCandidate" | "hlPreedit" | "comment" | "hlComment" | "label"
export interface ContrastRow {
  pair: PairId
  variant: Variant
  fg: string
  bg: string
  ratio: number
  min: number
  pass: boolean
}

const TEXT_MIN = RULES.contrast.text
const SOFT_MIN = RULES.contrast.soft
// 与 check.py 的 check_rime 相同:候选/预编辑文字对表面,高亮对高亮底,注释与序号标签用较低的阈值。
const PAIRS: Array<{ pair: PairId; fg: keyof Roles; bg: keyof Roles; min: number }> = [
  { pair: "candidate", fg: "text", bg: "surface", min: TEXT_MIN },
  { pair: "preedit", fg: "text", bg: "surface", min: TEXT_MIN },
  { pair: "hlCandidate", fg: "hl_text", bg: "hl", min: TEXT_MIN },
  { pair: "hlPreedit", fg: "hl_text", bg: "hl", min: TEXT_MIN },
  { pair: "comment", fg: "mute", bg: "surface", min: SOFT_MIN },
  { pair: "hlComment", fg: "hl_mute", bg: "hl", min: SOFT_MIN },
  { pair: "label", fg: "label", bg: "surface", min: SOFT_MIN },
]

export function rolesOf(theme: ThemeSource, variant: Variant): Roles {
  return derive(theme[variant], RULES)
}

export function contrastRows(theme: ThemeSource, variant: Variant): ContrastRow[] {
  const r = rolesOf(theme, variant)
  return PAIRS.map(({ pair, fg, bg, min }) => {
    const ratio = contrastHex(r[fg] as string, r[bg] as string)
    return { pair, variant, fg: r[fg] as string, bg: r[bg] as string, ratio, min, pass: ratio >= min }
  })
}

export function allContrastPass(theme: ThemeSource): boolean {
  return VARIANTS.every((v) => contrastRows(theme, v).every((row) => row.pass))
}

// ---- 预设与平台支持 ----

export function groupOptions(group: GroupName): string[] {
  return Object.keys(RULES.groups[group].options)
}

export function supportOf(group: GroupName, option: string, platform: Platform): Support {
  return RULES.groups[group].options[option][platform].support as Support
}

// 只有 Squirrel 支持的选项(stacked、linear 等),界面要标出来。
export function isSquirrelOnly(group: GroupName, option: string): boolean {
  return supportOf(group, option, "squirrel") === "supported" && PLATFORMS.every((p) => p === "squirrel" || supportOf(group, option, p) !== "supported")
}

// ---- 预览的数值:来自选中预设里该平台已支持的键 ----

export interface PreviewStyle {
  radius: number
  hiRadius: number
  spacing: number
  shadow: number
  fontScale: number
  translucent: boolean
  stacked: boolean
  linear: boolean
  vertical: boolean
}

const DEFAULT_PREVIEW: PreviewStyle = { radius: 4, hiRadius: 4, spacing: 2, shadow: 0, fontScale: 1, translucent: false, stacked: false, linear: false, vertical: false }
const FONT_SCALE: Record<string, number> = { small: 0.9, standard: 1, large: 1.15 }

export function previewStyle(theme: ThemeSource, platform: Platform): PreviewStyle {
  const out: PreviewStyle = { ...DEFAULT_PREVIEW }
  const chosen = resolvedStyle(theme, RULES)
  for (const group of GROUP_ORDER) {
    const option = chosen[group]
    const entry = RULES.groups[group].options[option][platform]
    if (entry.support !== "supported") continue
    const keys = entry.keys as Record<string, unknown>
    for (const [key, value] of Object.entries(keys)) {
      const n = typeof value === "number" ? value : null
      const k = key.split("/").pop() ?? key
      if (k === "corner_radius" && n !== null) out.radius = n
      else if (k === "hilited_corner_radius" && n !== null) out.hiRadius = n
      else if ((k === "margin_x" || k === "spacing" || k === "candidate_spacing" || k === "inputTextMargin") && n !== null) out.spacing = n
      else if ((k === "shadow_radius" || k === "shadow_size") && n !== null) out.shadow = n
      else if (k === "candidate_list_layout") {
        out.stacked = value === "stacked"
        out.linear = value === "linear"
      } else if (k === "translucency") out.translucent = value === true
      else if (k === "type" || k === "text_orientation") out.vertical = value === "vertical" || value === 1 || value === true
    }
    if (group === "text") out.fontScale = FONT_SCALE[option] ?? 1
  }
  return out
}

// ---- 导出 ----

export interface ExportFile {
  id: "weasel" | "squirrel" | "fcitx5Light" | "fcitx5Dark" | "pinshuo" | "source"
  // 在仓库里的路径(说明里用)。
  path: string
  // 下载时的文件名。fcitx5 的文件名带上目录名,方便看出放进哪个目录(决定见 docs/decisions/0001)。
  fileName: string
  text: string
  // pinshuo:拼说自己的主题文件。拼说不是 Rime 前端,不在预览的平台标签里,样式预设对它不起作用。
  platform: Platform | "pinshuo" | "source"
}

export function exportFiles(theme: ThemeSource): ExportFile[] {
  const id = theme.id
  const files = exportAll(theme, RULES)
  return [
    { id: "weasel", path: `weasel/${id}.yaml`, fileName: `${id}-weasel.yaml`, text: files[`weasel/${id}.yaml`], platform: "weasel" },
    { id: "squirrel", path: `squirrel/${id}.yaml`, fileName: `${id}-squirrel.yaml`, text: files[`squirrel/${id}.yaml`], platform: "squirrel" },
    {
      id: "fcitx5Light",
      path: `fcitx5/pinshuo-${id}-light/theme.conf`,
      fileName: `pinshuo-${id}-light-theme.conf`,
      text: files[`fcitx5/pinshuo-${id}-light/theme.conf`],
      platform: "fcitx5",
    },
    {
      id: "fcitx5Dark",
      path: `fcitx5/pinshuo-${id}-dark/theme.conf`,
      fileName: `pinshuo-${id}-dark-theme.conf`,
      text: files[`fcitx5/pinshuo-${id}-dark/theme.conf`],
      platform: "fcitx5",
    },
    { id: "pinshuo", path: `pinshuo/${id}.json`, fileName: `${id}.json`, text: files[`pinshuo/${id}.json`], platform: "pinshuo" },
    { id: "source", path: `themes/${id}/theme.yaml`, fileName: `${id}.theme.yaml`, text: writeSource(theme), platform: "source" },
  ]
}

// ---- 编辑器状态 ----

export interface Origin {
  kind: "catalog" | "saved" | "imported"
  id: string
}

export interface EditorState {
  theme: ThemeSource
  origin: Origin | null
  saved: SavedTheme[]
  notices: Notice[]
}

export const isSavedTheme = (t: unknown): boolean => {
  if (typeof t !== "object" || t === null) return false
  const { savedAt, ...source } = t as Record<string, unknown>
  return typeof savedAt === "string" && isValidSource(source, RULES)
}

// startId:从首页带来的目录主题 id(`?from=<id>`)。找不到就用目录第一套,不报错。
export function initialState(store: KeyValueStore | null, catalog: ThemeSource[] = CATALOG, startId?: string | null): EditorState {
  const loaded = loadSaved(store, isSavedTheme)
  const start = (startId ? catalog.find((t) => t.id === startId) : undefined) ?? catalog[0]
  return {
    theme: structuredCopy(start),
    origin: { kind: "catalog", id: start.id },
    saved: loaded.themes,
    notices: loaded.notices,
  }
}

function structuredCopy(t: ThemeSource): ThemeSource {
  return JSON.parse(JSON.stringify(t)) as ThemeSource
}

// 从地址的查询串里取 `from`。只读 location.search,不发请求。
export function startIdFromSearch(search: string): string | null {
  return new URLSearchParams(search).get("from")
}

export function startFrom(state: EditorState, theme: ThemeSource, origin: Origin): EditorState {
  return { ...state, theme: structuredCopy(theme), origin }
}

export type EditResult = { ok: true; state: EditorState } | { ok: false; key: string; params?: Record<string, string | number> }

// 改一个基色。不合法就不改,返回错误键,界面保留上一个合法值。
export function setBase(state: EditorState, variant: Variant, base: Base, input: string): EditResult {
  const value = normalizeColor(input)
  if (value === null) return { ok: false, key: "colors.invalid" }
  const next = structuredCopy(state.theme)
  next[variant][base] = value
  const problems = validateSource(next, RULES)
  if (problems.length > 0) {
    const p = problems[0]
    return { ok: false, key: `error.${p.key}`, params: p.params }
  }
  return { ok: true, state: { ...state, theme: next } }
}

export function setName(state: EditorState, field: "name" | "name_en", input: string): EditResult {
  const value = input.trim()
  if (!value) return { ok: false, key: "start.nameEmpty" }
  return { ok: true, state: { ...state, theme: { ...state.theme, [field]: value } } }
}

export function setPreset(state: EditorState, group: GroupName, option: string): EditResult {
  if (!(option in RULES.groups[group].options)) return { ok: false, key: "error.styleUnknownPreset", params: { group, name: option, options: groupOptions(group).join(", ") } }
  const style = { ...(state.theme.style ?? {}), [group]: option }
  return { ok: true, state: { ...state, theme: { ...state.theme, style } } }
}

// 导入 theme.yaml:成功则替换当前主题;失败返回全部问题,当前编辑不变。
export function importText(state: EditorState, text: string): { ok: true; state: EditorState } | { ok: false; problems: Problem[] } {
  const r = importSource(text, RULES)
  if (!r.ok) return { ok: false, problems: r.errors }
  return { ok: true, state: { ...state, theme: r.theme, origin: { kind: "imported", id: r.theme.id } } }
}

// 保存当前主题。从目录或新建时给一个新 id;改已保存的主题时沿用原 id。
export function saveCurrent(state: EditorState, store: KeyValueStore | null, asNew: boolean, now: Date = new Date()): { state: EditorState; ok: boolean; reason?: { key: string; message?: string } } {
  const keepId = !asNew && state.origin?.kind === "saved"
  const id = keepId ? state.theme.id : `custom-${now.getTime().toString(36)}`
  const theme: SavedTheme = { ...structuredCopy(state.theme), id, savedAt: now.toISOString() }
  const result = saveTheme(store, { themes: state.saved, notices: state.notices }, theme)
  if (!result.ok) return { state, ok: false, reason: result.reason }
  const saved = state.saved.filter((t) => t.id !== id).concat(theme)
  return { state: { ...state, theme: { ...state.theme, id }, origin: { kind: "saved", id }, saved }, ok: true }
}

// 三平台的对比度是否全部通过(导出时用于提示)。
export function hasFailures(theme: ThemeSource): boolean {
  return !allContrastPass(theme)
}
