"use client"

import * as React from "react"
import { AlertTriangle, Clock, Calendar, CheckCircle2, RefreshCw, Upload, Eye, X } from "lucide-react"
import { formatDateIndo } from "@/utils/date-utils"
import { ImageCard } from "@/components/ui/image-card"
import { Button } from "@/components/ui/button"
import { resolveImageUrl } from "@/lib/image-utils"
import { ImagePreviewModal } from "@/components/ui/image-preview-modal"

interface RegistrantPaymentSectionProps {
  registrant: any
  adminLocalPreviewUrl?: string | null
  onTriggerFileSelect?: () => void
  onSaveLocalProof?: () => void
  onCancelLocalProof?: () => void
  savingProof?: boolean
}

export function RegistrantPaymentSection({ 
  registrant,
  adminLocalPreviewUrl,
  onTriggerFileSelect,
  onSaveLocalProof,
  onCancelLocalProof,
  savingProof = false,
}: RegistrantPaymentSectionProps) {
  const [isPreviewOpen, setIsPreviewOpen] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const rawImageSrc = adminLocalPreviewUrl || registrant.buktiPath
  const activeImageSrc = React.useMemo(() => resolveImageUrl(rawImageSrc), [rawImageSrc])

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
      <div className="mb-3 flex-1 flex flex-col justify-center min-h-[320px] relative">
        {adminLocalPreviewUrl ? (
          <div className="w-full h-full min-h-[320px] flex-1 flex flex-col items-center justify-center relative group overflow-hidden rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/5 p-2 shadow-md">
            {/* Draft Badge */}
            <div className="absolute top-3 left-3 z-10 bg-emerald-600 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md flex items-center gap-1 select-none">
              <span>✓ Berkas Lokal Terpilih (Belum Disimpan)</span>
            </div>

            {/* Local Preview Image */}
            <img
              src={adminLocalPreviewUrl}
              alt="Pratinjau Bukti Transfer Lokal"
              className="w-full h-full min-h-[300px] max-h-96 object-contain rounded-xl"
            />

            {/* Centered Hover Overlay Buttons: 1. Lihat Gambar (Modal), 2. Ganti Berkas */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl select-none z-20">
              <Button
                type="button"
                variant="imageOverlay"
                size="sm"
                onClick={() => setIsPreviewOpen(true)}
                className="rounded-xl text-xs font-extrabold w-36"
              >
                <Eye className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Lihat Gambar
              </Button>

              {onTriggerFileSelect && (
                <Button
                  type="button"
                  variant="imageOverlay"
                  size="sm"
                  onClick={onTriggerFileSelect}
                  className="rounded-xl text-xs font-extrabold w-36"
                >
                  <RefreshCw className="w-4 h-4 text-primary" /> Ganti Berkas
                </Button>
              )}
            </div>

            {/* Action bar untuk menyimpan atau membatalkan bukti baru di status apa pun */}
            {(onSaveLocalProof || onCancelLocalProof) && (
              <div className="flex items-center justify-end gap-2 w-full pt-2.5 px-1 z-30">
                {onCancelLocalProof && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onCancelLocalProof}
                    disabled={savingProof}
                    className="rounded-xl text-xs h-8 px-3 font-bold gap-1"
                  >
                    <X className="w-3.5 h-3.5" /> Batal
                  </Button>
                )}
                {onSaveLocalProof &&
                  registrant.status !== "Menunggu_Pembayaran" &&
                  registrant.status !== "Follow_Up" && (
                    <Button
                      type="button"
                      variant="success"
                      size="sm"
                      onClick={onSaveLocalProof}
                      disabled={savingProof}
                      className="rounded-xl text-xs h-8 px-3.5 font-bold gap-1.5 shadow-sm"
                    >
                      {savingProof ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{savingProof ? "Menyimpan..." : "Simpan Bukti Baru"}</span>
                    </Button>
                  )}
              </div>
            )}
          </div>
        ) : registrant.buktiPath ? (
          <div className="w-full h-full min-h-[320px] flex-1 flex items-center justify-center relative group">
            <ImageCard
              src={registrant.buktiPath}
              alt="Bukti Transfer Pendaftaran"
              width="100%"
              height="350px"
              enablePreview={true}
              imageFit="contain"
              className="w-full h-full min-h-[320px] max-h-96 rounded-2xl border border-border/25 shadow-sm"
            />

            {/* Centered Hover Overlay Buttons: 1. Lihat Gambar (Modal), 2. Ganti Berkas (Kapan saja - F-10) */}
            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl select-none z-20 pointer-events-auto">
              <Button
                type="button"
                variant="imageOverlay"
                size="sm"
                onClick={() => setIsPreviewOpen(true)}
                className="rounded-xl text-xs font-extrabold w-36"
              >
                <Eye className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> Lihat Gambar
              </Button>

              {onTriggerFileSelect && (
                <Button
                  type="button"
                  variant="imageOverlay"
                  size="sm"
                  onClick={onTriggerFileSelect}
                  className="rounded-xl text-xs font-extrabold w-36"
                >
                  <RefreshCw className="w-4 h-4 text-primary" /> Ganti Bukti
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="border-2 border-dashed border-border/40 rounded-2xl p-10 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-3 bg-card/40 w-full min-h-[320px] flex-1">
            <AlertTriangle className="w-8 h-8 text-amber-500" />
            <span>Belum mengunggah bukti pembayaran transfer bank.</span>
            {onTriggerFileSelect && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onTriggerFileSelect}
                className="rounded-xl text-xs font-bold gap-1.5 border-primary/30 text-primary hover:bg-primary hover:text-white"
              >
                <Upload className="w-3.5 h-3.5" /> Unggah Bukti Transfer
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Fullscreen Image Preview Portal */}
      <ImagePreviewModal
        src={activeImageSrc}
        alt="Pratinjau Bukti Transfer Pendaftaran"
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
      />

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
