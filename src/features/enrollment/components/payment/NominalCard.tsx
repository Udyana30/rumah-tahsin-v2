"use client"

import * as React from "react"
import { toast } from "sonner"
import { Copy } from "lucide-react"
import { formatRupiahLocal } from "../../enrollment.utils"

interface NominalCardProps {
  biaya: number
}

export function NominalCard({ biaya }: NominalCardProps) {
  const handleCopyNominal = () => {
    navigator.clipboard.writeText(String(biaya))
    toast.success("Nominal berhasil disalin")
  }

  return (
    <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-5 sm:p-6 text-primary-foreground shadow-md relative overflow-hidden">
      <div
        className="absolute inset-0 opacity-10 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(circle at 70% 30%, rgba(255,255,255,0.5) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10 space-y-3 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div>
          <div className="text-[9px] sm:text-[10px] uppercase tracking-wider text-primary-foreground/70 font-bold">
            Total Nominal Transfer
          </div>
          <div className="text-2xl sm:text-3xl font-black tracking-tight mt-0.5 sm:mt-1">
            {formatRupiahLocal(biaya)}
          </div>
          <div className="hidden sm:block text-[11px] text-primary-foreground/70 mt-1">
            Harap transfer sesuai nominal di atas untuk mempermudah verifikasi.
          </div>
        </div>

        {/* Mobile Layout (< sm): 2-Column split row (Left: Info text, Right: Compact Salin button) */}
        <div className="flex sm:hidden items-center justify-between gap-2.5 pt-2 border-t border-primary-foreground/15">
          <div className="text-[10px] text-primary-foreground/80 leading-tight">
            Harap transfer sesuai nominal di atas untuk mempermudah verifikasi.
          </div>
          <button
            type="button"
            onClick={handleCopyNominal}
            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-bold rounded-lg bg-white/20 hover:bg-white/30 text-white border border-white/25 shadow-none transition-all active:scale-95 cursor-pointer"
          >
            <Copy className="w-3 h-3" /> Salin Nominal
          </button>
        </div>

        {/* Desktop Layout (≥ sm): Standard right-side button */}
        <button
          type="button"
          onClick={handleCopyNominal}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold bg-white/20 hover:bg-white/30 text-white border border-white/25 shadow-none transition-all active:scale-95 cursor-pointer shrink-0"
        >
          <Copy className="w-3.5 h-3.5" /> Salin Nominal
        </button>
      </div>
    </div>
  )
}
