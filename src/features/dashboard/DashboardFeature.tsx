"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { Loader2 } from "lucide-react"
import { useDashboardStats } from "./hooks/useDashboardStats"
import { useWhatsAppSettings } from "./hooks/useWhatsAppSettings"
import { DashboardHeaderFilter } from "./components/DashboardHeaderFilter"
import { TotalSiswaCard, PemasukanSppCard, PendaftarBaruCard, VerifikasiSppCard } from "./components/StatsCard"
import { FinancialRecapChart } from "./components/FinancialRecapChart"
import { SppStatusChart } from "./components/SppStatusChart"
import { PemantauanSppTable } from "./components/PemantauanSppTable"
import { RegistrationPeriodChart } from "./components/RegistrationPeriodChart"
import { RecentRegistrantsCard } from "./components/RecentRegistrantsCard"
import { INDO_MONTHS_SHORT } from "@/utils/date-utils"

export function DashboardFeature() {
  const { data: session } = useSession()
  const user = session?.user
  
  const currentYear = new Date().getFullYear()
  const currentMonthShort = INDO_MONTHS_SHORT[new Date().getMonth()]

  const [selectedYear, setSelectedYear] = React.useState(currentYear.toString())
  // Initial month filter defaults to current real-time month short string (e.g., "Jul")
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthShort)

  // Fetch stats and WhatsApp configurations using custom SWR hooks
  const { stats, isLoading: statsLoading } = useDashboardStats(selectedYear, selectedMonth)
  const { waConfig } = useWhatsAppSettings()

  const isBendahara = user?.role === "bendahara"

  if (statsLoading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <div className="relative flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
        </div>
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">
          Memuat Data Dashboard
        </div>
      </div>
    )
  }

  if (!stats) return null

  return (
    <div className="relative w-full space-y-8" data-testid="dashboard-page">
      {/* Background Ambience decoration */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

      {/* Title Header with interactive dropdown filters */}
      <DashboardHeaderFilter
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
      />

      {/* Main content grid */}
      <div className={`space-y-8 transition-all duration-300 ${statsLoading ? "opacity-60 saturate-50 blur-[0.2px]" : "opacity-100"}`}>
        
        {/* Metric Cards Grid */}
        <div className={`grid grid-cols-1 gap-6 ${isBendahara ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <TotalSiswaCard stats={stats} selectedMonth={selectedMonth} />
          {isBendahara && <PemasukanSppCard stats={stats} selectedMonth={selectedMonth} />}
          
          {isBendahara ? (
            <div className="flex flex-col gap-6">
              <PendaftarBaruCard stats={stats} selectedMonth={selectedMonth} isBendahara={isBendahara} />
              <VerifikasiSppCard stats={stats} selectedMonth={selectedMonth} />
            </div>
          ) : (
            <PendaftarBaruCard stats={stats} selectedMonth={selectedMonth} isBendahara={isBendahara} />
          )}
        </div>

        {/* Charts & Tables (Khusus Admin) */}
        {!isBendahara && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <RegistrationPeriodChart data={stats.rekapPendaftaranPeriode} />
            <RecentRegistrantsCard data={stats.pendaftarTerbaruList} />
          </div>
        )}

        {/* Charts & Tables (Khusus Bendahara / Role yang melihat keuangan) */}
        {isBendahara && (
          <>
            {/* Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <FinancialRecapChart data={stats.rekapKeuangan} selectedYear={selectedYear} />
              <SppStatusChart data={stats.statusSPP} />
            </div>

            {/* Arrears/Tunggakan Table */}
            <PemantauanSppTable tunggakan={stats.tunggakan} waConfig={waConfig} />
          </>
        )}
      </div>
    </div>
  )
}
