// 首次引导:四步工作流的一条进度带(选起点 → 调颜色 → 看对比度 → 导出并安装)。
// 每一步的状态只由本次会话里发生过的事推出(没有写 localStorage,没有"不再显示");点一步滚动并聚焦到对应面板。
import { useT } from "../i18n.tsx"

export interface Progress {
  picked: boolean
  edited: boolean
  contrastOk: boolean
  exported: boolean
}

const STEPS = [
  { id: "start", target: "ed-start", done: (p: Progress) => p.picked },
  { id: "edit", target: "ed-colors", done: (p: Progress) => p.edited },
  { id: "check", target: "ed-contrast", done: (p: Progress) => p.edited && p.contrastOk },
  { id: "export", target: "ed-export", done: (p: Progress) => p.exported },
] as const

export function Guide({ progress }: { progress: Progress }) {
  const t = useT()
  const current = STEPS.findIndex((s) => !s.done(progress))
  const go = (target: string) => {
    const panel = document.getElementById(target)
    if (!panel) return
    const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    panel.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" })
    panel.querySelector<HTMLElement>("button.ed-fold")?.focus({ preventScroll: true })
  }
  return (
    <nav className="ed-guide" aria-label={t("guide.label")}>
      <ol>
        {STEPS.map((step, i) => {
          const done = step.done(progress)
          return (
            <li key={step.id} data-state={done ? "done" : i === current ? "current" : "todo"}>
              <button type="button" onClick={() => go(step.target)} aria-current={i === current ? "step" : undefined}>
                <span className="ed-guide-mark" aria-hidden="true">
                  {done ? null : i + 1}
                </span>
                {t(`guide.step.${step.id}`)}
                {done ? <span className="sr-only"> ({t("guide.done")})</span> : null}
              </button>
            </li>
          )
        })}
      </ol>
      {progress.exported ? (
        <p role="status" className="ed-guide-next">
          {t("guide.afterExport")}
        </p>
      ) : null}
    </nav>
  )
}
