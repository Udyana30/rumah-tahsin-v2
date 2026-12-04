"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { motion, AnimatePresence } from "framer-motion"
import { usePublicSpp } from "./hooks/usePublicSpp"
import { SppSearchSection } from "./components/SppSearchSection"
import { SppStudentSummaryCard } from "./components/SppStudentSummaryCard"
import { SppMonthStatusGrid } from "./components/SppMonthStatusGrid"
import { SppHistorySection } from "./components/SppHistorySection"
import { SppPaymentForm } from "./components/SppPaymentForm"
import { SppSuccessView } from "./components/SppSuccessView"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { LoadingSpinner } from "@/components/loading-spinner"
import { IconUserSwitch } from "@/components/icons"
import { cn } from "@/lib/utils"
import { Sun, Moon, CreditCard, History, RefreshCw } from "lucide-react"

export function SppPublicFeature() {
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [isSearchOpen, setIsSearchOpen] = React.useState<boolean>(true)
  const [activeTab, setActiveTab] = React.useState<string>("payment")

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const isDark = resolvedTheme === "dark"

  const {
    kelasList,
    selectedKelasId,
    kelompokList,
    selectedKelompokId,
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    selectedStudent,
    paymentStatus,
    rekeningList,
    isLoadingDetails,
    isRefreshing,
    referenceYear,
    yearOptions,
    selectedYear,
    setSelectedYear,
    paymentYear,
    setPaymentYear,
    selectedMonths,
    buktiFile,
    buktiPath,
    formResetNonce,
    pengirim,
    setPengirim,
    catatan,
    setCatatan,
    isSubmitting,
    isUploading,
    uploadProgress,
    successData,
    waConfirmed,
    unpaidMonthsList,
    monthStatusDetails,
    priorUnpaidInfo,

    handleSelectKelas,
    handleSelectKelompok,
    handleSelectStudent,
    handleRefreshStudent,
    handleUploadBukti,
    toggleMonthSelection,
    handleSubmitPayment,
    handleWaConfirm,
    handlePayAgain,
    setSelectedStudent
  } = usePublicSpp()

  // Collapse search section & reset to payment tab when student is selected
  React.useEffect(() => {
    if (selectedStudent) {
      setIsSearchOpen(false)
      setActiveTab("payment")
    } else {
      setIsSearchOpen(true)
    }
  }, [selectedStudent])

  const tabsConfig = React.useMemo(
    () => [
      {
        id: "payment",
        label: (
          <span className="flex items-center gap-1.5">
            {activeTab === "payment" && <CreditCard className="w-3.5 h-3.5 shrink-0" />}
            <span>Pembayaran SPP</span>
          </span>
        ),
      },
      {
        id: "history",
        label: (
          <span className="flex items-center gap-1.5">
            {activeTab === "history" && <History className="w-3.5 h-3.5 shrink-0" />}
            <span>Riwayat Transaksi</span>
          </span>
        ),
      },
    ],
    [activeTab]
  )

  return (
    <div className="min-h-screen bg-background text-foreground p-3 sm:p-6 md:p-10 font-sans selection:bg-primary selection:text-white transition-colors duration-300">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Header - Glassmorphism Pink */}
        <header className="relative overflow-hidden rounded-2xl p-4 sm:p-5 text-white transition-all duration-300 shadow-md">
          {/* Glassmorphism pink background - EXACT COPY FROM sidebar.tsx */}
          <div className="absolute inset-0 z-0 pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-r from-rose-400/90 via-rose-300/85 to-pink-400/90 dark:from-rose-900/75 dark:via-pink-950/70 dark:to-slate-900/80" />
            <div className="absolute inset-0 backdrop-blur-2xl" />
            <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/35 to-transparent dark:from-white/8" />
            <div className="absolute top-0 right-0 bottom-0 w-px bg-white/30 dark:bg-white/8" />
            <div className="absolute -top-8 -left-8 w-48 h-48 rounded-full bg-rose-300/40 dark:bg-rose-700/20 blur-3xl" />
            <div className="absolute inset-0 rounded-2xl border border-white/25 dark:border-white/10" />
          </div>

          {/* Content */}
          <div className="relative z-10 flex items-center justify-between gap-3 min-w-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center font-black text-sm sm:text-base text-white shadow-md shrink-0">
                RT
              </div>
              <div className="min-w-0 leading-tight">
                <h1 className="text-xs sm:text-sm font-black text-white tracking-tight truncate">
                  Rumah Tahsin Al Fatih
                </h1>
                {/* 1. Subtitle non-capslock */}
                <p className="text-[9px] sm:text-[10px] text-white/85 font-semibold capitalize tracking-wide truncate">
                  Portal Pembayaran SPP Publik
                </p>
              </div>
            </div>

            {/* Dark Mode Toggle button */}
            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(isDark ? "light" : "dark")}
                className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl cursor-pointer bg-white/10 hover:bg-white/25 active:bg-white/15 border border-white/20 hover:border-white/35 text-white transition-all duration-150 active:scale-90 shadow-xs"
                title={isDark ? "Mode Terang" : "Mode Gelap"}
                aria-label="Toggle Tema"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-amber-300" />
                ) : (
                  <Moon className="h-4 w-4 text-white/80" />
                )}
              </button>
            )}
          </div>
        </header>

        {/* 3. Smooth Collapsible Search Section */}
        <AnimatePresence initial={false}>
          {isSearchOpen && (
            <motion.div
              key="search-section-wrapper"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="p-1.5 -mx-1.5 -mt-1.5 mb-6 rounded-2xl"
            >
              <SppSearchSection
                kelasList={kelasList}
                selectedKelasId={selectedKelasId}
                onSelectKelas={handleSelectKelas}
                kelompokList={kelompokList}
                selectedKelompokId={selectedKelompokId}
                onSelectKelompok={handleSelectKelompok}
                searchQuery={searchQuery}
                onSearchQueryChange={setSearchQuery}
                searchResults={searchResults}
                isSearching={isSearching}
                selectedStudent={selectedStudent}
                onSelectStudent={handleSelectStudent}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Indicator when fetching student payment status */}
        {isLoadingDetails && (
          <div className="py-12 text-center bg-card rounded-2xl border border-border/60 dark:border-white/15 shadow-outset flex flex-col items-center justify-center">
            <LoadingSpinner label="Memuat rincian data pembayaran siswa..." size="md" />
          </div>
        )}

        {/* Selected Student Details Section */}
        {selectedStudent && !isLoadingDetails && (
          <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
            {/* Student Profile Card & 4. Ganti Siswa Badge Trigger */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">
                  Profil Siswa Terpilih
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsSearchOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card dark:bg-[#161c28] border border-primary/30 text-primary font-bold text-xs shadow-xs hover:bg-primary/10 transition-all cursor-pointer select-none active:scale-95"
                  >
                    <IconUserSwitch className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span>{isSearchOpen ? "Sembunyikan Pencarian" : "Ganti Siswa"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRefreshStudent}
                    disabled={isRefreshing || isLoadingDetails}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card dark:bg-[#161c28] border border-primary/30 text-primary font-bold text-xs shadow-xs hover:bg-primary/10 transition-all cursor-pointer select-none active:scale-95 disabled:opacity-50"
                    title="Refresh Data Siswa"
                  >
                    <RefreshCw className={cn("w-3.5 h-3.5 text-primary shrink-0 transition-transform duration-500", isRefreshing && "animate-spin")} />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>
              <SppStudentSummaryCard student={selectedStudent} />
            </div>

            {/* Success View Screen (After submitting payment) */}
            {successData ? (
              <SppSuccessView
                student={selectedStudent}
                successData={successData}
                waConfirmed={waConfirmed}
                onWaConfirm={handleWaConfirm}
                onPayAgain={handlePayAgain}
              />
            ) : (
              /* 5. TactileTabs (2 Tabs: Pembayaran SPP & Riwayat Transaksi) */
              <div className="space-y-5">
                <TactileTabs
                  tabs={tabsConfig}
                  activeTab={activeTab}
                  onChange={setActiveTab}
                  fullWidth
                />

                {/* Tab 1: Pembayaran SPP (Form Pembayaran) */}
                {activeTab === "payment" && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <SppPaymentForm
                      student={selectedStudent}
                      rekeningList={rekeningList}
                      paymentYear={paymentYear}
                      onPaymentYearChange={setPaymentYear}
                      yearOptions={yearOptions}
                      unpaidMonthsList={unpaidMonthsList}
                      monthStatusDetails={monthStatusDetails}
                      priorUnpaidInfo={priorUnpaidInfo}
                      onViewHistory={() => setActiveTab("history")}
                      selectedMonths={selectedMonths}
                      onToggleMonth={toggleMonthSelection}
                      buktiFile={buktiFile}
                      buktiPath={buktiPath}
                      uploadResetKey={`${selectedStudent.nis}-${formResetNonce}`}
                      onUploadBukti={handleUploadBukti}
                      isUploading={isUploading}
                      uploadProgress={uploadProgress}
                      pengirim={pengirim}
                      onPengirimChange={setPengirim}
                      catatan={catatan}
                      onCatatanChange={setCatatan}
                      onSubmit={handleSubmitPayment}
                      isSubmitting={isSubmitting}
                    />
                  </div>
                )}

                {/* Tab 2: Riwayat Transaksi (Rekap Status SPP + Riwayat Transaksi) */}
                {activeTab === "history" && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    <SppMonthStatusGrid
                      student={selectedStudent}
                      studentTanggalDaftar={selectedStudent.tanggalDaftar}
                      studentBulanMulaiSpp={paymentStatus?.bulanMulaiSpp ?? selectedStudent.bulanMulaiSpp}
                      paymentStatus={paymentStatus}
                      referenceYear={referenceYear}
                      yearOptions={yearOptions}
                      selectedYear={selectedYear}
                      onYearChange={setSelectedYear}
                    />
                    <SppHistorySection payments={paymentStatus?.payments || []} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer info */}
        <footer className="text-center py-6 text-xs text-muted-foreground font-semibold">
          © {referenceYear} Rumah Tahsin Al Fatih. All rights reserved.
        </footer>
      </div>
    </div>
  )
}
