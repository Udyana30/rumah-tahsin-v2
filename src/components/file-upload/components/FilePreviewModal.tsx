"use client"

import * as React from "react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { X } from "lucide-react"

interface FilePreviewModalProps {
  isOpen: boolean
  previewUrl: string | null
  file?: File | null
  formatBytes: (bytes: number) => string
  onClose: () => void
}

export function FilePreviewModal({
  isOpen,
  previewUrl,
  file,
  formatBytes,
  onClose
}: FilePreviewModalProps) {
  return (
    <DialogPrimitive.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <DialogPrimitive.Portal>
        {/* Full-screen overlay — clicking it closes only the preview */}
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-md cursor-zoom-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
        />

        {/* Centered content panel */}
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onPointerDownOutside={(e) => {
            // Let Radix handle the close via onOpenChange — just prevent default
            // to avoid any browser quirks
            e.preventDefault()
          }}
          onInteractOutside={(e) => {
            e.preventDefault()
          }}
          className="fixed left-1/2 top-1/2 z-[9999] -translate-x-1/2 -translate-y-1/2 flex flex-col items-center w-full max-w-4xl max-h-[90vh] focus:outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95"
        >
          <div className="relative bg-card/95 border border-white/20 rounded-3xl p-4 sm:p-6 shadow-2xl flex flex-col items-center overflow-hidden">
            {/* Close Button */}
            <DialogPrimitive.Close
              className="absolute top-3 right-3 z-10 h-8 w-8 rounded-full bg-background/80 hover:bg-destructive hover:text-destructive-foreground text-muted-foreground flex items-center justify-center transition-colors shadow-md cursor-pointer"
              aria-label="Tutup pratinjau"
            >
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>

            {/* Full image or PDF viewer */}
            {previewUrl && (
              (file?.type === "application/pdf" ||
                previewUrl.toLowerCase().includes(".pdf") ||
                previewUrl.includes("/raw/upload/")) ? (
                <div className="w-full h-[65vh] sm:h-[75vh] min-w-[320px] sm:min-w-[650px] flex flex-col items-center justify-center bg-card rounded-2xl overflow-hidden border border-border/20">
                  <iframe
                    src={`${previewUrl}#toolbar=1`}
                    title={file?.name || "Dokumen PDF"}
                    className="w-full h-full border-none rounded-xl"
                  />
                </div>
              ) : (
                <img
                  src={previewUrl}
                  alt={file?.name || "Pratinjau Gambar"}
                  className="max-w-full max-h-[72vh] sm:max-h-[78vh] object-contain rounded-2xl shadow-lg border border-border/20"
                />
              )
            )}

            {/* Caption */}
            {file && (
              <div className="mt-3.5 text-center flex flex-col items-center gap-0.5">
                <p className="text-xs font-bold text-foreground truncate max-w-[280px] sm:max-w-[450px]">
                  {file.name}
                </p>
                <p className="text-[10px] font-mono text-muted-foreground">
                  Ukuran: <span className="font-bold text-primary">{formatBytes(file.size)}</span>
                </p>
              </div>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
