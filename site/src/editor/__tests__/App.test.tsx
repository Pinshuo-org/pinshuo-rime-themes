// @vitest-environment jsdom
// 编辑器的组件测试(任务 5.2–5.8)。文案用真实的 en-US 字典,所以缺键会在这里暴露;界面语言不是中文。
import { readFileSync } from "node:fs"
import { resolve } from "node:path"

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { parse } from "yaml"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"

import App from "../App.tsx"
import { CandidateWindow } from "../components/CandidateWindow.tsx"
import { ContrastPanel } from "../components/ContrastPanel.tsx"
import { ExportPanel } from "../components/ExportPanel.tsx"
import { PreviewPanel } from "../components/PreviewPanel.tsx"
import { CATALOG } from "../catalog.ts"
import { EditorContext, makeT } from "../i18n.tsx"
import { allContrastPass, detectPlatform, contrastRows, exportFiles, groupOptions, isSquirrelOnly, setPreset, initialState, type ThemeSource, GROUP_ORDER } from "../model.ts"
import { RULES } from "../../lib/theme-engine/rules.ts"
import { resolvedStyle, type ExportRules } from "../../lib/theme-engine/export.ts"
import { writeSource } from "../../lib/theme-engine/source.ts"
import { STORAGE_KEY } from "../../lib/theme-engine/storage.ts"
import { CANDIDATES } from "../../i18n/samples.ts"
import { memory } from "./helpers.ts"

// vitest 在 site/ 下运行(package.json 的 test 脚本),所以用相对于 site/ 的路径;jsdom 环境里 import.meta.url 不是 file: 地址。
const EN = parse(readFileSync(resolve("src/i18n/locales/en-US/editor.yml"), "utf8")) as Record<string, string>

const renderApp = (themeNames: "zh" | "en" = "en") => render(<App messages={EN} themeNames={themeNames} />)
const withMessages = (node: ReactNode) => <EditorContext.Provider value={makeT(EN)}>{node}</EditorContext.Provider>

// 一个失败的深色组合:深色底 #777777 的亮度低于深色阈值,白色字对它只有约 4.5,达不到 7(与 model.test.ts 相同)。
const FAILING: ThemeSource = { ...CATALOG[0], dark: { surface: "#777777", text: "#808080", accent: "#3366ff" } }
const PASSING = CATALOG.find((t) => allContrastPass(t))!

const group = (label: string) => screen.getByRole("group", { name: label })
const field = (legend: string, label: string) => within(group(legend)).getByLabelText(label) as HTMLInputElement

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("opening from a homepage card (?from=)", () => {
  afterEach(() => history.replaceState(null, "", "/"))
  it("starts from the theme named in the address", () => {
    const id = CATALOG[7].id
    history.replaceState(null, "", `/editor/en/?from=${id}`)
    renderApp()
    expect((screen.getByLabelText(EN["start.label"]) as HTMLSelectElement).value).toContain(id)
  })
})

describe("theme picker and base colours (5.2)", () => {
  it("offers all 100 catalog themes in the catalog group", () => {
    renderApp()
    const select = screen.getByLabelText(EN["start.label"]) as HTMLSelectElement
    const catalog = select.querySelector(`optgroup[label="${EN["start.catalog"]}"]`)
    expect(catalog?.querySelectorAll("option")).toHaveLength(100)
  })

  it("shows the English names when the locale is not Chinese, and Chinese names otherwise", () => {
    const { unmount } = renderApp("en")
    expect(screen.getByRole("option", { name: `${CATALOG[0].name_en} (${CATALOG[0].id})` })).toBeTruthy()
    unmount()
    renderApp("zh")
    expect(screen.getByRole("option", { name: `${CATALOG[0].name} (${CATALOG[0].id})` })).toBeTruthy()
  })

  it("selects a catalog theme and fills in its base colours", async () => {
    const user = userEvent.setup()
    renderApp()
    const target = CATALOG[5]
    await user.selectOptions(screen.getByLabelText(EN["start.label"]), `catalog:${target.id}`)
    expect(field(EN["colors.light"], EN["colors.surface"]).value).toBe(target.light.surface)
    expect(field(EN["colors.dark"], EN["colors.accent"]).value).toBe(target.dark.accent)
  })

  it("edits a colour and applies a valid value", async () => {
    const user = userEvent.setup()
    renderApp()
    const input = field(EN["colors.light"], EN["colors.accent"])
    await user.clear(input)
    await user.type(input, "#1e66f5")
    expect(input.value).toBe("#1e66f5")
    expect(input.getAttribute("aria-invalid")).toBe("false")
    expect(screen.queryByText(EN["colors.invalid"])).toBeNull()
  })

  it("rejects an invalid colour, marks the field, and keeps the last valid colour", async () => {
    const user = userEvent.setup()
    renderApp()
    const input = field(EN["colors.light"], EN["colors.accent"])
    const before = CATALOG[0].light.accent
    await user.clear(input)
    await user.type(input, "not a colour")
    expect(input.getAttribute("aria-invalid")).toBe("true")
    // 字段自己的错误区域(id 为 <field>-error);名字字段也有 role=alert 的空区域,所以不用全局查询。
    expect(document.getElementById("light-accent-error")?.textContent).toBe(EN["colors.invalid"])
    // 颜色选择器显示的是模型里的值(最后一个合法值),不是草稿。
    const picker = within(group(EN["colors.light"])).getByLabelText(`${EN["colors.accent"]} (picker)`) as HTMLInputElement
    expect(picker.value).toBe(before)
  })

  it("reports an empty name", async () => {
    const user = userEvent.setup()
    renderApp()
    await user.clear(screen.getByLabelText(EN["start.name"]))
    expect(document.getElementById("theme-name-error")?.textContent).toBe(EN["start.nameEmpty"])
  })

  it("lists a saved theme after a reload and applies it", async () => {
    const user = userEvent.setup()
    const first = renderApp()
    const target = CATALOG[7]
    await user.selectOptions(screen.getByLabelText(EN["start.label"]), `catalog:${target.id}`)
    await user.click(screen.getByRole("button", { name: EN["saved.saveAsNew"] }))
    await screen.findByText(EN["saved.saved"])
    first.unmount()

    renderApp()
    const select = screen.getByLabelText(EN["start.label"]) as HTMLSelectElement
    const savedGroup = select.querySelector(`optgroup[label="${EN["start.saved"]}"]`)
    expect(savedGroup?.querySelectorAll("option")).toHaveLength(1)
    const savedValue = savedGroup!.querySelector("option")!.value
    await user.selectOptions(select, savedValue)
    expect(field(EN["colors.light"], EN["colors.surface"]).value).toBe(target.light.surface)
  })

  it("shows the reason when a save cannot be written, and the editor keeps working", async () => {
    const user = userEvent.setup()
    renderApp()
    // 在渲染之后才让写入失败,读取和存储的可用性检查不受影响。
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError")
    })
    await user.click(screen.getByRole("button", { name: EN["saved.saveAsNew"] }))
    expect((await screen.findByText(/not saved/u)).textContent).toMatch(/QuotaExceededError/u)
    // 编辑照常
    const input = field(EN["colors.light"], EN["colors.accent"])
    await user.clear(input)
    await user.type(input, "#123456")
    expect(input.value).toBe("#123456")
  })

  it("warns about unreadable saved data and ignores it", () => {
    localStorage.setItem(STORAGE_KEY, "{not json")
    renderApp()
    expect(screen.getByText(EN["storage.corrupt"])).toBeTruthy()
  })
})

describe("style presets (5.3)", () => {
  it("every preset option becomes the engine's choice for its group", () => {
    for (const g of GROUP_ORDER) {
      for (const option of groupOptions(g)) {
        const r = setPreset(initialState(memory(null)), g, option)
        expect(r.ok).toBe(true)
        if (r.ok) expect(resolvedStyle(r.state.theme, RULES as unknown as ExportRules)[g]).toBe(option)
      }
    }
  })

  it("selecting a preset in the panel checks it", async () => {
    const user = userEvent.setup()
    const { container } = renderApp()
    for (const g of GROUP_ORDER) {
      for (const option of groupOptions(g)) {
        const radio = container.querySelector(`#preset-${g}-${option}`) as HTMLInputElement
        await user.click(radio)
        expect(radio.checked).toBe(true)
      }
    }
  })

  it("marks each Squirrel-only choice with a badge and a note, and no other", () => {
    const { container } = renderApp()
    let expected = 0
    for (const g of GROUP_ORDER) {
      for (const option of groupOptions(g)) {
        const label = container.querySelector(`label[for="preset-${g}-${option}"]`)!
        if (isSquirrelOnly(g, option)) {
          expected++
          expect(label.textContent).toContain(EN["presets.squirrelOnly"])
          expect(label.textContent).toContain(EN["presets.squirrelOnlyNote"])
        } else {
          expect(label.textContent).not.toContain(EN["presets.squirrelOnly"])
        }
      }
    }
    expect(expected).toBeGreaterThan(0)
    expect(screen.getAllByText(EN["presets.squirrelOnly"])).toHaveLength(expected)
  })

  it("disables the shape controls when the target is fcitx5, and explains why", async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole("tab", { name: EN["previews.fcitx5"] }))
    expect(screen.getByRole("tab", { name: EN["previews.fcitx5"] }).getAttribute("aria-selected")).toBe("true")
    const shapes = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="preset-shape"]'))
    expect(shapes.length).toBeGreaterThan(0)
    for (const s of shapes) expect(s.disabled).toBe(true)
    expect(screen.getByText(EN["support.explain"])).toBeTruthy()
    // 字体组在 fcitx5 上仍可选(它只是没有字体参数,见 support.fontOff 的说明)。
    const density = document.querySelector<HTMLInputElement>('input[name="preset-density"]')!
    expect(density.disabled).toBe(false)
  })
})

describe("contrast and platform support (5.4)", () => {
  it("shows every pair with its ratio, minimum, and a text result when all pass", () => {
    expect(PASSING).toBeDefined()
    render(withMessages(<ContrastPanel theme={PASSING} />))
    expect(screen.getAllByText(EN["contrast.pass"])).toHaveLength(14)
    expect(screen.queryByText(EN["contrast.fail"])).toBeNull()
    expect(screen.getByRole("status").textContent).toBe(EN["contrast.allPass"])
  })

  it("names the failing pair with its ratio, the minimum and the word Fail", () => {
    render(withMessages(<ContrastPanel theme={FAILING} />))
    const row = contrastRows(FAILING, "dark").find((r) => r.pair === "candidate")!
    expect(row.pass).toBe(false)
    const rowEl = screen.getAllByRole("row").find((r) => r.textContent?.includes(EN["contrast.dark"]) && r.textContent.includes(EN["contrast.pair.candidate"]))!
    expect(within(rowEl).getByText(row.ratio.toFixed(2))).toBeTruthy()
    expect(within(rowEl).getByText(row.min.toFixed(1))).toBeTruthy()
    expect(within(rowEl).getByText(EN["contrast.fail"])).toBeTruthy()
    expect(screen.getByRole("status").textContent).toBe(EN["contrast.warning"])
  })

  it("warns in the export step when a contrast check fails, and still offers the files", () => {
    render(withMessages(<ExportPanel theme={FAILING} hasFailures={true} />))
    expect(screen.getByText(EN["export.warning"])).toBeTruthy()
    expect(screen.getAllByRole("button", { name: EN["export.copy"] })).toHaveLength(6)
  })

  it("does not warn in the export step when everything passes", () => {
    render(withMessages(<ExportPanel theme={PASSING} hasFailures={!allContrastPass(PASSING)} />))
    expect(screen.queryByText(EN["export.warning"])).toBeNull()
  })

  it("the App shows the contrast warning and the export warning after an edit fails contrast", async () => {
    const user = userEvent.setup()
    renderApp()
    expect(screen.queryByText(EN["export.warning"])).toBeNull()
    const input = field(EN["colors.dark"], EN["colors.surface"])
    await user.clear(input)
    await user.type(input, "#777777")
    expect(input.getAttribute("aria-invalid")).toBe("false")
    expect(await screen.findByText(EN["contrast.warning"])).toBeTruthy()
    expect(screen.getByText(EN["export.warning"])).toBeTruthy()
  })
})

describe("workspace panels", () => {
  it("every panel title is an expand/collapse button; rarely used ones start collapsed and keep their state when toggled", async () => {
    const user = userEvent.setup()
    renderApp()
    const open = (key: string) => screen.getByRole("button", { name: EN[key] }).getAttribute("aria-expanded")
    expect(open("section.colors")).toBe("true")
    expect(open("section.presets")).toBe("true")
    expect(open("section.contrast")).toBe("true")
    expect(open("section.export")).toBe("true")
    expect(open("section.support")).toBe("false")
    expect(open("section.import")).toBe("false")
    // 收起的面板内容仍然挂载(只是 hidden),展开后可用。
    expect(screen.getByLabelText(EN["import.choose"]).closest("[hidden]")).not.toBeNull()
    await user.click(screen.getByRole("button", { name: EN["section.import"] }))
    expect(open("section.import")).toBe("true")
    expect(screen.getByLabelText(EN["import.choose"]).closest("[hidden]")).toBeNull()
    await user.click(screen.getByRole("button", { name: EN["section.colors"] }))
    expect(open("section.colors")).toBe("false")
  })
})

describe("previews (5.5)", () => {
  it("shows the light and dark window of one platform at a time, labelled illustrative, with Chinese sample words in an English locale", () => {
    render(withMessages(<PreviewPanel theme={CATALOG[0]} target="weasel" onTarget={() => {}} />))
    expect(screen.getAllByText(EN["previews.illustrative"])).toHaveLength(2)
    expect(screen.getAllByText(CANDIDATES[0])).toHaveLength(2)
    expect(screen.getByRole("tab", { name: EN["previews.weasel"] }).getAttribute("aria-selected")).toBe("true")
    expect(screen.getByRole("tab", { name: EN["previews.squirrel"] }).getAttribute("aria-selected")).toBe("false")
    expect(screen.getByRole("tab", { name: EN["previews.fcitx5"] }).getAttribute("aria-selected")).toBe("false")
  })

  it("moves between platform tabs with the arrow keys and keeps the target in step with the support panel (collapsed by default)", async () => {
    const user = userEvent.setup()
    renderApp()
    expect(screen.getByRole("tab", { name: EN["previews.weasel"] }).getAttribute("aria-selected")).toBe("true")
    screen.getByRole("tab", { name: EN["previews.weasel"] }).focus()
    await user.keyboard("{ArrowRight}")
    expect(screen.getByRole("tab", { name: EN["previews.squirrel"] }).getAttribute("aria-selected")).toBe("true")
    expect(document.activeElement).toBe(screen.getByRole("tab", { name: EN["previews.squirrel"] }))
    // 平台支持面板默认收起,展开后显示同一个目标平台。
    await user.click(screen.getByRole("button", { name: EN["section.support"] }))
    expect(screen.getByText(new RegExp(`${EN["support.target"]}:`)).textContent).toContain("Squirrel")
    await user.click(screen.getByRole("tab", { name: EN["previews.fcitx5"] }))
    expect(screen.getByText(new RegExp(`${EN["support.target"]}:`)).textContent).toContain("fcitx5")
  })

  it("picks the default platform from the browser's operating system", () => {
    expect(detectPlatform({ platform: "Win32", userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" })).toBe("weasel")
    expect(detectPlatform({ platform: "MacIntel", userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)" })).toBe("squirrel")
    expect(detectPlatform({ platform: "Linux x86_64", userAgent: "Mozilla/5.0 (X11; Linux x86_64)" })).toBe("fcitx5")
    expect(detectPlatform({ userAgentData: { platform: "macOS", mobile: false }, platform: "", userAgent: "" })).toBe("squirrel")
    expect(detectPlatform({ userAgentData: { platform: "Linux", mobile: false } })).toBe("fcitx5")
    // 手机、平板和认不出的系统退回 Weasel。
    expect(detectPlatform({ platform: "Linux armv8l", userAgent: "Mozilla/5.0 (Linux; Android 14)" })).toBe("weasel")
    expect(detectPlatform({ platform: "iPhone", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)" })).toBe("weasel")
    expect(detectPlatform({ userAgent: "Mozilla/5.0 (linux) AppleWebKit/537.36 (KHTML, like Gecko) jsdom/31" })).toBe("weasel")
    expect(detectPlatform(undefined)).toBe("weasel")
  })

  it("a single window keeps its label even without a style input", () => {
    render(withMessages(<CandidateWindow roles={{ dark: false, surface: "#ffffff", text: "#000000", mute: "#555555", accent: "#1e66f5", label: "#1e66f5", hl: "#1e66f5", hl_text: "#ffffff", hl_mute: "#eeeeee", border: "#cccccc" }} style={{ radius: 4, hiRadius: 4, spacing: 2, shadow: 0, fontScale: 1, translucent: false, stacked: false, linear: false, vertical: false }} layout="horizontal" title="Light" face="light" />))
    expect(screen.getByText(EN["previews.illustrative"])).toBeTruthy()
  })
})

describe("export and import (5.7)", () => {
  let created: Blob[]
  let clicks: Array<{ download: string; href: string }>

  beforeEach(() => {
    created = []
    clicks = []
    URL.createObjectURL = vi.fn((b: Blob) => {
      created.push(b)
      return `blob:test/${created.length}`
    })
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push({ download: this.download, href: this.href })
    })
  })

  it("names the files so each fcitx5 target directory is unambiguous", () => {
    const files = exportFiles(CATALOG[0])
    const id = CATALOG[0].id
    expect(files.map((f) => f.fileName)).toEqual([
      `${id}-weasel.yaml`,
      `${id}-squirrel.yaml`,
      `pinshuo-${id}-light-theme.conf`,
      `pinshuo-${id}-dark-theme.conf`,
      `${id}.json`,
      `${id}.theme.yaml`,
    ])
    expect(files.map((f) => f.path)).toEqual([
      `weasel/${id}.yaml`,
      `squirrel/${id}.yaml`,
      `fcitx5/pinshuo-${id}-light/theme.conf`,
      `fcitx5/pinshuo-${id}-dark/theme.conf`,
      `pinshuo/${id}.json`,
      `themes/${id}/theme.yaml`,
    ])
  })

  it("shows both fcitx5 directories with their folder names", () => {
    render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} />))
    const id = CATALOG[0].id
    expect(screen.getByText(`pinshuo-${id}-light-theme.conf → fcitx5/pinshuo-${id}-light/theme.conf`)).toBeTruthy()
    expect(screen.getByText(`pinshuo-${id}-dark-theme.conf → fcitx5/pinshuo-${id}-dark/theme.conf`)).toBeTruthy()
    expect(screen.getByText(EN["export.where.weasel"])).toBeTruthy()
    expect(screen.getByText(EN["export.where.squirrel"])).toBeTruthy()
    expect(screen.getByText(EN["export.where.fcitx5"].replace("{folder}", `pinshuo-${id}-light`))).toBeTruthy()
    expect(screen.getByText(EN["export.where.pinshuo"].replaceAll("{id}", id))).toBeTruthy()
  })

  it("downloads each file with the bytes of the generated text", async () => {
    render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} />))
    const files = exportFiles(CATALOG[0])
    for (let i = 0; i < files.length; i++) {
      fireEvent.click(screen.getByRole("button", { name: `${EN["export.download"]} ${files[i].fileName}` }))
      const blob = created[created.length - 1]
      expect(await blob.text()).toBe(files[i].text)
      expect(clicks[clicks.length - 1].download).toBe(files[i].fileName)
    }
  })

  it("download all starts all five files, one after another", () => {
    vi.useFakeTimers()
    render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} />))
    fireEvent.click(screen.getByRole("button", { name: EN["export.all"] }))
    vi.runAllTimers()
    expect(clicks.map((c) => c.download)).toEqual(exportFiles(CATALOG[0]).map((f) => f.fileName))
  })

  it("copies a file to the clipboard when the browser allows it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true })
    render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} />))
    fireEvent.click(screen.getAllByRole("button", { name: EN["export.copy"] })[0])
    await waitFor(() => expect(screen.getByText(EN["export.copied"])).toBeTruthy())
    expect(writeText).toHaveBeenCalledWith(exportFiles(CATALOG[0])[0].text)
  })

  it("falls back to a selectable text box with the same text when copying is not available", async () => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
    render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} />))
    fireEvent.click(screen.getAllByRole("button", { name: EN["export.copy"] })[0])
    const file = exportFiles(CATALOG[0])[0]
    const box = await screen.findByRole("textbox", { name: file.fileName })
    expect((box as HTMLTextAreaElement).value).toBe(file.text)
    expect(screen.getByText(EN["export.copyFallback"])).toBeTruthy()
  })

  it("offers no installer", () => {
    renderApp()
    expect(screen.queryByRole("button", { name: /install/iu })).toBeNull()
    expect(document.body.textContent ?? "").not.toMatch(/installer|\binstall\b/iu)
  })

  it("imports an exported theme.yaml and shows it in the editor", async () => {
    const user = userEvent.setup()
    renderApp()
    const target = CATALOG[9]
    const file = new File([writeSource(target)], `${target.id}.theme.yaml`, { type: "text/yaml" })
    await user.upload(document.getElementById("import-file") as HTMLInputElement, file)
    await screen.findByText(EN["import.done"])
    expect((screen.getByLabelText(EN["start.name"]) as HTMLInputElement).value).toBe(target.name)
  })

  it("reports every import problem and keeps the current edit", async () => {
    const user = userEvent.setup()
    renderApp()
    const before = (screen.getByLabelText(EN["start.name"]) as HTMLInputElement).value
    const bad = new File(["name: 1\nlight: [\n"], "bad.yaml", { type: "text/yaml" })
    await user.upload(document.getElementById("import-file") as HTMLInputElement, bad)
    await screen.findByText(EN["import.failed"])
    expect(screen.getByText(/not valid YAML/u)).toBeTruthy()
    expect((screen.getByLabelText(EN["start.name"]) as HTMLInputElement).value).toBe(before)
  })
})

describe("first-use guide", () => {
  const stepButton = (name: RegExp) => within(screen.getByRole("navigation", { name: EN["guide.label"] })).getByRole("button", { name })

  it("starts on the first step and moves on as the visitor works, without touching local storage", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem")
    renderApp()
    expect(stepButton(new RegExp(EN["guide.step.start"], "u")).getAttribute("aria-current")).toBe("step")
    const user = userEvent.setup()
    await user.selectOptions(screen.getByLabelText(EN["start.label"]), `catalog:${CATALOG[3].id}`)
    expect(stepButton(new RegExp(EN["guide.step.start"], "u")).textContent).toContain(EN["guide.done"])
    expect(stepButton(new RegExp(EN["guide.step.edit"], "u")).getAttribute("aria-current")).toBe("step")
    expect(setItem).not.toHaveBeenCalled()
  })

  it("marks the export step done and shows the next-step line after a file is downloaded", () => {
    URL.createObjectURL = vi.fn(() => "blob:x")
    URL.revokeObjectURL = vi.fn()
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {})
    renderApp()
    expect(screen.queryByText(EN["guide.afterExport"])).toBeNull()
    fireEvent.click(screen.getAllByRole("button", { name: new RegExp(`^${EN["export.download"]} `, "u") })[0])
    expect(stepButton(new RegExp(EN["guide.step.export"], "u")).textContent).toContain(EN["guide.done"])
    expect(screen.getByText(EN["guide.afterExport"])).toBeTruthy()
  })

  it("puts the target platform's files first and marks them", () => {
    const first = (target: "weasel" | "squirrel" | "fcitx5") => {
      const { unmount } = render(withMessages(<ExportPanel theme={CATALOG[0]} hasFailures={false} target={target} />))
      const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent ?? "")
      const marked = titles.filter((title) => title.includes(EN["export.target"]))
      unmount()
      return { first: titles[0], marked: marked.length }
    }
    expect(first("squirrel")).toEqual({ first: `${EN["export.file.squirrel"]}${EN["export.target"]}`, marked: 1 })
    expect(first("fcitx5").marked).toBe(2)
  })
})

describe("contrast change cue", () => {
  it("lights the rows whose result changed for the same theme, and not when another theme is loaded", () => {
    const base = CATALOG.find((t) => allContrastPass(t))!
    const worse: ThemeSource = { ...base, dark: FAILING.dark }
    expect(allContrastPass(worse)).toBe(false)
    const { container, rerender } = render(withMessages(<ContrastPanel theme={base} />))
    expect(container.querySelectorAll(".ed-flip")).toHaveLength(0)
    rerender(withMessages(<ContrastPanel theme={worse} />))
    expect(container.querySelectorAll(".ed-flip").length).toBeGreaterThan(0)
    rerender(withMessages(<ContrastPanel theme={{ ...base, id: "another" }} />))
    expect(container.querySelectorAll(".ed-flip")).toHaveLength(0)
  })
})
