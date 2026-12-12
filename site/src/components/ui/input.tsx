// 输入框原语(shadcn/ui 结构)。
import type { InputHTMLAttributes } from "react"

import { cn } from "@/lib/utils"

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-[6px] border border-line bg-drawer px-2 font-mono text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brass aria-invalid:border-ink aria-invalid:border-2",
        className,
      )}
      {...props}
    />
  )
}
