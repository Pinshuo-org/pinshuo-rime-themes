// 候选窗样张:按平台分标签页,一次只显示一个平台的浅色和深色两个候选窗,放大并排。
// 平台标签和"预览与导出的目标平台"是同一个状态(见 SupportPanel);默认平台由浏览器所在的系统决定(App 里的 detectPlatform)。
// 布局由该平台实际会写入的预设决定:堆叠和线性只对 Squirrel 生效。
import { useRef } from "react"

import { PLATFORMS, previewStyle, rolesOf, VARIANTS, type Platform, type ThemeSource } from "../model.ts"
import { useT } from "../i18n.tsx"
import { CandidateWindow } from "./CandidateWindow.tsx"

export function PreviewPanel({ theme, target, onTarget }: { theme: ThemeSource; target: Platform; onTarget: (p: Platform) => void }) {
  const t = useT()
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({})
  const style = previewStyle(theme, target)
  const layout = style.stacked ? "stacked" : style.linear ? "linear" : style.vertical ? "vertical" : "horizontal"

  // 方向键、Home、End 在标签之间移动并选中(WAI-ARIA 标签页的自动激活模式)。
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const last = PLATFORMS.length - 1
    const forward = e.key === "ArrowRight" || e.key === "ArrowDown"
    const back = e.key === "ArrowLeft" || e.key === "ArrowUp"
    const next = forward ? (index === last ? 0 : index + 1) : back ? (index === 0 ? last : index - 1) : e.key === "Home" ? 0 : e.key === "End" ? last : null
    if (next === null) return
    e.preventDefault()
    onTarget(PLATFORMS[next])
    tabs.current[PLATFORMS[next]]?.focus()
  }

  return (
    <div className="pv-tabs">
      <div className="pv-side">
        <h2 className="pv-title">{t("section.previews")}</h2>
      <div role="tablist" aria-label={t("section.previews")} className="pv-tablist">
        {PLATFORMS.map((p, i) => (
          <button
            key={p}
            ref={(el) => {
              tabs.current[p] = el
            }}
            type="button"
            role="tab"
            id={`pv-tab-${p}`}
            aria-selected={p === target}
            aria-controls="pv-panel"
            tabIndex={p === target ? 0 : -1}
            onClick={() => onTarget(p)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {t(`previews.${p}`)}
          </button>
        ))}
      </div>
      </div>
      <div role="tabpanel" id="pv-panel" aria-labelledby={`pv-tab-${target}`} className="pv-grid">
        {VARIANTS.map((v) => (
          <CandidateWindow key={v} roles={rolesOf(theme, v)} style={style} layout={layout} title={t(`previews.${v}`)} face={v} transitionName={`pv-${v}`} />
        ))}
      </div>
    </div>
  )
}
