import { describe, expect, it } from "vitest"

import { CATALOG } from "../catalog.ts"
import { RULES } from "../../lib/theme-engine/rules.ts"
import { contrastRows, exportFiles, groupOptions, hasFailures, importText, initialState, startIdFromSearch, isSquirrelOnly, normalizeColor, previewStyle, saveCurrent, setBase, setPreset, startFrom, supportOf } from "../model.ts"
import { contrastHex } from "../../lib/theme-engine/color.ts"
import { exportAll } from "../../lib/theme-engine/export.ts"
import { writeSource } from "../../lib/theme-engine/source.ts"
import { memory } from "./helpers.ts"

describe("catalog", () => {
  it("lists all 100 themes with base colours for both palettes", () => {
    expect(CATALOG).toHaveLength(100)
    for (const t of CATALOG) {
      expect(t.light.surface).toMatch(/^#[0-9a-f]{6}$/)
      expect(t.dark.accent).toMatch(/^#[0-9a-f]{6}$/)
    }
  })
})

describe("colour input", () => {
  it("accepts #rrggbb in any case and rejects everything else", () => {
    expect(normalizeColor("#1E66F5")).toBe("#1e66f5")
    expect(normalizeColor(" #abcdef ")).toBe("#abcdef")
    for (const bad of ["", "abc", "#abc", "#gggggg", "rgb(1,2,3)", "#1234567"]) expect(normalizeColor(bad)).toBeNull()
  })
})

describe("starting from a homepage theme (?from=)", () => {
  it("starts from the named catalog theme", () => {
    const id = CATALOG[5].id
    const s = initialState(memory(null), CATALOG, startIdFromSearch(`?from=${id}`))
    expect(s.theme).toEqual(CATALOG[5])
    expect(s.origin).toEqual({ kind: "catalog", id })
  })
  it("falls back to the first catalog theme for a missing or unknown id", () => {
    for (const search of ["", "?from=", "?from=no-such-theme", "?other=1"]) {
      expect(initialState(memory(null), CATALOG, startIdFromSearch(search)).theme).toEqual(CATALOG[0])
    }
  })
})

describe("base colour edits", () => {
  const state = initialState(memory(null))
  it("applies a valid colour", () => {
    const r = setBase(state, "dark", "accent", "#ff0000")
    expect(r.ok && r.state.theme.dark.accent).toBe("#ff0000")
  })
  it("keeps the last valid colour on invalid input", () => {
    const r = setBase(state, "dark", "accent", "not a colour")
    expect(r).toEqual({ ok: false, key: "colors.invalid" })
    expect(state.theme.dark.accent).toBe(CATALOG[0].dark.accent)
  })
  it("rejects a dark surface that is too light, with the tone message key", () => {
    const r = setBase(state, "dark", "surface", "#ffffff")
    expect(r).toMatchObject({ ok: false, key: "error.toneDark" })
  })
})

describe("contrast rows", () => {
  it("has seven pairs per palette and marks a failing pair by its numbers", () => {
    const rows = contrastRows(CATALOG[0], "light")
    expect(rows).toHaveLength(7)
    for (const row of rows) {
      expect(row.ratio).toBeCloseTo(contrastHex(row.fg, row.bg), 10)
      expect(row.pass).toBe(row.ratio >= row.min)
    }
  })
  it("reports a pair below its minimum when the palette cannot reach it", () => {
    // 深色底 #777777 的亮度低于深色阈值,所以用白色字;白色对 #777777 只有约 4.5,达不到 7。
    const t = { ...CATALOG[0], dark: { surface: "#777777", text: "#808080", accent: "#3366ff" } }
    const rows = contrastRows(t, "dark")
    const candidate = rows.find((r) => r.pair === "candidate")
    expect(candidate).toBeDefined()
    expect(candidate?.pass).toBe(false)
    expect(candidate?.ratio).toBeLessThan(7)
    expect(candidate?.min).toBe(7)
    expect(hasFailures(t)).toBe(true)
  })
})

describe("presets and support", () => {
  it("offers only the catalog's option names", () => {
    expect(groupOptions("layout")).toEqual(["horizontal", "vertical", "stacked", "linear"])
  })
  it("marks stacked and linear as Squirrel-only", () => {
    expect(isSquirrelOnly("layout", "stacked")).toBe(true)
    expect(isSquirrelOnly("layout", "linear")).toBe(true)
    expect(isSquirrelOnly("layout", "vertical")).toBe(false)
  })
  it("reports fcitx5 as unsupported for shape", () => {
    expect(supportOf("shape", "soft", "fcitx5")).toBe("unsupported")
  })
  it("a preset changes the preview numbers of the platforms that support it", () => {
    const base = CATALOG[0]
    const soft = { ...base, style: { shape: "soft" } }
    expect(previewStyle(soft, "weasel").radius).toBe(8)
    expect(previewStyle(base, "weasel").radius).toBe(4)
    expect(previewStyle(soft, "fcitx5").radius).toBe(4)
  })
  it("setPreset rejects unknown names", () => {
    expect(setPreset(initialState(memory(null)), "shape", "huge")).toMatchObject({ ok: false })
  })
})

describe("export", () => {
  it("offers the four platform files, the Pinshuo theme file and the source, with fcitx5 names that carry the directory", () => {
    const files = exportFiles(CATALOG[0])
    expect(files.map((f) => f.fileName)).toEqual([
      `${CATALOG[0].id}-weasel.yaml`,
      `${CATALOG[0].id}-squirrel.yaml`,
      `pinshuo-${CATALOG[0].id}-light-theme.conf`,
      `pinshuo-${CATALOG[0].id}-dark-theme.conf`,
      `${CATALOG[0].id}.json`,
      `${CATALOG[0].id}.theme.yaml`,
    ])
    expect(files[2].path).toBe(`fcitx5/pinshuo-${CATALOG[0].id}-light/theme.conf`)
  })
  it("downloads carry exactly the generated text", () => {
    const t = CATALOG[3]
    const files = exportFiles(t)
    const generated = exportAll(t, RULES)
    expect(files[0].text).toBe(generated[`weasel/${t.id}.yaml`])
    expect(files[1].text).toBe(generated[`squirrel/${t.id}.yaml`])
    expect(files[4].text).toBe(generated[`pinshuo/${t.id}.json`])
    expect(files[5].text).toBe(writeSource(t))
  })
})

describe("import and save", () => {
  it("imports a source file and leaves the state unchanged on error", () => {
    const state = initialState(memory(null))
    const text = writeSource({ ...CATALOG[5], style: { shape: "sharp" } })
    const ok = importText(state, text)
    expect(ok.ok && ok.state.theme.style).toEqual({ shape: "sharp" })
    const bad = importText(state, text.replace(/"#/u, '"#zz'))
    expect(bad.ok).toBe(false)
    expect(state.theme).toEqual(initialState(memory(null)).theme)
  })
  it("saves a new theme with a custom id and keeps the id when editing a saved one", () => {
    const store = memory(null)
    const first = saveCurrent(initialState(store), store, true, new Date("2026-01-01T00:00:00Z"))
    expect(first.ok).toBe(true)
    expect(first.state.theme.id.startsWith("custom-")).toBe(true)
    expect(first.state.saved).toHaveLength(1)
    const again = saveCurrent(first.state, store, false, new Date("2026-01-02T00:00:00Z"))
    expect(again.state.saved).toHaveLength(1)
    expect(again.state.theme.id).toBe(first.state.theme.id)
  })
  it("reloads a saved theme with its colours and presets", () => {
    const store = memory(null)
    const s0 = initialState(store)
    const withAccent = setBase(s0, "light", "accent", "#123456")
    if (!withAccent.ok) throw new Error("setup")
    const edited = setPreset(withAccent.state, "shape", "soft")
    if (!edited.ok) throw new Error("setup")
    const saved = saveCurrent(edited.state, store, true)
    const reloaded = initialState(store)
    expect(reloaded.saved).toHaveLength(1)
    expect(reloaded.saved[0].light.accent).toBe("#123456")
    expect(reloaded.saved[0].style).toEqual({ shape: "soft" })
    expect(saved.ok).toBe(true)
  })
  it("start from a saved theme keeps its origin", () => {
    const store = memory(null)
    const s = saveCurrent(initialState(store), store, true)
    const picked = startFrom(s.state, s.state.saved[0], { kind: "saved", id: s.state.saved[0].id })
    expect(picked.origin).toEqual({ kind: "saved", id: s.state.saved[0].id })
  })
})
