import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-none transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2 [&>svg]:size-3",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-emerald-500 text-slate-950 hover:bg-emerald-400",
        secondary:
          "border-slate-600 bg-slate-700 text-slate-100 hover:bg-slate-600",
        destructive:
          "border-red-500/50 bg-red-950 text-red-100 hover:bg-red-900",
        outline: "border-slate-600 text-slate-200",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
