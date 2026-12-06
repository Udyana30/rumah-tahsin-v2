"use client"

import * as React from "react"
import { FileText, UserRoundX } from "lucide-react"
import { ReportResponseData } from "../types"
import { formatRupiah } from "../utils/export-reports"
import { isBeforeSppStartPeriod } from "@/utils/spp-start-utils"

const BULAN_OPT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

function isBeforeRegistration(
  tanggalDaftarInput: Date | string | null | undefined,
  bulanMulaiSppInput: Date | string | null | undefined,
  targetYear: number | "semua",
  monthName: string
): boolean {
  const numericTargetYear = typeof targetYear === "number" ? targetYear : new Date().getFullYear()
  const monthIdx = BULAN_OPT.findIndex((m) => m.toLowerCase() === monthName.toLowerCase())
  if (monthIdx === -1) return false
  return isBeforeSppStartPeriod(monthIdx, numericTargetYear, tanggalDaftarInput, bulanMulaiSppInput)
}

interface ReportMatrixTableProps {
  data: ReportResponseData
  isLoading?: boolean
}

export function ReportMatrixTable({ data, isLoading }: ReportMatrixTableProps) {
  const activeBulan = data.bulan || []
  const rows = data.rows || []

  // Totals calculation per active month
  const totals: Record<string, number> = {}
  activeBulan.forEach((b) => {
    totals[b.toLowerCase()] = rows.reduce((s, r: any) => s + (r[b.toLowerCase()] || 0), 0)
  })

  const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0)
  const isSummary = data.mode === "summary" || data.mode === "group_summary"

  const kelompokTitle = data.kelompok
    ? data.kelompok.toLowerCase().startsWith("kelompok")
      ? data.kelompok
      : `Kelompok ${data.kelompok}`
    : ""

  const yearLabel = data.tahun === "semua" ? "semua tahun (s.d. tahun ini)" : `tahun ${data.tahun}`

  return (
    <div className="overflow-hidden flex flex-col w-full transition-all duration-300">
      
      {/* Table Header Description Bar */}
      <div className="px-6 py-4 border-b border-border/10 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-black text-foreground">
            {data.mode === "summary" && "Pratinjau Rangkuman Kelas"}
            {data.mode === "group_summary" && `Rangkuman Kelompok — Kelas ${data.kelas}`}
            {data.mode === "detail" && `Detail Pembayaran Siswa — ${kelompokTitle}`}
          </h3>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">
            {data.mode === "summary" && `Rekapitulasi pembayaran SPP per kelas ${yearLabel}`}
            {data.mode === "group_summary" && `Rekapitulasi pembayaran SPP per kelompok di kelas ${data.kelas} ${yearLabel}`}
            {data.mode === "detail" && `Rincian pembayaran per siswa di ${kelompokTitle.toLowerCase()} kelas ${data.kelas} ${yearLabel}`}
          </p>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto relative">
        <table className="w-full text-left border-collapse select-none">
          <thead>
            <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 select-none">
              {isSummary ? (
                <>
                  <th className="px-5 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                    {data.mode === "group_summary" ? "Kelompok" : "Kelas"}
                  </th>
                  <th className="px-4 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider text-center">
                    Siswa
                  </th>
                </>
              ) : (
                <>
                  <th className="px-5 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                    NIS
                  </th>
                  <th className="px-5 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                    Nama Siswa
                  </th>
                </>
              )}

              {activeBulan.map((b) => (
                <th key={b} className="px-3 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider text-right">
                  {b}
                </th>
              ))}

              <th className="px-5 py-3.5 text-[10px] font-black text-rose-600 dark:text-rose-400 uppercase tracking-wider text-right">
                Total
              </th>
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={activeBulan.length + (isSummary ? 3 : 3)} className="text-center py-20 text-xs font-bold text-muted-foreground">
                  <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
                  Tidak ada data transaksi pada periode dan filter ini.
                </td>
              </tr>
            ) : (
              rows.map((row: any, idx) => {
                const total = activeBulan.reduce((s, b) => s + (row[b.toLowerCase()] || 0), 0)
                const key = isSummary ? (row.kelompok || row.kelas || idx) : row.nis

                return (
                  <tr
                    key={key}
                    className="border-t border-border/10 hover:bg-rose-500/5 transition-colors"
                  >
                    {isSummary ? (
                      <>
                        <td className="px-5 py-3.5 text-xs font-black text-foreground">
                          {row.kelompok || row.kelas}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-center font-bold text-muted-foreground">
                          {row.siswa}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-5 py-3.5 text-[10px] font-mono text-muted-foreground">
                          {row.nis}
                        </td>
                        <td className="px-5 py-3.5 text-xs font-black text-foreground">
                          {row.nama}
                        </td>
                      </>
                    )}

                    {activeBulan.map((b) => {
                      const mKey = b.toLowerCase()
                      const val = row[mKey] || 0
                      const isBeforeReg = isBeforeRegistration(
                        row.tanggalDaftar,
                        row.bulanMulaiSpp,
                        data.tahun,
                        b
                      )
                      const isCutiMonth = !isSummary && Array.isArray(row.cutiMonths) && row.cutiMonths.includes(mKey)
                      const isInactiveMonth = !isSummary && Array.isArray(row.inactiveMonths) && row.inactiveMonths.includes(mKey)

                      return (
                        <td key={b} className="px-3 py-3.5 text-right font-mono text-[11px]">
                          {val > 0 ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              {formatRupiah(val)}
                            </span>
                          ) : isCutiMonth ? (
                            <div className="flex items-center justify-end">
                              <span
                                title="Masa Cuti Studi (Bebas SPP)"
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 select-none"
                              >
                                Cuti
                              </span>
                            </div>
                          ) : isInactiveMonth ? (
                            <div className="flex items-center justify-end">
                              <span
                                title="Siswa Lulus / Keluar"
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide bg-slate-500/10 text-slate-500 dark:text-slate-400 border border-slate-500/20 select-none"
                              >
                                —
                              </span>
                            </div>
                          ) : isBeforeReg ? (
                            <div title="Belum Terdaftar" className="flex items-center justify-end">
                              <UserRoundX className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                            </div>
                          ) : (
                            <span className="text-muted-foreground/30 select-none">—</span>
                          )}
                        </td>
                      )
                    })}

                    <td className="px-5 py-3.5 text-right font-mono text-xs font-black text-rose-600 dark:text-rose-400 bg-rose-500/5">
                      {total > 0 ? formatRupiah(total) : <span className="text-muted-foreground/30 select-none">—</span>}
                    </td>
                  </tr>
                )
              })
            )}

            {/* Total Footer Row */}
            {rows.length > 0 && (
              <tr className="border-t-2 border-border/20 bg-rose-500/10 font-black">
                {isSummary ? (
                  <>
                    <td className="px-5 py-4 text-xs text-rose-700 dark:text-rose-300">TOTAL</td>
                    <td className="px-4 py-4 text-xs text-center text-rose-700 dark:text-rose-300">
                      {rows.reduce((s: number, r: any) => s + (r.siswa || 0), 0)}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-5 py-4 text-xs text-rose-700 dark:text-rose-300">TOTAL</td>
                    <td className="px-5 py-4 text-xs text-rose-700 dark:text-rose-300 font-extrabold">
                      {rows.length} Siswa
                    </td>
                  </>
                )}

                {activeBulan.map((b) => (
                  <td key={b} className="px-3 py-4 text-right font-mono text-[11px] text-rose-700 dark:text-rose-300">
                    {formatRupiah(totals[b.toLowerCase()] || 0)}
                  </td>
                ))}

                <td className="px-5 py-4 text-right font-mono text-xs text-rose-800 dark:text-rose-200 bg-rose-500/20">
                  {formatRupiah(grandTotal)}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
