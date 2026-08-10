"use client"

import * as React from "react"
import { Copy, Loader2, CreditCard, Send, CheckCircle2, Check, User, QrCode, Download } from "lucide-react"
import { PublicBankAccount, PublicStudentSearchResult } from "../types/spp.types"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileUpload } from "@/components/ui/file-upload"
import { ImageCard } from "@/components/ui/image-card"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { CARD_COLORS } from "@/features/settings/types/bank-account"
import { ChipIcon } from "@/features/settings/components/bank-account/ChipIcon"

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 4 }, (_, i) => String(currentYear + i))

interface SppPaymentFormProps {
  student: PublicStudentSearchResult
  rekeningList: PublicBankAccount[]
  paymentYear: string
  onPaymentYearChange: (yr: string) => void
  unpaidMonthsList: { index: number; shortName: string; fullName: string }[]
  selectedMonths: string[]
  onToggleMonth: (shortName: string) => void
  buktiFile: File | null
  buktiPath: string
  onUploadBukti: (file: File) => void
  isUploading: boolean
  pengirim: string
  onPengirimChange: (val: string) => void
  catatan: string
  onCatatanChange: (val: string) => void
  onSubmit: () => void
  isSubmitting: boolean
}

function getImageUrl(url?: string | null) {
  if (!url) return null
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("/")) {
    return url
  }
  return `/${url}`
}

// ─── Bank Card Visual ────────────────────────────────────────────────────────

function BankCardVisual({ rek }: { rek: PublicBankAccount }) {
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
        "group relative w-full h-full rounded-2xl overflow-hidden shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:scale-[1.01]",
        "p-4 sm:p-4.5 flex flex-col justify-between"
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

      <div className="relative z-10 flex flex-col justify-between h-full space-y-2">
        {/* Top Header: Bank Name */}
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-white drop-shadow leading-tight truncate max-w-[140px]">
            {rek.bank}
          </span>
          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-white backdrop-blur-sm shadow-xs border border-white/20 shrink-0">
            Bank Transfer
          </span>
        </div>

        {/* Middle: Chip + Account Number */}
        <div className="space-y-1 my-0.5">
          <ChipIcon className="w-7 h-[22px] drop-shadow-sm" />

          <div className="flex items-center gap-1.5 pt-0.5">
            <span className="font-mono text-xs sm:text-sm font-bold tracking-wider text-white drop-shadow select-all truncate">
              {rek.noRekening && rek.noRekening !== "-" ? rek.noRekening : "—"}
            </span>
            {rek.noRekening && rek.noRekening !== "-" && (
              <button
                type="button"
                onClick={copyNumber}
                className="p-1 rounded text-white/80 hover:text-white transition-colors cursor-pointer shrink-0"
                title="Salin nomor rekening"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>
        </div>

        {/* Bottom: Account Owner Name */}
        <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-white/15">
          <div className="flex items-center gap-1.5 min-w-0">
            <User className="w-3 h-3 text-white/80 shrink-0 drop-shadow-sm" />
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/90 drop-shadow truncate">
              {rek.atasNama}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── QRIS Card Visual ────────────────────────────────────────────────────────

function QrisCardVisual({ rek }: { rek: PublicBankAccount }) {
  const colorTheme = CARD_COLORS.find((c) => c.id === rek.color) ?? CARD_COLORS[0]
  const imgUrl = getImageUrl(rek.imageUrl)

  const handleDownloadQris = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!imgUrl) return

    try {
      const res = await fetch(imgUrl)
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = blobUrl
      const ext = imgUrl.split(".").pop()?.split("?")[0] || "jpg"
      a.download = `qris-${rek.bank.toLowerCase().replace(/\s+/g, "-")}.${ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(blobUrl)
      toast.success("Gambar QRIS berhasil diunduh")
    } catch {
      const a = document.createElement("a")
      a.href = imgUrl
      a.download = `qris-${rek.bank}.jpg`
      a.target = "_blank"
      a.click()
    }
  }

  return (
    <div
      className={cn(
        "group relative w-full h-full rounded-2xl shadow-md select-none",
        "transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:scale-[1.01]",
        "p-4 flex flex-col justify-between bg-card border border-border overflow-hidden"
      )}
    >
      {/* Header Colored Gradient Band */}
      <div className="absolute top-0 left-0 right-0 h-10 rounded-t-2xl pointer-events-none overflow-hidden">
        <div className={cn("absolute inset-0 bg-gradient-to-br dark:hidden", colorTheme.light)} />
        <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", colorTheme.dark)} />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,transparent_55%)]" />
      </div>

      {/* Top Header Row */}
      <div className="relative z-20 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5 text-white drop-shadow-sm" />
          <span className="text-xs font-black uppercase tracking-wider text-white drop-shadow-sm truncate max-w-[130px]">
            {rek.bank}
          </span>
        </div>
        <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 text-white backdrop-blur-sm border border-white/20 shrink-0">
          QRIS
        </span>
      </div>

      {/* Main Body Content */}
      <div className="relative z-10 flex items-center gap-3 pt-2">
        {imgUrl ? (
          <div className="w-[105px] sm:w-[110px] h-[105px] sm:h-[110px] shrink-0 rounded-xl overflow-hidden border border-border shadow-xs bg-white p-1">
            <ImageCard
              src={imgUrl}
              alt={rek.bank}
              width="100%"
              height="100%"
              enablePreview
              className="w-full h-full object-contain cursor-pointer"
            />
          </div>
        ) : (
          <div className="w-[105px] sm:w-[110px] h-[105px] sm:h-[110px] shrink-0 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center bg-muted/20 gap-1 p-1">
            <QrCode className="w-6 h-6 text-muted-foreground/40" />
            <span className="text-[8px] font-semibold text-muted-foreground/60">No Barcode</span>
          </div>
        )}

        <div className="min-w-0 flex-1 flex flex-col justify-between h-[105px] sm:h-[110px] py-0.5">
          <div className="space-y-1">
            <div className="space-y-0.5">
              <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Pemilik</p>
              <div className="flex items-center gap-1 min-w-0">
                <User className="w-3 h-3 text-primary shrink-0" />
                <p className="text-xs font-extrabold text-foreground truncate">{rek.atasNama}</p>
              </div>
            </div>

            {rek.noRekening && rek.noRekening !== "-" && (
              <div className="space-y-0.5">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">NMID / Kode</p>
                <p className="text-[10px] font-mono font-bold text-muted-foreground/90 truncate">{rek.noRekening}</p>
              </div>
            )}
          </div>

          {imgUrl && (
            <div>
              <button
                type="button"
                onClick={handleDownloadQris}
                className="w-full inline-flex items-center justify-center gap-1 text-[10px] font-bold text-primary bg-primary/10 hover:bg-primary/20 active:bg-primary/30 py-1 px-2 rounded-md border border-primary/20 transition-all cursor-pointer select-none shadow-xs"
                title="Unduh Gambar Barcode QRIS"
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>Unduh QR</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function SppPaymentForm({
  student,
  rekeningList,
  paymentYear,
  onPaymentYearChange,
  unpaidMonthsList,
  selectedMonths,
  onToggleMonth,
  buktiFile,
  buktiPath,
  onUploadBukti,
  isUploading,
  pengirim,
  onPengirimChange,
  catatan,
  onCatatanChange,
  onSubmit,
  isSubmitting
}: SppPaymentFormProps) {
  const formatRupiah = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

  const totalAmount = selectedMonths.length * student.biaya

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* Row 1, Col 1 (Mobile Order 1): Pilih Bulan Pembayaran SPP */}
      <div className="bg-card rounded-2xl shadow-outset p-6 space-y-4 border border-border/60 dark:border-white/15 h-full flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between border-b border-border/40 pb-3 mb-4">
            <h3 className="text-xs font-black text-foreground uppercase tracking-wider">
              Pilih Bulan Pembayaran SPP
            </h3>
            <Select value={paymentYear} onValueChange={onPaymentYearChange}>
              <SelectTrigger className="w-24 h-8 rounded-lg text-xs font-bold bg-background border-border/60">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={y} className="text-xs font-bold">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {unpaidMonthsList.length === 0 ? (
            <div className="py-6 text-center text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span>Semua bulan SPP tahun {paymentYear} telah lunas, dalam verifikasi, atau dalam masa cuti!</span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {unpaidMonthsList.map((m) => {
                  const isSelected = selectedMonths.includes(m.shortName)
                  return (
                    <button
                      key={m.shortName}
                      type="button"
                      onClick={() => onToggleMonth(m.shortName)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold text-center transition-all duration-200 shadow-xs cursor-pointer ${
                        isSelected
                          ? "bg-primary text-white border-primary shadow-primary/30"
                          : "bg-background text-foreground border-border/60 hover:border-primary/50"
                      }`}
                    >
                      {m.fullName}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {unpaidMonthsList.length > 0 && (
          <p className="text-[10px] text-muted-foreground italic pt-2">
            * Catatan: Pilihan bulan wajib berurutan dari bulan paling awal yang belum lunas.
          </p>
        )}
      </div>

      {/* Row 1, Col 2 (Mobile Order 2): Metode Pembayaran */}
      <div className="bg-card rounded-2xl shadow-outset p-6 space-y-4 border border-border/60 dark:border-white/15 h-full flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 border-b border-border/40 pb-3 mb-4">
            <CreditCard className="w-4 h-4 text-primary shrink-0" />
            <h3 className="text-xs font-black text-foreground uppercase tracking-wider">
              Metode Pembayaran
            </h3>
          </div>

          {rekeningList.length > 0 ? (
            rekeningList.length < 2 ? (
              <div className="w-full h-[185px] pt-1 pb-2">
                {(() => {
                  const r = rekeningList[0]
                  const isQris = Boolean(
                    (r.type && r.type.toLowerCase() === "qris") ||
                    (r.bank && r.bank.toLowerCase().includes("qris")) ||
                    (r.imageUrl && r.imageUrl.trim() !== "")
                  )
                  return isQris ? <QrisCardVisual rek={r} /> : <BankCardVisual rek={r} />
                })()}
              </div>
            ) : (
              <div className="flex items-center gap-3.5 overflow-x-auto pt-2 pb-3.5 px-1 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-primary/20 scrollbar-track-transparent">
                {rekeningList.map((r, i) => {
                  const isQris = Boolean(
                    (r.type && r.type.toLowerCase() === "qris") ||
                    (r.bank && r.bank.toLowerCase().includes("qris")) ||
                    (r.imageUrl && r.imageUrl.trim() !== "")
                  )
                  return (
                    <div
                      key={r.id || i}
                      className="shrink-0 w-[275px] sm:w-[300px] h-[185px] snap-start"
                    >
                      {isQris ? (
                        <QrisCardVisual rek={r} />
                      ) : (
                        <BankCardVisual rek={r} />
                      )}
                    </div>
                  )
                })}
              </div>
            )
          ) : (
            <div className="text-xs text-muted-foreground italic py-3">
              Belum ada pengaturan metode pembayaran.
            </div>
          )}
        </div>
      </div>

      {/* Row 2, Col 1 (Mobile Order 3): Unggah Bukti Transfer */}
      <div className="bg-card rounded-2xl shadow-outset p-6 border border-border/60 dark:border-white/15 h-full flex flex-col">
        <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/40 pb-3 mb-4 shrink-0">
          Unggah Bukti Transfer
        </h3>

        <FileUpload
          className="flex-1 flex flex-col"
          dropzoneClassName="flex-1 min-h-[220px]"
          accept="image/png, image/jpeg, image/jpg, image/webp"
          autoCompress={true}
          maxSizeKB={250}
          maxSizeMB={5}
          multiple={false}
          loading={isUploading}
          showProgress={false}
          placeholder={
            <>Tarik & Lepas Bukti Transfer di sini, atau <span className="text-primary hover:underline font-bold">Pilih Berkas</span></>
          }
          description="Format yang didukung: JPG, JPEG, PNG, WebP (Maksimal 500KB)"
          onFilesSelected={(files) => {
            if (files[0]) {
              onUploadBukti(files[0])
            }
          }}
        />
      </div>

      {/* Row 2, Col 2 (Mobile Order 4): Ringkasan Pengajuan SPP */}
      <div className="bg-card rounded-2xl shadow-outset p-5 space-y-4 border border-border/60 dark:border-white/15 h-full flex flex-col justify-between">
        <div>
          <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/40 pb-3 mb-3">
            Ringkasan Pengajuan SPP
          </h3>

          <div className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Biaya / Bulan:</span>
              <span className="font-bold text-foreground">{formatRupiah(student.biaya)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Jumlah Bulan:</span>
              <span className="font-bold text-foreground">{selectedMonths.length} Bulan</span>
            </div>
            {selectedMonths.length > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Detail Bulan:</span>
                <span className="font-bold text-primary">
                  {selectedMonths.join(", ")} {paymentYear}
                </span>
              </div>
            )}
            <div className="border-t border-border/40 pt-3 flex justify-between items-baseline">
              <span className="font-bold text-foreground">Total Nominal:</span>
              <span className="text-lg font-black text-primary">
                {formatRupiah(totalAmount)}
              </span>
            </div>
          </div>

          <div className="space-y-3 pt-3">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider block">
                Nama Pengirim (Pemilik Rekening) *
              </label>
              <input
                type="text"
                placeholder="Nama Pengirim Transfer..."
                value={pengirim}
                onChange={(e) => onPengirimChange(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-background border border-border/60 rounded-lg text-foreground focus:outline-none focus:border-primary font-semibold"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider block">
                Catatan Tambahan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: Bukti transfer dititipkan..."
                value={catatan}
                onChange={(e) => onCatatanChange(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-background border border-border/60 rounded-lg text-foreground focus:outline-none focus:border-primary font-semibold"
              />
            </div>
          </div>
        </div>

        <Button
          onClick={onSubmit}
          disabled={isSubmitting || selectedMonths.length === 0 || (!buktiFile && !buktiPath) || !pengirim.trim()}
          className="w-full btn-3d-primary rounded-xl font-black text-xs py-2.5 shadow-md mt-4 flex items-center justify-center gap-2 cursor-pointer"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Kirim Pembayaran SPP</span>
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
