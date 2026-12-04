"use client"

import * as React from "react"
import axios from "axios"
import { RefreshCw, Printer } from "lucide-react"
import { toast } from "sonner"
import { useRegistrants } from "../hooks/useRegistrants"
import { useRegistrantFilters } from "../hooks/useRegistrantFilters"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { RegistrantStatsCards } from "./RegistrantStatsCards"
import { RegistrantPrintDialog } from "./RegistrantPrintDialog"
import { RegistrantFilterToolbar } from "./list/RegistrantFilterToolbar"
import { RegistrantTable } from "./list/RegistrantTable"
import { RegistrantEditDialog } from "./details/RegistrantEditDialog"
import { Pagination } from "@/components/ui/pagination"
import { Registrant } from "../types"

export function RegistrantListFeature() {
  const { registrants, classes, periodes, isLoading, updateRegistrantFormData, mutate } = useRegistrants()

  const filterProps = useRegistrantFilters({
    registrants,
    classes,
    periodes
  })

  // Print modal state
  const [showPrintModal, setShowPrintModal] = React.useState(false)

  // Lazy edit modal state (hanya fetch detail satu pendaftar saat tombol Edit diklik)
  const [editingTarget, setEditingTarget] = React.useState<Registrant | null>(null)
  const [loadingEditId, setLoadingEditId] = React.useState<string | null>(null)
  const [savingEdit, setSavingEdit] = React.useState(false)

  const handleOpenEdit = React.useCallback(async (row: Registrant) => {
    setLoadingEditId(row.id)
    try {
      const res = await axios.get<Registrant>(`/api/registrants/${row.id}`)
      setEditingTarget(res.data)
    } catch {
      toast.error("Gagal memuat data formulir pendaftar")
    } finally {
      setLoadingEditId(null)
    }
  }, [])

  const handleSaveEdit = React.useCallback(
    async (nextFormData: Record<string, unknown>) => {
      if (!editingTarget) return
      setSavingEdit(true)
      try {
        await updateRegistrantFormData(editingTarget.id, nextFormData)
        toast.success("Data formulir pendaftar berhasil diperbarui!")
        setEditingTarget(null)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "Gagal memperbarui data formulir"
        toast.error(message)
      } finally {
        setSavingEdit(false)
      }
    },
    [editingTarget, updateRegistrantFormData]
  )

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <h1 className="text-[22px] font-black leading-tight tracking-tight text-foreground">
            Pendaftaran
          </h1>
          <p className="text-sm text-muted-foreground font-medium leading-relaxed">
            Kelola pengajuan pendaftaran dari calon siswa.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button
            onClick={() => {
              filterProps.setPage(1)
              mutate()
            }}
            disabled={isLoading}
            variant="outline"
            className="bg-card hover:bg-foreground/5 border border-border/15 text-foreground rounded-xl gap-2 font-bold text-xs h-9.5 px-3.5 shadow-sm flex items-center justify-center shrink-0 active:translate-y-[1px]"
            title="Segarkan Data"
          >
            <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setShowPrintModal(true)}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-black text-xs h-9.5 px-4 shadow-md shrink-0 active:translate-y-[1px] cursor-pointer"
          >
            <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
              <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
            </div>
            <span>Cetak Laporan</span>
          </Button>
        </div>
      </div>

      <div className="relative w-full space-y-6">
        {/* Decorative Background Blurs */}
        <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

        {/* Dynamic Neumorphic Stats Cards */}
        <RegistrantStatsCards statsList={filterProps.statsList} />

        {/* Unified Table and Search Area */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-32">
            <LoadingSpinner label="Memuat Data Pendaftaran" size="md" />
          </div>
        ) : (
          <div className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none transition-all duration-300">
            {/* Top Filter Toolbar */}
            <RegistrantFilterToolbar
              search={filterProps.search}
              onSearchChange={filterProps.setSearch}
              selectedStatus={filterProps.selectedStatus}
              onStatusChange={filterProps.setSelectedStatus}
              selectedClassId={filterProps.selectedClassId}
              onClassIdChange={filterProps.setSelectedClassId}
              selectedPeriodId={filterProps.selectedPeriodId}
              onPeriodIdChange={filterProps.setSelectedPeriodId}
              sortBy={filterProps.sortBy}
              onSortByChange={filterProps.setSortBy}
              safeClasses={filterProps.safeClasses}
              safePeriodes={filterProps.safePeriodes}
            />

            {/* Clean Divider */}
            <div className="px-4 pb-3">
              <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
            </div>

            {/* Registrants Table */}
            <RegistrantTable
              registrants={filterProps.paginatedRegistrants}
              onEdit={handleOpenEdit}
              editingRegistrantId={loadingEditId}
            />

            {/* Pagination Controls */}
            {filterProps.filteredAndSortedRegistrants.length > 0 && (
              <Pagination
                page={filterProps.page}
                total={filterProps.filteredAndSortedRegistrants.length}
                limit={filterProps.limit}
                onPageChange={filterProps.setPage}
                onLimitChange={(newLimit) => {
                  filterProps.setLimit(newLimit)
                  filterProps.setPage(1)
                }}
              />
            )}
          </div>
        )}
      </div>

      {/* Print Setup Modal Popup */}
      <RegistrantPrintDialog
        open={showPrintModal}
        onOpenChange={setShowPrintModal}
        registrants={filterProps.safeRegistrants}
        classes={filterProps.safeClasses}
        periodes={filterProps.safePeriodes}
        mutate={mutate}
      />

      {/* Lazy Edit Formulir Modal (F-10) */}
      {editingTarget && (
        <RegistrantEditDialog
          key={editingTarget.id}
          open={!!editingTarget}
          onOpenChange={(open) => {
            if (!open) setEditingTarget(null)
          }}
          registrant={editingTarget}
          classes={filterProps.safeClasses}
          onSubmit={handleSaveEdit}
          loading={savingEdit}
        />
      )}
    </div>
  )
}
