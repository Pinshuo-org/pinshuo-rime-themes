// 导入:只认编辑器导出的 theme.yaml。平台文件不能导入(推导的角色无法反推基色),这一点写在界面上。
import { useState } from "react"

import { Alert } from "@/components/ui/alert"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { Problem } from "../model.ts"
import { useT } from "../i18n.tsx"

export function ImportPanel({ onImport }: { onImport: (text: string) => { ok: true } | { ok: false; problems: Problem[] } }) {
  const t = useT()
  const [status, setStatus] = useState<{ kind: "done" | "failed" | "unreadable"; problems?: Problem[] } | null>(null)
  const read = async (file: File | undefined) => {
    if (!file) return
    let text: string
    try {
      text = await file.text()
    } catch {
      setStatus({ kind: "unreadable" })
      return
    }
    const r = onImport(text)
    setStatus(r.ok ? { kind: "done" } : { kind: "failed", problems: r.problems })
  }
  return (
    <div className="grid gap-3">
      <p className="text-sm text-ink">{t("import.intro")}</p>
      <div className="grid gap-1">
        <Label htmlFor="import-file">{t("import.choose")}</Label>
        <Input id="import-file" type="file" accept=".yaml,.yml,text/yaml" onChange={(e) => read(e.target.files?.[0])} className="font-body" />
      </div>
      {status?.kind === "done" ? <Alert>{t("import.done")}</Alert> : null}
      {status?.kind === "unreadable" ? <Alert>{t("import.unreadable")}</Alert> : null}
      {status?.kind === "failed" ? (
        <Alert>
          <p>{t("import.failed")}</p>
          <ul className="mt-1 list-disc pl-5">
            {(status.problems ?? []).map((p, i) => (
              <li key={i}>{t(`error.${p.key}`, p.params)}</li>
            ))}
          </ul>
        </Alert>
      ) : null}
    </div>
  )
}

