"use client"

import * as React from "react"
import { Calendar, FileImage, Check, Clock, X, Info, ChevronRight } from "lucide-react"
import { Payment } from "../../types"
import { formatRupiah } from "@/utils/currency-utils"
import { formatDateTimeIndo } from "@/utils/date-utils"

interface PaymentHistoryItemProps {
  payment: Payment
  onViewProof: (p: Payment) => void
}

function getStatusConfig(status: Payment["status"]) {
  switch (status) {
    case "Tervalidasi":
      return {
        badge: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
        icon: <Check className="w-2.5 h-2.5" />,
        label: "Tervalidasi",
      }
    case "Ditolak":
      return {
        badge: "bg-destructive/10 text-destructive border-destructive/25",
        icon: <X className="w-2.5 h-2.5" />,
        label: "Ditolak",
      }
    default:
      return {
        badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
        icon: <Clock className="w-2.5 h-2.5" />,
        label: "Menunggu Verif",
      }
  }
}

export function PaymentHistoryItem({ payment: p, onViewProof }: PaymentHistoryItemProps) {
  const [expanded, setExpanded] = React.useState(false)
  const statusConfig = getStatusConfig(p.status)

  const formattedMonths = React.useMemo(() => {
    const months = p.detailPembayaran.map((d) => {
      if (d.tahun && !d.bulan.includes(String(d.tahun))) {
        return `${d.bulan} ${d.tahun}`
      }
      return d.bulan
    })
    if (months.length === 0) return p.keterangan || "—"
    if (months.length === 1) return months[0]
    if (months.length === 2) return `${months[0]} dan ${months[1]}`
    return `${months[0]} - ${months[months.length - 1]}`
  }, [p.detailPembayaran, p.keterangan])

  return (
    <div className="border border-border/10 rounded-xl overflow-hidden transition-all bg-card/40 dark:bg-card/20">
      {/* ── Compact summary row (always visible) ── */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between gap-4 px-4 py-3 hover:bg-foreground/2 transition-colors text-left group"
        aria-expanded={expanded}
      >
        {/* Left Side: Status Dot, ID & Date + Time, separator, and Months & Total */}
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          {/* Status dot */}
          <span
            className={`shrink-0 w-2 h-2 rounded-full border ${
              p.status === "Tervalidasi"
                ? "bg-emerald-500 border-emerald-600"
                : p.status === "Ditolak"
                ? "bg-destructive border-destructive"
                : "bg-amber-500 border-amber-600"
            }`}
          />

          {/* ID & Date + Time (stacked, sufficient width to align vertical divider without clipping) */}
          <div className="flex flex-col shrink-0 min-w-[135px] sm:min-w-[150px] select-none pr-2">
            <span className="font-mono text-[9px] font-semibold text-muted-foreground/75 leading-tight truncate" title={p.id}>
              {p.id}
            </span>
            <span className="text-[10px] text-muted-foreground/60 leading-tight mt-0.5 truncate">
              {formatDateTimeIndo(p.tanggal)}
            </span>
          </div>

          {/* Subtle vertical separator with spacing */}
          <span className="text-muted-foreground/25 text-xs select-none mx-1 font-light">|</span>

          {/* Months & Total */}
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {!expanded && (
              <span className="text-xs font-bold text-foreground truncate">
                {formattedMonths}
              </span>
            )}
            <span className="text-xs font-black text-primary bg-primary/8 px-1.5 py-0.5 rounded-lg shrink-0">
              {formatRupiah(p.total)}
            </span>
          </div>
        </div>

        {/* Right Side: Status Badge and Chevron */}
        <div className="flex items-center gap-2 shrink-0 select-none">
          {/* Status Badge */}
          <span
            className={`flex items-center gap-1 text-[8px] px-2 py-0.5 rounded-full border font-black uppercase tracking-wider ${statusConfig.badge}`}
          >
            {statusConfig.icon}
            {statusConfig.label}
          </span>

          <ChevronRight
            className={`w-3.5 h-3.5 text-muted-foreground/50 transition-transform duration-200 ${
              expanded ? "rotate-90" : ""
            }`}
          />
        </div>
      </button>

      {/* ── Expanded detail ── */}
      {expanded && (
        <div className="px-4 pb-4 border-t border-border/8 bg-foreground/[0.015] space-y-3 pt-3">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
            {/* Sender (Left) */}
            <div>
              <p className="text-muted-foreground font-bold mb-1 text-[10px] uppercase tracking-wider">Nama Pengirim</p>
              <p className="font-black text-foreground text-xs">{p.pengirim || "—"}</p>
            </div>

            {/* Proof Button (Right - replaces Month label) */}
            <div className="flex items-end justify-start">
              {p.buktiPath ? (
                <span
                  onClick={(e) => {
                    e.stopPropagation()
                    onViewProof(p)
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation()
                      onViewProof(p)
                    }
                  }}
                  className="inline-flex items-center gap-1.5 border border-border/15 bg-card hover:bg-foreground/5 text-muted-foreground hover:text-foreground rounded-xl px-2.5 py-1.5 font-black text-[9px] uppercase tracking-wider transition-colors shadow-sm cursor-pointer"
                  title="Lihat Bukti Transfer"
                  data-testid={`btn-lihat-bukti-${p.id}`}
                >
                  <FileImage className="w-3.5 h-3.5 text-muted-foreground/60" />
                  Lihat Bukti
                </span>
              ) : (
                <span className="text-[10px] text-muted-foreground/40 italic">Tidak ada bukti</span>
              )}
            </div>
          </div>

          {/* Months (Below sender & proof) */}
          <div className="border-t border-border/10 pt-3">
            <p className="text-muted-foreground font-bold mb-1 text-[10px] uppercase tracking-wider">Bulan Dibayar</p>
            <div className="flex flex-wrap gap-1">
              {p.detailPembayaran.map((d) => {
                const monthYearLabel = d.tahun && !d.bulan.includes(String(d.tahun)) ? `${d.bulan} ${d.tahun}` : d.bulan
                return (
                  <span
                    key={d.id}
                    className="bg-primary/10 text-primary border border-primary/20 font-bold px-2 py-0.5 rounded text-[10px]"
                  >
                    {monthYearLabel}
                  </span>
                )
              })}
            </div>
          </div>

          {/* Validator / Rejector Info (Below month list) */}
          {p.status === "Tervalidasi" && p.validatedBy && (
            <div className="border-t border-border/10 pt-3 text-xs">
              <p className="text-muted-foreground font-bold mb-1 text-[10px] uppercase tracking-wider">Divalidasi oleh</p>
              <div className="flex flex-wrap items-center gap-1.5 text-foreground font-bold text-xs">
                <span>{p.validatedBy}</span>
                {p.validatedAt && (
                  <span className="text-[10px] text-muted-foreground font-normal">
                    pada {formatDateTimeIndo(p.validatedAt)}
                  </span>
                )}
              </div>
            </div>
          )}

          {p.status === "Ditolak" && p.rejectedBy && (
            <div className="border-t border-border/10 pt-3 text-xs">
              <p className="text-muted-foreground font-bold mb-1 text-[10px] uppercase tracking-wider">Ditolak oleh</p>
              <div className="flex flex-wrap items-center gap-1.5 text-foreground font-bold text-xs">
                <span>{p.rejectedBy}</span>
                {p.rejectedAt && (
                  <span className="text-[10px] text-muted-foreground font-normal">
                    pada {formatDateTimeIndo(p.rejectedAt)}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Rejection notice / Reason */}
          {p.status === "Ditolak" && p.catatan && (
            <div className="border-t border-border/10 pt-3 text-xs">
              <p className="text-muted-foreground font-bold mb-1 text-[10px] uppercase tracking-wider">Alasan Penolakan</p>
              <div className="bg-destructive/5 border border-destructive/15 rounded-xl p-3 flex items-start gap-2 text-xs text-destructive">
                <Info className="w-4 h-4 mt-0.5 shrink-0" />
                <div className="leading-relaxed">
                  {p.catatan}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
