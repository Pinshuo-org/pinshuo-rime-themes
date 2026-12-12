// 面板原语(shadcn/ui 结构):细线边框,没有阴影(DESIGN.md 的 One-Elevation 规则)。
import type { HTMLAttributes } from "react"

import { cn } from "@/lib/utils"

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={cn("rounded-[10px] border border-line bg-drawer p-4", className)} {...props} />
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn("font-display text-lg font-semibold text-ink", className)} {...props} />
}
