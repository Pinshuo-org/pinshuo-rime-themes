// 本机保存的主题。保存只写浏览器的 localStorage;写不进去时说明原因,编辑器照常工作。
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import type { Notice } from "../model.ts"
import { useT } from "../i18n.tsx"

export function SavedPanel({
  notices,
  message,
  messageKey = 0,
  canSaveInPlace,
  onSave,
  onSaveAsNew,
}: {
  notices: Notice[]
  message: string | null
  messageKey?: number
  canSaveInPlace: boolean
  onSave: () => void
  onSaveAsNew: () => void
}) {
  const t = useT()
  return (
    <div className="grid gap-3">
      {notices.map((n, i) => (
        <Alert key={i}>{t(`storage.${n.key}`, n.count !== undefined ? { count: n.count } : {})}</Alert>
      ))}
      <div className="flex flex-wrap gap-2">
        {canSaveInPlace ? (
          <Button onClick={onSave}>{t("saved.save")}</Button>
        ) : null}
        <Button variant={canSaveInPlace ? "outline" : "default"} onClick={onSaveAsNew}>
          {t("saved.saveAsNew")}
        </Button>
      </div>
      {message ? <p key={messageKey} role="status" className="ed-rise text-sm text-ink">{message}</p> : null}
    </div>
  )
}
