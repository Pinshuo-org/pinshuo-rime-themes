// 任务 3.4:theme.yaml 的导入导出往返、无效文件不改变状态、本地存储的损坏与不可用情况。
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import test from "node:test"

import { parse } from "yaml"

import { exportAll } from "../../src/lib/theme-engine/export.ts"
import { importSource, isValidSource, validateSource, writeSource } from "../../src/lib/theme-engine/source.ts"
import { loadSaved, saveTheme, STORAGE_KEY } from "../../src/lib/theme-engine/storage.ts"

const here = dirname(fileURLToPath(import.meta.url))
const repo = resolve(here, "../../../")
const rules = JSON.parse(readFileSync(join(repo, "shared/theme-rules.json"), "utf8"))
const read = (p) => readFileSync(p, "utf8")

test("export, import and re-export give the same source and the same platform files for all 100 themes", () => {
  for (const id of readdirSync(join(repo, "themes")).sort()) {
    const t = parse(read(join(repo, "themes", id, "theme.yaml")))
    const first = writeSource(t)
    const r = importSource(first, rules)
    assert.equal(r.ok, true, `${id}: ${r.ok ? "" : r.errors.join("; ")}`)
    assert.equal(writeSource(r.theme), first, `${id} 源文件往返不一致`)
    assert.deepEqual(exportAll(r.theme, rules), exportAll(t, rules), `${id} 导入后导出的平台文件不同`)
  }
})

test("a styled theme round-trips with its style section", () => {
  const t = { ...parse(read(join(repo, "themes/wechat/theme.yaml"))), style: { shape: "soft", layout: "stacked", text: "large" } }
  const first = writeSource(t)
  const r = importSource(first, rules)
  assert.equal(r.ok, true)
  assert.equal(writeSource(r.theme), first)
  assert.deepEqual(exportAll(r.theme, rules), exportAll(t, rules))
})

test("invalid files are rejected with errors and the input is not changed", () => {
  const base = parse(read(join(repo, "themes/wechat/theme.yaml")))
  const cases = {
    "bad hex": { ...base, light: { ...base.light, text: "#abc" } },
    "unknown preset": { ...base, style: { shape: "huge" } },
    "numeric style": { ...base, style: { shape: 12 } },
    "extra key": { ...base, colour: "red" },
    "dark surface too light": { ...base, dark: { ...base.dark, surface: "#ffffff" } },
  }
  for (const [name, doc] of Object.entries(cases)) {
    const snapshot = JSON.stringify(doc)
    const text = writeSource(doc).replace(/^style:[\s\S]*/m, (m) => m) // 保留样式段
    const bad = name === "extra key" ? `${text}colour: "red"\n` : text
    const result = importSource(bad, rules)
    assert.equal(result.ok, false, name)
    assert.ok(result.errors.length > 0, name)
    assert.equal(JSON.stringify(doc), snapshot, `${name} 不应修改输入`)
  }
})

test("import rejects YAML that does not parse", () => {
  const r = importSource("id: [unclosed", rules)
  assert.equal(r.ok, false)
})

test("validateSource reports a missing base colour by name", () => {
  const base = parse(read(join(repo, "themes/wechat/theme.yaml")))
  delete base.light.accent
  assert.ok(validateSource(base, rules).some((e) => e.key === "hexFormat" && e.params.field === "light.accent"))
})

// ---- 本地存储 ----
const memory = (initial = null) => {
  const data = new Map(initial === null ? [] : [[STORAGE_KEY, initial]])
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, v),
    raw: () => data.get(STORAGE_KEY),
  }
}
// 存储里的条目 = 源 + savedAt;校验前去掉 savedAt(它不属于源文件)。
const isTheme = (t) => {
  if (typeof t !== "object" || t === null) return false
  const { savedAt: _savedAt, ...source } = t
  return isValidSource(source, rules)
}

test("a saved theme is listed again after reload", () => {
  const store = memory()
  const t = { ...parse(read(join(repo, "themes/wechat/theme.yaml"))), id: "mine", savedAt: "2026-12-11T00:00:00Z" }
  assert.deepEqual(saveTheme(store, { themes: [], notices: [] }, t), { ok: true })
  const back = loadSaved(store, isTheme)
  assert.equal(back.themes.length, 1)
  assert.equal(back.themes[0].id, "mine")
  assert.deepEqual(back.themes[0].light, t.light)
})

test("corrupt entries are skipped with a notice and the rest still loads", () => {
  const good = { id: "ok", name: "好", name_en: "Ok", author: "a", license: "MIT", light: { surface: "#fafafa", text: "#202020", accent: "#1e66f5" }, dark: { surface: "#1e1e2e", text: "#cdd6f4", accent: "#89b4fa" } }
  const store = memory(JSON.stringify({ version: 1, themes: [good, { id: "broken" }, "not an object"] }))
  const r = loadSaved(store, isTheme)
  assert.deepEqual(r.themes.map((t) => t.id), ["ok"])
  assert.ok(r.notices.some((n) => n.key === "skipped" && n.count === 2))
})

test("unreadable JSON or an unknown version is ignored with a notice, not a crash", () => {
  assert.equal(loadSaved(memory("{not json"), isTheme).notices[0].key, "corrupt")
  assert.equal(loadSaved(memory(JSON.stringify({ version: 9, themes: [] })), isTheme).notices[0].key, "unknownVersion")
})

test("unavailable storage is reported and writes fail soft", () => {
  assert.equal(loadSaved(null, isTheme).notices[0].key, "noStorage")
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error("QuotaExceededError")
    },
  }
  const t = { id: "x" }
  const r = saveTheme(full, { themes: [], notices: [] }, t)
  assert.equal(r.ok, false)
  assert.equal(r.reason.key, "writeFailed")
  assert.ok(r.reason.message.includes("QuotaExceededError"))
  assert.equal(saveTheme(null, { themes: [], notices: [] }, t).ok, false)
})
