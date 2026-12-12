// 平台支持表:每个选项对三个平台的支持情况,以及当前目标平台(决定预览和导出的是哪一套)。
import { Button } from "@/components/ui/button"
import { GROUP_ORDER, groupOptions, PLATFORMS, supportOf, type Platform } from "../model.ts"
import { useT } from "../i18n.tsx"

const NAME: Record<Platform, string> = { weasel: "Weasel", squirrel: "Squirrel", fcitx5: "fcitx5" }

export function SupportPanel({ target, onTarget }: { target: Platform; onTarget: (p: Platform) => void }) {
  const t = useT()
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("support.target")}>
        <span className="text-sm text-ink">{t("support.target")}:</span>
        {PLATFORMS.map((p) => (
          <Button key={p} size="sm" variant={p === target ? "default" : "outline"} aria-pressed={p === target} onClick={() => onTarget(p)}>
            {NAME[p]}
          </Button>
        ))}
      </div>
      {target === "fcitx5" ? (
        <div className="grid gap-1 rounded-[6px] border border-line p-3 text-sm text-ink">
          <p>{t("support.explain")}</p>
          <p className="text-mute">{t("support.fontOff")}</p>
          <p className="text-mute">{t("support.cornerOff")}</p>
        </div>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[28rem] border-collapse text-xs">
          <thead>
            <tr className="border-b border-line text-left text-mute">
              <th scope="col" className="py-1.5 font-medium">
                {t("support.option")}
              </th>
              {PLATFORMS.map((p) => (
                <th key={p} scope="col" className="py-1.5 font-medium">
                  {NAME[p]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {GROUP_ORDER.flatMap((group) =>
              groupOptions(group).map((option) => (
                <tr key={`${group}-${option}`} className="border-b border-line/60">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-ink">
                    {t(`presets.group.${group}`)} · {t(`presets.option.${option}`)}
                  </th>
                  {PLATFORMS.map((p) => (
                    <td key={p} className="py-1 text-mute">
                      {t(`presets.support.${supportOf(group, option, p)}`)}
                    </td>
                  ))}
                </tr>
              )),
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
