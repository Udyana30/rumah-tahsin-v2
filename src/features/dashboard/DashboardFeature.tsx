"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useDashboardStats } from "./hooks/useDashboardStats"
import { useWhatsAppSettings } from "./hooks/useWhatsAppSettings"
import { DashboardHeaderFilter, DashboardViewMode } from "./components/DashboardHeaderFilter"
import { TotalSiswaCard, PemasukanSppCard, PendaftarBaruCard, VerifikasiSppCard } from "./components/StatsCard"
import { FinancialRecapChart } from "./components/FinancialRecapChart"
import { SppStatusChart } from "./components/SppStatusChart"
import { PemantauanSppTable } from "./components/PemantauanSppTable"
import { RegistrationPeriodChart } from "./components/RegistrationPeriodChart"
import { GraduationDropoutChart } from "./components/GraduationDropoutChart"
import { RecentRegistrantsCard } from "./components/RecentRegistrantsCard"
import { MarketingSummaryCard } from "./components/MarketingSummaryCard"
import { INDO_MONTHS_SHORT } from "@/utils/date-utils"
import { usePersistedQueryState } from "@/hooks/usePersistedQueryState"

const VALID_DASHBOARD_MODES: readonly DashboardViewMode[] = ["pendaftaran", "pembayaran"]

export function DashboardFeature() {
  const { data: session } = useSession()
  const user = session?.user
  
  const currentYear = new Date().getFullYear()
  const currentMonthShort = INDO_MONTHS_SHORT[new Date().getMonth()]

  const [selectedYear, setSelectedYear] = React.useState(currentYear.toString())
  // Initial month filter defaults to current real-time month short string (e.g., "Jul")
  const [selectedMonth, setSelectedMonth] = React.useState(currentMonthShort)

  const isBendahara = user?.role === "bendahara"
  const isMasterAdminOrAdmin = user?.role === "master_admin" || user?.role === "admin" || user?.role === "superadmin" || user?.role === "owner" || !isBendahara

  // Default mode: bendahara -> pembayaran, admin/master_admin/owner -> persisted mode (or "pendaftaran")
  const [dashboardMode, setDashboardMode] = usePersistedQueryState<DashboardViewMode>(
    "dashboard_mode",
    "pendaftaran",
    VALID_DASHBOARD_MODES
  )

  // Fetch stats and WhatsApp configurations using custom SWR hooks
  const { stats, isLoading: statsLoading } = useDashboardStats(selectedYear, selectedMonth)
  const { waConfig } = useWhatsAppSettings()

  if (statsLoading && !stats) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <LoadingSpinner label="Memuat Data Dashboard..." size="md" />
      </div>
    )
  }

  if (!stats) return null

  // Determine active view mode
  const activeMode: DashboardViewMode = isBendahara ? "pembayaran" : dashboardMode

  return (
    <div className="relative w-full space-y-8" data-testid="dashboard-page">
      {/* Background Ambience decoration */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

      {/* Title Header with interactive dropdown filters & 3D Mode Switcher */}
      <DashboardHeaderFilter
        selectedYear={selectedYear}
        setSelectedYear={setSelectedYear}
        selectedMonth={selectedMonth}
        setSelectedMonth={setSelectedMonth}
        showModeToggle={isMasterAdminOrAdmin}
        mode={activeMode}
        setMode={setDashboardMode}
      />

      {/* Main content grid */}
      <div className={`space-y-8 transition-all duration-300 ${statsLoading ? "opacity-60 saturate-50 blur-[0.2px]" : "opacity-100"}`}>
        
        {/* Metric Cards Grid */}
        <div className={`grid grid-cols-1 gap-6 ${activeMode === "pembayaran" ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          <TotalSiswaCard stats={stats} selectedMonth={selectedMonth} />
          {activeMode === "pembayaran" && <PemasukanSppCard stats={stats} selectedMonth={selectedMonth} />}
          
          {activeMode === "pembayaran" ? (
            <div className="flex flex-col gap-6">
              <PendaftarBaruCard stats={stats} selectedMonth={selectedMonth} isBendahara={true} />
              <VerifikasiSppCard stats={stats} selectedMonth={selectedMonth} />
            </div>
          ) : (
            <PendaftarBaruCard stats={stats} selectedMonth={selectedMonth} isBendahara={false} />
          )}
        </div>

        {/* Charts & Tables for Pendaftaran Mode */}
        {activeMode === "pendaftaran" && (
          <div className="space-y-6">
            {/* Row 1: Grafik Pendaftaran di kiri, Summary Marketing di kanan */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <RegistrationPeriodChart data={stats.rekapPendaftaranPeriode} />
              <MarketingSummaryCard data={stats.marketingAttribution} />
            </div>

            {/* Row 2: Rekapitulasi Kelulusan & Santri Keluar di kiri, 10 Pendaftar Terbaru di kanan */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              <GraduationDropoutChart
                data={stats.rekapKelulusanPeriode}
                selectedYear={selectedYear}
              />
              <RecentRegistrantsCard data={stats.pendaftarTerbaruList} />
            </div>
          </div>
        )}

        {/* Charts & Tables for Pembayaran SPP Mode */}
        {activeMode === "pembayaran" && (
          <>
            {/* Visual Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <FinancialRecapChart data={stats.rekapKeuangan} selectedYear={selectedYear} />
              <SppStatusChart data={stats.statusSPP} />
            </div>

            {/* Arrears/Tunggakan Table */}
            <PemantauanSppTable
              tunggakan={stats.tunggakan}
              waConfig={waConfig}
              selectedYear={parseInt(selectedYear, 10)}
            />
          </>
        )}
      </div>
    </div>
  )
}

