// 导出:四个文件 + 源文件。每个文件可以下载(内存里的 Blob + 临时的 a[download],用完释放)或复制文本。
// 没有安装脚本,没有服务器请求。对比度有失败时先提醒,但仍可导出(spec)。
import { useState } from "react"

import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { exportFiles, type ExportFile, type Platform, type ThemeSource } from "../model.ts"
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

// target:预览与导出的目标平台。它对应的文件排在最前并标出来;onExported:下载或复制过一次文件时通知引导带。
export function ExportPanel({ theme, hasFailures, target, onExported }: { theme: ThemeSource; hasFailures: boolean; target?: Platform; onExported?: () => void }) {
  const t = useT()
  const all = exportFiles(theme)
  // 目标平台的文件排最前(稳定排序,其余保持原来的顺序)。
  const files = target ? [...all.filter((f) => f.platform === target), ...all.filter((f) => f.platform !== target)] : all
  const [copied, setCopied] = useState<string | null>(null)
  const [fallback, setFallback] = useState<string | null>(null)
  // 下载或复制后,把"放哪儿、怎么生效"那一行点亮一次,指向下一步;n 每次加一,让同一个文件再来一次也能重播。
  const [nudge, setNudge] = useState<{ id: string; n: number } | null>(null)
  const point = (id: string) => {
    setNudge((cur) => ({ id, n: (cur?.n ?? 0) + 1 }))
    onExported?.()
  }

  const download = (file: ExportFile) => {
    downloadText(file.fileName, file.text)
    point(file.id)
  }
  const downloadAll = () => {
    // 依次触发,浏览器可能要求允许多次下载。
    files.forEach((file, i) => setTimeout(() => downloadText(file.fileName, file.text), i * 300))
    point(files[0].id)
  }
  const copy = async (file: ExportFile) => {
    const ok = await copyText(file.text)
    if (ok) {
      setFallback(null)
      setCopied(file.id)
      point(file.id)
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
    <div className="grid gap-3">
      {hasFailures ? <Alert>{t("export.warning")}</Alert> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="default" onClick={downloadAll} aria-describedby="download-all-note">
          {t("export.all")}
        </Button>
        <span id="download-all-note" className="text-xs text-mute">
          {t("export.allNote")}
        </span>
      </div>
      <ul className="m-0 grid list-none gap-2 p-0">
        {files.map((file) => (
          <li key={file.id} className="ed-file grid gap-1.5 rounded-[6px] border border-line p-2.5" data-target={target && file.platform === target ? "" : undefined}>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <h3 className="font-display text-sm font-semibold text-ink">
                {t(`export.file.${file.id}`)}
                {target && file.platform === target ? <small className="ed-target">{t("export.target")}</small> : null}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button size="sm" onClick={() => download(file)}>
                  {t("export.download")} {file.fileName}
                </Button>
                <Button size="sm" variant="outline" onClick={() => copy(file)}>
                  {t("export.copy")}
                </Button>
                {copied === file.id ? (
                  <span key={nudge?.n} role="status" className="ed-rise self-center text-xs text-ink">
                    {t("export.copied")}
                  </span>
                ) : null}
              </div>
            </div>
            <p className="break-all font-mono text-[0.7rem] text-mute">
              {file.fileName} → {file.path}
            </p>
            <p key={nudge?.id === file.id ? nudge.n : 0} className={`text-xs text-mute${nudge?.id === file.id ? " ed-nudge" : ""}`}>
              {where(file)}
            </p>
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
