"use client"

import * as React from "react"
import { Check, AlertCircle, RefreshCw, Wallet } from "lucide-react"

interface PaymentStatusCardProps {
  isAccepted: boolean
  isRejected: boolean
  isPendingVerification: boolean
  alasanTolak?: string | null
}

export function PaymentStatusCard({
  isAccepted,
  isRejected,
  isPendingVerification,
  alasanTolak,
}: PaymentStatusCardProps) {
  if (isAccepted) {
    return (
      <div className="bg-card border border-emerald-500/30 rounded-2xl p-6 sm:p-7 text-center space-y-3 shadow-xs">
        <div className="w-13 h-13 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/25">
          <Check className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
            Pendaftaran Disetujui
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Selamat! Pendaftaran dan bukti pembayaran Anda telah diverifikasi oleh admin. Status pendaftaran Anda telah aktif.
          </p>
        </div>
      </div>
    )
  }

  if (isRejected) {
    return (
      <div className="bg-card border border-destructive/30 rounded-2xl p-6 sm:p-7 text-center space-y-3 shadow-xs">
        <div className="w-13 h-13 rounded-full bg-destructive/15 text-destructive mx-auto flex items-center justify-center border border-destructive/25">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl sm:text-2xl font-black text-destructive tracking-tight">
            Pembayaran Ditolak
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Bukti pembayaran Anda sebelumnya ditolak dengan alasan:
          </p>
          {alasanTolak && (
            <div className="mt-2 text-xs sm:text-sm font-semibold bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-3 font-mono italic text-destructive max-w-md mx-auto leading-relaxed">
              &ldquo;{alasanTolak}&rdquo;
            </div>
          )}
        </div>
      </div>
    )
  }

  if (isPendingVerification) {
    return (
      <div className="bg-card border border-amber-500/30 rounded-2xl p-6 sm:p-7 text-center space-y-3 shadow-xs">
        <div className="w-13 h-13 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center border border-amber-500/25">
          <RefreshCw className="w-6 h-6 animate-spin" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
            Menunggu Verifikasi Admin
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Bukti pembayaran Anda telah dikirim dan saat ini sedang dalam proses verifikasi oleh panitia.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border/50 rounded-2xl p-6 sm:p-7 text-center space-y-3 shadow-xs">
      <div className="w-13 h-13 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center border border-primary/20">
        <Wallet className="w-6 h-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">
          Selesaikan Pembayaran
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
          Silakan transfer biaya pendaftaran untuk mengaktifkan status pendaftaran Anda.
        </p>
      </div>
    </div>
  )
}
