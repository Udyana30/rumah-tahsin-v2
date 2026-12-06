"use client"

import * as React from "react"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { Plus, FolderGit2, RefreshCw, BookOpen, ArrowUpDown, LayoutGrid, List, Calendar, FileSpreadsheet, Layers } from "lucide-react"
import { LoadingSpinner } from "@/components/loading-spinner"
import { PageLayout } from "@/components/page-layout"
import { Badge } from "@/components/ui/badge"
import { useGroups } from "./hooks/useGroups"
import { GroupCard } from "./components/GroupCard"
import { GroupListItem } from "./components/GroupListItem"
import { GroupDialogCreate } from "./components/GroupDialogCreate"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatSchedule } from "@/utils/date-utils"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { Pagination } from "@/components/ui/pagination"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"

export function GroupListFeature() {
  const { data: session } = useSession()
  const { groups, classes, isLoading, mutate } = useGroups()
  
  const [createOpen, setCreateOpen] = React.useState(false)

  // Persisted Filter, Sorting & Pagination States (F-02 SSOT)
  const { filters, setFilter } = usePersistedFilters({
    routeKey: "/groups",
    defaults: {
      q: "",
      classId: "all",
      periodId: "all",
      quota: "all",
      sort: "newest",
      view: "grid",
      page: 1,
      limit: 30,
    },
    pageKey: "page",
    preservePageKeys: ["view"],
  })

  const search = filters.q
  const selectedClassId = filters.classId
  const selectedPeriodId = filters.periodId
  const quotaFilter = filters.quota
  const sortBy = filters.sort
  const viewMode: "grid" | "list" = filters.view === "list" ? "list" : "grid"
  const page = filters.page
  const limit = filters.limit

  const setSearch = React.useCallback((v: string) => setFilter("q", v), [setFilter])
  const setSelectedClassId = React.useCallback((v: string) => setFilter("classId", v), [setFilter])
  const setSelectedPeriodId = React.useCallback((v: string) => setFilter("periodId", v), [setFilter])
  const setQuotaFilter = React.useCallback((v: string) => setFilter("quota", v), [setFilter])
  const setSortBy = React.useCallback((v: string) => setFilter("sort", v), [setFilter])
  const setViewMode = React.useCallback((v: "grid" | "list") => setFilter("view", v), [setFilter])
  const setPage = React.useCallback((v: number) => setFilter("page", v), [setFilter])
  const setLimit = React.useCallback((v: number) => setFilter("limit", v), [setFilter])

  const user = session?.user
  const canManageGroup = user?.role === "master_admin" || user?.role === "admin"

  // Derive unique period options from loaded groups
  const availablePeriods = React.useMemo(() => {
    const map = new Map<string, string>()
    groups.forEach((g) => {
      if (g.periodeId && g.periode_nama) {
        map.set(g.periodeId, g.periode_nama)
      }
    })
    return Array.from(map.entries()).map(([id, nama]) => ({ id, nama }))
  }, [groups])

  // Process filters and sorting
  const filteredAndSortedGroups = React.useMemo(() => {
    let result = [...groups]

    // 1. Search Query
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter((g) => {
        const scheduleStr = formatSchedule(g.jadwal).toLowerCase()
        return (
          g.nama.toLowerCase().includes(q) ||
          (g.kelas_nama && g.kelas_nama.toLowerCase().includes(q)) ||
          (g.periode_nama && g.periode_nama.toLowerCase().includes(q)) ||
          scheduleStr.includes(q)
        )
      })
    }

    // 2. Class Filter
    if (selectedClassId !== "all") {
      result = result.filter((g) => g.kelasId === selectedClassId)
    }

    // 3. Period Filter
    if (selectedPeriodId !== "all") {
      result = result.filter((g) => g.periodeId === selectedPeriodId)
    }

    // 4. Quota/Capacity Filter
    if (quotaFilter !== "all") {
      result = result.filter((g) => {
        const count = g.siswa_count ?? g.siswa?.length ?? 0
        const isFull = count >= g.kapasitas
        return quotaFilter === "full" ? isFull : !isFull
      })
    }

    // 5. Sorting
    result.sort((a, b) => {
      const countA = a.siswa_count ?? a.siswa?.length ?? 0
      const countB = b.siswa_count ?? b.siswa?.length ?? 0
      
      switch (sortBy) {
        case "newest": {
          const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return tB - tA
        }
        case "oldest": {
          const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return tA - tB
        }
        case "most-students":
          return countB - countA
        case "fewest-students":
          return countA - countB
        case "name-asc":
          return a.nama.localeCompare(b.nama, undefined, { numeric: true })
        default:
          return 0
      }
    })

    return result
  }, [groups, search, selectedClassId, selectedPeriodId, quotaFilter, sortBy])

  // Memoized page slice for optimal rendering performance
  const paginatedGroups = React.useMemo(() => {
    const start = (page - 1) * limit
    return filteredAndSortedGroups.slice(start, start + limit)
  }, [filteredAndSortedGroups, page, limit])

  return (
    <div className="relative w-full" data-testid="kelompok-page">
      {/* Decorative gradient blur rings */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-amber-500/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />

      <PageLayout
        title="Kelompok Belajar"
        titleTestId="kelompok-title"
        titleBadge={
          <Badge
            variant="outline"
            title="Total kelompok belajar"
            className="gap-1.5 px-2.5 py-0.5 text-xs font-mono font-black bg-card/70 border-border/40 text-foreground shadow-xs"
          >
            <Layers className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{filteredAndSortedGroups.length}</span>
          </Badge>
        }
        subtitle="Kelola kelompok belajar kelas, batasi kapasitas kelas, dan tempatkan calon siswa baru secara otomatis maupun manual."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => mutate()}
              className="rounded-xl border-border/15 bg-card/60 backdrop-blur-sm text-foreground hover:bg-foreground/5 gap-1.5 text-xs font-bold h-9.5 shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Segarkan
            </Button>

            {canManageGroup && (
              <>
                <Button
                  asChild
                  variant="outline"
                  data-testid="btn-import-placement-kelompok"
                  className="rounded-xl border-primary/25 bg-primary/5 hover:bg-primary/10 text-primary gap-1.5 text-xs font-bold h-9.5 shrink-0 cursor-pointer"
                >
                  <Link href="/groups/import-placement">
                    <FileSpreadsheet className="w-4 h-4" />
                    <span className="hidden sm:inline">Impor Penempatan</span>
                    <span className="sm:hidden">Impor</span>
                  </Link>
                </Button>
                <Button
                  onClick={() => setCreateOpen(true)}
                  data-testid="btn-create-kelompok"
                  className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm text-xs font-bold h-9.5 shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Tambah Kelompok
                </Button>
              </>
            )}
          </>
        }
      >

      {/* Filters and Control panel */}
      <div className="bg-card text-card-foreground border-0 shadow-sm rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-center justify-between">
        
        {/* Search Input bar */}
        <FilterSearchInput
          value={search}
          onValueChange={setSearch}
          placeholder="Cari kelompok (nama, kelas, periode, jadwal)..."
          containerClassName="w-full lg:flex-1"
        />

        {/* Dynamic Filters dropdown container */}
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
          
          {/* Class Filter */}
          <div className="w-full sm:w-44">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-xs shadow-sm">
                <div className="flex items-center w-full min-w-0 mr-1">
                  <BookOpen className="w-4 h-4 mr-2 text-primary shrink-0" />
                  <span className="truncate text-left flex-1">
                    <SelectValue placeholder="Pilih Kelas" />
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                <SelectItem value="all" className="text-xs">Semua Kelas</SelectItem>
                {classes.map((c) => (
                  <SelectItem key={c.id} value={c.id} className="text-xs">{c.nama}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Period Filter */}
          <div className="w-full sm:w-44">
            <Select value={selectedPeriodId} onValueChange={setSelectedPeriodId}>
              <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-xs shadow-sm">
                <div className="flex items-center w-full min-w-0 mr-1">
                  <Calendar className="w-4 h-4 mr-2 text-amber-500 shrink-0" />
                  <span className="truncate text-left flex-1">
                    <SelectValue placeholder="Pilih Periode" />
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                <SelectItem value="all" className="text-xs">Semua Periode</SelectItem>
                {availablePeriods.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">{p.nama}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quota Availability Filter */}
          <div className="w-full sm:w-44">
            <Select value={quotaFilter} onValueChange={setQuotaFilter}>
              <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-xs shadow-sm">
                <div className="flex items-center w-full min-w-0 mr-1">
                  <FolderGit2 className="w-4 h-4 mr-2 text-amber-500 shrink-0" />
                  <span className="truncate text-left flex-1">
                    <SelectValue placeholder="Kapasitas" />
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                <SelectItem value="all" className="text-xs">Semua Kuota</SelectItem>
                <SelectItem value="available" className="text-xs">Kuota Tersedia</SelectItem>
                <SelectItem value="full" className="text-xs">Kuota Penuh</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Sorting */}
          <div className="w-full sm:w-44">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full rounded-xl border-border/15 bg-card h-9.5 text-xs shadow-sm">
                <div className="flex items-center w-full min-w-0 mr-1">
                  <ArrowUpDown className="w-4 h-4 mr-2 text-pink-500 shrink-0" />
                  <span className="truncate text-left flex-1">
                    <SelectValue placeholder="Urutkan" />
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                <SelectItem value="newest" className="text-xs">Terbaru Dibuat</SelectItem>
                <SelectItem value="oldest" className="text-xs">Terlama Dibuat</SelectItem>
                <SelectItem value="most-students" className="text-xs">Terbanyak Siswa</SelectItem>
                <SelectItem value="fewest-students" className="text-xs">Tersedikit Siswa</SelectItem>
                <SelectItem value="name-asc" className="text-xs">Nama (A-Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* View Mode Toggle using TactileTabs */}
          <TactileTabs
            tabs={[
              {
                id: "grid",
                label: <LayoutGrid className="w-4 h-4" />,
                testId: "toggle-view-grid"
              },
              {
                id: "list",
                label: <List className="w-4 h-4" />,
                testId: "toggle-view-list"
              }
            ]}
            activeTab={viewMode}
            onChange={(id) => setViewMode(id as "grid" | "list")}
            layoutId="groupViewModeIndicator"
          />

        </div>
      </div>

      {/* Grid List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32">
          <LoadingSpinner label="Memuat Kelompok Belajar..." size="md" />
        </div>
      ) : (
        <>
          {viewMode === "grid" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedGroups.map((g) => (
                <GroupCard key={g.id} kelompok={g} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {paginatedGroups.map((g) => (
                <GroupListItem key={g.id} kelompok={g} />
              ))}
            </div>
          )}

          {filteredAndSortedGroups.length === 0 && (
            <div className="border border-dashed border-border/15 rounded-2xl bg-card/5 py-24 text-center">
              <FolderGit2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-xs font-bold text-muted-foreground">
                {search ? "Tidak ditemukan kelompok yang cocok." : "Belum ada kelompok belajar terdaftar."}
              </p>
              {canManageGroup && !search && (
                <Button
                  onClick={() => setCreateOpen(true)}
                  variant="link"
                  className="text-primary text-xs font-black mt-1"
                >
                  Buat kelompok belajar pertama Anda
                </Button>
              )}
            </div>
          )}

          {/* High-Performance Pagination Footer */}
          {filteredAndSortedGroups.length > 0 && (
            <div className="bg-card text-card-foreground border border-border/15 shadow-sm rounded-2xl overflow-hidden mt-6">
              <Pagination
                page={page}
                total={filteredAndSortedGroups.length}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={(newLimit) => {
                  setLimit(newLimit)
                  setPage(1)
                }}
                limitOptions={[30, 60, 90, 120]}
              />
            </div>
          )}
        </>
      )}

      </PageLayout>

      {/* dialog create kelompok */}
      <GroupDialogCreate
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={mutate}
      />
    </div>
  )
}

