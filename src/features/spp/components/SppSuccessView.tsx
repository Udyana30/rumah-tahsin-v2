"use client"

import * as React from "react"
import { CheckCircle2, RefreshCw, Clock } from "lucide-react"
import { PublicStudentSearchResult, SubmitSppPaymentResponse } from "../types/spp.types"
import { Button } from "@/components/ui/button"

interface SppSuccessViewProps {
  student: PublicStudentSearchResult
  successData: SubmitSppPaymentResponse
  waConfirmed?: boolean
  onWaConfirm?: () => void
  onPayAgain: () => void
}

export function SppSuccessView({
  student,
  successData,
  onPayAgain
}: SppSuccessViewProps) {
  const formatRupiah = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

  return (
    <div className="bg-card rounded-2xl shadow-outset p-8 text-center space-y-6 border border-border/60 dark:border-white/15">
      <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto border border-emerald-500/20 shadow-inner">
        <CheckCircle2 className="w-10 h-10" />
      </div>

      <div className="space-y-1.5 max-w-md mx-auto">
        <h3 className="text-lg font-black text-foreground">Pembayaran Berhasil Dikirim!</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Bukti pembayaran SPP Anda telah tersimpan dan akan segera diverifikasi oleh Bendahara.
        </p>
      </div>

      {/* Invoice Details Card */}
      <div className="bg-background border border-border/60 rounded-xl p-4 max-w-md mx-auto text-left text-xs space-y-2.5 shadow-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">ID Transaksi:</span>
          <span className="font-mono font-bold text-foreground">{successData.id}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Nama Siswa:</span>
          <span className="font-bold text-foreground">{student.nama}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Bulan SPP:</span>
          <span className="font-bold text-primary">{successData.bulan.join(", ")}</span>
        </div>
        <div className="flex justify-between border-t border-border/40 pt-2">
          <span className="text-muted-foreground font-bold">Total Nominal:</span>
          <span className="font-black text-primary text-sm">
            {formatRupiah(successData.total)}
          </span>
        </div>
      </div>

      {/* Info strip */}
      <div className="flex items-center justify-center gap-2 text-muted-foreground max-w-md mx-auto pt-1">
        <Clock className="w-4 h-4 shrink-0 text-amber-500" />
        <p className="text-xs text-left leading-relaxed">
          Status transaksi akan diperbarui secara otomatis setelah verifikasi selesai.
        </p>
      </div>

      {/* Pay Again Action */}
      <div className="space-y-3 max-w-sm mx-auto pt-2">
        <Button
          onClick={onPayAgain}
          variant="outline"
          className="w-full border-border/60 hover:bg-accent rounded-xl font-bold text-xs py-2.5 flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Bayar SPP Lagi / Kirim Pembayaran Lain</span>
        </Button>
      </div>
    </div>
  )
}
