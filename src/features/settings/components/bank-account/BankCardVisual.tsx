"use client"

import * as React from "react"
import { Check, Copy, Loader2, User } from "lucide-react"
import { cn } from "@/lib/utils"
import { BankAccount, CARD_COLORS } from "../../types/bank-account"
import { ChipIcon } from "./ChipIcon"

export interface CardVisualProps {
  acc: BankAccount
  copiedId?: string | null
  onCopy?: (num: string, id: string) => void
  menu: React.ReactNode
  isLoading?: boolean
}

export function BankCardVisual({ acc, copiedId, onCopy, menu, isLoading }: CardVisualProps) {
  const key = acc.id || acc.bank
  const colorTheme = CARD_COLORS.find((c) => c.id === acc.color) ?? CARD_COLORS[0]

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl overflow-hidden shadow-md",
        "transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:scale-[1.015]",
        "select-none px-6 py-6 sm:px-7 sm:py-7 flex flex-col justify-between min-h-[235px]"
      )}
    >
      {/* Gradient layer – light */}
      <div className={cn("absolute inset-0 bg-gradient-to-br dark:hidden", colorTheme.light)} />
      {/* Gradient layer – dark */}
      <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", colorTheme.dark)} />
      {/* Gloss overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,transparent_55%)] pointer-events-none" />
      {/* Ambient light sheen — wide spread, soft & smooth (always triggers on hover) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-[200%] h-[200%] -top-[50%] -left-[50%] absolute bg-[linear-gradient(120deg,transparent_25%,rgba(255,255,255,0.12)_38%,rgba(255,255,255,0.22)_50%,rgba(255,255,255,0.12)_62%,transparent_75%)] blur-sm animate-card-light-sweep" />
      </div>
      {/* Subtle noise/grain */}
      <div className="absolute inset-0 opacity-[0.035] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMDAiIGhlaWdodD0iMzAwIj48ZmlsdGVyIGlkPSJub2lzZSI+PGZlVHVyYnVsZW5jZSB0eXBlPSJmcmFjdGFsTm9pc2UiIGJhc2VGcmVxdWVuY3k9IjAuNjUiIG51bU9jdGF2ZXM9IjMiIHN0aXRjaFRpbGVzPSJzdGl0Y2giLz48ZmVDb2xvck1hdHJpeCB0eXBlPSJzYXR1cmF0ZSIgdmFsdWVzPSIwIi8+PC9maWx0ZXI+PHJlY3Qgd2lkdGg9IjMwMCIgaGVpZ2h0PSIzMDAiIGZpbHRlcj0idXJsKCNub2lzZSkiIG9wYWNpdHk9IjEiLz48L3N2Zz4=')] pointer-events-none" />

      {/* Per-card loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-40 bg-black/40 backdrop-blur-[2px] rounded-2xl flex items-center justify-center animate-in fade-in duration-150">
          <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-black/60 border border-white/20 shadow-lg text-white">
            <Loader2 className="w-5 h-5 text-white animate-spin" />
            <span className="text-[10px] font-bold">Memproses...</span>
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-col justify-between h-full space-y-5">
        {/* Top row: Bank Name + Integrated Ellipsis Menu */}
        <div className="flex items-center justify-between gap-2 min-w-0 w-full">
          <span
            className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white drop-shadow leading-tight min-w-0 flex-1 truncate whitespace-nowrap"
            title={acc.bank}
          >
            {acc.bank}
          </span>
          <div className="shrink-0 whitespace-nowrap">{menu}</div>
        </div>

        {/* Middle: Chip + Account Number */}
        <div className="space-y-3 my-2">
          <ChipIcon className="w-10 h-[30px] drop-shadow-sm" />

          <div className="flex items-center gap-2 pt-0.5">
            <span className="font-mono text-base sm:text-xl font-bold tracking-widest text-white drop-shadow">
              {acc.noRekening && acc.noRekening !== "-" ? acc.noRekening : "—"}
            </span>
            {acc.noRekening && acc.noRekening !== "-" && onCopy && (
              <button
                type="button"
                onClick={() => onCopy(acc.noRekening, key)}
                className="p-0.5 rounded text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Salin nomor rekening"
              >
                {copiedId === key
                  ? <Check className="w-4 h-4 text-emerald-300" />
                  : <Copy className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Bottom row: Name on left with icon, Status badge on right */}
        <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-white/15">
          <div className="flex items-center gap-1.5 min-w-0 max-w-[68%]">
            <User className="w-3.5 h-3.5 text-white/80 shrink-0 drop-shadow-sm" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90 drop-shadow truncate">
              {acc.atasNama}
            </p>
          </div>

          <span
            className={cn(
              "text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md shrink-0 drop-shadow-sm",
              acc.isActive
                ? "bg-emerald-500/30 text-emerald-100 border border-emerald-400/40 backdrop-blur-sm"
                : "bg-black/30 text-white/60 border border-white/20 backdrop-blur-sm"
            )}
          >
            {acc.isActive ? "Aktif" : "Nonaktif"}
          </span>
        </div>
      </div>
    </div>
  )
}
