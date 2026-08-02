"use client"

import * as React from "react"
import { ZoomIn, ZoomOut, FileImage, X } from "lucide-react"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { resolveImageUrl } from "@/lib/image-utils"

// =============================================================================
// PaymentProofViewer — shared image-proof dialog with zoom controls
// =============================================================================

interface PaymentProofViewerProps {
  open: boolean
  onClose: () => void
  buktiPath: string | null
  title?: string
  subtitle?: string
}

export function PaymentProofViewer({
  open,
  onClose,
  buktiPath,
  title = "Bukti Pembayaran",
  subtitle,
}: PaymentProofViewerProps) {
  const [zoom, setZoom] = React.useState(1)
  const [imgError, setImgError] = React.useState(false)

  // Reset state whenever a new buktiPath is provided
  React.useEffect(() => {
    setZoom(1)
    setImgError(false)
  }, [buktiPath, open])

  const imageUrl = resolveImageUrl(buktiPath || "")

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent hideCloseButton className="max-w-2xl w-[95vw] h-[88vh] p-0 overflow-hidden rounded-2xl border border-border/15 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-card border-b border-border/10 shrink-0">
          <div>
            <h3 className="text-sm font-black text-foreground">{title}</h3>
            {subtitle && (
              <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{subtitle}</p>
            )}
          </div>

          {/* Integrated Header Controls: Zoom In, Zoom Out, Separator, Close */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.min(z + 0.25, 3))}
              className="w-8 h-8 rounded-xl bg-foreground/5 hover:bg-foreground/10 border border-border/15 flex items-center justify-center transition-all active:scale-95 cursor-pointer text-foreground"
              title="Perbesar (Zoom In)"
            >
              <ZoomIn className="w-4 h-4" />
            </button>

            <button
              onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))}
              className="w-8 h-8 rounded-xl bg-foreground/5 hover:bg-foreground/10 border border-border/15 flex items-center justify-center transition-all active:scale-95 cursor-pointer text-foreground"
              title="Perkecil (Zoom Out)"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <div className="w-[1px] h-4 bg-border/20 mx-1" />

            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-foreground/5 hover:bg-destructive/10 hover:text-destructive border border-border/15 flex items-center justify-center transition-all active:scale-95 cursor-pointer text-foreground"
              title="Tutup Modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Image area */}
        <div className="flex-1 overflow-auto flex items-center justify-center bg-[#f0f2f8] dark:bg-[#0e1118] p-6 min-h-0">
          <div
            className="transition-transform duration-300 ease-out"
            style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          >
            {buktiPath && !imgError ? (
              <img
                src={imageUrl}
                alt="Bukti Transfer"
                onError={() => setImgError(true)}
                className="max-w-[500px] max-h-[65vh] w-auto h-auto rounded-xl shadow-xl border border-border/20 object-contain"
              />
            ) : (
              <div className="w-72 bg-card rounded-2xl shadow-xl border border-border/15 p-8 font-mono text-xs text-center space-y-3">
                <FileImage className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                <p className="text-muted-foreground font-semibold">
                  {imgError
                    ? "Gambar bukti rusak atau tidak dapat dimuat."
                    : "Bukti transfer tidak diunggah."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Zoom indicator */}
        <div className="flex items-center justify-center py-2 bg-card border-t border-border/10 shrink-0">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            Zoom: {Math.round(zoom * 100)}%
          </span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
