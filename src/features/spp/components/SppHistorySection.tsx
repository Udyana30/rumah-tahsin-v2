"use client"

import * as React from "react"
import { History, CheckCircle2, Clock, XCircle, ChevronRight, FileImage } from "lucide-react"
import { StudentPaymentRecord } from "../types/spp.types"
import { Pagination } from "@/components/ui/pagination"

import { INDO_MONTHS_LONG, INDO_MONTHS_SHORT } from "@/utils/date-utils"

interface SppHistorySectionProps {
  payments: StudentPaymentRecord[]
}

const cleanMonthStr = (str: string) => {
  if (!str) return ""
  // Deduplicate consecutive repeated terms like "2026 2026"
  const parts = str.trim().split(/\s+/)
  if (parts.length > 0) {
    const idx = INDO_MONTHS_SHORT.findIndex(
      (m) => m.toLowerCase() === parts[0].slice(0, 3).toLowerCase()
    )
    if (idx !== -1) {
      parts[0] = INDO_MONTHS_LONG[idx]
    }
  }

  const uniqueParts: string[] = []
  for (const p of parts) {
    if (!uniqueParts.includes(p)) {
      uniqueParts.push(p)
    }
  }
  return uniqueParts.join(" ")
}

const formatMonthSummary = (months: string[]) => {
  if (!months || months.length === 0) return "—"
  const cleaned = months.map(cleanMonthStr)
  if (cleaned.length === 1) return cleaned[0]
  if (cleaned.length === 2) return `${cleaned[0]} dan ${cleaned[1]}`
  return `${cleaned[0]} - ${cleaned[cleaned.length - 1]}`
}

export function SppHistorySection({ payments }: SppHistorySectionProps) {
  const [expandedId, setExpandedId] = React.useState<string | null>(null)
  const [page, setPage] = React.useState(1)
  const limit = 20

  const formatRupiah = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr)
      return d.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
    } catch {
      return isoStr
    }
  }

  const paginatedPayments = React.useMemo(() => {
    if (payments.length <= limit) return payments
    const start = (page - 1) * limit
    return payments.slice(start, start + limit)
  }, [payments, page, limit])

  React.useEffect(() => {
    setPage(1)
  }, [payments.length])

  return (
    <div className="bg-card rounded-2xl shadow-outset p-5 sm:p-6 space-y-4 border border-border/60 dark:border-white/15">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3.5">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary shrink-0" />
          <h3 className="text-xs font-black text-foreground uppercase tracking-wider">
            Riwayat Transaksi Pembayaran
          </h3>
        </div>
        <span className="text-[10px] font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20 whitespace-nowrap">
          Total {payments.length} Transaksi
        </span>
      </div>

      {/* Empty State */}
      {payments.length === 0 ? (
        <div className="py-8 text-center text-xs font-medium text-muted-foreground/60 bg-muted/10 rounded-xl border border-border/20">
          Belum ada riwayat transaksi pembayaran SPP.
        </div>
      ) : (
        <div className="space-y-2.5">
          {paginatedPayments.map((p) => {
            const isLunas = p.status === "Tervalidasi"
            const isMenunggu = p.status === "Menunggu"
            const isExpanded = expandedId === p.id
            const monthText = formatMonthSummary(p.bulan)

            return (
              <div
                key={p.id}
                className="border border-border/40 rounded-xl overflow-hidden bg-background transition-all"
              >
                {/* Compact Row */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : p.id)}
                  className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-accent/30 transition-colors select-none"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black text-foreground truncate" title={monthText}>
                      {monthText}
                    </div>
                    <div className="text-[10px] font-mono text-muted-foreground mt-0.5 truncate">
                      ID: {p.id} · {formatDate(p.tanggal)}
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-black font-mono text-primary">
                      {formatRupiah(p.total)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-[9px] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider border ${
                        isLunas
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20"
                          : isMenunggu
                          ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20"
                          : "bg-destructive/10 text-destructive border-destructive/20"
                      }`}
                    >
                      {isLunas ? (
                        <>
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-500" />
                          <span>Berhasil</span>
                        </>
                      ) : isMenunggu ? (
                        <>
                          <Clock className="w-2.5 h-2.5 text-amber-500" />
                          <span>Menunggu</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-2.5 h-2.5 text-destructive" />
                          <span>Ditolak</span>
                        </>
                      )}
                    </span>

                    <ChevronRight
                      className={`w-3.5 h-3.5 text-muted-foreground/50 transition-transform duration-200 ${
                        isExpanded ? "rotate-90" : ""
                      }`}
                    />
                  </div>
                </button>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-3.5 pt-2.5 border-t border-border/20 bg-muted/15 space-y-2 text-xs">
                    <div>
                      <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                        Daftar Bulan Dibayar
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {p.bulan.map((b, i) => (
                          <span
                            key={i}
                            className="bg-primary/10 text-primary border border-primary/20 font-bold px-2 py-0.5 rounded text-[10px]"
                          >
                            {cleanMonthStr(b)}
                          </span>
                        ))}
                      </div>
                    </div>

                    {p.status === "Ditolak" && (
                      <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-[11px] font-medium space-y-1 my-1">
                        <span className="font-bold flex items-center gap-1 text-[10px] uppercase tracking-wider">
                          <XCircle className="w-3.5 h-3.5 shrink-0" /> Pembayaran Ditolak Bendahara
                        </span>
                        {p.catatan || p.keterangan ? (
                          <p className="text-foreground/90 font-semibold">{p.catatan || p.keterangan}</p>
                        ) : (
                          <p className="text-muted-foreground/80 italic">
                            Silakan lakukan pengajuan pembayaran ulang pada tab Pembayaran SPP.
                          </p>
                        )}
                      </div>
                    )}

                    {p.keterangan && p.status !== "Ditolak" && (
                      <div className="pt-1">
                        <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-0.5">
                          Catatan / Keterangan
                        </p>
                        <p className="text-[11px] text-foreground font-medium">{p.keterangan}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination - Only display if payments > 20 */}
      {payments.length > limit && (
        <div className="pt-2">
          <Pagination
            page={page}
            total={payments.length}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={() => {}}
          />
        </div>
      )}
    </div>
  )
}
