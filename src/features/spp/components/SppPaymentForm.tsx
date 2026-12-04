"use client"

import * as React from "react"
import {
  Copy, Loader2, CreditCard, Send, CheckCircle2, Check, User, QrCode, Download,
  Clock, CalendarDays, CalendarPlus, GraduationCap, ArrowLeft, ArrowRight, AlertCircle, ListOrdered
} from "lucide-react"
import { PublicBankAccount, PublicStudentSearchResult } from "../types/spp.types"
import {
  buildDynamicYearOptions,
  formatMonthRangeLabel,
  type PriorUnpaidYearInfo,
} from "../utils/spp-month-utils"
import { getDynamicCurrentYear } from "@/utils/date-utils"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { FileUpload } from "@/components/ui/file-upload"
import { ImageCard } from "@/components/ui/image-card"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { resolveImageUrl } from "@/lib/image-utils"
import { CARD_COLORS } from "@/features/settings/types/bank-account"
import { ChipIcon } from "@/features/settings/components/bank-account/ChipIcon"

export type MonthStatusType = "pre_reg" | "lunas" | "verif" | "cuti" | "lulus" | "keluar" | "unpaid"

export interface MonthStatusDetailItem {
  index: number
  shortName: string
  fullName: string
  type: MonthStatusType
}

interface SppPaymentFormProps {
  student: PublicStudentSearchResult
  rekeningList: PublicBankAccount[]
  paymentYear: string
  onPaymentYearChange: (yr: string) => void
  yearOptions?: string[]
  unpaidMonthsList: { index: number; shortName: string; fullName: string }[]
  monthStatusDetails?: MonthStatusDetailItem[]
  priorUnpaidInfo?: PriorUnpaidYearInfo | null
  onViewHistory?: () => void
  selectedMonths: string[]
  onToggleMonth: (shortName: string) => void
  buktiFile: File | null
  buktiPath: string
  uploadResetKey?: string | number
  onUploadBukti: (file: File | null) => void
  isUploading: boolean
  uploadProgress?: number
  pengirim: string
  onPengirimChange: (val: string) => void
  catatan: string
  onCatatanChange: (val: string) => void
  onSubmit: () => void
  isSubmitting: boolean
}

function getImageUrl(url?: string | null) {
  if (!url) return null
  const resolved = resolveImageUrl(url, { rawOriginal: true })
  return resolved || null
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

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8_000)
    try {
      const res = await fetch(imgUrl, { signal: controller.signal })
      clearTimeout(timer)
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
      clearTimeout(timer)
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

// ─── All Months Settled Banner (Compact, Informative & Responsive) ──────────

function AllMonthsSettledState({
  paymentYear,
  monthStatusDetails,
  yearOptions,
  onPaymentYearChange,
}: {
  paymentYear: string
  monthStatusDetails?: MonthStatusDetailItem[]
  yearOptions: string[]
  onPaymentYearChange: (yr: string) => void
  onViewHistory?: () => void
}) {
  const details = monthStatusDetails || []
  const activeMonths = details.filter((m) => m.type !== "pre_reg")
  const lunasMonths = activeMonths.filter((m) => m.type === "lunas")
  const verifMonths = activeMonths.filter((m) => m.type === "verif")
  const cutiMonths = activeMonths.filter((m) => m.type === "cuti")
  const lulusCount = activeMonths.filter((m) => m.type === "lulus").length
  const keluarCount = activeMonths.filter((m) => m.type === "keluar").length

  const lunasCount = lunasMonths.length
  const verifCount = verifMonths.length
  const cutiCount = cutiMonths.length
  const lunasRange = formatMonthRangeLabel(lunasMonths)
  const verifRange = formatMonthRangeLabel(verifMonths)
  const cutiRange = formatMonthRangeLabel(cutiMonths)

  const nextYear = String(parseInt(paymentYear, 10) + 1)
  const hasNextYear = yearOptions.includes(nextYear)

  let tone: "emerald" | "amber" | "purple" | "rose" | "slate" = "emerald"
  let title = `SPP Tahun ${paymentYear} Sudah Lunas`
  let description = lunasRange
    ? `Tagihan bulan ${lunasRange} ${paymentYear} telah tervalidasi lunas.`
    : `Tidak ada tagihan SPP yang belum dibayar pada tahun ${paymentYear}.`
  let IconComp = CheckCircle2
  let hideNextYearBtn = false

  if (activeMonths.length === 0 && details.length > 0) {
    tone = "slate"
    title = `Belum Terdaftar di Tahun ${paymentYear}`
    description = "Tagihan SPP dimulai sejak bulan pendaftaran siswa."
    IconComp = CalendarDays
  } else if (lulusCount > 0 && lunasCount === 0 && verifCount === 0) {
    tone = "purple"
    title = `Status Studi Lulus (${paymentYear})`
    description = "Tidak ada kewajiban tagihan SPP aktif untuk tahun ini."
    IconComp = GraduationCap
    hideNextYearBtn = true
  } else if (keluarCount > 0 && lunasCount === 0 && verifCount === 0) {
    tone = "rose"
    title = `Status Siswa Keluar (${paymentYear})`
    description = "Tidak ada kewajiban tagihan SPP aktif untuk tahun ini."
    IconComp = AlertCircle
    hideNextYearBtn = true
  } else if (verifCount > 0 && lunasCount === 0) {
    tone = "amber"
    title = `Menunggu Verifikasi Admin`
    description = `Tagihan bulan ${verifRange} ${paymentYear} sedang diproses verifikasi.`
    IconComp = Clock
  } else if (verifCount > 0) {
    tone = "emerald"
    title = `Tidak Ada Tunggakan SPP ${paymentYear}`
    description = `Bulan ${lunasRange} lunas dan ${verifRange} menunggu verifikasi.`
    IconComp = CheckCircle2
  } else if (cutiCount > 0 && lunasCount === 0) {
    tone = "amber"
    title = `Dalam Masa Cuti Studi (${paymentYear})`
    description = `Bebas kewajiban SPP selama periode cuti (${cutiRange} ${paymentYear}).`
    IconComp = CalendarDays
  }

  const toneStyles = {
    emerald: {
      box: "bg-emerald-500/8 dark:bg-emerald-500/10 border-emerald-500/20",
      iconWrap: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
      title: "text-emerald-700 dark:text-emerald-300",
    },
    amber: {
      box: "bg-amber-500/8 dark:bg-amber-500/10 border-amber-500/20",
      iconWrap: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25",
      title: "text-amber-700 dark:text-amber-300",
    },
    purple: {
      box: "bg-purple-500/8 dark:bg-purple-500/10 border-purple-500/20",
      iconWrap: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/25",
      title: "text-purple-700 dark:text-purple-300",
    },
    rose: {
      box: "bg-rose-500/8 dark:bg-rose-500/10 border-rose-500/20",
      iconWrap: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/25",
      title: "text-rose-700 dark:text-rose-300",
    },
    slate: {
      box: "bg-muted/40 border-border/50",
      iconWrap: "bg-muted text-muted-foreground border-border/60",
      title: "text-foreground",
    },
  }[tone]

  return (
    <div className="space-y-3">
      {/* Badge 1 (Top): Settled Year Range Card */}
      <div
        className={cn(
          "rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors",
          toneStyles.box
        )}
      >
        <div
          className={cn(
            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 shadow-xs mt-0.5",
            toneStyles.iconWrap
          )}
        >
          <IconComp className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className={cn("text-xs sm:text-[13px] font-black leading-snug", toneStyles.title)}>
            {title}
          </p>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {/* Badge 2 (Bottom): Full-Width Next Payment Year Action with Left Icon */}
      {hasNextYear && !hideNextYearBtn && (
        <button
          type="button"
          onClick={() => onPaymentYearChange(nextYear)}
          className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 text-xs font-extrabold transition-all duration-150 active:translate-y-[1px] active:scale-[0.99] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <CalendarPlus className="w-4 h-4 shrink-0" />
            <span>Bayar Tahun {nextYear}</span>
          </span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      )}
    </div>
  )
}

export function SppPaymentForm({
  student,
  rekeningList,
  paymentYear,
  onPaymentYearChange,
  yearOptions: providedYearOptions,
  unpaidMonthsList,
  monthStatusDetails,
  priorUnpaidInfo,
  selectedMonths,
  onToggleMonth,
  buktiFile,
  buktiPath,
  uploadResetKey,
  onUploadBukti,
  isUploading,
  uploadProgress = 0,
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
  const isReadyToSubmit =
    !priorUnpaidInfo &&
    selectedMonths.length > 0 &&
    Boolean(buktiFile || buktiPath) &&
    Boolean(pengirim.trim())

  const yearOptions = React.useMemo(() => {
    if (providedYearOptions && providedYearOptions.length > 0) {
      return providedYearOptions
    }
    return buildDynamicYearOptions({
      student,
      referenceYear: getDynamicCurrentYear(),
      priorUnpaidYear: priorUnpaidInfo?.year,
      selectedYearStr: paymentYear,
    })
  }, [providedYearOptions, student, priorUnpaidInfo?.year, paymentYear])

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
                {yearOptions.map((y) => (
                  <SelectItem key={y} value={y} className="text-xs font-bold">
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {priorUnpaidInfo ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/8 dark:bg-amber-500/10 p-3.5 sm:p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  <AlertCircle className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs sm:text-[13px] font-black text-amber-700 dark:text-amber-300 leading-snug">
                    Masih Ada Tagihan Tahun {priorUnpaidInfo.year}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {priorUnpaidInfo.unpaidCount} bulan belum lunas mulai{" "}
                    <span className="font-bold text-foreground">
                      {priorUnpaidInfo.firstUnpaidFullName} {priorUnpaidInfo.year}
                    </span>
                    .
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[11px] font-bold whitespace-nowrap">
                  <ListOrdered className="w-3.5 h-3.5 shrink-0" />
                  <span>Wajib berurutan antar tahun</span>
                </span>

                <button
                  type="button"
                  onClick={() => onPaymentYearChange(String(priorUnpaidInfo.year))}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary border border-primary/25 text-[11px] font-extrabold transition-all duration-150 active:translate-y-[1px] active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>Bayar Tahun {priorUnpaidInfo.year}</span>
                </button>
              </div>
            </div>
          ) : unpaidMonthsList.length === 0 ? (
            <AllMonthsSettledState
              paymentYear={paymentYear}
              monthStatusDetails={monthStatusDetails}
              yearOptions={yearOptions}
              onPaymentYearChange={onPaymentYearChange}
            />
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {unpaidMonthsList.map((m, idx) => {
                  const isSelected = selectedMonths.includes(m.shortName)
                  const isNextExpected = !isSelected && idx === selectedMonths.length
                  return (
                    <button
                      key={m.shortName}
                      type="button"
                      onClick={() => onToggleMonth(m.shortName)}
                      aria-pressed={isSelected}
                      className={cn(
                        "py-2.5 px-3 rounded-xl border text-xs font-bold text-center transition-all duration-200 shadow-xs cursor-pointer",
                        isSelected
                          ? "bg-primary text-white border-primary shadow-primary/30"
                          : isNextExpected
                            ? "bg-background text-foreground border-primary/50 ring-1 ring-primary/25 hover:border-primary"
                            : "bg-background/70 text-muted-foreground border-border/50 hover:border-primary/40"
                      )}
                    >
                      {m.fullName}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        {!priorUnpaidInfo && unpaidMonthsList.length > 0 && (
          <div className="pt-2">
            <div className="w-full rounded-xl bg-amber-500/10 border border-amber-500/25 px-3.5 py-2.5 flex items-start gap-2.5 text-left">
              <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                <ListOrdered className="w-3.5 h-3.5" />
              </div>
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 leading-relaxed">
                <span className="font-bold">Wajib Berurutan:</span> Pilihan bulan dimulai dari tunggakan paling awal yang belum lunas.
              </p>
            </div>
          </div>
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
          accept="image/*"
          autoCompress={true}
          maxSizeKB={300}
          maxSizeMB={5}
          multiple={false}
          loading={isUploading}
          showProgress={false}
          resetKey={uploadResetKey}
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
            onUploadBukti(files[0] ?? null)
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
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting}
          aria-disabled={!isReadyToSubmit || isSubmitting}
          className={cn(
            "w-full btn-3d-primary rounded-xl font-black text-xs py-2.5 shadow-md mt-4 flex items-center justify-center gap-2 cursor-pointer transition-opacity",
            !isReadyToSubmit && !isSubmitting && "opacity-75"
          )}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {isUploading && uploadProgress > 0 && uploadProgress < 100
                  ? `Mengunggah ${uploadProgress}%...`
                  : isUploading
                    ? "Mengunggah Bukti..."
                    : "Mengirimkan..."}
              </span>
            </>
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
