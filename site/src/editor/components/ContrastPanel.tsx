// 对比度:每一对都有数字、要求的最低值和文字结论(通过 / 不通过)。不只靠颜色表示失败。
// 某一对在同一套主题里从通过变成不通过(或反过来)时,该行用黄铜底色淡出一次,提示这次改动影响了它。
import { useEffect, useRef, useState } from "react"

import { allContrastPass, contrastRows, VARIANTS, type ContrastRow, type ThemeSource } from "../model.ts"
import { useT } from "../i18n.tsx"

export function ContrastPanel({ theme }: { theme: ThemeSource }) {
  const t = useT()
  const allPass = allContrastPass(theme)
  const previous = useRef<{ id: string; pass: Map<string, boolean> } | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set())
  useEffect(() => {
    const now = new Map<string, boolean>()
    for (const variant of VARIANTS) for (const row of contrastRows(theme, variant)) now.set(`${row.variant}-${row.pair}`, row.pass)
    const before = previous.current
    previous.current = { id: theme.id, pass: now }
    if (!before || before.id !== theme.id) {
      clearTimeout(timer.current)
      setFlipped((cur) => (cur.size === 0 ? cur : new Set()))
      return
    }
    const changed = [...now].filter(([key, pass]) => before.pass.get(key) !== undefined && before.pass.get(key) !== pass).map(([key]) => key)
    if (changed.length === 0) return
    setFlipped(new Set(changed))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setFlipped(new Set()), 700)
  }, [theme])
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <div className="grid gap-2">
      {/* 浅色和深色各一张表;面板够宽(≥19rem 一张)时并排,把 14 行压成 7 行高。 */}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,19rem),1fr))] gap-x-4 gap-y-2">
        {VARIANTS.map((variant) => {
          const rows: ContrastRow[] = contrastRows(theme, variant)
          return (
            <div key={variant} className="overflow-x-auto">
              <table className="w-full min-w-[17rem] border-collapse text-sm">
                <caption className="sr-only">
                  {t("section.contrast")} · {t(`contrast.${variant}`)}
                </caption>
                <thead>
                  <tr className="border-b border-line text-left text-xs text-mute">
                    <th scope="col" className="py-1 font-medium">
                      {t(`contrast.${variant}`)}
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      {t("contrast.ratio")}
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      {t("contrast.minimum")}
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      {t("contrast.result")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={`${row.variant}-${row.pair}`} className={`border-b border-line/60${flipped.has(`${row.variant}-${row.pair}`) ? " ed-flip" : ""}`}>
                      <th scope="row" className="py-1 pr-2 text-left font-normal text-ink">
                        {t(`contrast.${row.variant}`)} · {t(`contrast.pair.${row.pair}`)}
                        <span className="block font-mono text-[0.7rem] text-mute">
                          {row.fg} / {row.bg}
                        </span>
                      </th>
                      <td className="py-1 text-right font-mono tabular-nums">{row.ratio.toFixed(2)}</td>
                      <td className="py-1 text-right font-mono tabular-nums">{row.min.toFixed(1)}</td>
                      <td className="py-1 text-right">
                        <span className={row.pass ? "text-mute" : "font-semibold text-ink underline"}>{row.pass ? t("contrast.pass") : t("contrast.fail")}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        })}
      </div>
      <p role="status" className="text-sm text-ink">
        {allPass ? t("contrast.allPass") : t("contrast.warning")}
      </p>
    </div>
  )
}
