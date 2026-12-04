"use client"

import * as React from "react"
import { toast } from "sonner"
import {
  Loader2,
  ArrowLeft,
  Send,
  Check,
  RefreshCw,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { FileUpload } from "@/components/ui/file-upload"
import { ImageCard } from "@/components/ui/image-card"
import { cn } from "@/lib/utils"
import { compressImageFile } from "@/lib/image-compressor"
import type { PublicKelas } from "../types"
import { uploadProofFile } from "../services/enrollment.api"

import { BankCardVisual } from "./payment/BankCardVisual"
import { QrisCardVisual } from "./payment/QrisCardVisual"
import { PaymentStatusCard } from "./payment/PaymentStatusCard"
import { NominalCard } from "./payment/NominalCard"
import { WhatsAppPayLaterCard } from "./payment/WhatsAppPayLaterCard"

interface PaymentStepProps {
  kelas: PublicKelas
  formData: Record<string, unknown>
  pendaftarId: string | null
  nomorPendaftaran?: string | null
  adminPhone: string
  alasanTolak: string | null
  buktiPath?: string | null
  pendaftarStatus?: string | null
  isAccepted?: boolean
  onSubmitBukti: (buktiPath: string) => Promise<void>
  onBack: () => void
  onResetData?: (msg?: string) => void
  submitting?: boolean
}

export function PaymentStep({
  kelas,
  formData,
  pendaftarId,
  nomorPendaftaran,
  adminPhone,
  alasanTolak,
  buktiPath,
  pendaftarStatus,
  isAccepted = false,
  onSubmitBukti,
  onBack,
  onResetData,
  submitting = false,
}: PaymentStepProps) {
  const [buktiFile, setBuktiFile] = React.useState<File | null>(null)
  const [uploadedCache, setUploadedCache] = React.useState<{ pendaftarId: string; path: string } | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = React.useState<string | null>(null)
  const [compressing, setCompressing] = React.useState(false)
  const [uploading, setUploading] = React.useState(false)
  const [uploadProgress, setUploadProgress] = React.useState(0)
  const [hasClearedPrevious, setHasClearedPrevious] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  const uploadedTempPath =
    uploadedCache && pendaftarId && uploadedCache.pendaftarId === pendaftarId
      ? uploadedCache.path
      : null

  // Active preview image URL: priority to new local file, fallback to remote existing file unless cleared
  const activePreview = localPreviewUrl || (!hasClearedPrevious && buktiPath ? buktiPath : null)

  // Cleanup object URL when component unmounts or file changes
  React.useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl)
    }
  }, [localPreviewUrl])

  // Compress (if needed) and generate local preview URL when file is selected from dropzone or 'Ganti Berkas'
  const handleFileSelected = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Bukti transfer wajib berupa berkas gambar (JPG, JPEG, PNG, WebP)")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas terlalu besar (Maksimal 5MB)")
      return
    }

    const TARGET_MAX_BYTES = 300 * 1024
    let processedFile = file

    if (file.size > TARGET_MAX_BYTES) {
      setCompressing(true)
      try {
        processedFile = await compressImageFile(file, TARGET_MAX_BYTES)
      } finally {
        setCompressing(false)
      }
    }

    setBuktiFile(processedFile)
    setUploadedCache(null)
    const url = URL.createObjectURL(processedFile)
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev)
      return url
    })
    toast.success("Bukti transfer dipilih. Klik 'Kirim Pembayaran' untuk menyelesaikan.")
  }

  const handleGantiBerkas = () => {
    if (isAccepted || uploading || compressing) return
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
    }
    setBuktiFile(null)
    setUploadedCache(null)
    setLocalPreviewUrl(null)
    setHasClearedPrevious(true)
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
      fileInputRef.current.click()
    }
  }

  // Submit action: uploads compressed local file directly to Cloudinary, then submits path to backend
  const handleSendPayment = async () => {
    if (isAccepted || compressing) return
    if (!pendaftarId) {
      toast.error("Data pendaftaran tidak ditemukan. Silakan isi kembali formulir.")
      if (onResetData) {
        onResetData("Data pendaftaran tidak ditemukan. Silakan isi kembali formulir.")
      } else {
        onBack()
      }
      return
    }
    if (!buktiFile) {
      toast.error("Silakan unggah bukti transfer terlebih dahulu")
      return
    }

    setUploading(true)
    setUploadProgress(0)
    try {
      let targetPath = uploadedTempPath
      if (!targetPath) {
        const data = await uploadProofFile(
          buktiFile,
          kelas.nama,
          kelas.periode_nama,
          pendaftarId,
          nomorPendaftaran,
          (pct) => setUploadProgress(pct)
        )
        targetPath = data.path
        setUploadedCache({ pendaftarId, path: targetPath })
        toast.success("Bukti transfer berhasil diunggah")
      }
      await onSubmitBukti(targetPath)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim bukti pembayaran"
      if (
        msg.toLowerCase().includes("tidak ditemukan") ||
        msg.toLowerCase().includes("dihapus") ||
        msg.toLowerCase().includes("kadaluarsa")
      ) {
        if (onResetData) {
          onResetData("Data pendaftaran Anda tidak ditemukan atau telah dihapus. Silakan isi kembali formulir.")
        } else {
          toast.error(msg)
          onBack()
        }
      } else {
        toast.error(msg)
      }
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  const isSubmitDisabled = submitting || uploading || compressing || !buktiFile || isAccepted
  const isRejected = pendaftarStatus === "Ditolak" || (!isAccepted && Boolean(alasanTolak))
  const isPendingVerification = pendaftarStatus === "Menunggu_Verifikasi"

  return (
    <div className="space-y-6 animate-in fade-in duration-300" data-testid="daftar-step-2">
      <PaymentStatusCard
        isAccepted={isAccepted}
        isRejected={isRejected}
        isPendingVerification={isPendingVerification}
        alasanTolak={alasanTolak}
      />

      <NominalCard biaya={kelas.biaya} />

      {kelas.rekening.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Metode Pembayaran
          </h3>
          {kelas.rekening.length === 1 ? (
            <div className="w-full pt-1.5 pb-2.5">
              {(() => {
                const rek = kelas.rekening[0]
                const isQris = rek.type === "qris" || !!rek.imageUrl
                return isQris ? <QrisCardVisual rek={rek} /> : <BankCardVisual rek={rek} />
              })()}
            </div>
          ) : kelas.rekening.length === 2 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch pt-1.5 pb-2.5 px-0.5 min-w-0">
              {kelas.rekening.map((rek, i) => {
                const isQris = rek.type === "qris" || !!rek.imageUrl
                return isQris ? (
                  <QrisCardVisual key={rek.id || i} rek={rek} />
                ) : (
                  <BankCardVisual key={rek.id || i} rek={rek} />
                )
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch pt-1.5 pb-2.5 px-0.5 min-w-0">
              {kelas.rekening.map((rek, i) => {
                const isQris = rek.type === "qris" || !!rek.imageUrl
                return isQris ? (
                  <QrisCardVisual key={rek.id || i} rek={rek} />
                ) : (
                  <BankCardVisual key={rek.id || i} rek={rek} />
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── Upload bukti transfer (Local preview before send) ─────────────── */}
      <div className="bg-card border border-border/50 rounded-2xl p-6 space-y-4 shadow-sm">
        <div>
          <h3 className="text-base font-black text-foreground">
            {isAccepted ? "Bukti Pembayaran Terverifikasi" : "Unggah Bukti Transfer"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isAccepted
              ? "Bukti pembayaran Anda telah diverifikasi oleh panitia."
              : "Pilih foto atau dokumen bukti transfer Anda untuk dikirimkan ke admin."}
          </p>
        </div>

        {!isAccepted && (
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp"
            onChange={(e) => {
              if (e.target.files?.[0]) handleFileSelected(e.target.files[0])
            }}
            className="hidden"
          />
        )}

        {!isAccepted && !buktiFile && !activePreview ? (
          <FileUpload
            accept="image/*"
            autoCompress={true}
            maxSizeKB={300}
            maxSizeMB={5}
            multiple={false}
            loading={uploading || compressing}
            showProgress={false}
            fieldLabel="Bukti Transfer"
            placeholder={
              <>
                Sentuh atau tarik foto ke sini untuk{" "}
                <span className="inline-block whitespace-nowrap text-primary hover:underline font-bold">
                  Pilih Bukti Transfer
                </span>
              </>
            }
            description="Unggah foto atau tangkapan layar bukti transfer (maks. 5MB)"
            onFilesSelected={(files) => {
              if (files[0]) handleFileSelected(files[0])
            }}
          />
        ) : activePreview ? (
          /* File Preview Card (New Selection or Existing Submission) */
          <div className="bg-background border border-emerald-500/40 rounded-2xl p-4 shadow-xs space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Check className="w-4 h-4" /> {isAccepted ? "Bukti Transfer Terverifikasi" : "Bukti Transfer Terpilih"}
              </span>
              {!isAccepted && (
                <button
                  type="button"
                  onClick={handleGantiBerkas}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 active:scale-95 transition-all cursor-pointer shadow-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Ganti Berkas
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden border border-border bg-muted">
                <ImageCard
                  src={activePreview}
                  alt="Preview Bukti Transfer"
                  width="100%"
                  height="100%"
                  enablePreview
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-black text-foreground truncate">
                  {buktiFile
                    ? buktiFile.name
                    : (buktiPath?.split("/").pop()?.split("?")[0] || "Bukti Transfer Terunggah")
                  }
                </p>
                {buktiFile ? (
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Ukuran: {(buktiFile.size / 1024).toFixed(1)} KB
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground font-medium">
                    Status: <span className="font-bold text-emerald-600 dark:text-emerald-400">{isAccepted ? "Disetujui & Terverifikasi" : "Telah Diunggah Sebelumnya"}</span>
                  </p>
                )}

                {!isAccepted && (
                  <div className="pt-1.5 sm:hidden">
                    <button
                      type="button"
                      onClick={handleGantiBerkas}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500/20 active:scale-95 transition-all cursor-pointer shadow-xs"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Ganti Berkas
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-border/40">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            disabled={submitting || uploading}
            className="w-full sm:w-auto rounded-xl gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Form
          </Button>

          {!isAccepted ? (
            <Button
              type="button"
              onClick={handleSendPayment}
              disabled={isSubmitDisabled}
              className={cn(
                "w-full sm:w-auto rounded-xl gap-2 font-black text-xs px-6 py-2.5 shadow-md transition-all cursor-pointer",
                buktiFile
                  ? "btn-3d-primary"
                  : "opacity-50 cursor-not-allowed bg-muted text-muted-foreground"
              )}
            >
              {compressing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengompresi Gambar...</span>
                </>
              ) : uploading || submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    {uploading && uploadProgress > 0 && uploadProgress < 100
                      ? `Mengunggah ${uploadProgress}%...`
                      : "Mengirimkan..."}
                  </span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Kirim Pembayaran</span>
                </>
              )}
            </Button>
          ) : (
            <div className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/15 border border-emerald-500/30">
              <Check className="w-4 h-4" />
              <span>Status Pendaftaran Disetujui</span>
            </div>
          )}
        </div>
      </div>

      {!isAccepted && (
        <WhatsAppPayLaterCard
          adminPhone={adminPhone}
          kelas={kelas}
          formData={formData}
          pendaftarId={pendaftarId}
        />
      )}
    </div>
  )
}
