"use client"

import * as React from "react"
import { Loader2, QrCode, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { CARD_COLORS } from "../../types/bank-account"
import { CardVisualProps } from "./BankCardVisual"
import { ImageCard } from "@/components/ui/image-card"

export function QrisCardVisual({ acc, menu, isLoading }: CardVisualProps) {
  const colorTheme = CARD_COLORS.find((c) => c.id === acc.color) ?? CARD_COLORS[0]

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:scale-[1.015]",
        "px-6 py-6 sm:px-7 sm:py-7 flex flex-col justify-between min-h-[235px] h-full bg-card border border-border"
      )}
    >
      {/* Per-card loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-40 bg-background/70 backdrop-blur-[2px] rounded-2xl flex items-center justify-center animate-in fade-in duration-150">
          <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-card border border-border shadow-lg">
            <Loader2 className="w-5 h-5 text-primary animate-spin" />
            <span className="text-[10px] font-bold text-muted-foreground">Memproses...</span>
          </div>
        </div>
      )}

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
            title={acc.bank}
          >
            {acc.bank}
          </span>
        </div>
        <div className="shrink-0 relative z-30 pointer-events-auto whitespace-nowrap">{menu}</div>
      </div>

      {/* Main Body Content: Added top spacing (pt-5) & precise bottom alignment matching status badge */}
      <div className="relative z-10 flex items-stretch gap-4 sm:gap-5 pt-5 flex-1">
        {/* Enlarged QR Image container */}
        {acc.imageUrl ? (
          <div className="w-28 sm:w-34 h-[140px] sm:h-[144px] shrink-0 rounded-xl overflow-hidden border border-border shadow-xs bg-white p-1">
            <ImageCard src={acc.imageUrl} alt={acc.bank} width="100%" height="100%" enablePreview className="w-full h-full object-contain" />
          </div>
        ) : (
          <div className="w-28 sm:w-34 h-[140px] sm:h-[144px] shrink-0 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center bg-muted/20 gap-1 p-1">
            <QrCode className="w-8 h-8 text-muted-foreground/40" />
            <span className="text-[9px] font-semibold text-muted-foreground/60">No Barcode</span>
          </div>
        )}

        {/* Right Info Column: Pemilik & NMID at top, Status Badge at bottom right */}
        <div className="min-w-0 flex-1 flex flex-col justify-between py-0.5">
          <div className="space-y-2">
            <div className="space-y-0.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Pemilik</p>
              <div className="flex items-center gap-1.5 min-w-0">
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                <p className="text-xs sm:text-sm font-extrabold text-foreground truncate">{acc.atasNama}</p>
              </div>
            </div>

            {acc.noRekening && acc.noRekening !== "-" && (
              <div className="space-y-0.5 pt-0.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">NMID / Kode</p>
                <p className="text-xs font-mono font-bold text-muted-foreground/90 truncate">{acc.noRekening}</p>
              </div>
            )}
          </div>

          {/* Status Badge in bottom right corner */}
          <div className="flex items-center justify-end">
            <span
              className={cn(
                "text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md shrink-0 shadow-xs",
                acc.isActive
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                  : "bg-muted text-muted-foreground border border-border"
              )}
            >
              {acc.isActive ? "Aktif" : "Nonaktif"}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
