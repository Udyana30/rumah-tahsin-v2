"use client"

import * as React from "react"
import { Calendar, Filter } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Kelas, Kelompok } from "@/features/payment/types"
import { ReportFilterState } from "../types"

const BULAN_OPT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]

interface ReportFilterBarProps {
  filters: ReportFilterState
  onFilterChange: (newFilters: Partial<ReportFilterState>) => void
  kelasList: Kelas[]
  kelompokList: Kelompok[]
  isLoading?: boolean
}

export function ReportFilterBar({
  filters,
  onFilterChange,
  kelasList,
  kelompokList,
  isLoading
}: ReportFilterBarProps) {
  // Generate year options from 2022 to currentYear + 1
  const currentYear = new Date().getFullYear()
  const yearOptions: number[] = []
  for (let y = 2022; y <= currentYear + 1; y++) {
    yearOptions.push(y)
  }

  // Filter available end months based on selected start month
  const availableEndMonths = React.useMemo(() => {
    const idxAwal = BULAN_OPT.indexOf(filters.bulanAwal)
    return idxAwal !== -1 ? BULAN_OPT.slice(idxAwal) : BULAN_OPT
  }, [filters.bulanAwal])

  // Deduplicate class options by name
  const uniqueClasses = React.useMemo(() => {
    const seen = new Set<string>()
    return kelasList.filter((k) => {
      if (seen.has(k.nama)) return false
      seen.add(k.nama)
      return true
    })
  }, [kelasList])

  // Deduplicate group options by name
  const uniqueGroups = React.useMemo(() => {
    const seen = new Set<string>()
    return kelompokList.filter((g) => {
      if (seen.has(g.nama)) return false
      seen.add(g.nama)
      return true
    })
  }, [kelompokList])

  return (
    <div className="p-4 w-full select-none">
      {/* Filters Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 w-full">
        
        {/* 1. Tahun Filter */}
        <div>
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-rose-500" /> Tahun
          </label>
          <Select
            value={String(filters.tahun)}
            onValueChange={(v) => onFilterChange({ tahun: Number(v) })}
          >
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 2. Bulan Awal Filter */}
        <div>
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-rose-500" /> Bulan Awal
          </label>
          <Select
            value={filters.bulanAwal}
            onValueChange={(val) => {
              const idxAwal = BULAN_OPT.indexOf(val)
              const idxAkhir = BULAN_OPT.indexOf(filters.bulanAkhir)
              if (idxAkhir < idxAwal) {
                onFilterChange({ bulanAwal: val, bulanAkhir: val })
              } else {
                onFilterChange({ bulanAwal: val })
              }
            }}
          >
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              {BULAN_OPT.map((b) => (
                <SelectItem key={b} value={b}>{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 3. Bulan Akhir Filter */}
        <div>
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            <Calendar className="w-3 h-3 text-rose-500" /> Bulan Akhir
          </label>
          <Select
            value={filters.bulanAkhir}
            onValueChange={(val) => onFilterChange({ bulanAkhir: val })}
          >
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              {availableEndMonths.map((b) => (
                <SelectItem key={b} value={b}>{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 4. Kelas Filter */}
        <div>
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-rose-500" /> Kelas
          </label>
          <Select
            value={filters.kelas}
            onValueChange={(val) => onFilterChange({ kelas: val, kelompok: "semua" })}
          >
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="semua">Semua Kelas</SelectItem>
              {uniqueClasses.map((k) => (
                <SelectItem key={k.nama} value={k.nama}>{k.nama}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 5. Kelompok Filter */}
        <div>
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1">
            <Filter className="w-3 h-3 text-rose-500" /> Kelompok
          </label>
          <Select
            value={filters.kelompok}
            onValueChange={(val) => onFilterChange({ kelompok: val })}
            disabled={filters.kelas === "semua"}
          >
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="semua">Semua Kelompok</SelectItem>
              {uniqueGroups.map((g) => (
                <SelectItem key={g.nama} value={g.nama}>{g.nama}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

      </div>
    </div>
  )
}
