// 深色和浅色的三个基色。输入不合法时字段下面显示错误,保留上一个合法值(模型里不改)。
import { useEffect, useState } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BASES, normalizeColor, VARIANTS, type Base, type EditResult, type ThemeSource, type Variant } from "../model.ts"
import { useT } from "../i18n.tsx"

export function ColorPanel({ theme, onBase }: { theme: ThemeSource; onBase: (variant: Variant, base: Base, value: string) => EditResult }) {
  const t = useT()
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {VARIANTS.map((variant) => (
        <fieldset key={variant} className="grid gap-3 rounded-[6px] border border-line p-3">
          <legend className="px-1 font-display text-sm font-semibold text-ink">{t(`colors.${variant}`)}</legend>
          {BASES.map((base) => (
            <BaseField
              key={`${variant}-${base}`}
              id={`${variant}-${base}`}
              label={t(`colors.${base}`)}
              value={theme[variant][base]}
              onCommit={(raw) => onBase(variant, base, raw)}
            />
          ))}
          <p className="text-xs text-mute">{t("colors.hint")}</p>
        </fieldset>
      ))}
      <p className="text-xs text-mute md:col-span-2">{t("colors.derived")}</p>
    </div>
  )
}

function BaseField({ id, label, value, onCommit }: { id: string; label: string; value: string; onCommit: (raw: string) => EditResult }) {
  const t = useT()
  const [draft, setDraft] = useState(value)
  const [error, setError] = useState<string | null>(null)
  // 从外面换了主题时,草稿跟着换。
  useEffect(() => {
    setDraft(value)
    setError(null)
  }, [value])
  const handle = (raw: string) => {
    setDraft(raw)
    if (normalizeColor(raw) === null) {
      setError(t("colors.invalid"))
      return
    }
    const r = onCommit(raw)
    setError(r.ok ? null : t(r.key, r.params))
  }
  const errorId = `${id}-error`
  return (
    <div className="grid grid-cols-[6rem_minmax(0,1fr)_2.25rem] items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={draft} inputMode="text" autoComplete="off" spellCheck={false} aria-invalid={error !== null} aria-describedby={errorId} onChange={(e) => handle(e.target.value)} />
      <input
        type="color"
        aria-label={`${label} (picker)`}
        className="h-9 w-9 cursor-pointer rounded-[6px] border border-line bg-transparent p-0.5"
        value={normalizeColor(value) ?? "#000000"}
        onChange={(e) => handle(e.target.value)}
      />
      {error ? (
        <p id={errorId} role="alert" className="col-span-3 text-xs font-medium text-ink">
          {error}
        </p>
      ) : (
        <span id={errorId} className="sr-only" />
      )}
    </div>
  )
}
