"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { Plus, Loader2, Search, GraduationCap } from "lucide-react"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useClassList } from "./hooks/useClassList"
import { ClassCard } from "./components/ClassCard"
import { ClassDialogCreate } from "./components/ClassDialogCreate"
import { RekeningDialog } from "./components/RekeningDialog"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Button } from "@/components/ui/button"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"

export function ClassListFeature() {
  const { data: session } = useSession()
  const { classes, isLoading, mutate } = useClassList()
  const { filters, setFilter } = usePersistedFilters({
    routeKey: "/classes",
    defaults: { q: "" },
  })
  const search = filters.q
  const setSearch = React.useCallback((v: string) => setFilter("q", v), [setFilter])
  const [createOpen, setCreateOpen] = React.useState(false)
  const [rekeningOpen, setRekeningOpen] = React.useState(false)

  const user = session?.user
  const canManageClass = user?.role === "master_admin" || user?.role === "admin"

  const filtered = React.useMemo(() => {
    return classes.filter((c) =>
      c.nama.toLowerCase().includes(search.toLowerCase())
    )
  }, [classes, search])

  return (
    <div className="relative w-full space-y-6" data-testid="kelas-page">
      {/* Background decoration elements */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-pink-500/5 blur-3xl pointer-events-none -z-10" />

      {/* Title Header with control actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-border/10">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="kelas-title">
            Manajemen Kelas
          </h1>
          <p className="text-xs text-muted-foreground">
            Kelola daftar kelas, form pendaftaran kustom, dan kelola kelompok belajar.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <FilterSearchInput
            value={search}
            onValueChange={setSearch}
            placeholder="Cari kelas..."
            containerClassName="w-full sm:w-64"
          />
          {canManageClass && (
            <Button
              onClick={() => setCreateOpen(true)}
              data-testid="btn-create-kelas"
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm text-xs font-bold h-9.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Buat Kelas
            </Button>
          )}
        </div>
      </div>

      {/* Grid Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-32">
          <LoadingSpinner label="Memuat Daftar Kelas..." size="md" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((k) => (
              <ClassCard key={k.id} kelas={k} />
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="border border-dashed border-border/15 rounded-2xl bg-card/5 py-24 text-center">
              <GraduationCap className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-xs font-bold text-muted-foreground">
                {search ? "Tidak ditemukan kelas yang cocok." : "Belum ada kelas yang terdaftar."}
              </p>
              {canManageClass && !search && (
                <Button
                  onClick={() => setCreateOpen(true)}
                  variant="link"
                  className="text-primary text-xs font-black mt-1"
                >
                  Buat kelas pertama Anda
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {/* Modals & Dialogs */}
      <ClassDialogCreate
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSuccess={mutate}
      />
      <RekeningDialog
        open={rekeningOpen}
        onOpenChange={setRekeningOpen}
      />
    </div>
  )
}
