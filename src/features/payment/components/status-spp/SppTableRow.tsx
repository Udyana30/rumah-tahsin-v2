"use client"

import * as React from "react"
import { UserRoundX, Layers, Calendar, GraduationCap } from "lucide-react"
import { IconWhatsApp, IconKelasInduk } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { SppPerKelasRow } from "../../types"
import { ArrearEntry, formatDynamicArrearMonths, formatDynamicArrearMonthsWithYear } from "../../utils/spp-arrears"
import { INDO_MONTHS_LONG, INDO_MONTHS_SHORT } from "@/utils/date-utils"
import { getStudentClassStatusInMonth } from "@/utils/student-class-utils"
import {
  getEffectiveSppStartParts,
  isBeforeSppStartPeriod,
  isEffectiveSppStartMonth,
} from "@/utils/spp-start-utils"

export interface SppTableRowProps {
  mode?: "rekap" | "tunggakan"
  row?: SppPerKelasRow
  entry?: ArrearEntry
  selectedYear: number
  displayedMonths?: Array<{ name: string; index: number }>
  onClick: () => void
  onRemind: () => void
  onDetailClick?: (entry: ArrearEntry) => void
}

const isBeforeRegistration = (
  monthIndex: number,
  year: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | Date | null
) => {
  return isBeforeSppStartPeriod(monthIndex, year, tanggalDaftar, bulanMulaiSpp)
}

const isRegistrationMonth = (
  monthIndex: number,
  year: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | Date | null
) => {
  return isEffectiveSppStartMonth(monthIndex, year, tanggalDaftar, bulanMulaiSpp)
}

const formatRegisterMonthYear = (
  dateStr: string | null,
  bulanMulaiSpp?: string | Date | null
) => {
  const parts = getEffectiveSppStartParts(dateStr, bulanMulaiSpp)
  if (!parts) return "-"
  const monthName = INDO_MONTHS_LONG[parts.month - 1]
  return `${monthName} ${parts.year}`
}

interface BeforeRegContent {
  showIcon: boolean
  label: string | null
}

const isMonthOverdue = (monthIndex: number, year: number) => {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonthIdx = now.getMonth()

  if (year < currentYear) return true
  if (year === currentYear && monthIndex <= currentMonthIdx) return true
  return false
}

const getBeforeRegContent = (
  colSpan: number,
  tanggalDaftar: string | null,
  bulanMulaiSpp?: string | Date | null
): BeforeRegContent => {
  const parts = getEffectiveSppStartParts(tanggalDaftar, bulanMulaiSpp)
  if (!parts) return { showIcon: true, label: null }

  if (colSpan === 1) {
    return { showIcon: true, label: null }
  }
  const monthIdx = parts.month - 1
  if (colSpan === 2) {
    const yearShort = String(parts.year).substring(2)
    const monthShort = INDO_MONTHS_SHORT[monthIdx]
    return { showIcon: true, label: `${monthShort} '${yearShort}` }
  }
  const monthName = INDO_MONTHS_LONG[monthIdx]
  return {
    showIcon: true,
    label: bulanMulaiSpp
      ? `Mulai SPP ${monthName} ${parts.year}`
      : `Terdaftar ${monthName} ${parts.year}`,
  }
}

const getStatusBadgeStyle = (count: number) => {
  if (count === 0) {
    return "bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 font-bold"
  }
  if (count >= 12) {
    return "bg-emerald-500 text-white border-emerald-600 shadow-sm shadow-emerald-500/20 font-black"
  }
  if (count >= 10) {
    return "bg-emerald-500/75 text-white border-emerald-500/80 font-black"
  }
  if (count >= 7) {
    return "bg-emerald-500/50 text-emerald-950 dark:text-emerald-50 border-emerald-500/50 font-bold"
  }
  if (count >= 4) {
    return "bg-emerald-500/25 text-emerald-800 dark:text-emerald-300 border-emerald-500/30 font-bold"
  }
  return "bg-emerald-50/80 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-bold"
}

function getOverdueBadge(count: number) {
  if (count >= 3) return "bg-rose-500 text-white border-rose-600 shadow-sm shadow-rose-500/20"
  if (count === 2) return "bg-orange-400 text-white border-orange-500 shadow-sm shadow-orange-400/20"
  return "bg-amber-400 text-white border-amber-500 shadow-sm shadow-amber-400/20"
}

const formatRupiah = (val: number) => "Rp " + val.toLocaleString("id-ID")

export const SppTableRow = React.memo(function SppTableRow({
  mode = "rekap",
  row,
  entry,
  selectedYear,
  displayedMonths = [],
  onClick,
  onRemind,
  onDetailClick,
}: SppTableRowProps) {
  const studentData = React.useMemo(() => {
    if (entry) {
      return {
        nama: entry.nama,
        nis: entry.nis,
        kelas: entry.kelas,
        kelompok: entry.kelompok,
        whatsapp: entry.whatsapp,
        tanggalDaftar: entry.tanggalDaftar,
        bulanMulaiSpp: entry.row?.bulanMulaiSpp ?? row?.bulanMulaiSpp ?? null,
        status: (entry.row as any)?.status || row?.status || "Aktif",
        pembayaran: entry.row?.pembayaran || row?.pembayaran || [],
        riwayatKelas: entry.row?.riwayatKelas || row?.riwayatKelas || [],
        riwayatStudi: (entry.row as any)?.riwayatStudi || (row as any)?.riwayatStudi || [],
      }
    }
    return {
      nama: row?.nama ?? "",
      nis: row?.nis ?? "",
      kelas: row?.kelas ?? "",
      kelompok: row?.kelompok ?? "",
      whatsapp: row?.whatsapp ?? null,
      tanggalDaftar: row?.tanggalDaftar ?? null,
      bulanMulaiSpp: row?.bulanMulaiSpp ?? null,
      status: row?.status || "Aktif",
      pembayaran: row?.pembayaran || [],
      riwayatKelas: row?.riwayatKelas || [],
      riwayatStudi: (row as any)?.riwayatStudi || [],
    }
  }, [entry, row])

  const unpaidMonthIndices = React.useMemo(() => {
    if (!studentData.pembayaran || studentData.pembayaran.length === 0) return []
    return Array.from({ length: 12 }, (_, i) => i).filter((index) => {
      const status = studentData.pembayaran[index]
      const isBeforeReg = isBeforeRegistration(
        index,
        selectedYear,
        studentData.tanggalDaftar,
        studentData.bulanMulaiSpp
      )
      const isReg = isRegistrationMonth(
        index,
        selectedYear,
        studentData.tanggalDaftar,
        studentData.bulanMulaiSpp
      )
      return status === 0 && !isBeforeReg && !isReg
    })
  }, [studentData.pembayaran, studentData.tanggalDaftar, studentData.bulanMulaiSpp, selectedYear])

  const totalPaidCount = React.useMemo(() => {
    if (!studentData.pembayaran || studentData.pembayaran.length === 0) return 0
    const paidSpp = studentData.pembayaran.filter((status) => status === 1).length

    const startParts = getEffectiveSppStartParts(
      studentData.tanggalDaftar,
      studentData.bulanMulaiSpp
    )
    if (startParts && startParts.year === selectedYear) {
      const startMonthIdx = startParts.month - 1
      if (studentData.pembayaran[startMonthIdx] !== 1) {
        return paidSpp + 1
      }
    }
    return paidSpp
  }, [studentData.pembayaran, studentData.tanggalDaftar, studentData.bulanMulaiSpp, selectedYear])

  const initials = React.useMemo(() => {
    if (!studentData.nama) return "ST"
    return studentData.nama
      .split(" ")
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }, [studentData.nama])

  const monthRangeText = React.useMemo(() => {
    if (!entry) return ""
    if (entry.overdueMonths && entry.overdueMonths.length > 0) {
      return formatDynamicArrearMonthsWithYear(entry.overdueMonths, INDO_MONTHS_LONG)
    }
    return formatDynamicArrearMonths(entry.overdueMonthIndices, INDO_MONTHS_LONG)
  }, [entry])

  const { beforeRegMonths, activeMonths } = React.useMemo(() => {
    const beforeReg: typeof displayedMonths = []
    const active: typeof displayedMonths = []
    
    for (const m of displayedMonths) {
      if (isBeforeRegistration(m.index, selectedYear, studentData.tanggalDaftar, studentData.bulanMulaiSpp)) {
        beforeReg.push(m)
      } else {
        active.push(m)
      }
    }
    
    return { beforeRegMonths: beforeReg, activeMonths: active }
  }, [displayedMonths, selectedYear, studentData.tanggalDaftar, studentData.bulanMulaiSpp])

  return (
    <tr
      className="border-b border-black/5 dark:border-white/5 hover:bg-foreground/2 transition-colors cursor-pointer"
      onClick={onClick}
    >
      {/* Siswa */}
      <td className="px-5 py-3 w-60 whitespace-nowrap">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 shadow-[2px_2px_5px_rgba(225,29,72,0.25),_-2px_-2px_5px_rgba(255,255,255,0.9),_inset_0_2px_3px_rgba(255,255,255,0.4)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),_-2px_-2px_5px_rgba(255,255,255,0.05),_inset_0_2px_3px_rgba(255,255,255,0.15)] text-white font-black text-xs shrink-0 select-none tracking-wider">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-foreground truncate max-w-[200px]" title={studentData.nama}>
              {studentData.nama}
            </div>
            <div className="font-mono text-[10px] text-muted-foreground mt-0.5 select-all">
              {studentData.nis}
            </div>
          </div>
        </div>
      </td>

      {/* Kelas */}
      <td className="px-3 py-3 w-36 whitespace-nowrap">
        {studentData.kelas ? (
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-md select-none max-w-[150px] truncate">
            <IconKelasInduk className="w-3 h-3 shrink-0" />
            <span className="truncate">{studentData.kelas}</span>
          </span>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">—</span>
        )}
      </td>

      {/* Kelompok */}
      <td className="px-3 pr-8 py-3 w-44 whitespace-nowrap">
        {studentData.kelompok ? (
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-foreground/75 bg-muted/60 dark:bg-white/5 border border-border/30 px-2 py-0.5 rounded-md select-none max-w-[150px] truncate">
            <Layers className="w-3 h-3 shrink-0" />
            <span className="truncate">{studentData.kelompok}</span>
          </span>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">—</span>
        )}
      </td>
      
      {/* Middle Columns: Rekap / Monitor Mode */}
      {mode === "rekap" && (
        <>
          {beforeRegMonths.length > 0 && (() => {
            const content = getBeforeRegContent(
              beforeRegMonths.length,
              studentData.tanggalDaftar,
              studentData.bulanMulaiSpp
            )
            return (
              <td
                colSpan={beforeRegMonths.length}
                className="px-1 py-3 text-center align-middle whitespace-nowrap"
              >
                <div
                  title={`Belum Masuk Periode SPP (Mulai ${formatRegisterMonthYear(studentData.tanggalDaftar, studentData.bulanMulaiSpp)})`}
                  className="mx-auto h-6 rounded-lg bg-gradient-to-b from-slate-100/70 to-slate-200/80 dark:from-slate-900/40 dark:to-slate-950/40 border border-dashed border-slate-300/60 dark:border-slate-700/50 flex items-center justify-center gap-1 px-1.5 select-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.07),inset_0_-0.5px_0_rgba(255,255,255,0.6)] dark:shadow-[inset_1.5px_1.5px_3.5px_rgba(0,0,0,0.45)] hover:scale-[1.005] transition-transform w-full overflow-hidden"
                >
                  {content.showIcon && (
                    <UserRoundX className="w-2.5 h-2.5 shrink-0 text-slate-400/80 dark:text-slate-600/70" />
                  )}
                  {content.label && (
                    <span className="text-[8.5px] text-slate-400/80 dark:text-muted-foreground/50 font-bold tracking-wider truncate">
                      {content.label}
                    </span>
                  )}
                </div>
              </td>
            )
          })()}

          {activeMonths.map(({ index }) => {
            const classStatus = getStudentClassStatusInMonth(studentData, selectedYear, index, studentData.kelas)
            const isReg = isRegistrationMonth(
              index,
              selectedYear,
              studentData.tanggalDaftar,
              studentData.bulanMulaiSpp
            )
            const isLunas = studentData.pembayaran[index] === 1 || isReg
            const isOverdue = !isLunas && isMonthOverdue(index, selectedYear)

            return (
              <td key={index} className="px-0.5 py-3 text-center w-9 whitespace-nowrap">
                <div className="flex items-center justify-center">
                  {classStatus.isCuti ? (
                    <div
                      title="Cuti Studi"
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 dark:from-amber-600 dark:to-orange-600 border-t border-l border-white/40 dark:border-white/10 border-r border-b border-black/15 shadow-[1px_1px_3px_rgba(245,158,11,0.3),_inset_0_1.5px_2px_rgba(255,255,255,0.4)] dark:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform"
                    />
                  ) : (classStatus.isLulusSystem || classStatus.isGraduatedFromClass) ? (
                    <div
                      title={`Lulus (${classStatus.graduatedFromNama || studentData.kelas || "Studi"})`}
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 dark:from-purple-600 dark:to-indigo-800 text-white flex items-center justify-center border-t border-l border-white/40 dark:border-white/10 border-r border-b border-black/15 shadow-[1px_1px_3px_rgba(147,51,234,0.3),_inset_0_1.5px_2px_rgba(255,255,255,0.4)] dark:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform"
                    >
                      <GraduationCap className="w-3 h-3 text-white" />
                    </div>
                  ) : classStatus.isKeluarSystem ? (
                    <div
                      title="Keluar / Berhenti Studi"
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-rose-600 to-red-700 text-white flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 shadow-[1px_1px_3px_rgba(225,29,72,0.3)] hover:scale-105 transition-transform text-[8px] font-black"
                    >
                      K
                    </div>
                  ) : isLunas ? (
                    <div
                      title={isReg ? "Lunas (Pendaftaran)" : "Lunas"}
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 dark:from-emerald-500 dark:to-emerald-700 border-t border-l border-white/40 dark:border-white/10 border-r border-b border-black/15 shadow-[1px_1px_3px_rgba(16,185,129,0.25),_inset_0_1.5px_2px_rgba(255,255,255,0.4)] dark:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform"
                    />
                  ) : isOverdue ? (
                    <div
                      title="Menunggak SPP"
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-rose-500 to-red-600 dark:from-rose-600 dark:to-red-700 border-t border-l border-white/40 dark:border-white/10 border-r border-b border-black/15 shadow-[1px_1px_3px_rgba(225,29,72,0.3),_inset_0_1.5px_2px_rgba(255,255,255,0.4)] dark:shadow-[1px_1px_2px_rgba(0,0,0,0.3)] hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div
                      title="Belum Bayar"
                      className="w-5.5 h-5.5 rounded-full bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 border-t border-l border-white/80 dark:border-white/8 border-r border-b border-black/8 dark:border-black/30 shadow-[1px_1px_3px_rgba(148,163,184,0.25),inset_0_1.5px_2px_rgba(255,255,255,0.65)] dark:shadow-[1px_1px_2px_rgba(0,0,0,0.35),inset_0_1px_2px_rgba(255,255,255,0.04)] hover:scale-105 transition-transform"
                    />
                  )}
                </div>
              </td>
            )
          })}

          <td className="pl-6 pr-2 py-3 text-center whitespace-nowrap">
            <span
              className={`inline-flex items-center justify-center text-[10px] px-2.5 py-0.5 rounded-full border ${getStatusBadgeStyle(totalPaidCount)}`}
            >
              {totalPaidCount}/12 Lunas
            </span>
          </td>
        </>
      )}

      {/* Middle Columns: Tunggakan Mode */}
      {mode === "tunggakan" && (
        <>
          <td className="px-3 py-3 w-36 whitespace-nowrap text-center">
            <span className={`inline-flex items-center justify-center text-[10px] px-2.5 py-0.5 rounded-full border font-black ${getOverdueBadge(entry?.overdueMonthCount ?? 0)}`}>
              {entry?.overdueMonthCount ?? 0} Bulan
            </span>
          </td>

          <td className="px-3 pr-6 py-3 w-64 max-w-[260px] whitespace-nowrap">
            <span 
              onClick={(e) => {
                if (onDetailClick && entry) {
                  e.stopPropagation()
                  onDetailClick(entry)
                }
              }}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold bg-rose-500/10 text-rose-700 dark:text-rose-300 hover:bg-rose-500/20 dark:hover:bg-rose-500/30 border border-rose-500/20 px-2.5 py-1 rounded-lg select-none max-w-full shadow-xs overflow-hidden cursor-pointer transition-colors"
              title="Klik untuk melihat rincian bulan tunggakan"
            >
              <Calendar className="w-3 h-3 text-rose-500 shrink-0" />
              <span className="truncate">{monthRangeText}</span>
            </span>
          </td>

          <td className="px-3 py-3 w-40 whitespace-nowrap">
            <span className="text-sm font-black text-foreground">
              {formatRupiah(entry?.estimatedNominal ?? 0)}
            </span>
          </td>
        </>
      )}

      {/* Aksi */}
      <td className="px-3 py-3 w-32 text-center whitespace-nowrap">
        {((mode === "rekap" && unpaidMonthIndices.length > 0 && studentData.whatsapp) ||
          (mode === "tunggakan" && studentData.whatsapp)) ? (
          <Button
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              onRemind()
            }}
            className="group rounded-md border !border-emerald-500/20 hover:!border-emerald-600 dark:hover:!border-emerald-500 !bg-emerald-500/10 hover:!bg-emerald-600 dark:hover:!bg-emerald-500 !text-emerald-600 dark:!text-emerald-400 hover:!text-white hover:!shadow-sm hover:!shadow-emerald-500/20 active:scale-95 transition-all duration-200 h-6.5 px-2 text-[9px] font-black gap-1 mx-auto"
          >
            <IconWhatsApp className="w-3 h-3 !text-emerald-600 dark:!text-emerald-400 group-hover:!text-white transition-colors shrink-0" />
            <span>Remind</span>
          </Button>
        ) : (
          <span className="text-[10px] text-muted-foreground italic select-none">—</span>
        )}
      </td>
    </tr>
  )
})

