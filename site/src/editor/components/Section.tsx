// 工作区的面板:标题是一个展开/收起按钮(aria-expanded),内容收起时用 hidden 隐藏但保持挂载,所以收起不会丢掉输入框里的草稿和状态。
import { useId, useState, type ReactNode } from "react"

import { Card } from "@/components/ui/card"

export function Section({ title, children, id, className, defaultOpen = true }: { title: string; children: ReactNode; id?: string; className?: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  const bodyId = useId()
  return (
    <Card id={id} className={className} data-open={open}>
      <h2 className="ed-fold-title">
        <button type="button" className="ed-fold" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((v) => !v)}>
          {title}
        </button>
      </h2>
      <div id={bodyId} hidden={!open} className="ed-fold-body">
        {children}
      </div>
    </Card>
  )
}
