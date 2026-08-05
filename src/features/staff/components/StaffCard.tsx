"use client"

import * as React from "react"
import { StaffUser } from "../types/staff.types"
import { 
  MoreVertical, Edit3, Power, Trash2, Mail, User as UserIcon, ShieldCheck, CreditCard, CheckCircle2, XCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"

interface StaffCardProps {
  staff: StaffUser
  onEdit: (staff: StaffUser) => void
  onRefresh: () => void
}

export function StaffCard({ staff, onEdit, onRefresh }: StaffCardProps) {
  const [loading, setLoading] = React.useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false)
  const [toggleConfirmOpen, setToggleConfirmOpen] = React.useState(false)

  // Generate initials for avatar
  const initials = React.useMemo(() => {
    if (!staff.name) return "P"
    const parts = staff.name.trim().split(" ")
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    return parts[0].substring(0, 2).toUpperCase()
  }, [staff.name])

  const handleToggleStatus = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "PATCH"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal mengubah status pegawai")

      toast.success(
        data.staff.isActive
          ? `Akun ${data.staff.name} berhasil diaktifkan.`
          : `Akun ${data.staff.name} berhasil dinonaktifkan.`
      )
      onRefresh()
    } catch (err: any) {
      toast.error(err.message || "Gagal mengubah status")
    } finally {
      setLoading(false)
      setToggleConfirmOpen(false)
    }
  }

  const handleDelete = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "DELETE"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal menghapus akun pegawai")

      toast.success(`Akun pegawai ${staff.name} berhasil dihapus.`)
      onRefresh()
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus pegawai")
    } finally {
      setLoading(false)
      setDeleteConfirmOpen(false)
    }
  }

  const isAdmin = staff.role === "admin"
  const isBendahara = staff.role === "bendahara"

  return (
    <>
      <div 
        className="group relative flex flex-col justify-between p-5 rounded-2xl border border-border/15 bg-card/80 dark:bg-card/40 backdrop-blur-md shadow-sm hover:shadow-md hover:border-primary/20 transition-all duration-200"
        data-testid={`staff-card-${staff.id}`}
      >
        <div>
          {/* Top Row: Avatar, Role Badge & Ellipsis Menu */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="flex items-center gap-3.5">
              {/* Avatar circle */}
              <div 
                className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm text-white shadow-sm shrink-0 ${
                  isAdmin 
                    ? "bg-gradient-to-br from-sky-500 to-blue-600 shadow-sky-500/20" 
                    : "bg-gradient-to-br from-amber-500 to-orange-600 shadow-amber-500/20"
                }`}
              >
                {initials}
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-foreground tracking-tight line-clamp-1">
                  {staff.name}
                </h3>
                {staff.username && (
                  <p className="text-[11px] font-mono text-muted-foreground font-semibold mt-0.5">
                    @{staff.username}
                  </p>
                )}
              </div>
            </div>

            {/* Ellipsis Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                  data-testid={`btn-staff-menu-${staff.id}`}
                >
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48 rounded-xl border-border/15">
                <DropdownMenuItem 
                  onClick={() => onEdit(staff)} 
                  className="gap-2 text-xs font-bold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-amber-500" />
                  Edit Pegawai
                </DropdownMenuItem>

                <DropdownMenuItem 
                  onClick={() => setToggleConfirmOpen(true)} 
                  className="gap-2 text-xs font-bold cursor-pointer"
                >
                  <Power className={`w-3.5 h-3.5 ${staff.isActive ? "text-rose-500" : "text-emerald-500"}`} />
                  {staff.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem 
                  onClick={() => setDeleteConfirmOpen(true)} 
                  className="gap-2 text-xs font-bold text-rose-500 focus:text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Pegawai
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* User Details */}
          <div className="space-y-2 py-1">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="w-3.5 h-3.5 text-primary/70 shrink-0" />
              <span className="truncate font-medium">{staff.email}</span>
            </div>
          </div>
        </div>

        {/* Bottom Row: Role Badge & Active Status */}
        <div className="flex items-center justify-between pt-4 mt-4 border-t border-border/10">
          {/* Role Badge */}
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                <ShieldCheck className="w-3 h-3" /> Admin Operasional
              </span>
            )}
            {isBendahara && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                <CreditCard className="w-3 h-3" /> Bendahara Keuangan
              </span>
            )}
          </div>

          {/* Active / Inactive Status */}
          <div>
            {staff.isActive ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Aktif
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                Non-Aktif
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Confirm Toggle Status */}
      <ConfirmDialog
        open={toggleConfirmOpen}
        onOpenChange={setToggleConfirmOpen}
        title={staff.isActive ? "Nonaktifkan Akun Pegawai?" : "Aktifkan Akun Pegawai?"}
        description={
          staff.isActive
            ? `Akun ${staff.name} tidak akan dapat login ke dalam sistem sampai diaktifkan kembali.`
            : `Akun ${staff.name} akan dapat kembali login dan mengakses sistem.`
        }
        confirmText={staff.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        variant={staff.isActive ? "destructive" : "primary"}
        loading={loading}
        onConfirm={handleToggleStatus}
      />

      {/* Confirm Delete */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Hapus Akun Pegawai?"
        description={`Apakah Anda yakin ingin menghapus permanen akun pegawai ${staff.name}? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Ya, Hapus Akun"
        variant="destructive"
        loading={loading}
        onConfirm={handleDelete}
      />
    </>
  )
}
