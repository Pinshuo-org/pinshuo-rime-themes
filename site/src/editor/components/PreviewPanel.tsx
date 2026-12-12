// 三个平台的候选窗样张:Weasel 两套配色、Squirrel 明暗两套(横排/竖排/堆叠/线性由预设决定)、fcitx5 的浅色和深色目录各一套。
import { PLATFORMS, previewStyle, rolesOf, VARIANTS, type Platform, type ThemeSource } from "../model.ts"
import { useT } from "../i18n.tsx"
import { CandidateWindow } from "./CandidateWindow.tsx"

export function PreviewPanel({ theme }: { theme: ThemeSource }) {
  const t = useT()
  // 布局由该平台实际会写入的预设决定:堆叠和线性只对 Squirrel 生效。
  const layout = (p: Platform): "horizontal" | "vertical" | "stacked" | "linear" => {
    const s = previewStyle(theme, p)
    if (s.stacked) return "stacked"
    if (s.linear) return "linear"
    return s.vertical ? "vertical" : "horizontal"
  }
  return (
    <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-5">
      {PLATFORMS.map((p) => (
        <div key={p} className="grid content-start gap-2">
          <h3 className="font-display text-sm font-semibold text-ink">{t(`previews.${p}`)}</h3>
          {VARIANTS.map((v) => (
            <CandidateWindow
              key={v}
              roles={rolesOf(theme, v)}
              style={previewStyle(theme, p)}
              layout={layout(p)}
              title={t(`previews.${v}`)}
              face={v}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
