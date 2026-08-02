"use client"

import * as React from "react"
import { AlertTriangle, Clock, Calendar, CheckCircle2 } from "lucide-react"
import { formatDateIndo } from "@/utils/date-utils"
import { ImageCard } from "@/components/ui/image-card"

interface RegistrantPaymentSectionProps {
  registrant: any
}

export function RegistrantPaymentSection({ registrant }: RegistrantPaymentSectionProps) {
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(val)
  }

  const getVerificationInfo = () => {
    if (registrant.status === "Disetujui" || registrant.status === "Siswa_Aktif") {
      return {
        date: registrant.approved_at,
        by: registrant.approved_by || "Admin"
      }
    }
    if (registrant.status === "Ditolak") {
      return {
        date: registrant.rejected_at,
        by: registrant.rejected_by || "Admin"
      }
    }
    if (registrant.status === "Revisi_Diperlukan") {
      return {
        date: registrant.revisi_at || registrant.created_at,
        by: registrant.approved_by || "Admin"
      }
    }
    return null
  }

  const verificationInfo = getVerificationInfo()

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-6 flex flex-col h-full">
      <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/10 pb-3 mb-3">
        Informasi Pembayaran
      </h3>

      {/* Bukti Pembayaran at the top */}
      <div className="mb-3 flex-1 flex flex-col justify-center min-h-[320px]">
        {registrant.buktiPath ? (
          <div className="w-full h-full min-h-[320px] flex-1 flex items-center justify-center">
            <ImageCard
              src={registrant.buktiPath}
              alt="Bukti Transfer Pendaftaran"
              width="100%"
              height="350px"
              enablePreview={true}
              imageFit="contain"
              className="w-full h-full min-h-[320px] max-h-96 rounded-2xl border border-border/25 shadow-sm"
            />
          </div>
        ) : (
          <div className="border-2 border-dashed border-border/40 rounded-2xl p-10 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-2 bg-card/40 w-full min-h-[320px] flex-1">
            <AlertTriangle className="w-8 h-8 text-amber-500" />
            Belum mengunggah bukti pembayaran transfer bank.
          </div>
        )}
      </div>

      {/* Payment info fields below the receipt */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border/10 pt-3 mt-auto">
        {/* Jumlah */}
        <div className="bg-card border border-border/30 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Jumlah Tagihan
          </span>
          <span className="text-base font-black text-rose-600 dark:text-rose-400 mt-0.5 block">
            {formatRupiah(registrant.biaya)}
          </span>
        </div>

        {/* Tanggal Pendaftaran */}
        <div className="bg-card border border-border/30 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Tanggal Pengajuan
          </span>
          <span className="text-xs font-black text-foreground mt-0.5 block flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted-foreground/60" /> {formatDateIndo(registrant.created_at)}
          </span>
        </div>

        {/* Tanggal Pembayaran */}
        <div className="bg-card border border-border/30 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Tanggal Pembayaran
          </span>
          <span className="text-xs font-black text-foreground mt-0.5 block flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground/60" /> 
            {registrant.submitted_at ? formatDateIndo(registrant.submitted_at) : (registrant.buktiPath ? formatDateIndo(registrant.created_at) : "—")}
          </span>
        </div>

        {/* Tanggal Verifikasi */}
        <div className="bg-card border border-border/30 rounded-xl p-3 shadow-sm">
          <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">
            Tanggal Verifikasi
          </span>
          <span className="text-xs font-black text-foreground mt-0.5 block flex items-center gap-1.5 flex-wrap">
            <CheckCircle2 className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            {verificationInfo ? (
              <>
                <span>{formatDateIndo(verificationInfo.date)}</span>
                <span className="text-[10px] text-muted-foreground/80 font-bold whitespace-nowrap">
                  oleh {verificationInfo.by}
                </span>
              </>
            ) : (
              "Belum Diverifikasi"
            )}
          </span>
        </div>
      </div>
    </div>
  )
}
