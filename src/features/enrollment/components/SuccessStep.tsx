"use client"

import * as React from "react"
import { CheckCircle2, Copy, Clock } from "lucide-react"
import { toast } from "sonner"
import type { PublicKelas } from "../types"

interface SuccessStepProps {
  kelas: PublicKelas | null
  formData: Record<string, unknown>
  pendaftarId: string | null
  adminPhone: string
}

export function SuccessStep({
  kelas,
  pendaftarId,
}: SuccessStepProps) {
  return (
    <div
      className="bg-card border border-border/50 rounded-2xl shadow-sm p-8 sm:p-10 text-center space-y-6"
      data-testid="daftar-step-3"
    >
      {/* Success icon */}
      <div className="flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h2 className="text-2xl font-black text-foreground">
            Pendaftaran Terkirim!
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Bukti pembayaran Anda untuk kelas{" "}
            <span className="font-bold text-foreground">{kelas?.nama}</span> telah
            berhasil dikirim.
          </p>
        </div>
      </div>

      {/* Registration ID */}
      {pendaftarId && (
        <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-primary/5 border border-primary/20">
          <div className="text-left">
            <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
              ID Pendaftaran
            </div>
            <div
              className="text-base font-black font-mono text-primary mt-0.5"
              data-testid="pendaftar-id"
            >
              {pendaftarId}
            </div>
          </div>
          <button
            type="button"
            title="Salin ID Pendaftaran"
            onClick={() => {
              navigator.clipboard.writeText(pendaftarId)
              toast.success("ID Pendaftaran disalin")
            }}
            className="p-1.5 rounded-lg border border-border text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all"
          >
            <Copy className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Info — no WhatsApp needed, admin processes automatically */}
      <div className="pt-2 border-t border-border/50 space-y-3">
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Clock className="w-4 h-4 shrink-0 text-amber-500" />
          <p className="text-xs leading-relaxed">
            Pembayaran Anda sedang diproses oleh admin. Anda akan dihubungi dalam
            <span className="font-bold text-foreground"> 1×24 jam </span>
            setelah verifikasi selesai.
          </p>
        </div>
        <p className="text-[11px] text-muted-foreground/70">
          Simpan ID Pendaftaran Anda sebagai referensi jika diperlukan.
        </p>
      </div>
    </div>
  )
}
