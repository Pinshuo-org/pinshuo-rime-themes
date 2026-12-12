// 目录里的 100 套主题,作为编辑器的起点。只读 src/data/themes.json 的基色(source 的 light/dark),不从推导的角色反推。
import themes from "../data/themes.json"
import type { ThemeSource } from "../lib/theme-engine/export.ts"

interface CatalogJson {
  themes: Array<{
    id: string
    name: string
    nameEn: string
    author: string
    license: string
    light: { surface: string; text: string; accent: string }
    dark: { surface: string; text: string; accent: string }
  }>
}

export const CATALOG: ThemeSource[] = (themes as unknown as CatalogJson).themes.map((t) => ({
  id: t.id,
  name: t.name,
  name_en: t.nameEn,
  author: t.author,
  license: t.license,
  light: { surface: t.light.surface, text: t.light.text, accent: t.light.accent },
  dark: { surface: t.dark.surface, text: t.dark.text, accent: t.dark.accent },
}))
