"use client"

import * as React from "react"
import { ArrowLeft, BookOpen, Calendar, Check, Copy, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { RegistrantStatusBadge } from "../RegistrantStatusBadge"

interface RegistrantDetailHeaderProps {
  registrant: any
  onBackClick: () => void
  onRefresh?: () => void
  isRefreshing?: boolean
}

export function RegistrantDetailHeader({ 
  registrant, 
  onBackClick,
  onRefresh,
  isRefreshing = false
}: RegistrantDetailHeaderProps) {
  const [copied, setCopied] = React.useState(false)

  const handleCopyLink = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const fullUrl = `${origin}/daftar/${registrant.kelas_slug || "pendaftaran"}/${registrant.id}`

    navigator.clipboard.writeText(fullUrl).then(() => {
      setCopied(true)
      toast.success("Link Pendaftaran berhasil disalin!", {
        description: fullUrl,
      })
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      toast.error("Gagal menyalin link pendaftaran")
    })
  }

  const displayNoPendaftaran = registrant.nomor_pendaftaran || registrant.nomorPendaftaran || `PD-${registrant.id.slice(0, 4).toUpperCase()}`

  return (
    <div className="flex flex-row items-center justify-between gap-4 pb-5 border-b border-border/50 select-none">
      
      {/* Left Side: Back button + ID + Status Badge */}
      <div className="flex items-center gap-3 min-w-0">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={onBackClick} 
          className="text-muted-foreground hover:text-foreground hover:bg-transparent hover:shadow-none active:translate-y-0 active:scale-100 gap-1.5 -ml-2 text-xs font-bold transition-colors duration-150 shrink-0"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali
        </Button>

        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            title="Klik untuk menyalin link pendaftaran santri"
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-mono font-bold text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/80 px-2.5 py-1 rounded-xl border border-border/10 hover:border-border/40 shrink-0 shadow-xs cursor-pointer transition-all duration-200 active:scale-95 group"
          >
            <span>No. Pendaftaran: <strong className="text-foreground group-hover:text-primary transition-colors">{displayNoPendaftaran}</strong></span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 animate-in zoom-in-50 duration-150" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-muted-foreground/70 group-hover:text-primary shrink-0 transition-colors" />
            )}
          </button>

          <RegistrantStatusBadge status={registrant.status} size="md" />
        </div>
      </div>

      {/* Right Side: Title + Class and Period Info + Icon-only Refresh Button */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex flex-col items-end text-right min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            Detail Pendaftaran
          </h1>
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground mt-1 truncate">
            <span className="flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-pink-500 shrink-0" />
              {registrant.kelas_nama}
            </span>
            <span className="text-border">|</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              {registrant.periode_nama || "Periode Aktif"}
            </span>
          </div>
        </div>

        {onRefresh && (
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh Data Pendaftaran"
            className="w-9 h-9 rounded-xl border border-border/40 bg-card shadow-[3px_3px_6px_#cfd4df,-3px_-3px_6px_#ffffff] dark:shadow-[3px_3px_6px_#0a0d13,-3px_-3px_6px_#1e2433] hover:text-primary hover:border-primary/40 active:shadow-inner active:translate-y-[1px] active:scale-95 transition-all shrink-0 ml-1"
          >
            <RefreshCw className={cn("w-4 h-4 text-muted-foreground transition-colors", isRefreshing && "animate-spin text-primary")} />
          </Button>
        )}
      </div>

    </div>
  )
}
