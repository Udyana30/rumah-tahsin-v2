"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, Printer, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Pagination } from "@/components/ui/pagination"
import { LoadingSpinner } from "@/components/loading-spinner"
import { StudentProfileCard } from "./components/detail/StudentProfileCard"
import { SppSummaryCard } from "./components/detail/SppSummaryCard"
import { PaymentHistoryItem } from "./components/detail/PaymentHistoryItem"
import { useSiswaPayments } from "./hooks/useSiswaPayments"
import { PaymentProofViewer } from "./components/shared/PaymentProofViewer"
import { InvoicePrintDialog, PaidMonthItem } from "./components/shared/InvoicePrintDialog"
import { INDO_MONTHS_LONG, parseMonthStr } from "@/utils/date-utils"
import { Payment } from "./types"
import { toast } from "sonner"
import { getSavedRouteHref } from "@/hooks/usePersistedFilters"

// =============================================================================
// SiswaKeuanganDetailFeature — student SPP payment history with invoice print
// =============================================================================

interface SiswaKeuanganDetailFeatureProps {
  nis: string
}

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 6 }, (_, i) => currentYear - 3 + i)

export function SiswaKeuanganDetailFeature({ nis }: SiswaKeuanganDetailFeatureProps) {
  const router = useRouter()
  const { siswa, payments, isLoading, error } = useSiswaPayments(nis)

  const [selectedYear, setSelectedYear] = React.useState(currentYear)
  const [viewingPayment, setViewingPayment] = React.useState<Payment | null>(null)
  const [showInvoiceDialog, setShowInvoiceDialog] = React.useState(false)

  const [searchQuery, setSearchQuery] = React.useState("")
  const [page, setPage] = React.useState(1)
  const [limit, setLimit] = React.useState(10)

  const safePayments: Payment[] = React.useMemo(() => {
    return Array.isArray(payments) ? payments : (payments as any)?.payments || []
  }, [payments])

  // Filter payments based on search query
  const filteredPayments = React.useMemo(() => {
    if (!searchQuery) return safePayments
    const query = searchQuery.toLowerCase()
    return safePayments.filter((p) => {
      const idMatch = p.id.toLowerCase().includes(query)
      const pengirimMatch = p.pengirim?.toLowerCase().includes(query)
      const monthMatch = p.detailPembayaran.some((d) =>
        d.bulan.toLowerCase().includes(query)
      )
      return idMatch || pengirimMatch || monthMatch
    })
  }, [safePayments, searchQuery])

  // Paginated payments
  const paginatedPayments = React.useMemo(() => {
    if (!Array.isArray(filteredPayments)) return []
    const start = (page - 1) * limit
    return filteredPayments.slice(start, start + limit)
  }, [filteredPayments, page, limit])

  // Reset page when filter or search changes
  React.useEffect(() => {
    setPage(1)
  }, [searchQuery, limit])

  // Redirect on error
  React.useEffect(() => {
    if (error) {
      toast.error("Gagal memuat riwayat keuangan siswa.")
      router.push(getSavedRouteHref("/payments"))
    }
  }, [error, router])

  // Build paid months list for invoice
  const paidMonthsList: PaidMonthItem[] = React.useMemo(() => {
    const result: PaidMonthItem[] = []
    payments
      .filter((p) => p.status === "Tervalidasi")
      .forEach((p) => {
        p.detailPembayaran.forEach((d) => {
          const parsed = parseMonthStr(d.bulan, d.tahun)
          const mIdx = parsed ? parsed.month - 1 : 0
          const monthName = INDO_MONTHS_LONG[mIdx] || d.bulan
          const yr = d.tahun || (parsed ? parsed.year : new Date().getFullYear())

          const displayMonthYear = d.bulan.includes(String(yr))
            ? d.bulan
            : `${monthName} ${yr}`

          const uniqueId = `${p.id}-${monthName}-${yr}`

          result.push({
            id: uniqueId,
            bulan: d.bulan,
            tahun: yr,
            namaBulan: displayMonthYear,
            idx: yr * 12 + mIdx,
            trx_id: p.id,
            tanggal: typeof p.tanggal === "string" ? p.tanggal : new Date(p.tanggal).toISOString(),
            nominal: d.nominal,
            pengirim: p.pengirim,
            buktiPath: p.buktiPath || null,
          })
        })
      })
    result.sort((a, b) => a.idx - b.idx)
    return result
  }, [payments])

  const siswaKelas = siswa?.siswaKelas?.[0]?.kelas?.nama ?? undefined
  const siswaKelompok = siswa?.siswaKelompok?.[0]?.kelompok?.nama ?? undefined
  const periodeName = siswa?.periode_nama ?? undefined

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <LoadingSpinner label="Memuat riwayat keuangan..." size="md" />
      </div>
    )
  }

  if (!siswa) return null

  return (
    <div className="space-y-6 animate-in fade-in duration-300" data-testid="siswa-keuangan-detail-page">

      {/* ── Page Header: Back button (left) and Title/Subtitle (right) ── */}
      <div className="flex flex-row justify-between items-end pb-3 border-b border-border/10 gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(getSavedRouteHref("/payments"))}
          className="text-muted-foreground hover:text-foreground hover:bg-transparent hover:shadow-none active:translate-y-0 active:scale-100 gap-1.5 -ml-2 text-xs font-bold transition-colors duration-150 mb-1"
          data-testid="btn-back-keuangan"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Keuangan
        </Button>

        <div className="text-right max-w-xl">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
            Riwayat Pembayaran
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Informasi detail setoran SPP bulanan milik siswa <span className="font-extrabold text-foreground">{siswa.nama}</span>
          </p>
        </div>
      </div>

      {/* ── Content grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-6 items-start">

        {/* ── Left: Profile Card & Monthly Summary (separated) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-1 gap-5 lg:col-span-2 2xl:col-span-1 items-start">

          {/* Global StudentProfileCard (without children) */}
          <StudentProfileCard
            siswa={{
              nis: siswa.nis,
              nama: siswa.nama,
              status: siswa.status,
              whatsapp: siswa.whatsapp,
              tanggalDaftar: siswa.tanggalDaftar,
              kelas: siswaKelas,
              kelompok: siswaKelompok,
              periode: periodeName,
            }}
          />

          {/* Separate SPP Monthly Summary Card */}
          <SppSummaryCard
            payments={payments}
            tanggalDaftar={siswa.tanggalDaftar}
            bulanMulaiSpp={(siswa as any).bulanMulaiSpp}
            selectedYear={selectedYear}
            onYearChange={setSelectedYear}
            years={YEARS}
            studentData={{
              ...siswa,
              kelas: siswaKelas
            }}
          />
        </div>

        {/* ── Right: Payment History ── */}
        <div className="lg:col-span-2 2xl:col-span-2">
          <div className="flex flex-col max-h-[calc(100vh-210px)] w-full bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] overflow-hidden">
            {/* Section header with tagline on the left, search + print button on the right */}
            <div className="px-6 py-4 border-b border-border/10 flex items-center justify-between gap-4 flex-wrap sm:flex-nowrap shrink-0">
              <div className="-ml-6 pl-6 pr-12 py-2 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent flex items-center select-none w-fit rounded-r-lg shrink-0 h-7.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                  Riwayat Setoran
                </span>
              </div>
              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                {/* Search Input */}
                <FilterSearchInput
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Cari setoran..."
                  containerClassName="w-full sm:w-44 shrink-0"
                />
                {/* Cetak Invoice Button */}
                <Button
                  onClick={() => {
                    if (paidMonthsList.length === 0) {
                      toast.error("Tidak ada SPP yang tervalidasi untuk dicetak.")
                      return
                    }
                    setShowInvoiceDialog(true)
                  }}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl font-black text-xs px-3.5 h-8 gap-2 shrink-0 shadow-md cursor-pointer"
                  data-testid="btn-cetak-invoice-trigger"
                >
                  <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
                    <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
                  </div>
                  <span>Cetak Invoice</span>
                </Button>
              </div>
            </div>

            {/* Payment list — compact accordion items (scrollable container) */}
            <div className="p-4 space-y-2 overflow-y-auto flex-1">
              {filteredPayments.length === 0 ? (
                <div className="py-16 text-center text-sm text-muted-foreground">
                  {searchQuery ? "Setoran tidak ditemukan." : "Belum ada catatan setoran SPP untuk siswa ini."}
                </div>
              ) : (
                paginatedPayments.map((p) => (
                  <PaymentHistoryItem
                    key={p.id}
                    payment={p}
                    onViewProof={setViewingPayment}
                  />
                ))
              )}
            </div>

            {/* Pagination controls at the bottom of the card */}
            {filteredPayments.length > 0 && (
              <Pagination
                page={page}
                total={filteredPayments.length}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={setLimit}
              />
            )}
          </div>
        </div>
      </div>

      {/* Proof viewer dialog */}
      <PaymentProofViewer
        open={!!viewingPayment}
        onClose={() => setViewingPayment(null)}
        buktiPath={viewingPayment?.buktiPath ?? null}
        title="Bukti Transfer Pembayaran"
        subtitle={viewingPayment?.id}
      />

      {/* Invoice print dialog */}
      <InvoicePrintDialog
        open={showInvoiceDialog}
        onClose={() => setShowInvoiceDialog(false)}
        siswa={{ 
            nis: siswa.nis, 
            nama: siswa.nama, 
            kelas: siswaKelas ?? "—", 
            kelompok: siswaKelompok ?? "—", 
            periode: periodeName ?? "—" 
        }}
        paidMonthsList={paidMonthsList}
      />
    </div>
  )
}
