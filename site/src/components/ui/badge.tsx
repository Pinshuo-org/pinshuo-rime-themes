// 小标签原语(shadcn/ui 结构),用于"仅 Squirrel""未验证"这类状态。状态用文字表达,不只靠颜色。
import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center rounded-[999px] border border-line px-2 py-0.5 text-xs text-mute", className)} {...props} />
}
