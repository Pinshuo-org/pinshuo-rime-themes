// 候选窗预览:用当前颜色和预设的数值画出的样张。样张的候选词固定为中文(输入法的示例,不翻译)。
// "仅为示意"的标签是组件的一部分,没有属性可以去掉。
import type { CSSProperties } from "react"

import { CANDIDATES, COMMENTS } from "@/i18n/samples.ts"
import type { Roles } from "@/lib/theme-engine/color.ts"
import type { PreviewStyle } from "../model.ts"
import { useT } from "../i18n.tsx"

export function CandidateWindow({ roles, style, layout, title, face, transitionName }: { roles: Roles; style: PreviewStyle; layout: "horizontal" | "vertical" | "stacked" | "linear"; title: string; face: "light" | "dark"; transitionName?: string }) {
  const t = useT()
  const vars = {
    "--pv-surface": roles.surface,
    "--pv-text": roles.text,
    "--pv-mute": roles.mute,
    "--pv-label": roles.label,
    "--pv-border": roles.border,
    "--pv-hl": roles.hl,
    "--pv-hl-text": roles.hl_text,
    "--pv-hl-mute": roles.hl_mute,
    "--pv-radius": `${style.radius}px`,
    "--pv-hi-radius": `${style.hiRadius}px`,
    "--pv-gap": `${style.spacing}px`,
    "--pv-shadow": `${style.shadow}px`,
    "--pv-scale": String(style.fontScale),
    viewTransitionName: transitionName,
  } as CSSProperties
  return (
    <figure className="grid gap-1" data-face={face}>
      <div className="pv-win" data-layout={layout} data-translucent={style.translucent ? "true" : "false"} style={vars}>
        <div className="pv-top">
          <span className="pv-pre">pin shuo</span>
          <span className="pv-tag">{title}</span>
        </div>
        <ol>
          {CANDIDATES.slice(0, 4).map((word, i) => (
            <li key={word} className={i === 0 ? "on" : undefined}>
              <b>{i + 1}</b>
              <span>{word}</span>
              {COMMENTS[i] ? <em>{COMMENTS[i]}</em> : null}
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="text-xs text-mute">{t("previews.illustrative")}</figcaption>
    </figure>
  )
}
