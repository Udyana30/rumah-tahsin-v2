"use client"

import * as React from "react"
import useSWR from "swr"
import { Search, RefreshCw, UserPlus, ShieldAlert, Users } from "lucide-react"
import { IconStaff } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StaffUser } from "./types/staff.types"
import { StaffCard } from "./components/StaffCard"
import { StaffDialogCreate } from "./components/StaffDialogCreate"
import { StaffDialogEdit } from "./components/StaffDialogEdit"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function StaffFeature() {
  const { data, error, mutate, isLoading } = useSWR<{ staff: StaffUser[]; error?: string }>("/api/staff", fetcher)
  
  const [searchTerm, setSearchTerm] = React.useState("")
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)
  const [editingStaff, setEditingStaff] = React.useState<StaffUser | null>(null)

  const staffList = data?.staff || []

  const filteredStaff = React.useMemo(() => {
    if (!searchTerm.trim()) return staffList
    const q = searchTerm.toLowerCase()
    return staffList.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.username && s.username.toLowerCase().includes(q))
    )
  }, [staffList, searchTerm])

  if (error || data?.error) {
    return (
      <div className="p-8 text-center border border-rose-500/20 rounded-2xl bg-rose-500/5 my-8">
        <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3 opacity-80" />
        <h3 className="text-base font-black text-foreground">Akses Ditolak / Terjadi Kesalahan</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
          {data?.error || "Anda tidak memiliki wewenang untuk mengakses modul Manajemen Pegawai."}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Banner & Action Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-border/10">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
            <IconStaff className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground" data-testid="staff-title">
              Manajemen Pegawai
            </h1>
            <p className="text-xs text-muted-foreground leading-relaxed mt-0.5 font-medium">
              Kelola akun staf operasional Admin dan Bendahara keuangan lembaga secara terpusat.
            </p>
          </div>
        </div>

        {/* Actions Bar: Search, Tambah Pegawai, Refresh */}
        <div className="flex flex-row items-center gap-2.5 w-full md:w-auto shrink-0">
          {/* Search Input: Leftmost with colored search icon */}
          <div className="group relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors pointer-events-none" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama, email, username..."
              className="pl-9 rounded-xl border-border/15 bg-card/60 h-9.5 text-xs font-normal focus-visible:ring-primary/20"
            />
          </div>

          {/* Tambah Pegawai Button */}
          <Button
            onClick={() => setIsCreateOpen(true)}
            data-testid="btn-create-staff"
            className="rounded-xl h-9.5 px-4 font-bold text-xs bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm gap-2 shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Tambah Pegawai
          </Button>

          {/* Refresh Button (Icon Only) */}
          <Button
            variant="outline"
            size="icon"
            onClick={() => mutate()}
            disabled={isLoading}
            title="Refresh Data"
            className="rounded-xl h-9.5 w-9.5 border-border/15 bg-card/60 text-foreground hover:bg-foreground/5 shrink-0 cursor-pointer shadow-sm"
          >
            <RefreshCw className={`w-4 h-4 text-muted-foreground ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Staff Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 py-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl border border-border/10 bg-card/40 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {filteredStaff.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredStaff.map((staff) => (
                <StaffCard
                  key={staff.id}
                  staff={staff}
                  onEdit={(s) => setEditingStaff(s)}
                  onRefresh={() => mutate()}
                />
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-border/15 rounded-2xl bg-card/5 py-20 text-center">
              <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-xs font-bold text-muted-foreground">
                {searchTerm ? "Tidak ditemukan pegawai yang cocok dengan pencarian." : "Belum ada staf pegawai terdaftar."}
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => setIsCreateOpen(true)}
                  variant="link"
                  className="text-primary text-xs font-black mt-1"
                >
                  Tambah pegawai pertama Anda
                </Button>
              )}
            </div>
          )}
        </>
      )}

      {/* Dialog Create */}
      <StaffDialogCreate
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        onSuccess={() => mutate()}
      />

      {/* Dialog Edit */}
      <StaffDialogEdit
        staff={editingStaff}
        open={Boolean(editingStaff)}
        onOpenChange={(open) => { if (!open) setEditingStaff(null); }}
        onSuccess={() => mutate()}
      />
    </div>
  )
}
