import * as React from "react"
import { Calendar, Filter } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { INDO_MONTHS_SHORT, INDO_MONTHS_LONG } from "@/utils/date-utils"

interface DashboardHeaderFilterProps {
  selectedYear: string
  setSelectedYear: (year: string) => void
  selectedMonth: string
  setSelectedMonth: (month: string) => void
}

export function DashboardHeaderFilter({
  selectedYear,
  setSelectedYear,
  selectedMonth,
  setSelectedMonth
}: DashboardHeaderFilterProps) {
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonthIdx = now.getMonth() // 0-indexed (e.g. 7 for August)

  const YEARS: string[] = []
  for (let y = 2024; y <= currentYear; y++) {
    YEARS.push(y.toString())
  }

  // Determine if selected year is current or future year
  const isCurrentYear = parseInt(selectedYear, 10) >= currentYear

  // Filter available months up to current real-time month if selected year is current year
  const availableMonths = React.useMemo(() => {
    const months = INDO_MONTHS_SHORT.map((val: string, idx: number) => ({
      value: val,
      label: INDO_MONTHS_LONG[idx],
      index: idx
    }))

    if (isCurrentYear) {
      return months.filter((m) => m.index <= currentMonthIdx)
    }
    return months
  }, [isCurrentYear, currentMonthIdx])

  // Ensure selectedMonth doesn't point to a future month when changing year
  React.useEffect(() => {
    if (isCurrentYear && selectedMonth !== "semua") {
      const selectedIdx = INDO_MONTHS_SHORT.indexOf(selectedMonth)
      if (selectedIdx > currentMonthIdx) {
        setSelectedMonth(INDO_MONTHS_SHORT[currentMonthIdx])
      }
    }
  }, [selectedYear, isCurrentYear, selectedMonth, currentMonthIdx, setSelectedMonth])

  const MONTHS = [
    { value: "semua", label: `Semua Bulan (Jan - ${INDO_MONTHS_SHORT[isCurrentYear ? currentMonthIdx : 11]})` },
    ...availableMonths
  ]

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-border/10">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="dashboard-title">
          Dashboard
        </h1>
        <p className="text-xs text-muted-foreground">
          Ringkasan eksekutif aktivitas akademik dan keuangan.
        </p>
      </div>

      <div className="flex items-center gap-2.5 p-1 rounded-xl bg-background border border-border/15 shadow-outset">
        <div className="flex items-center gap-1.5 pl-2.5">
          <Calendar className="w-4 h-4 text-primary" />
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-24 h-8 text-xs border-none bg-transparent shadow-none hover:bg-foreground/5 rounded-lg focus:ring-0">
              <SelectValue placeholder="Tahun" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-border/30">
              {YEARS.map((y) => (
                <SelectItem key={y} value={y} className="text-xs rounded-lg">
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="h-4 w-px bg-border/20" />
        <div className="flex items-center gap-1.5 pl-1">
          <Filter className="w-4 h-4 text-primary" />
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-40 h-8 text-xs border-none bg-transparent shadow-none hover:bg-foreground/5 rounded-lg focus:ring-0">
              <SelectValue placeholder="Bulan" />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-border/30">
              {MONTHS.map((m) => (
                <SelectItem key={m.value} value={m.value} className="text-xs rounded-lg">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
