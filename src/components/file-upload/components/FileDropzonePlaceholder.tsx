"use client"

import * as React from "react"
import { UploadCloud, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

interface FileDropzonePlaceholderProps {
  loading: boolean
  isCompressing: boolean
  placeholder?: React.ReactNode
  description?: React.ReactNode
  maxSizeKB: number
  labelClassName?: string
  descriptionClassName?: string
}

export function FileDropzonePlaceholder({
  loading,
  isCompressing,
  placeholder,
  description,
  maxSizeKB,
  labelClassName,
  descriptionClassName
}: FileDropzonePlaceholderProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="p-3.5 rounded-full bg-background shadow-outset text-primary border border-border/10">
        {loading || isCompressing ? (
          <Loader2 className="h-6 w-6 text-primary animate-spin" />
        ) : (
          <UploadCloud className="h-6 w-6 animate-bounce" />
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <p className={cn("text-sm font-bold text-foreground", labelClassName)}>
          {isCompressing ? (
            <span className="text-primary font-bold animate-pulse">Mengompresi ukuran gambar...</span>
          ) : (
            placeholder || (
              <>Tarik & Lepas gambar di sini, atau <span className="text-primary hover:underline font-bold">Pilih Gambar</span></>
            )
          )}
        </p>
        {description !== null && (
          <p className={cn("text-xs text-muted-foreground", descriptionClassName)}>
            {description || "Khusus gambar (JPG, PNG, WebP) • Maksimal 500KB"}
          </p>
        )}
      </div>
    </div>
  )
}
