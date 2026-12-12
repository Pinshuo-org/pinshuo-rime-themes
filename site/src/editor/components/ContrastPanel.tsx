// 对比度:每一对都有数字、要求的最低值和文字结论(通过 / 不通过)。不只靠颜色表示失败。
import { allContrastPass, contrastRows, VARIANTS, type ContrastRow, type ThemeSource } from "../model.ts"
import { useT } from "../i18n.tsx"

export function ContrastPanel({ theme }: { theme: ThemeSource }) {
  const t = useT()
  const rows: ContrastRow[] = VARIANTS.flatMap((v) => contrastRows(theme, v))
  const allPass = allContrastPass(theme)
  return (
    <div className="grid gap-3">
      <div className="overflow-x-auto">
      <table className="w-full min-w-[26rem] border-collapse text-sm">
        <caption className="sr-only">{t("section.contrast")}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-mute">
            <th scope="col" className="py-1.5 font-medium">
              {t("section.contrast")}
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              {t("contrast.ratio")}
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              {t("contrast.minimum")}
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              {t("contrast.result")}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.variant}-${row.pair}`} className="border-b border-line/60">
              <th scope="row" className="py-1.5 pr-2 text-left font-normal text-ink">
                {t(`contrast.${row.variant}`)} · {t(`contrast.pair.${row.pair}`)}
                <span className="block font-mono text-[0.7rem] text-mute">
                  {row.fg} / {row.bg}
                </span>
              </th>
              <td className="py-1.5 text-right font-mono tabular-nums">{row.ratio.toFixed(2)}</td>
              <td className="py-1.5 text-right font-mono tabular-nums">{row.min.toFixed(1)}</td>
              <td className="py-1.5 text-right">
                <span className={row.pass ? "text-mute" : "font-semibold text-ink underline"}>{row.pass ? t("contrast.pass") : t("contrast.fail")}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p role="status" className="text-sm text-ink">
        {allPass ? t("contrast.allPass") : t("contrast.warning")}
      </p>
    </div>
  )
}
