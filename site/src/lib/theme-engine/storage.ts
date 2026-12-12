// 自定义主题保存在浏览器本机(localStorage),不发送到任何服务器(任务 3.4)。
// 读取有版本号、逐条校验,坏的条目跳过并给出提示;写入失败时软失败,编辑器照常工作。
// 提示用编号(key)表示,界面用 hagi18n 的文案显示。
import type { ThemeSource } from "./export.ts"

export const STORAGE_KEY = "pinshuo-rime-theme-editor"
export const STORAGE_VERSION = 1

export interface SavedTheme extends ThemeSource {
  savedAt: string
}

// 只需要 getItem / setItem 两个方法,便于测试时换成假的存储。
export interface KeyValueStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export function browserStorage(): KeyValueStore | null {
  try {
    const s = globalThis.localStorage
    return s ?? null
  } catch {
    return null // 某些浏览器在隐私模式下访问时直接抛错
  }
}

export interface Notice {
  key: "noStorage" | "readFailed" | "corrupt" | "unknownVersion" | "badShape" | "skipped"
  count?: number
}

export interface LoadResult {
  themes: SavedTheme[]
  notices: Notice[]
}

export function loadSaved(store: KeyValueStore | null, isValid: (t: unknown) => boolean): LoadResult {
  if (!store) return { themes: [], notices: [{ key: "noStorage" }] }
  let raw: string | null
  try {
    raw = store.getItem(STORAGE_KEY)
  } catch {
    return { themes: [], notices: [{ key: "readFailed" }] }
  }
  if (raw === null) return { themes: [], notices: [] }
  let doc: unknown
  try {
    doc = JSON.parse(raw)
  } catch {
    return { themes: [], notices: [{ key: "corrupt" }] }
  }
  if (typeof doc !== "object" || doc === null || (doc as { version?: unknown }).version !== STORAGE_VERSION) {
    return { themes: [], notices: [{ key: "unknownVersion" }] }
  }
  const list = (doc as { themes?: unknown }).themes
  if (!Array.isArray(list)) return { themes: [], notices: [{ key: "badShape" }] }
  const themes: SavedTheme[] = []
  let skipped = 0
  for (const item of list) {
    if (isValid(item)) themes.push(item as SavedTheme)
    else skipped += 1
  }
  const notices: Notice[] = skipped > 0 ? [{ key: "skipped", count: skipped }] : []
  return { themes, notices }
}

export type SaveResult = { ok: true } | { ok: false; reason: { key: "noStorage" } | { key: "writeFailed"; message: string } }

// 保存一条主题(同 id 覆盖)。失败时不抛出,返回原因,由界面提示"没有保存成功"。
export function saveTheme(store: KeyValueStore | null, current: LoadResult, theme: SavedTheme): SaveResult {
  if (!store) return { ok: false, reason: { key: "noStorage" } }
  const themes = current.themes.filter((t) => t.id !== theme.id).concat(theme)
  try {
    store.setItem(STORAGE_KEY, JSON.stringify({ version: STORAGE_VERSION, themes }))
    return { ok: true }
  } catch (e) {
    return { ok: false, reason: { key: "writeFailed", message: e instanceof Error ? e.message : String(e) } }
  }
}
