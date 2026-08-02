"use client"

import * as React from "react"
import { AlertTriangle, HelpCircle, CheckCircle2, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  variant?: "destructive" | "warning" | "primary" | "default"
  loading?: boolean
  onConfirm: () => void | Promise<void>
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  variant = "destructive",
  loading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const getIcon = () => {
    switch (variant) {
      case "destructive":
        return <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
      case "warning":
        return <HelpCircle className="w-5 h-5 text-amber-500 shrink-0" />
      default:
        return <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
    }
  }

  const getBadgeClass = () => {
    switch (variant) {
      case "destructive":
        return "bg-rose-500/10 border-rose-500/20 text-rose-500"
      case "warning":
        return "bg-amber-500/10 border-amber-500/20 text-amber-500"
      default:
        return "bg-primary/10 border-primary/20 text-primary"
    }
  }

  const getConfirmButtonVariant = () => {
    if (variant === "destructive") return "destructiveLow"
    return "default"
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm" className="p-6 z-[100]">
        <DialogHeader className="pt-2 pb-1 space-y-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${getBadgeClass()}`}>
              {getIcon()}
            </div>
            <DialogTitle className="text-base font-bold text-foreground text-left">
              {title}
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground text-left leading-relaxed">
            {description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="pt-4 border-t border-border flex items-center justify-end gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-xs font-semibold"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            variant={getConfirmButtonVariant()}
            size="sm"
            disabled={loading}
            onClick={async () => {
              await onConfirm()
              onOpenChange(false)
            }}
            className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
