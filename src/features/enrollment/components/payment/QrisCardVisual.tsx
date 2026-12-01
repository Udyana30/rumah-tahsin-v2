"use client"

import * as React from "react"
import { toast } from "sonner"
import { QrCode, User, Download } from "lucide-react"
import { ImageCard } from "@/components/ui/image-card"
import { resolveImageUrl } from "@/lib/image-utils"
import { cn } from "@/lib/utils"
import type { PublicRekening } from "../../types"
import { CARD_COLORS } from "@/features/settings/types/bank-account"

interface QrisCardVisualProps {
  rek: PublicRekening
}

export function QrisCardVisual({ rek }: QrisCardVisualProps) {
  const colorTheme = CARD_COLORS.find((c) => c.id === rek.color) ?? CARD_COLORS[0]

  const handleDownloadQris = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!rek.imageUrl) return

    const downloadUrl = resolveImageUrl(rek.imageUrl, { rawOriginal: true })
    if (!downloadUrl) return

    try {
      const res = await fetch(downloadUrl)
      if (!res.ok) throw new Error("Gagal mengambil gambar QRIS")
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      const ext = rek.imageUrl.split(".").pop()?.split("?")[0] || "jpg"
      a.download = `qris-${rek.bank.toLowerCase().replace(/\s+/g, "-")}.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
      toast.success("Gambar QRIS berhasil diunduh")
    } catch {
      const a = document.createElement("a")
      a.href = downloadUrl
      a.download = `qris-${rek.bank}.jpg`
      a.target = "_blank"
      a.click()
    }
  }

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:scale-[1.015]",
        "px-6 py-6 sm:px-7 sm:py-7 flex flex-col justify-between min-h-[235px] h-full bg-card border border-border overflow-hidden"
      )}
    >
      {/* Header Colored Gradient Band */}
      <div className="absolute top-0 left-0 right-0 h-15 rounded-t-2xl pointer-events-none overflow-hidden">
        <div className={cn("absolute inset-0 bg-gradient-to-br dark:hidden", colorTheme.light)} />
        <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", colorTheme.dark)} />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,transparent_55%)]" />
      </div>

      {/* Top Header Row */}
      <div className="relative z-20 flex items-center justify-between gap-2 min-w-0 w-full">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <QrCode className="w-3.5 h-3.5 text-white drop-shadow-sm shrink-0" />
          <span
            className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white drop-shadow-sm min-w-0 flex-1 truncate whitespace-nowrap"
            title={rek.bank}
          >
            {rek.bank}
          </span>
        </div>
        <span className="text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-white backdrop-blur-sm shadow-xs border border-white/20 shrink-0 whitespace-nowrap">
          QRIS
        </span>
      </div>

      {/* Main Body Content */}
      <div className="relative z-10 flex items-center gap-4 sm:gap-5 pt-4 flex-1">
        {/* Enlarged QR Image container with Portal full-screen preview */}
        {rek.imageUrl ? (
          <div className="w-28 sm:w-34 h-[125px] sm:h-[130px] shrink-0 rounded-xl overflow-hidden border border-border shadow-xs bg-white p-1">
            <ImageCard
              src={rek.imageUrl}
              alt={rek.bank}
              width="100%"
              height="100%"
              enablePreview
              className="w-full h-full object-contain cursor-pointer"
            />
          </div>
        ) : (
          <div className="w-28 sm:w-34 h-[125px] sm:h-[130px] shrink-0 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center bg-muted/20 gap-1 p-1">
            <QrCode className="w-8 h-8 text-muted-foreground/40" />
            <span className="text-[9px] font-semibold text-muted-foreground/60">No Barcode</span>
          </div>
        )}

        {/* Right Info Column */}
        <div className="min-w-0 flex-1 flex flex-col justify-between h-[125px] sm:h-[130px] py-0.5">
          <div className="space-y-1.5">
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Pemilik</p>
              <div className="flex items-center gap-1.5 min-w-0">
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                <p className="text-xs sm:text-sm font-extrabold text-foreground truncate">{rek.atasNama}</p>
              </div>
            </div>

            {rek.noRekening && rek.noRekening !== "-" && (
              <div className="space-y-0.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">NMID / Kode</p>
                <p className="text-xs font-mono font-bold text-muted-foreground/90 truncate">{rek.noRekening}</p>
              </div>
            )}
          </div>

          {rek.imageUrl && (
            <div>
              <button
                type="button"
                onClick={handleDownloadQris}
                className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary/20 active:bg-primary/30 py-1 px-2.5 rounded-md border border-primary/25 transition-all cursor-pointer select-none shadow-xs"
                title="Unduh Gambar Barcode QRIS"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh QR</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
