// 按 shadcn/ui 的结构手写的按钮原语(cva 变体 + cn 合并类名),颜色只用 DESIGN.md 的令牌。
import { cva, type VariantProps } from "class-variance-authority"
import type { ButtonHTMLAttributes } from "react"

import { cn } from "@/lib/utils"

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[6px] border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brass disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-brass bg-brass text-on-brass hover:opacity-90",
        outline: "border-line bg-drawer text-ink hover:border-brass",
        ghost: "border-transparent bg-transparent text-ink underline-offset-4 hover:text-brass hover:underline",
      },
      size: {
        default: "",
        sm: "px-2 py-1 text-xs",
      },
    },
    defaultVariants: { variant: "outline", size: "default" },
  },
)

export function Button({ className, variant, size, type = "button", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
