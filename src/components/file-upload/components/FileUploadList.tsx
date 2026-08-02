"use client"

import { Image as ImageIcon, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface FileUploadListProps {
  files: File[]
  formatBytes: (bytes: number) => string
  onRemoveFile: (index: number) => void
}

export function FileUploadList({ files, formatBytes, onRemoveFile }: FileUploadListProps) {
  if (files.length === 0) return null

  return (
    <div className="flex flex-col gap-2.5 max-h-[220px] overflow-y-auto pr-1">
      {files.map((file, index) => (
        <div
          key={index}
          className="flex items-center justify-between p-3 rounded-xl bg-background border border-border/15 shadow-outset text-xs animate-fade-in-up hover:border-border/30 transition-all duration-150"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-lg bg-primary/10 text-primary border border-primary/20">
              <ImageIcon className="h-4 w-4" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="font-bold text-foreground truncate max-w-[200px] sm:max-w-[320px]" title={file.name}>
                {file.name}
              </p>
              <p className="text-[10px] text-muted-foreground font-mono">
                Ukuran: <span className="font-bold text-primary">{formatBytes(file.size)}</span>
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/10 cursor-pointer transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onRemoveFile(index)
            }}
            aria-label="Hapus file"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      ))}
    </div>
  )
}
