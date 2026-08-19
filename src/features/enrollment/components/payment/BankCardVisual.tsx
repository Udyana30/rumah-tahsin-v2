"use client"

import * as React from "react"
import { toast } from "sonner"
import { Copy, Check, User } from "lucide-react"
import { cn } from "@/lib/utils"
import type { PublicRekening } from "../../types"
import { CARD_COLORS } from "@/features/settings/types/bank-account"
import { ChipIcon } from "@/features/settings/components/bank-account/ChipIcon"

interface BankCardVisualProps {
  rek: PublicRekening
}

export function BankCardVisual({ rek }: BankCardVisualProps) {
  const [copied, setCopied] = React.useState(false)
  const colorTheme = CARD_COLORS.find((c) => c.id === rek.color) ?? CARD_COLORS[0]

  const copyNumber = () => {
    navigator.clipboard.writeText(rek.noRekening)
    setCopied(true)
    toast.success(`No. Rekening ${rek.bank} disalin`)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl overflow-hidden shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:scale-[1.015]",
        "px-6 py-6 sm:px-7 sm:py-7 flex flex-col justify-between min-h-[235px]"
      )}
    >
      {/* Gradient layer – light */}
      <div className={cn("absolute inset-0 bg-gradient-to-br dark:hidden", colorTheme.light)} />
      {/* Gradient layer – dark */}
      <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", colorTheme.dark)} />
      {/* Gloss overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,transparent_55%)] pointer-events-none" />
      {/* Ambient light sheen */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-[200%] h-[200%] -top-[50%] -left-[50%] absolute bg-[linear-gradient(120deg,transparent_25%,rgba(255,255,255,0.12)_38%,rgba(255,255,255,0.22)_50%,rgba(255,255,255,0.12)_62%,transparent_75%)] blur-sm animate-card-light-sweep" />
      </div>

      <div className="relative z-10 flex flex-col justify-between h-full space-y-5">
        {/* Top Header: Bank Name & Badge */}
        <div className="flex items-center justify-between gap-2 min-w-0 w-full">
          <span
            className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-white drop-shadow leading-tight min-w-0 flex-1 truncate whitespace-nowrap"
            title={rek.bank}
          >
            {rek.bank}
          </span>
          <span className="text-[8.5px] sm:text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-white backdrop-blur-sm shadow-xs border border-white/20 shrink-0 whitespace-nowrap">
            Bank Transfer
          </span>
        </div>

        {/* Middle: Chip + Account Number */}
        <div className="space-y-3 my-2">
          <ChipIcon className="w-10 h-[30px] drop-shadow-sm" />

          <div className="flex items-center gap-2 pt-0.5">
            <span className="font-mono text-base sm:text-xl font-bold tracking-widest text-white drop-shadow select-all">
              {rek.noRekening && rek.noRekening !== "-" ? rek.noRekening : "—"}
            </span>
            {rek.noRekening && rek.noRekening !== "-" && (
              <button
                type="button"
                onClick={copyNumber}
                className="p-1 rounded text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Salin nomor rekening"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-300" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Bottom: Account Owner Name */}
        <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-white/15 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <User className="w-3.5 h-3.5 text-white/80 shrink-0 drop-shadow-sm" />
            <p
              className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-white/90 drop-shadow min-w-0 truncate whitespace-nowrap"
              title={rek.atasNama}
            >
              {rek.atasNama}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
