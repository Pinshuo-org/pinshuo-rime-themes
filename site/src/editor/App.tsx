// 编辑器的根组件(任务 5.x)。状态在这里,纯逻辑在 model.ts,界面拆在 components/。只在浏览器里运行(client:only)。
import { useState } from "react"
import { flushSync } from "react-dom"

import { browserStorage } from "@/lib/theme-engine/storage.ts"
import { ColorPanel } from "./components/ColorPanel.tsx"
import { ContrastPanel } from "./components/ContrastPanel.tsx"
import { ExportPanel } from "./components/ExportPanel.tsx"
import { Guide } from "./components/Guide.tsx"
import { ImportPanel } from "./components/ImportPanel.tsx"
import { PreviewPanel } from "./components/PreviewPanel.tsx"
import { PresetPanel } from "./components/PresetPanel.tsx"
import { Section } from "./components/Section.tsx"
import { SavedPanel } from "./components/SavedPanel.tsx"
import { SupportPanel } from "./components/SupportPanel.tsx"
import { ThemePicker } from "./components/ThemePicker.tsx"
import { CATALOG } from "./catalog.ts"
import { EditorContext, makeT } from "./i18n.tsx"
import {
  allContrastPass,
  detectPlatform,
  importText,
  initialState,
  startIdFromSearch,
  saveCurrent,
  setBase,
  setName,
  setPreset,
  startFrom,
  type Base,
  type EditorState,
  type GroupName,
  type Origin,
  type Platform,
  type ThemeSource,
  type Variant,
} from "./model.ts"

// 换主题和换预设会让候选窗的版式整个变:用 View Transitions 让六个候选窗从旧位置移到新位置(0.22s,见 editor.css)。
// 不支持的浏览器和"减少动态效果"直接切换;打字改颜色不走这里,避免每次按键都动。
function withTransition(change: () => void) {
  const doc = document as Document & { startViewTransition?: (update: () => void) => unknown }
  const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  if (!doc.startViewTransition || reduce) {
    change()
    return
  }
  doc.startViewTransition(() => flushSync(change))
}

export default function App({ messages, themeNames }: { messages: Record<string, string>; themeNames: "zh" | "en" }) {
  const t = makeT(messages)
  const [store] = useState(() => browserStorage())
  const [state, setState] = useState<EditorState>(() => initialState(store, undefined, typeof location === "undefined" ? null : startIdFromSearch(location.search)))
  const [target, setTarget] = useState<Platform>(() => detectPlatform())
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [saveTick, setSaveTick] = useState(0)
  // 引导带的进度:只记本次会话里做过什么,不落盘。从首页带着主题进来(?from=)算已经选了起点。
  const [picked, setPicked] = useState(() => typeof location !== "undefined" && startIdFromSearch(location.search) !== null)
  const [edited, setEdited] = useState(false)
  const [exported, setExported] = useState(false)

  const pick = (theme: ThemeSource, origin: Origin) => {
    withTransition(() => {
      setState((s) => startFrom(s, theme, origin))
      setSaveMessage(null)
    })
    setPicked(true)
  }
  const onBase = (variant: Variant, base: Base, value: string) => {
    const r = setBase(state, variant, base, value)
    if (r.ok) {
      setState(r.state)
      setPicked(true)
      setEdited(true)
    }
    return r
  }
  const onName = (field: "name" | "name_en", value: string) => {
    const r = setName(state, field, value)
    if (r.ok) {
      setState(r.state)
      return null
    }
    return t(r.key)
  }
  const onPreset = (group: GroupName, option: string) => {
    const r = setPreset(state, group, option)
    if (r.ok) {
      withTransition(() => setState(r.state))
      setPicked(true)
      setEdited(true)
    }
  }
  const onImport = (text: string) => {
    const r = importText(state, text)
    if (r.ok) {
      setState(r.state)
      setPicked(true)
      setEdited(true)
    }
    return r
  }
  const onSave = (asNew: boolean) => {
    const r = saveCurrent(state, store, asNew)
    setState(r.state)
    setSaveTick((n) => n + 1)
    if (r.ok) setSaveMessage(t("saved.saved"))
    else
      setSaveMessage(
        t("saved.failed", {
          reason: r.reason?.key === "writeFailed" ? t("saved.reasonWriteFailed", { message: r.reason.message ?? "" }) : t("saved.reasonNoStorage"),
        }),
      )
  }

  const hasFailures = !allContrastPass(state.theme)
  const canSaveInPlace = state.origin?.kind === "saved"

  return (
    <EditorContext.Provider value={t}>
      <main className="ed-shell">
        <header className="ed-head">
          <h1 className="font-display text-2xl font-semibold text-ink">{t("title")}</h1>
          <p className="max-w-3xl text-sm text-mute">{t("intro")}</p>
          <Guide progress={{ picked, edited, contrastOk: !hasFailures, exported }} />
        </header>
        {/* 预览优先:预览是顶部一条横带;下面是工作区,每个面板可以展开/收起。
            ≥80rem 时页面撑满视口,工作区四列各自滚动,所有控件都在一屏里;窄屏单列,顺序是 选主题 → 预览 → 颜色 → 预设 → 对比度 → 导出 → 平台支持 → 保存 → 导入。 */}
        <section className="ed-stage" aria-label={t("section.previews")}>
          <PreviewPanel theme={state.theme} target={target} onTarget={(p) => withTransition(() => setTarget(p))} />
        </section>
        <div className="ed-work">
          <div className="ed-col">
            <Section title={t("section.start")} id="ed-start" className="ed-start">
              <ThemePicker
                catalog={CATALOG}
                saved={state.saved}
                origin={state.origin}
                themeNames={themeNames}
                onPick={pick}
                name={state.theme.name}
                nameEn={state.theme.name_en}
                onName={onName}
              />
            </Section>
            <Section title={t("section.saved")} className="ed-saved">
              <SavedPanel
                notices={state.notices}
                message={saveMessage}
                messageKey={saveTick}
                canSaveInPlace={canSaveInPlace}
                onSave={() => onSave(false)}
                onSaveAsNew={() => onSave(true)}
              />
            </Section>
            <Section title={t("section.import")} className="ed-import" defaultOpen={false}>
              <ImportPanel onImport={onImport} />
            </Section>
          </div>
          <div className="ed-col">
            <Section title={t("section.colors")} id="ed-colors" className="ed-colors">
              <ColorPanel theme={state.theme} onBase={onBase} />
            </Section>
            <Section title={t("section.contrast")} id="ed-contrast" className="ed-contrast">
              <ContrastPanel theme={state.theme} />
            </Section>
            <Section title={t("section.support")} className="ed-support" defaultOpen={false}>
              <SupportPanel target={target} />
            </Section>
          </div>
          <div className="ed-col">
            <Section title={t("section.presets")} className="ed-presets">
              <PresetPanel theme={state.theme} target={target} onPreset={onPreset} />
            </Section>
          </div>
          <div className="ed-col">
            <Section title={t("section.export")} id="ed-export" className="ed-export">
              <ExportPanel theme={state.theme} hasFailures={hasFailures} target={target} onExported={() => setExported(true)} />
            </Section>
          </div>
        </div>
      </main>
    </EditorContext.Provider>
  )
}
