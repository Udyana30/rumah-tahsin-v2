"use client"

/**
 * PaymentStep — Step 2 of the enrollment wizard.
 * Displays payment instructions, responsive payment method cards (Bank & QRIS with full preview),
 * local proof upload with preview, and WhatsApp "Pay Later" helper.
 */

import * as React from "react"
import { toast } from "sonner"
import { Copy, Wallet, Loader2, ArrowLeft, Send, Check, User, QrCode, CreditCard, Image as ImageIcon, Trash2, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FileUpload } from "@/components/ui/file-upload"
import { ImageCard } from "@/components/ui/image-card"
import { cn } from "@/lib/utils"
import type { PublicKelas, PublicRekening } from "../types"
import {
  buildWhatsAppPaymentLink,
  formatRupiahLocal,
} from "../enrollment.utils"
import { CARD_COLORS } from "@/features/settings/types/bank-account"
import { ChipIcon } from "@/features/settings/components/bank-account/ChipIcon"

interface PaymentStepProps {
  kelas: PublicKelas
  formData: Record<string, unknown>
  pendaftarId: string | null
  adminPhone: string
  alasanTolak: string | null
  onSubmitBukti: (buktiPath: string) => Promise<void>
  onBack: () => void
  submitting: boolean
}

// ─── Bank Card Component (Shared style with BankAccountsTab) ───────────────

function BankCardVisual({ rek }: { rek: PublicRekening }) {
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
        {/* Top Header: Bank Name */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-widest text-white drop-shadow leading-tight truncate">
            {rek.bank}
          </span>
          <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md bg-white/20 text-white backdrop-blur-sm shadow-xs border border-white/20">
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
        <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-white/15">
          <div className="flex items-center gap-1.5 min-w-0">
            <User className="w-3.5 h-3.5 text-white/80 shrink-0 drop-shadow-sm" />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/90 drop-shadow truncate">
              {rek.atasNama}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── QRIS Card Component (Shared style with BankAccountsTab) ──────────────

function QrisCardVisual({ rek }: { rek: PublicRekening }) {
  const colorTheme = CARD_COLORS.find((c) => c.id === rek.color) ?? CARD_COLORS[0]

  const handleDownloadQris = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!rek.imageUrl) return

    try {
      const res = await fetch(rek.imageUrl)
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      const ext = rek.imageUrl.split(".").pop()?.split("?")[0] || "jpg"
      a.download = `qris-${rek.bank.toLowerCase().replace(/\s+/g, "-")}.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
      toast.success("Gambar QRIS berhasil diunduh")
    } catch {
      const a = document.createElement("a")
      a.href = rek.imageUrl
      a.download = `qris-${rek.bank}.jpg`
      a.target = "_blank"
      a.click()
    }
  }

  return (
    <div
      className={cn(
        "group relative w-full rounded-2xl shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl hover:scale-[1.015]",
        "px-6 py-6 sm:px-7 sm:py-7 flex flex-col justify-between min-h-[235px] h-full bg-card border border-border overflow-hidden"
      )}
    >
      {/* Header Colored Gradient Band */}
      <div className="absolute top-0 left-0 right-0 h-15 rounded-t-2xl pointer-events-none overflow-hidden">
        <div className={cn("absolute inset-0 bg-gradient-to-br dark:hidden", colorTheme.light)} />
        <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", colorTheme.dark)} />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,transparent_55%)]" />
      </div>

      {/* Top Header Row */}
      <div className="relative z-20 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <QrCode className="w-4 h-4 text-white drop-shadow-sm" />
          <span className="text-xs font-black uppercase tracking-widest text-white drop-shadow-sm truncate max-w-[190px]">
            {rek.bank}
          </span>
        </div>
        <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-1 rounded-md bg-white/20 text-white backdrop-blur-sm shadow-xs border border-white/20">
          QRIS
        </span>
      </div>

      {/* Main Body Content */}
      <div className="relative z-10 flex items-center gap-4 sm:gap-5 pt-4 flex-1">
        {/* Enlarged QR Image container with Portal full-screen preview */}
        {rek.imageUrl ? (
          <div className="w-28 sm:w-34 h-[125px] sm:h-[130px] shrink-0 rounded-xl overflow-hidden border border-border shadow-xs bg-white p-1">
            <ImageCard
              src={rek.imageUrl}
              alt={rek.bank}
              width="100%"
              height="100%"
              enablePreview
              className="w-full h-full object-contain cursor-pointer"
            />
          </div>
        ) : (
          <div className="w-28 sm:w-34 h-[125px] sm:h-[130px] shrink-0 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center bg-muted/20 gap-1 p-1">
            <QrCode className="w-8 h-8 text-muted-foreground/40" />
            <span className="text-[9px] font-semibold text-muted-foreground/60">No Barcode</span>
          </div>
        )}

        {/* Right Info Column */}
        <div className="min-w-0 flex-1 flex flex-col justify-between h-[125px] sm:h-[130px] py-0.5">
          <div className="space-y-1.5">
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Pemilik</p>
              <div className="flex items-center gap-1.5 min-w-0">
                <User className="w-3.5 h-3.5 text-primary shrink-0" />
                <p className="text-xs sm:text-sm font-extrabold text-foreground truncate">{rek.atasNama}</p>
              </div>
            </div>

            {rek.noRekening && rek.noRekening !== "-" && (
              <div className="space-y-0.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">NMID / Kode</p>
                <p className="text-xs font-mono font-bold text-muted-foreground/90 truncate">{rek.noRekening}</p>
              </div>
            )}
          </div>

          {rek.imageUrl && (
            <div>
              <button
                type="button"
                onClick={handleDownloadQris}
                className="w-full inline-flex items-center justify-center gap-1.5 text-[10px] sm:text-[11px] font-bold text-primary bg-primary/10 hover:bg-primary/20 active:bg-primary/30 py-1 px-2.5 rounded-md border border-primary/25 transition-all cursor-pointer select-none shadow-xs"
                title="Unduh Gambar Barcode QRIS"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Unduh QR</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main PaymentStep Component ──────────────────────────────────────────────

export function PaymentStep({
  kelas,
  formData,
  pendaftarId,
  adminPhone,
  alasanTolak,
  onSubmitBukti,
  onBack,
  submitting,
}: PaymentStepProps) {
  const [buktiFile, setBuktiFile] = React.useState<File | null>(null)
  const [localPreviewUrl, setLocalPreviewUrl] = React.useState<string | null>(null)
  const [uploading, setUploading] = React.useState(false)

  // Generate local preview URL when file is selected
  const handleFileSelected = (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas terlalu besar (Maksimal 5MB)")
      return
    }
    setBuktiFile(file)
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file)
      setLocalPreviewUrl(url)
    } else {
      setLocalPreviewUrl(null)
    }
    toast.success("Bukti transfer dipilih. Klik 'Kirim Pembayaran' untuk menyelesaikan.")
  }

  const handleRemoveFile = () => {
    if (localPreviewUrl) {
      URL.revokeObjectURL(localPreviewUrl)
    }
    setBuktiFile(null)
    setLocalPreviewUrl(null)
  }

  // Submit action: uploads local file if present, then submits path to backend
  const handleSendPayment = async () => {
    if (!buktiFile) {
      toast.error("Silakan unggah bukti transfer terlebih dahulu")
      return
    }

    setUploading(true)
    try {
      const fd = new FormData()
      fd.append("file", buktiFile)
      fd.append("type", "pendaftaran")
      fd.append("kelas", kelas.nama)
      if (kelas.periode_nama) {
        fd.append("periode", kelas.periode_nama)
      }

      const res = await fetch("/api/portal/upload", { method: "POST", body: fd })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail ?? "Gagal mengunggah bukti ke server")

      toast.success("Bukti transfer berhasil diunggah")
      await onSubmitBukti(data.path)
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim bukti pembayaran")
    } finally {
      setUploading(false)
    }
  }

  const waLink = buildWhatsAppPaymentLink({ adminPhone, kelas, formData, pendaftarId })
  const isSubmitDisabled = submitting || uploading || (!buktiFile)

  return (
    <div className="space-y-6">
      {/* ── Rejection notice ─────────────────────────────────────────────── */}
      {alasanTolak && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-destructive animate-ping shrink-0" />
            <h4 className="text-sm font-bold text-destructive">
              Bukti Pembayaran Ditolak
            </h4>
          </div>
          <p className="text-xs text-destructive/80 leading-relaxed">
            Bukti pembayaran Anda sebelumnya ditolak dengan alasan:
          </p>
          <div className="text-xs font-semibold bg-destructive/10 border border-destructive/20 rounded-xl px-4 py-2.5 font-mono italic text-destructive">
            &ldquo;{alasanTolak || "Bukti transfer kurang jelas atau nominal tidak sesuai."}&rdquo;
          </div>
          <p className="text-[11px] text-destructive/70 font-medium">
            Silakan unggah kembali bukti transfer yang valid di bawah ini.
          </p>
        </div>
      )}

      {/* ── Summary header ────────────────────────────────────────────────── */}
      <div className="bg-card border border-border/50 rounded-2xl p-6 text-center space-y-2 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-primary/10 mx-auto flex items-center justify-center">
          <Wallet className="w-6 h-6 text-primary" />
        </div>
        <h2 className="text-xl font-black text-foreground">Selesaikan Pembayaran</h2>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Silakan transfer biaya pendaftaran untuk mengaktifkan status pendaftaran Anda.
        </p>
      </div>

      {/* ── Nominal card ─────────────────────────────────────────────────── */}
      <div className="bg-gradient-to-br from-primary to-primary/80 rounded-2xl p-6 text-primary-foreground shadow-md relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 70% 30%, rgba(255,255,255,0.5) 0%, transparent 60%)",
          }}
        />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-primary-foreground/70 font-bold">
              Total Nominal Transfer
            </div>
            <div className="text-3xl font-black tracking-tight mt-1">
              {formatRupiahLocal(kelas.biaya)}
            </div>
            <div className="text-[11px] text-primary-foreground/70 mt-1">
              Harap transfer sesuai nominal di atas untuk mempermudah verifikasi.
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              navigator.clipboard.writeText(String(kelas.biaya))
              toast.success("Nominal berhasil disalin")
            }}
            className="rounded-xl gap-1.5 text-xs font-bold self-start sm:self-center cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" /> Salin Nominal
          </Button>
        </div>
      </div>

      {/* ── Payment Methods (Metode Pembayaran) ──────────────────────────── */}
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch pt-1.5 pb-2.5 px-0.5">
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
            <div className="flex items-center gap-3.5 overflow-x-auto pt-2 pb-3.5 px-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
              {kelas.rekening.map((rek, i) => {
                const isQris = rek.type === "qris" || !!rek.imageUrl
                return (
                  <div
                    key={rek.id || i}
                    className="shrink-0 w-[285px] sm:w-[320px] snap-start"
                  >
                    {isQris ? (
                      <QrisCardVisual rek={rek} />
                    ) : (
                      <BankCardVisual rek={rek} />
                    )}
                  </div>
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
            Unggah Bukti Transfer
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pilih foto atau dokumen bukti transfer Anda untuk dikirimkan ke admin.
          </p>
        </div>

        {/* Integrated FileUpload Component */}
        {!buktiFile ? (
          <FileUpload
            accept="image/png, image/jpeg, image/jpg, image/webp, application/pdf"
            autoCompress={true}
            maxSizeMB={5}
            multiple={false}
            loading={uploading}
            showProgress={false}
            placeholder={
              <>Tarik & Lepas Bukti Transfer di sini, atau <span className="text-primary hover:underline font-bold">Pilih Berkas</span></>
            }
            description="Format yang didukung: JPG, JPEG, PNG, WebP, PDF (Maksimal 5MB)"
            onFilesSelected={(files) => {
              if (files[0]) handleFileSelected(files[0])
            }}
          />
        ) : (
          /* Local File Preview Card */
          <div className="bg-background border border-emerald-500/40 rounded-2xl p-4 shadow-xs space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Check className="w-4 h-4" /> Bukti Transfer Terpilih (Lokal Preview)
              </span>
              <button
                type="button"
                onClick={handleRemoveFile}
                className="text-xs font-semibold text-destructive hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Ganti Berkas
              </button>
            </div>

            <div className="flex items-center gap-4">
              {localPreviewUrl ? (
                <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden border border-border bg-muted">
                  <ImageCard
                    src={localPreviewUrl}
                    alt="Preview Bukti Transfer"
                    width="100%"
                    height="100%"
                    enablePreview
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-16 h-16 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <ImageIcon className="w-8 h-8" />
                </div>
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-xs font-black text-foreground truncate">
                  {buktiFile.name}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Ukuran: {(buktiFile.size / 1024).toFixed(1)} KB
                </p>
                <p className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold italic">
                  * Berkas belum dikirim ke server. Klik &ldquo;Kirim Pembayaran&rdquo; di bawah untuk mengirim.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Action Bar: Left = Kembali ke Form, Right = Kirim Pembayaran */}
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
            {uploading || submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Mengirimkan...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Kirim Pembayaran</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* ── WhatsApp "Pay Later" helper ───────────────────────────────────── */}
      <div className="bg-emerald-50/60 dark:bg-emerald-900/10 border border-emerald-200/60 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 448 512" className="w-5 h-5 text-emerald-600 fill-current">
              <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
            </svg>
          </div>
          <div className="space-y-1 flex-1">
            <h4 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
              Belum bisa bayar sekarang?
            </h4>
            <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed max-w-xl">
              Hubungi Admin via WhatsApp untuk konfirmasi penundaan pembayaran agar
              berkas pendaftaran Anda tidak dihapus otomatis oleh sistem.
            </p>
          </div>
        </div>
        <a
          href={waLink}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full md:w-auto inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-11 px-5 text-xs font-bold shadow-md transition-all whitespace-nowrap"
        >
          <svg viewBox="0 0 448 512" className="w-4 h-4 fill-current">
            <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
          </svg>
          Hubungi Admin via WhatsApp
        </a>
      </div>
    </div>
  )
}
