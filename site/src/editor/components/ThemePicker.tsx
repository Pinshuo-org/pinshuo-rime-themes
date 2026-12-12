// 主题选择:目录的 100 套和本机保存的主题,用原生 select(键盘和读屏幕阅读器都可用)。
import type { ThemeSource, SavedTheme, Origin } from "../model.ts"
import { useT } from "../i18n.tsx"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function ThemePicker({
  catalog,
  saved,
  origin,
  themeNames,
  onPick,
  name,
  nameEn,
  onName,
}: {
  catalog: ThemeSource[]
  saved: SavedTheme[]
  origin: Origin | null
  themeNames: "zh" | "en"
  onPick: (theme: ThemeSource, origin: Origin) => void
  name: string
  nameEn: string
  onName: (field: "name" | "name_en", value: string) => string | null
}) {
  const t = useT()
  const label = (x: ThemeSource) => (themeNames === "zh" ? x.name : x.name_en)
  const value = origin ? `${origin.kind === "saved" ? "saved" : "catalog"}:${origin.id}` : ""
  const pick = (encoded: string) => {
    const [kind, id] = encoded.split(/:(.*)/su)
    if (kind === "saved") {
      const s = saved.find((x) => x.id === id)
      if (s) onPick(s, { kind: "saved", id })
    } else {
      const c = catalog.find((x) => x.id === id)
      if (c) onPick(c, { kind: "catalog", id })
    }
  }
  return (
    <div className="grid gap-3">
      <div className="grid gap-1">
        <Label htmlFor="theme-picker">{t("start.label")}</Label>
        <select
          id="theme-picker"
          className="h-9 w-full rounded-[6px] border border-line bg-drawer px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brass"
          value={value}
          onChange={(e) => pick(e.target.value)}
        >
          {!origin || origin.kind === "imported" ? <option value="">{t("import.choose")}</option> : null}
          <optgroup label={t("start.catalog")}>
            {catalog.map((c) => (
              <option key={c.id} value={`catalog:${c.id}`}>
                {label(c)} ({c.id})
              </option>
            ))}
          </optgroup>
          {saved.length > 0 ? (
            <optgroup label={t("start.saved")}>
              {saved.map((s) => (
                <option key={s.id} value={`saved:${s.id}`}>
                  {label(s)} ({s.id})
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </div>
      <NameField id="theme-name" label={t("start.name")} value={name} onChange={(v) => onName("name", v)} t={t} />
      <NameField id="theme-name-en" label={t("start.nameEn")} value={nameEn} onChange={(v) => onName("name_en", v)} t={t} />
    </div>
  )
}

function NameField({ id, label, value, onChange, t }: { id: string; label: string; value: string; onChange: (v: string) => string | null; t: (k: string) => string }) {
  // 名字只需要非空;空的时候保留上一个值并提示。
  const error = (raw: string) => (raw.trim() ? null : t("start.nameEmpty"))
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        defaultValue={value}
        key={value}
        aria-describedby={`${id}-error`}
        onBlur={(e) => {
          const msg = onChange(e.target.value)
          const el = document.getElementById(`${id}-error`)
          if (el) el.textContent = msg ?? ""
        }}
        onChange={(e) => {
          const el = document.getElementById(`${id}-error`)
          if (el) el.textContent = error(e.target.value) ?? ""
          if (e.target.value.trim()) onChange(e.target.value)
        }}
      />
      <p id={`${id}-error`} className="min-h-4 text-xs text-ink" role="alert" />
    </div>
  )
}
