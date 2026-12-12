// 提示原语(shadcn/ui 结构)。角色是 status 或 alert,读屏幕阅读器时会被念出来。
import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

export function Alert({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div role="status" className={cn("rounded-[6px] border border-ink px-3 py-2 text-sm text-ink", className)} {...props} />
}
