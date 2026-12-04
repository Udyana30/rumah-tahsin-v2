"use client"

import * as React from "react"
import { useSWRConfig } from "swr"
import { RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { usePayments } from "./hooks/usePayments"
import { StatusSppTab } from "./components/StatusSppTab"
import { PembayaranTerbaruTab } from "./components/PembayaranTerbaruTab"
import { RiwayatAuditTab } from "./components/RiwayatAuditTab"
import { IconSppStatus, IconPaymentVerification, IconPaymentAudit } from "@/components/icons"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"
import { cn } from "@/lib/utils"

type TabId = "spp" | "verifikasi" | "audit"
const VALID_TABS: readonly TabId[] = ["spp", "verifikasi", "audit"]

export function PaymentListFeature() {
  const { filters: tabFilters, setFilter: setTabFilter } = usePersistedFilters({
    routeKey: "/payments",
    defaults: { tab: "spp" },
  })
  const activeTab: TabId = VALID_TABS.includes(tabFilters.tab as TabId)
    ? (tabFilters.tab as TabId)
    : "spp"
  const setActiveTab = React.useCallback(
    (nextTab: TabId) => setTabFilter("tab", nextTab),
    [setTabFilter]
  )
  const [isRefreshing, setIsRefreshing] = React.useState(false)
  const { mutate: globalMutate } = useSWRConfig()

  // Fetch pending payments count for badge display
  const { payments: pendingPayments, mutate: refreshPending } = usePayments({ status: "Menunggu" })
  const pendingCount = pendingPayments.length

  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await Promise.all([
        refreshPending(),
        globalMutate((key) => true, undefined, { revalidate: true })
      ])
    } finally {
      setTimeout(() => setIsRefreshing(false), 500)
    }
  }

  const tabs = React.useMemo(() => [
    {
      id: "spp",
      label: (
        <span className="flex items-center gap-1.5 justify-center">
          {activeTab === "spp" && <IconSppStatus className="w-3.5 h-3.5 shrink-0" />}
          Status SPP
        </span>
      ),
      testId: "tab-status-spp",
    },
    {
      id: "verifikasi",
      label: (
        <span className="flex items-center gap-1.5 justify-center">
          {activeTab === "verifikasi" && <IconPaymentVerification className="w-3.5 h-3.5 shrink-0" />}
          Verifikasi
          {pendingCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[9px] font-black leading-none">
              {pendingCount}
            </span>
          )}
        </span>
      ),
      testId: "tab-pembayaran-verifikasi",
    },
    {
      id: "audit",
      label: (
        <span className="flex items-center gap-1.5 justify-center">
          {activeTab === "audit" && <IconPaymentAudit className="w-3.5 h-3.5 shrink-0" />}
          Riwayat
        </span>
      ),
      testId: "tab-riwayat-audit",
    },
  ], [activeTab, pendingCount])

  return (
    <div className="space-y-6 animate-in fade-in duration-300" data-testid="keuangan-page">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            Administrasi Keuangan
          </h1>
          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
            Manajemen pembayaran dan verifikasi SPP siswa.
          </p>
        </div>

        {/* Right side: Refresh + TactileTabs */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={handleRefresh}
            disabled={isRefreshing}
            variant="outline"
            className="bg-card hover:bg-foreground/5 border border-border/15 text-foreground rounded-xl gap-2 font-bold text-xs h-9.5 px-3.5 shadow-sm flex items-center justify-center shrink-0 active:translate-y-[1px]"
            title="Segarkan Data Halaman Keuangan"
            data-testid="btn-refresh-keuangan"
          >
            <RefreshCw className={cn("w-4 h-4 text-muted-foreground transition-transform", isRefreshing && "animate-spin")} />
            Refresh
          </Button>

          <TactileTabs
            tabs={tabs}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(id as TabId)}
            layoutId="keuanganTabIndicator"
            fullWidth={true}
            className="w-[420px]"
          />
        </div>
      </div>

      {/* Tab content */}
      <div className="relative w-full">
        {/* Decorative background blurs */}
        <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

        {activeTab === "spp" && <StatusSppTab />}
        {activeTab === "verifikasi" && <PembayaranTerbaruTab />}
        {activeTab === "audit" && <RiwayatAuditTab />}
      </div>
    </div>
  )
}
