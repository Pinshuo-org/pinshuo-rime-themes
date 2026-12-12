// 预设(不是自由数值)。每个选项标出各平台的支持情况(文字);只有 Squirrel 支持的写明"仅 Squirrel"。
import { Badge } from "@/components/ui/badge"
import { GROUP_ORDER, groupOptions, isSquirrelOnly, PLATFORMS, supportOf, type GroupName, type Platform, type ThemeSource } from "../model.ts"
import { resolvedStyle, type ExportRules } from "@/lib/theme-engine/export.ts"
import { RULES } from "@/lib/theme-engine/rules.ts"
import { useT } from "../i18n.tsx"

const PLATFORM_NAME: Record<Platform, string> = { weasel: "Weasel", squirrel: "Squirrel", fcitx5: "fcitx5" }

export function PresetPanel({
  theme,
  target,
  onPreset,
}: {
  theme: ThemeSource
  target: Platform
  onPreset: (group: GroupName, option: string) => void
}) {
  const t = useT()
  const chosen = resolvedStyle(theme, RULES as unknown as ExportRules)
  return (
    <div className="grid gap-4">
      {GROUP_ORDER.map((group) => (
        <fieldset key={group} className="grid gap-2">
          <legend className="font-display text-sm font-semibold text-ink">{t(`presets.group.${group}`)}</legend>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {groupOptions(group).map((option) => {
              const support = supportOf(group, option, target)
              // 角的圆角在 fcitx5 上没有对应参数,所以目标是 fcitx5 时形状组整组停用(见 DESIGN 与 spec 的 fcitx5 规则)。
              const disabled = target === "fcitx5" && group === "shape"
              const id = `preset-${group}-${option}`
              return (
                <label key={option} htmlFor={id} className="grid cursor-pointer gap-0.5 rounded-[6px] border border-line p-2 has-[:checked]:border-brass aria-disabled:cursor-not-allowed aria-disabled:opacity-60" aria-disabled={disabled || undefined}>
                  <span className="flex items-center gap-2 text-sm text-ink">
                    <input
                      id={id}
                      type="radio"
                      name={`preset-${group}`}
                      value={option}
                      checked={chosen[group] === option}
                      disabled={disabled}
                      onChange={() => onPreset(group, option)}
                      className="accent-brass"
                    />
                    {t(`presets.option.${option}`)}
                    {isSquirrelOnly(group, option) ? <Badge>{t("presets.squirrelOnly")}</Badge> : null}
                  </span>
                  <span className="pl-6 text-xs text-mute">
                    {PLATFORMS.map((p) => `${PLATFORM_NAME[p]}: ${t(`presets.support.${supportOf(group, option, p)}`)}`).join(" · ")}
                    {support === "unsupported" && target !== "fcitx5" ? ` (${t("support.notWritten")})` : ""}
                  </span>
                  {isSquirrelOnly(group, option) ? <span className="pl-6 text-xs text-mute">{t("presets.squirrelOnlyNote")}</span> : null}
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
    </div>
  )
}
