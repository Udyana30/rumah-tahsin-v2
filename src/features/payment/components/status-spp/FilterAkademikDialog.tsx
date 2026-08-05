"use client"

import * as React from "react"
import { BookOpen, FolderGit2, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FilterButton } from "@/components/ui/filter-controls"
import { SearchableSelect, SearchableSelectOption } from "@/components/ui/searchable-select"
import { Kelas, Kelompok, Periode } from "../../types"

interface FilterAkademikDialogProps {
  selectedKelas: string
  selectedKelompok: string
  selectedPeriode: string
  onApply: (kelas: string, kelompok: string, periode: string) => void
  kelasList: Kelas[]
  kelompokList: Kelompok[]
  periodeList: Periode[]
}

export function FilterAkademikDialog({
  selectedKelas,
  selectedKelompok,
  selectedPeriode,
  onApply,
  kelasList,
  kelompokList,
  periodeList,
}: FilterAkademikDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [tempKelas, setTempKelas] = React.useState(selectedKelas)
  const [tempKelompok, setTempKelompok] = React.useState(selectedKelompok)
  const [tempPeriode, setTempPeriode] = React.useState(selectedPeriode)

  // Sync state when dialog opens
  React.useEffect(() => {
    if (open) {
      setTempKelas(selectedKelas)
      setTempKelompok(selectedKelompok)
      setTempPeriode(selectedPeriode)
    }
  }, [open, selectedKelas, selectedKelompok, selectedPeriode])

  // Reset tempKelompok if tempKelas changes and current tempKelompok doesn't belong to it
  React.useEffect(() => {
    if (tempKelas !== "semua" && tempKelompok !== "semua") {
      const exists = kelompokList.some(
        (k) => k.id === tempKelompok && k.kelasId === tempKelas
      )
      if (!exists) {
        setTempKelompok("semua")
      }
    }
  }, [tempKelas, kelompokList, tempKelompok])

  const filteredKelompokList = React.useMemo(() => {
    if (tempKelas === "semua") return kelompokList
    return kelompokList.filter((k) => k.kelasId === tempKelas)
  }, [kelompokList, tempKelas])

  const kelasOptions: SearchableSelectOption[] = React.useMemo(() => {
    const opts = [{ value: "semua", label: "Semua Kelas" }]
    kelasList.filter((k) => k.aktif).forEach((k) => opts.push({ value: k.id, label: k.nama }))
    return opts
  }, [kelasList])

  const kelompokOptions: SearchableSelectOption[] = React.useMemo(() => {
    const opts = [{ value: "semua", label: "Semua Kelompok" }]
    filteredKelompokList.forEach((k) => opts.push({ value: k.id, label: k.nama }))
    return opts
  }, [filteredKelompokList])

  const periodeOptions: SearchableSelectOption[] = React.useMemo(() => {
    const opts = [{ value: "semua", label: "Semua Periode" }]
    periodeList.forEach((p) => opts.push({ value: p.id, label: p.nama }))
    return opts
  }, [periodeList])

  const hasActiveFilter = selectedKelas !== "semua" || selectedKelompok !== "semua" || selectedPeriode !== "semua"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <FilterButton
          icon={<Layers className="w-3.5 h-3.5 text-primary" />}
          label="Filter Akademik"
          active={hasActiveFilter}
        />
      </DialogTrigger>
      <DialogContent size="sm" className="bg-[#f0f2f8]/95 dark:bg-[#161b25]/95 border-border/15 max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xs font-black uppercase tracking-wider text-primary">
            Filter Akademik
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Class Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-primary" /> Kelas
            </label>
            <SearchableSelect
              options={kelasOptions}
              value={tempKelas}
              onValueChange={setTempKelas}
              placeholder="Pilih Kelas"
              searchPlaceholder="Cari kelas..."
              threshold={15}
            />
          </div>

          {/* Kelompok Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <FolderGit2 className="w-3.5 h-3.5 text-amber-500" /> Kelompok
            </label>
            <SearchableSelect
              options={kelompokOptions}
              value={tempKelompok}
              onValueChange={setTempKelompok}
              placeholder="Pilih Kelompok"
              searchPlaceholder="Cari kelompok..."
              threshold={15}
            />
          </div>

          {/* Periode Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-emerald-500" /> Periode
            </label>
            <SearchableSelect
              options={periodeOptions}
              value={tempPeriode}
              onValueChange={setTempPeriode}
              placeholder="Pilih Periode"
              searchPlaceholder="Cari periode..."
              threshold={15}
            />
          </div>
        </div>

        <div className="flex justify-between items-center mt-2 pt-4 border-t border-border/10">
          <Button
            variant="ghost"
            onClick={() => {
              setTempKelas("semua")
              setTempKelompok("semua")
              setTempPeriode("semua")
            }}
            className="text-xs font-bold text-muted-foreground hover:text-foreground h-8.5 rounded-lg"
          >
            Reset Filter
          </Button>
          <Button
            onClick={() => {
              onApply(tempKelas, tempKelompok, tempPeriode)
              setOpen(false)
            }}
            className="text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground h-8.5 rounded-lg px-4"
          >
            Terapkan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
