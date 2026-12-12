// 共用规则。浏览器和 Astro 构建从仓库根的 shared/theme-rules.json 读取;数据只在那个文件里。
import rulesJson from "../../../../shared/theme-rules.json" with { type: "json" }
import type { ExportRules } from "./export.ts"

export const RULES = rulesJson as unknown as ExportRules & {
  version: number
  contrast: { text: number; soft: number }
  platforms: string[]
}
