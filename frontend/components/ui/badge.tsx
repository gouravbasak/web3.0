import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
        custom:
          "bg-legacy-blue-700 text-legacy-white border border-border shadow hover:bg-legacy-blue-600 dark:bg-legacy-blue-900 dark:hover:bg-legacy-blue-800",
        custom_2:
          "bg-legacy-green-500 text-legacy-white border border-border shadow dark:bg-legacy-green-900 dark:hover:bg-legacy-green-800",
          cancel:
          "bg-legacy-white text-legacy-red-400 border border-border shadow  dark:bg-legacy-red-900 dark:hover:bg-legacy-red-800",
          pending:
          "bg-legacy-white text-legacy-yellow-400 border border-border shadow  dark:bg-legacy-yellow-900 dark:hover:bg-legacy-yellow-800",
          success:
          "bg-legacy-white text-legacy-green-400 border border-border shadow  dark:bg-legacy-green-900 dark:hover:bg-legacy-green-800",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
