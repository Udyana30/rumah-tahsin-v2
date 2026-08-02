import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-bold transition-all duration-200 select-none shadow-sm text-white",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary dark:bg-primary/90 text-white",
        secondary:
          "border-transparent bg-secondary dark:bg-secondary/90 text-white",
        success:
          "border-transparent bg-emerald-600 dark:bg-emerald-500 text-white",
        warning:
          "border-transparent bg-amber-600 dark:bg-amber-500 text-white",
        destructive:
          "border-transparent bg-destructive dark:bg-red-500 text-white",
        info:
          "border-transparent bg-sky-600 dark:bg-sky-500 text-white",
        outline: 
          "text-foreground border-border bg-transparent shadow-none",
        interactive:
          "text-[10px] font-black text-primary border border-primary/20 bg-primary/5 hover:bg-primary/10 dark:bg-primary/10 dark:hover:bg-primary/15 backdrop-blur-md px-3 py-1 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.04)] cursor-pointer transition-all w-fit text-primary"
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  as?: "div" | "button"
  textToCopy?: string
  disabled?: boolean
  type?: "button" | "submit" | "reset"
}

function Badge({ className, variant, as, textToCopy, onClick, children, ...props }: BadgeProps) {
  const Component = as || (variant === "interactive" || textToCopy ? "button" : "div")

  const handleCopy = (e: React.MouseEvent<any>) => {
    if (textToCopy) {
      const fullUrl = `${window.location.origin}${textToCopy}`
      navigator.clipboard.writeText(fullUrl)
      toast.success("Tautan Pendaftaran Disalin", {
        description: fullUrl
      })
    }
    if (onClick) {
      onClick(e)
    }
  }

  return (
    // @ts-ignore - Polymorphic elements have dynamic HTML props
    <Component
      type={Component === "button" ? "button" : undefined}
      onClick={handleCopy}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {variant === "interactive" && (
        <span className="relative flex h-1.5 w-1.5 mr-1.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
          <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span>
        </span>
      )}
      {children}
    </Component>
  )
}

export { Badge, badgeVariants }
