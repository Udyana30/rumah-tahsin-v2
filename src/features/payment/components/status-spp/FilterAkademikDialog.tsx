"use client"

import * as React from "react"
import { BookOpen, FolderGit2, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SelectItem } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FilterButton, FilterSelect } from "@/components/ui/filter-controls"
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

  const filteredKelompokOptions = React.useMemo(() => {
    if (tempKelas === "semua") return kelompokList
    return kelompokList.filter((k) => k.kelasId === tempKelas)
  }, [kelompokList, tempKelas])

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
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelas</label>
            <FilterSelect
              value={tempKelas}
              onValueChange={setTempKelas}
              placeholder="Pilih Kelas"
              icon={<BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />}
              width="w-full"
            >
              <SelectItem value="semua" className="text-xs">Semua Kelas</SelectItem>
              {kelasList.filter((k) => k.aktif).map((k) => (
                <SelectItem key={k.id} value={k.id} className="text-xs">{k.nama}</SelectItem>
              ))}
            </FilterSelect>
          </div>

          {/* Kelompok Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelompok</label>
            <FilterSelect
              value={tempKelompok}
              onValueChange={setTempKelompok}
              placeholder="Pilih Kelompok"
              icon={<FolderGit2 className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
              width="w-full"
            >
              <SelectItem value="semua" className="text-xs">Semua Kelompok</SelectItem>
              {filteredKelompokOptions.map((k) => (
                <SelectItem key={k.id} value={k.id} className="text-xs">{k.nama}</SelectItem>
              ))}
            </FilterSelect>
          </div>

          {/* Periode Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Periode</label>
            <FilterSelect
              value={tempPeriode}
              onValueChange={setTempPeriode}
              placeholder="Pilih Periode"
              icon={<Layers className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
              width="w-full"
            >
              <SelectItem value="semua" className="text-xs">Semua Periode</SelectItem>
              {periodeList.map((p) => (
                <SelectItem key={p.id} value={p.id} className="text-xs">{p.nama}</SelectItem>
              ))}
            </FilterSelect>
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
