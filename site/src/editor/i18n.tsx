// 编辑器的文案:从 hagi18n 的平面字典取值(键如 "colors.invalid"),缺键时显示键名,测试能发现缺键。
import { createContext, useContext } from "react"

import { fmt } from "@/i18n/format.ts"

export type T = (key: string, params?: Record<string, string | number>) => string

export function makeT(dict: Record<string, string>): T {
  return (key, params) => fmt(dict[key] ?? key, params ?? {})
}

export const EditorContext = createContext<T>(makeT({}))
export const useT = () => useContext(EditorContext)
