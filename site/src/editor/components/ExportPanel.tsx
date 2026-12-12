// 导出:四个文件 + 源文件。每个文件可以下载(内存里的 Blob + 临时的 a[download],用完释放)或复制文本。
// 没有安装脚本,没有服务器请求。对比度有失败时先提醒,但仍可导出(spec)。
import { useState } from "react"

import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { exportFiles, type ExportFile, type ThemeSource } from "../model.ts"
import { useT } from "../i18n.tsx"

export function downloadText(fileName: string, text: string) {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  // 立即释放会让某些浏览器的下载失败,所以稍后再释放。
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// 复制成功返回 true;没有剪贴板接口或被拒绝时返回 false,界面显示可以手动选中复制的文本框。
export async function copyText(text: string): Promise<boolean> {
  try {
    if (!navigator.clipboard) return false
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function ExportPanel({ theme, hasFailures }: { theme: ThemeSource; hasFailures: boolean }) {
  const t = useT()
  const files = exportFiles(theme)
  const [copied, setCopied] = useState<string | null>(null)
  const [fallback, setFallback] = useState<string | null>(null)

  const download = (file: ExportFile) => downloadText(file.fileName, file.text)
  const downloadAll = () => {
    // 依次触发,浏览器可能要求允许多次下载。
    files.forEach((file, i) => setTimeout(() => download(file), i * 300))
  }
  const copy = async (file: ExportFile) => {
    const ok = await copyText(file.text)
    if (ok) {
      setFallback(null)
      setCopied(file.id)
    } else {
      setCopied(null)
      setFallback(file.id)
    }
  }
  const where = (file: ExportFile) => {
    if (file.platform === "source") return t("export.where.source")
    // fcitx5 的目录名就是文件路径里的第二段(pinshuo-<id>-light 或 -dark)。
    return t(`export.where.${file.platform}`, { id: theme.id, folder: file.path.split("/")[1] ?? "" })
  }

  return (
    <div className="grid gap-4">
      {hasFailures ? <Alert>{t("export.warning")}</Alert> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="default" onClick={downloadAll} aria-describedby="download-all-note">
          {t("export.all")}
        </Button>
        <span id="download-all-note" className="text-xs text-mute">
          {t("export.allNote")}
        </span>
      </div>
      <ul className="grid gap-3">
        {files.map((file) => (
          <li key={file.id} className="grid gap-2 rounded-[6px] border border-line p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-ink">{t(`export.file.${file.id}`)}</h3>
              <span className="break-all font-mono text-xs text-mute">
                {file.fileName} → {file.path}
              </span>
            </div>
            <p className="text-xs text-mute">{where(file)}</p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => download(file)}>
                {t("export.download")} {file.fileName}
              </Button>
              <Button size="sm" variant="outline" onClick={() => copy(file)}>
                {t("export.copy")}
              </Button>
              {copied === file.id ? <span role="status" className="self-center text-xs text-ink">{t("export.copied")}</span> : null}
            </div>
            {fallback === file.id ? (
              <div className="grid gap-1">
                <p role="status" className="text-xs text-ink">
                  {t("export.copyFallback")}
                </p>
                <textarea readOnly rows={6} className="w-full rounded-[6px] border border-line bg-drawer p-2 font-mono text-xs text-ink" value={file.text} onFocus={(e) => e.currentTarget.select()} aria-label={file.fileName} />
              </div>
            ) : null}
            <details className="text-xs">
              <summary className="cursor-pointer text-mute">{file.fileName}</summary>
              <pre className="mt-2 max-h-64 overflow-auto rounded-[6px] border border-line bg-ground p-2 font-mono text-[0.7rem] text-ink">{file.text}</pre>
            </details>
          </li>
        ))}
      </ul>
      <p className="text-xs text-mute">{t("export.fcitxNote")}</p>
    </div>
  )
}
