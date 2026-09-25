"use client"

import * as React from "react"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ShieldCheck, BookOpen, Calendar, ArrowUpDown } from "lucide-react"

interface RegistrantFilterToolbarProps {
  search: string
  onSearchChange: (v: string) => void
  selectedStatus: string
  onStatusChange: (v: string) => void
  selectedClassId: string
  onClassIdChange: (v: string) => void
  selectedPeriodId: string
  onPeriodIdChange: (v: string) => void
  sortBy: string
  onSortByChange: (v: string) => void
  safeClasses: any[]
  safePeriodes: any[]
}

export function RegistrantFilterToolbar({
  search,
  onSearchChange,
  selectedStatus,
  onStatusChange,
  selectedClassId,
  onClassIdChange,
  selectedPeriodId,
  onPeriodIdChange,
  sortBy,
  onSortByChange,
  safeClasses,
  safePeriodes
}: RegistrantFilterToolbarProps) {
  return (
    <div className="p-4 w-full">
      <div className="flex flex-col xl:flex-row gap-3 items-center justify-between w-full">
        {/* Search Bar */}
        <FilterSearchInput
          value={search}
          onValueChange={onSearchChange}
          placeholder="Cari nama atau ID..."
          containerClassName="w-full xl:max-w-[420px]"
        />

        {/* Filters Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full xl:flex-1">
          {/* Status Select Filter */}
          <Select value={selectedStatus} onValueChange={onStatusChange}>
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <div className="flex items-center gap-1.5 truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="semua">Semua Status</SelectItem>
              <SelectItem value="Menunggu_Pembayaran">Menunggu Pembayaran</SelectItem>
              <SelectItem value="Follow_Up">Follow Up</SelectItem>
              <SelectItem value="Menunggu_Verifikasi">Menunggu Verifikasi</SelectItem>
              <SelectItem value="Disetujui">Disetujui</SelectItem>
              <SelectItem value="Ditolak">Ditolak</SelectItem>
              <SelectItem value="Siswa_Aktif">Siswa Aktif</SelectItem>
            </SelectContent>
          </Select>

          {/* Class Select Filter */}
          <Select value={selectedClassId} onValueChange={onClassIdChange}>
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <div className="flex items-center gap-1.5 truncate">
                <BookOpen className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="semua">Semua Kelas</SelectItem>
              {safeClasses.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Period Select Filter */}
          <Select value={selectedPeriodId} onValueChange={onPeriodIdChange}>
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <div className="flex items-center gap-1.5 truncate">
                <Calendar className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="semua">Semua Periode</SelectItem>
              {safePeriodes.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Sort Order Filter */}
          <Select value={sortBy} onValueChange={onSortByChange}>
            <SelectTrigger className="rounded-xl border-border/15 bg-card text-xs h-9.5">
              <div className="flex items-center gap-1.5 truncate">
                <ArrowUpDown className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-card border-border/15 text-xs">
              <SelectItem value="newest">Terbaru</SelectItem>
              <SelectItem value="oldest">Terlama</SelectItem>
              <SelectItem value="name-asc">Nama (A-Z)</SelectItem>
              <SelectItem value="name-desc">Nama (Z-A)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
