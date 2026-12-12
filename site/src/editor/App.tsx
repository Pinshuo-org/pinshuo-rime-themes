// 编辑器的根组件(任务 5.x)。状态在这里,纯逻辑在 model.ts,界面拆在 components/。只在浏览器里运行(client:only)。
import { useState, type ReactNode } from "react"

import { Card, CardTitle } from "@/components/ui/card"
import { browserStorage } from "@/lib/theme-engine/storage.ts"
import { ColorPanel } from "./components/ColorPanel.tsx"
import { ContrastPanel } from "./components/ContrastPanel.tsx"
import { ExportPanel } from "./components/ExportPanel.tsx"
import { ImportPanel } from "./components/ImportPanel.tsx"
import { PreviewPanel } from "./components/PreviewPanel.tsx"
import { PresetPanel } from "./components/PresetPanel.tsx"
import { SavedPanel } from "./components/SavedPanel.tsx"
import { SupportPanel } from "./components/SupportPanel.tsx"
import { ThemePicker } from "./components/ThemePicker.tsx"
import { CATALOG } from "./catalog.ts"
import { EditorContext, makeT } from "./i18n.tsx"
import {
  allContrastPass,
  importText,
  initialState,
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

export default function App({ messages, themeNames }: { messages: Record<string, string>; themeNames: "zh" | "en" }) {
  const t = makeT(messages)
  const [store] = useState(() => browserStorage())
  const [state, setState] = useState<EditorState>(() => initialState(store))
  const [target, setTarget] = useState<Platform>("weasel")
  const [saveMessage, setSaveMessage] = useState<string | null>(null)

  const pick = (theme: ThemeSource, origin: Origin) => {
    setState((s) => startFrom(s, theme, origin))
    setSaveMessage(null)
  }
  const onBase = (variant: Variant, base: Base, value: string) => {
    const r = setBase(state, variant, base, value)
    if (r.ok) setState(r.state)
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
    if (r.ok) setState(r.state)
  }
  const onImport = (text: string) => {
    const r = importText(state, text)
    if (r.ok) setState(r.state)
    return r
  }
  const onSave = (asNew: boolean) => {
    const r = saveCurrent(state, store, asNew)
    setState(r.state)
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
      <main className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8">
        <header className="grid gap-2">
          <h1 className="font-display text-3xl font-semibold text-ink">{t("title")}</h1>
          <p className="max-w-3xl text-sm text-mute">{t("intro")}</p>
        </header>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
            <Section title={t("section.start")}>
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
            <Section title={t("section.saved")}>
              <SavedPanel
                notices={state.notices}
                message={saveMessage}
                canSaveInPlace={canSaveInPlace}
                onSave={() => onSave(false)}
                onSaveAsNew={() => onSave(true)}
              />
            </Section>
            <Section title={t("section.import")}>
              <ImportPanel onImport={onImport} />
            </Section>
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-6">
            <Section title={t("section.colors")}>
              <ColorPanel theme={state.theme} onBase={onBase} />
            </Section>
            <Section title={t("section.presets")}>
              <PresetPanel theme={state.theme} target={target} onPreset={onPreset} />
            </Section>
            <Section title={t("section.support")}>
              <SupportPanel target={target} onTarget={setTarget} />
            </Section>
            <Section title={t("section.contrast")}>
              <ContrastPanel theme={state.theme} />
            </Section>
            <Section title={t("section.previews")}>
              <PreviewPanel theme={state.theme} />
            </Section>
            <Section title={t("section.export")}>
              <ExportPanel theme={state.theme} hasFailures={hasFailures} />
            </Section>
          </div>
        </div>
      </main>
    </EditorContext.Provider>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardTitle className="mb-3">{title}</CardTitle>
      {children}
    </Card>
  )
}
