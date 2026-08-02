"use client"

import * as React from "react"
import { Calendar } from "lucide-react"
import { Button } from "@/components/ui/button"
import { SelectItem } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { FilterButton, FilterSelect } from "@/components/ui/filter-controls"

interface RentangWaktuDialogProps {
  selectedYear: number
  startMonth: number
  endMonth: number
  onApply: (year: number, startMonth: number, endMonth: number) => void
  INDO_MONTHS_SHORT: string[]
  INDO_MONTHS_LONG: string[]
}

const currentYear = new Date().getFullYear()
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i)

export function RentangWaktuDialog({
  selectedYear,
  startMonth,
  endMonth,
  onApply,
  INDO_MONTHS_SHORT,
  INDO_MONTHS_LONG,
}: RentangWaktuDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [tempYear, setTempYear] = React.useState(selectedYear)
  const [tempStartMonth, setTempStartMonth] = React.useState(startMonth)
  const [tempEndMonth, setTempEndMonth] = React.useState(endMonth)

  // Sync state when dialog opens
  React.useEffect(() => {
    if (open) {
      setTempYear(selectedYear)
      setTempStartMonth(startMonth)
      setTempEndMonth(endMonth)
    }
  }, [open, selectedYear, startMonth, endMonth])

  const defaultYear = new Date().getFullYear()
  const hasActiveFilter = selectedYear !== defaultYear || startMonth !== 1 || endMonth !== 12

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <FilterButton
          icon={<Calendar className="w-3.5 h-3.5 text-pink-500" />}
          label="Rentang Waktu"
          active={hasActiveFilter}
        />
      </DialogTrigger>
      <DialogContent size="sm" className="bg-[#f0f2f8]/95 dark:bg-[#161b25]/95 border-border/15 max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xs font-black uppercase tracking-wider text-pink-500">
            Rentang Waktu SPP
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Year Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Tahun</label>
            <FilterSelect
              value={String(tempYear)}
              onValueChange={(v) => setTempYear(parseInt(v, 10))}
              placeholder="Tahun"
              icon={<Calendar className="w-3.5 h-3.5 text-pink-500 shrink-0" />}
              width="w-full"
            >
              {YEARS.map((y) => (
                <SelectItem key={y} value={String(y)} className="text-xs">{y}</SelectItem>
              ))}
            </FilterSelect>
          </div>

          {/* Start Month */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Bulan Mulai</label>
            <FilterSelect
              value={String(tempStartMonth)}
              onValueChange={(v) => {
                const val = parseInt(v, 10)
                setTempStartMonth(val)
                if (tempEndMonth < val) {
                  setTempEndMonth(val)
                }
              }}
              placeholder="Pilih Bulan Mulai"
              icon={<Calendar className="w-3.5 h-3.5 text-pink-500/70 shrink-0" />}
              width="w-full"
            >
              {INDO_MONTHS_SHORT.map((m, idx) => (
                <SelectItem key={idx} value={String(idx + 1)} className="text-xs">
                  {INDO_MONTHS_LONG[idx]}
                </SelectItem>
              ))}
            </FilterSelect>
          </div>

          {/* End Month */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Bulan Selesai</label>
            <FilterSelect
              value={String(tempEndMonth)}
              onValueChange={(v) => setTempEndMonth(parseInt(v, 10))}
              placeholder="Pilih Bulan Selesai"
              icon={<Calendar className="w-3.5 h-3.5 text-pink-500/70 shrink-0" />}
              width="w-full"
            >
              {INDO_MONTHS_SHORT.map((m, idx) => (
                <SelectItem
                  key={idx}
                  value={String(idx + 1)}
                  className="text-xs"
                  disabled={idx + 1 < tempStartMonth}
                >
                  {INDO_MONTHS_LONG[idx]}
                </SelectItem>
              ))}
            </FilterSelect>
          </div>
        </div>

        <div className="flex justify-between items-center mt-2 pt-4 border-t border-border/10">
          <Button
            variant="ghost"
            onClick={() => {
              setTempYear(new Date().getFullYear())
              setTempStartMonth(1)
              setTempEndMonth(12)
            }}
            className="text-xs font-bold text-muted-foreground hover:text-foreground h-8.5 rounded-lg"
          >
            Reset Rentang
          </Button>
          <Button
            onClick={() => {
              onApply(tempYear, tempStartMonth, tempEndMonth)
              setOpen(false)
            }}
            className="text-xs font-bold bg-pink-500 hover:bg-pink-600 text-white h-8.5 rounded-lg px-4"
          >
            Terapkan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
