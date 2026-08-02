"use client"

import * as React from "react"
import { Search, GraduationCap, Layers, Check, Loader2, Info } from "lucide-react"
import { PublicClassOption, PublicGroupOption, PublicStudentSearchResult } from "../types/spp.types"
import { FilterSelect } from "@/components/ui/filter-controls"
import { SearchInput } from "@/components/ui/input"
import { SelectItem } from "@/components/ui/select"

import { StudentAvatar } from "@/components/student-avatar"
import { LoadingSpinner } from "@/components/loading-spinner"

interface SppSearchSectionProps {
  kelasList: PublicClassOption[]
  selectedKelasId: string
  onSelectKelas: (kelasId: string) => void
  kelompokList: PublicGroupOption[]
  selectedKelompokId: string
  onSelectKelompok: (kelompokId: string) => void
  searchQuery: string
  onSearchQueryChange: (query: string) => void
  searchResults: PublicStudentSearchResult[]
  isSearching: boolean
  selectedStudent: PublicStudentSearchResult | null
  onSelectStudent: (student: PublicStudentSearchResult) => void
}

export function SppSearchSection({
  kelasList,
  selectedKelasId,
  onSelectKelas,
  kelompokList,
  selectedKelompokId,
  onSelectKelompok,
  searchQuery,
  onSearchQueryChange,
  searchResults,
  isSearching,
  selectedStudent,
  onSelectStudent
}: SppSearchSectionProps) {
  return (
    <div className="bg-card rounded-2xl shadow-outset p-5 sm:p-6 space-y-5 transition-all duration-300 border border-border/60 dark:border-white/15">
      {/* Header Title */}
      <div className="flex items-center gap-3 border-b border-border/40 pb-3.5">
        <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
          <Search className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-xs sm:text-sm font-black text-foreground">Cari Data Siswa</h2>
          <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
            Pilih Kelas dan Kelompok Belajar untuk menampilkan daftar siswa.
          </p>
        </div>
      </div>

      {/* Reusable FilterSelect Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 1. Kelas FilterSelect */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider block">
            1. Pilih Kelas Induk
          </label>
          <FilterSelect
            value={selectedKelasId}
            onValueChange={onSelectKelas}
            placeholder="Pilih Kelas Induk..."
            icon={<GraduationCap className="w-3.5 h-3.5 text-primary shrink-0" />}
            width="w-full"
            active={!!selectedKelasId}
          >
            {kelasList.map((k) => (
              <SelectItem
                key={k.id}
                value={k.id}
                extraRight={
                  <span className="text-[10px] group-data-[state=checked]:text-white/90 text-muted-foreground font-normal">
                    Rp {k.biaya.toLocaleString("id-ID")}/Bln
                  </span>
                }
              >
                {k.nama}
              </SelectItem>
            ))}
          </FilterSelect>
        </div>

        {/* 2. Kelompok FilterSelect */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider block">
            2. Pilih Kelompok Belajar
          </label>
          <FilterSelect
            value={selectedKelompokId}
            onValueChange={onSelectKelompok}
            placeholder={selectedKelasId ? "Pilih Kelompok..." : "Pilih kelas dahulu"}
            icon={<Layers className="w-3.5 h-3.5 text-primary shrink-0" />}
            width="w-full"
            active={!!selectedKelompokId}
            disabled={!selectedKelasId}
          >
            {kelompokList.map((g) => (
              <SelectItem
                key={g.id}
                value={g.id}
                extraRight={
                  <span className="text-[10px] font-bold transition-all group-data-[state=checked]:text-white group-data-[state=checked]:bg-white/25 group-data-[state=checked]:px-2 group-data-[state=checked]:py-0.5 group-data-[state=checked]:rounded-md text-muted-foreground/80">
                    {g.jumlahSiswa ?? 0} Siswa
                  </span>
                }
              >
                {g.nama}
              </SelectItem>
            ))}
          </FilterSelect>
        </div>
      </div>

      {/* Subtle SearchInput (only shown when group is selected) */}
      {selectedKelasId && selectedKelompokId && (
        <div className="space-y-1 pt-1 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">
              Filter Nama / NIS Siswa
            </label>
            {searchQuery && (
              <span className="text-[10px] font-bold text-primary">
                Fokus pencarian aktif
              </span>
            )}
          </div>
          <SearchInput
            value={searchQuery}
            onValueChange={onSearchQueryChange}
            placeholder="Cari nama atau NIS siswa..."
            containerClassName="w-full"
          />
        </div>
      )}

      {/* Guidance Banners / Student List */}
      <div className="border-t border-border/40 pt-4">
        {!selectedKelasId ? (
          <div className="py-6 text-center text-xs font-semibold text-muted-foreground/70 flex items-center justify-center gap-2 bg-muted/20 rounded-xl border border-dashed border-border/40">
            <Info className="w-4 h-4 text-primary shrink-0" />
            <span>Silakan pilih kelas terlebih dahulu untuk melanjutkan.</span>
          </div>
        ) : !selectedKelompokId ? (
          <div className="py-6 text-center text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-2 bg-amber-500/10 rounded-xl border border-amber-500/20">
            <Info className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Silakan pilih kelompok belajar untuk memuat daftar siswa.</span>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                Daftar Siswa Terdaftar ({searchResults.length})
              </span>
              {isSearching && <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />}
            </div>

            {isSearching && searchResults.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center">
                <LoadingSpinner label="Memuat data siswa..." size="sm" />
              </div>
            ) : searchResults.length === 0 ? (
              <div className="py-8 text-center text-xs font-medium text-muted-foreground bg-muted/10 rounded-xl border border-border/20">
                Tidak ada siswa aktif terdaftar pada kelompok dan kriteria pencarian ini.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[320px] overflow-y-auto pr-1 custom-scrollbar">
                {searchResults.map((student) => {
                  const isSelected = selectedStudent?.nis === student.nis
                  return (
                    <button
                      key={student.nis}
                      type="button"
                      onClick={() => onSelectStudent(student)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border-primary/40 shadow-xs"
                          : "bg-background border-border/40 hover:border-primary/40 hover:bg-primary/5"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 pr-2">
                        <StudentAvatar nama={student.nama} size="sm" />
                        <div className="min-w-0">
                          <div className="text-xs font-black text-foreground truncate">{student.nama}</div>
                          <div className="text-[10px] font-mono font-medium text-muted-foreground mt-0.5 truncate">
                            NIS: {student.nis}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all shrink-0 ${
                          isSelected
                            ? "bg-primary border-primary text-white shadow-xs"
                            : "border-border/60 text-transparent"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
