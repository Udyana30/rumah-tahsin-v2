"use client"

import * as React from "react"
import { ArrowLeft, BookOpen, Calendar, Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface RegistrantDetailHeaderProps {
  registrant: any
  onBackClick: () => void
  statusBadgeColor: (s: string) => string
  getStatusLabel: (s: string) => string
}

export function RegistrantDetailHeader({ 
  registrant, 
  onBackClick,
  statusBadgeColor,
  getStatusLabel
}: RegistrantDetailHeaderProps) {
  const [copied, setCopied] = React.useState(false)

  const handleCopyUrl = () => {
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const slugUrl = `${origin}/daftar/${registrant.kelas_slug || "pendaftaran"}/${registrant.id}`

    navigator.clipboard.writeText(slugUrl).then(() => {
      setCopied(true)
      toast.success("URL Pendaftaran berhasil disalin!", {
        description: slugUrl,
      })
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      toast.error("Gagal menyalin URL Pendaftaran")
    })
  }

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
            onClick={handleCopyUrl}
            title="Klik untuk menyalin URL pendaftaran"
            className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-mono font-bold text-muted-foreground hover:text-foreground bg-muted/40 hover:bg-muted/80 px-2.5 py-1 rounded-xl border border-border/10 hover:border-border/40 shrink-0 shadow-xs cursor-pointer transition-all duration-200 active:scale-95 group"
          >
            <span>ID Pendaftaran: <strong className="text-foreground group-hover:text-primary transition-colors">{registrant.id}</strong></span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 animate-in zoom-in-50 duration-150" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-muted-foreground/70 group-hover:text-primary shrink-0 transition-colors" />
            )}
          </button>

          <span className={`inline-flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider py-1 px-3 rounded-full border shrink-0 shadow-sm ${statusBadgeColor(registrant.status)}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              registrant.status === "Siswa_Aktif" || registrant.status === "Disetujui" 
                ? "bg-green-500" 
                : registrant.status === "Menunggu_Verifikasi" 
                ? "bg-amber-500" 
                : registrant.status === "Menunggu_Pembayaran"
                ? "bg-blue-500"
                : registrant.status === "Revisi_Diperlukan"
                ? "bg-rose-500"
                : "bg-red-500"
            }`} />
            {getStatusLabel(registrant.status)}
          </span>
        </div>
      </div>

      {/* Right Side: Title + Class and Period Info */}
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

    </div>
  )
}
