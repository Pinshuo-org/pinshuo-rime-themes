// 填充 {占位符}。模板和数据都来自 hagi18n 的 YAML;纯函数,测试和浏览器脚本都能用。
export const fmt = (template: string, values: Record<string, string | number>) => template.replace(/\{(\w+)\}/gu, (_, key: string) => String(values[key] ?? ""))
