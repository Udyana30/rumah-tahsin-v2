"use client"

import * as React from "react"
import { 
  Search, RefreshCw, BookOpen, Layers, 
  UserCheck, ArrowUpDown, LayoutGrid, List, 
  ChevronLeft, ChevronRight, UserMinus, Filter, Printer
} from "lucide-react"
import { useStudents } from "./hooks/useStudents"
import { StudentListItem } from "./components/StudentListItem"
import { StudentCard } from "./components/StudentCard"
import { StudentDetailModal } from "./components/StudentDetailModal"
import { StudentPrintDialog } from "./components/StudentPrintDialog"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { SearchableSelect, SearchableSelectOption } from "@/components/ui/searchable-select"
import { Student } from "./types"
import { motion, AnimatePresence } from "framer-motion"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Pagination } from "@/components/ui/pagination"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"

export function StudentListFeature() {
  // Persisted State Management (F-02 SSOT)
  const { filters, setFilter } = usePersistedFilters({
    routeKey: "/students",
    defaults: {
      q: "",
      filtersOpen: false,
      period: "all",
      classId: "all",
      groupId: "all",
      status: "all",
      sort: "newest",
      view: "list",
      page: 1,
      limit: 30,
    },
    pageKey: "page",
    preservePageKeys: ["filtersOpen", "view"],
  })

  const [draftSearch, setDraftSearch] = React.useState<string | null>(null)
  const submittedSearch = filters.q
  const search = draftSearch ?? submittedSearch
  const setSearch = React.useCallback(
    (val: string) => {
      if (val === "" && submittedSearch !== "") {
        setDraftSearch(null)
        setFilter("q", "")
      } else {
        setDraftSearch(val)
      }
    },
    [submittedSearch, setFilter]
  )

  const showFilters = Boolean(filters.filtersOpen)
  const selectedPeriod = filters.period
  const selectedClassId = filters.classId
  const selectedGroupId = filters.groupId
  const selectedStatus = filters.status
  const sortBy = filters.sort
  const viewMode: "list" | "card" = filters.view === "card" ? "card" : "list"
  const [selectedStudent, setSelectedStudent] = React.useState<Student | null>(null)
  const [showPrintModal, setShowPrintModal] = React.useState(false)

  const page = filters.page
  const limit = filters.limit

  const setShowFilters = React.useCallback(
    (val: React.SetStateAction<boolean>) => {
      const nextVal = typeof val === "function" ? val(showFilters) : val
      setFilter("filtersOpen", nextVal)
    },
    [setFilter, showFilters]
  )
  const setSelectedPeriod = React.useCallback((v: string) => setFilter("period", v), [setFilter])
  const setSelectedClassId = React.useCallback((v: string) => setFilter("classId", v), [setFilter])
  const setSelectedGroupId = React.useCallback((v: string) => setFilter("groupId", v), [setFilter])
  const setSelectedStatus = React.useCallback((v: string) => setFilter("status", v), [setFilter])
  const setSortBy = React.useCallback((v: string) => setFilter("sort", v), [setFilter])
  const setViewMode = React.useCallback((v: "list" | "card") => setFilter("view", v), [setFilter])
  const setPage = React.useCallback((v: number) => setFilter("page", v), [setFilter])
  const setLimit = React.useCallback((v: number) => setFilter("limit", v), [setFilter])

  const handleSearchSubmit = (val: string) => {
    setDraftSearch(null)
    setFilter("q", val)
  }

  // Fetch server-side paginated data using SWR
  const { 
    students, 
    total,
    uniquePeriods,
    classes, 
    groups, 
    waConfig, 
    isLoading, 
    updateStudent, 
    mutate 
  } = useStudents({
    page,
    limit,
    q: submittedSearch,
    periode: selectedPeriod,
    kelasId: selectedClassId,
    kelompokId: selectedGroupId,
    status: selectedStatus,
    sortBy
  })

  // Filter groups dropdown based on selected class
  const filteredGroupsDropdown = React.useMemo(() => {
    if (selectedClassId === "all") return groups
    return groups.filter((g) => g.kelasId === selectedClassId)
  }, [selectedClassId, groups])

  const classSelectOptions: SearchableSelectOption[] = React.useMemo(() => {
    const opts = [{ value: "all", label: "Semua Kelas" }]
    classes.forEach((c) => opts.push({ value: c.id, label: c.nama }))
    return opts
  }, [classes])

  const groupSelectOptions: SearchableSelectOption[] = React.useMemo(() => {
    const opts = [{ value: "all", label: "Semua Kelompok" }]
    filteredGroupsDropdown.forEach((g) => opts.push({ value: g.id, label: g.nama }))
    return opts
  }, [filteredGroupsDropdown])



  // Render Control Panel / Filters Menu
  const renderFilters = (isInsideUnifiedCard: boolean) => {
    return (
      <div className="flex flex-col gap-2.5 w-full">
        {/* Row 1: Search & Controls (Filter Toggle & View Toggle) */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between w-full">
          <FilterSearchInput
            value={search}
            onValueChange={setSearch}
            onSearch={handleSearchSubmit}
            placeholder="Cari siswa (nama atau NIS)... (Tekan Enter)"
            containerClassName="w-full md:flex-1"
          />

          <div className="flex items-center gap-2 shrink-0 select-none">
            <Button
              variant={showFilters ? "default" : "outline"}
              onClick={() => setShowFilters(!showFilters)}
              className={`rounded-xl h-9.5 text-xs font-bold gap-1.5 px-3.5 shadow-sm transition-all duration-200 ${
                showFilters 
                  ? "bg-primary text-primary-foreground border-transparent hover:bg-primary/90" 
                  : "border-border/15 bg-card text-foreground hover:bg-foreground/5"
              }`}
            >
              <Filter className="w-3.5 h-3.5" /> Filter
            </Button>

            <TactileTabs
              tabs={[
                {
                  id: "list",
                  label: <List className="w-4 h-4" />,
                  testId: "toggle-view-list"
                },
                {
                  id: "card",
                  label: <LayoutGrid className="w-4 h-4" />,
                  testId: "toggle-view-grid"
                }
              ]}
              activeTab={viewMode}
              onChange={(id) => setViewMode(id as "list" | "card")}
              layoutId="studentViewModeIndicator"
            />
          </div>
        </div>

        {/* Conditional Expandable Row 2: Select Filters */}
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden flex flex-col gap-2.5 w-full select-none"
            >
              {/* Divider */}
              <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 w-full pb-1">
                {/* Periode */}
                <div>
                  <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                    <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-[10px] sm:text-xs shadow-sm">
                      <div className="flex items-center w-full min-w-0 mr-1">
                        <CalendarIcon className="w-4 h-4 mr-1.5 text-primary shrink-0" />
                        <span className="truncate text-left flex-1">
                          <SelectValue placeholder="Periode" />
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                      <SelectItem value="all" className="text-xs">Semua Periode</SelectItem>
                      {uniquePeriods.map((p) => (
                        <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Kelas */}
                <div>
                  <SearchableSelect
                    options={classSelectOptions}
                    value={selectedClassId}
                    onValueChange={(val) => {
                      setSelectedClassId(val)
                      setSelectedGroupId("all")
                    }}
                    placeholder="Semua Kelas"
                    searchPlaceholder="Cari kelas..."
                    threshold={15}
                  />
                </div>

                {/* Kelompok */}
                <div>
                  <SearchableSelect
                    options={groupSelectOptions}
                    value={selectedGroupId}
                    onValueChange={setSelectedGroupId}
                    placeholder="Semua Kelompok"
                    searchPlaceholder="Cari kelompok..."
                    threshold={15}
                  />
                </div>

                {/* Status */}
                <div>
                  <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                    <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-[10px] sm:text-xs shadow-sm">
                      <div className="flex items-center w-full min-w-0 mr-1">
                        <UserCheck className="w-4 h-4 mr-1.5 text-purple-500 shrink-0" />
                        <span className="truncate text-left flex-1">
                          <SelectValue placeholder="Status" />
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                      <SelectItem value="all" className="text-xs">Semua Status</SelectItem>
                      <SelectItem value="Aktif" className="text-xs">Aktif</SelectItem>
                      <SelectItem value="Cuti" className="text-xs">Cuti</SelectItem>
                      <SelectItem value="Lulus" className="text-xs">Lulus</SelectItem>
                      <SelectItem value="Keluar" className="text-xs">Keluar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Sorting */}
                <div>
                  <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-[10px] sm:text-xs shadow-sm font-bold">
                      <div className="flex items-center w-full min-w-0 mr-1">
                        <ArrowUpDown className="w-4 h-4 mr-1.5 text-pink-500 shrink-0" />
                        <span className="truncate text-left flex-1">
                          <SelectValue placeholder="Urutkan" />
                        </span>
                      </div>
                    </SelectTrigger>
                    <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                      <SelectItem value="newest" className="text-xs">Terbaru Daftar</SelectItem>
                      <SelectItem value="oldest" className="text-xs">Terlama Daftar</SelectItem>
                      <SelectItem value="name-asc" className="text-xs">Nama (A-Z)</SelectItem>
                      <SelectItem value="name-desc" className="text-xs">Nama (Z-A)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  }



  return (
    <div className="relative w-full space-y-6" data-testid="siswa-page">
      {/* Decorative background blurs */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-border/10">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="siswa-title">
            Data Siswa
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
            Manajemen master data seluruh siswa Rumah Tahsin Al Fatih.
          </p>
        </div>

        {/* Header Right Tools: Refresh, Print Report & Total Count Badge */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto justify-between sm:justify-end">
          <Button
            variant="outline"
            onClick={() => mutate()}
            className="rounded-xl border-border/15 bg-card/60 backdrop-blur-sm text-foreground hover:bg-foreground/5 gap-1.5 text-xs font-bold h-9.5 shadow-sm shrink-0"
          >
            <RefreshCw className="w-4 h-4" /> Segarkan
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

          {/* Count Badge */}
          <div className="flex items-center gap-1.5 bg-[#ebedf3] dark:bg-[#131722] px-3 h-9.5 rounded-xl border border-black/5 dark:border-white/5 shadow-[inset_1px_1px_2.5px_#cfd4df,inset_-1px_-1px_2.5px_#ffffff] dark:shadow-[inset_1px_1px_2.5px_#0a0d13,inset_-1px_-1px_2.5px_#1e2433] text-xs font-black shrink-0 whitespace-nowrap select-none">
            <span className="bg-amber-500 text-white font-mono text-[11px] h-5 px-1.5 flex items-center justify-center rounded-lg shadow-sm border border-amber-500/20">
              {total}
            </span>
            <span className="text-muted-foreground text-[10px] uppercase tracking-wider font-extrabold">Siswa</span>
          </div>
        </div>
      </div>

      {/* Main Layout Views */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32">
          <LoadingSpinner label="Memuat Data Siswa" size="md" />
        </div>
      ) : (
        <div className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            {viewMode === "list" ? (
              /* LIST VIEW: One Single Unified Card Background */
              <motion.div
                key="list-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none flex flex-col transition-all duration-300"
              >
                {/* Filter Controls Header */}
                <div className="p-4 w-full">
                  {renderFilters(true)}
                </div>

                {/* Clean Divider */}
                <div className="px-4 pb-3">
                  <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
                </div>

                {/* Table Container */}
                <div className="overflow-x-auto relative">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 select-none">
                        {["NIS", "Nama", "Kelas", "Kelompok", "Status", "Periode", "Aksi"].map((h) => (
                          <th 
                            key={h} 
                            className={`px-6 py-3.5 text-[10px] font-black text-muted-foreground uppercase tracking-wider ${
                              h === "Aksi" ? "text-right" : "text-left"
                            }`}
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {students.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="text-center py-24 text-xs font-black text-muted-foreground">
                            <UserMinus className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                            {search ? "Tidak ditemukan data siswa yang cocok." : "Belum ada siswa terdaftar."}
                          </td>
                        </tr>
                      ) : (
                        students.map((s) => (
                          <StudentListItem
                            key={s.nis}
                            student={s}
                            waTemplate={waConfig?.templates?.siswa_kontak}
                            onDetailClick={() => setSelectedStudent(s)}
                          />
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination controls inside the unified card */}
                {total > 0 && (
                  <Pagination
                    page={page}
                    total={total}
                    limit={limit}
                    onPageChange={setPage}
                    onLimitChange={(newLimit) => {
                      setLimit(newLimit)
                      setPage(1)
                    }}
                  />
                )}
              </motion.div>
            ) : (
              /* CARD VIEW: Top Filter Card + Cards Grid */
              <motion.div
                key="card-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="space-y-6"
              >
                {/* Standalone Filter Card */}
                <div className="bg-card text-card-foreground p-4 rounded-2xl border-0 shadow-sm overflow-hidden select-none">
                  {renderFilters(false)}
                </div>
                  {/* Cards Grid */}
                  {students.length === 0 ? (
                    <div className="border border-dashed border-border/15 rounded-2xl bg-card/5 py-24 text-center">
                      <UserMinus className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                      <p className="text-xs font-bold text-muted-foreground">
                        {search ? "Tidak ditemukan data siswa yang cocok." : "Belum ada siswa terdaftar."}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {students.map((s) => (
                        <StudentCard
                          key={s.nis}
                          student={s}
                          waTemplate={waConfig?.templates?.siswa_kontak}
                          onDetailClick={() => setSelectedStudent(s)}
                        />
                      ))}
                    </div>
                  )}

                  {/* Pagination controls below the cards grid */}
                  {total > 0 && (
                    <Pagination
                      page={page}
                      total={total}
                      limit={limit}
                      onPageChange={setPage}
                      onLimitChange={(newLimit) => {
                        setLimit(newLimit)
                        setPage(1)
                      }}
                    />
                  )}
                </motion.div>
            )}
            </AnimatePresence>
          </div>
      )}

      {/* Details View/Edit Dialog Modal */}
      <StudentDetailModal
        isOpen={!!selectedStudent}
        onClose={() => setSelectedStudent(null)}
        student={selectedStudent}
        kelasList={classes}
        groups={groups}
        onSaveSuccess={() => {
          setSelectedStudent(null)
          mutate()
        }}
        onRefreshList={() => {
          mutate()
        }}
        updateStudent={updateStudent}
      />

      {/* Print Report Modal (F-09) */}
      <StudentPrintDialog
        open={showPrintModal}
        onOpenChange={setShowPrintModal}
        classes={classes}
        groups={groups}
      />
    </div>
  )
}

// Inline Helper SVG Calendar Icon
function CalendarIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  )
}


