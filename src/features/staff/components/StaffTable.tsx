"use client"

import * as React from "react"
import { toast } from "sonner"
import { ShieldCheck, Edit3, Trash2, UserX, UserCheck, KeyRound } from "lucide-react"
import { StaffUser } from "../types/staff.types"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"

interface StaffTableProps {
  staffList: StaffUser[]
  onEdit: (staff: StaffUser) => void
  onRefresh: () => void
}

export function StaffTable({ staffList, onEdit, onRefresh }: StaffTableProps) {
  const [togglingId, setTogglingId] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const handleToggleStatus = async (staff: StaffUser) => {
    if (staff.role === "master_admin") {
      toast.error("Akun Master Admin (Owner) tidak dapat dinonaktifkan.")
      return
    }

    try {
      setTogglingId(staff.id)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "PATCH"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal mengaktifkan/menonaktifkan status akun")

      toast.success(
        data.staff.isActive ? "Akun Pegawai Diaktifkan" : "Akun Pegawai Dinonaktifkan",
        { description: `Status akun ${staff.name} kini ${data.staff.isActive ? "Aktif" : "Non-Aktif"}.` }
      )
      onRefresh()
    } catch (err: any) {
      toast.error(err.message || "Gagal mengubah status akun pegawai")
    } finally {
      setTogglingId(null)
    }
  }

  const handleDelete = async (staff: StaffUser) => {
    if (staff.role === "master_admin") {
      toast.error("Akun Master Admin (Owner) tidak dapat dihapus.")
      return
    }

    if (!confirm(`Apakah Anda yakin ingin menghapus akun pegawai "${staff.name}"?`)) {
      return
    }

    try {
      setDeletingId(staff.id)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "DELETE"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal menghapus akun pegawai")

      toast.success("Akun Pegawai Berhasil Dihapus", {
        description: `Akun ${staff.name} telah dihapus permanen dari sistem.`
      })
      onRefresh()
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus pegawai")
    } finally {
      setDeletingId(null)
    }
  }

  const getRoleBadge = (role: string) => {
    switch (role) {
      case "master_admin":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
            <ShieldCheck className="w-3.5 h-3.5 text-rose-500" />
            Master Admin
          </span>
        )
      case "bendahara":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
            Bendahara Keuangan
          </span>
        )
      case "admin":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30">
            Admin Operasional
          </span>
        )
    }
  }

  if (staffList.length === 0) {
    return (
      <div className="py-12 text-center border border-dashed border-border/20 rounded-2xl bg-card/40">
        <UserX className="w-10 h-10 mx-auto text-muted-foreground opacity-50" />
        <p className="text-sm font-bold text-muted-foreground mt-2">Belum ada pegawai terdaftar.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-border/15 bg-card/60 backdrop-blur-md">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted/40 border-b border-border/15 text-[10px] uppercase font-black tracking-wider text-muted-foreground">
          <tr>
            <th className="py-3.5 px-4">Pegawai</th>
            <th className="py-3.5 px-4">Username & Email</th>
            <th className="py-3.5 px-4">Role Akses</th>
            <th className="py-3.5 px-4 text-center">Status Akun</th>
            <th className="py-3.5 px-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/10">
          {staffList.map((staff) => {
            const isMasterAdmin = staff.role === "master_admin"
            const initials = staff.name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .substring(0, 2)
              .toUpperCase()

            return (
              <tr key={staff.id} className="hover:bg-muted/20 transition-colors group">
                {/* Name + Avatar */}
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 to-pink-600 text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0 border border-white/20">
                      {initials}
                    </div>
                    <div>
                      <div className="font-extrabold text-foreground group-hover:text-primary transition-colors text-sm">
                        {staff.name}
                      </div>
                      <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                        ID: {staff.id.substring(0, 8)}
                      </div>
                    </div>
                  </div>
                </td>

                {/* Username & Email */}
                <td className="py-3.5 px-4">
                  <div className="space-y-0.5">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <span className="text-muted-foreground">@</span>{staff.username || "—"}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{staff.email}</div>
                  </div>
                </td>

                {/* Role */}
                <td className="py-3.5 px-4">
                  {getRoleBadge(staff.role)}
                </td>

                {/* Status Toggle */}
                <td className="py-3.5 px-4 text-center">
                  <div className="flex items-center justify-center gap-2">
                    <Switch
                      checked={staff.isActive}
                      onCheckedChange={() => handleToggleStatus(staff)}
                      disabled={isMasterAdmin || togglingId === staff.id}
                      className="data-[state=checked]:bg-emerald-500"
                    />
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                      staff.isActive 
                        ? "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-500 border border-rose-500/20"
                    }`}>
                      {staff.isActive ? "Aktif" : "Non-Aktif"}
                    </span>
                  </div>
                </td>

                {/* Actions */}
                <td className="py-3.5 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(staff)}
                      className="h-8 px-2.5 rounded-xl border-border/20 text-xs font-bold gap-1 hover:border-amber-500/40 hover:text-amber-500"
                      title="Edit profil atau reset password"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>

                    {!isMasterAdmin && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(staff)}
                        disabled={deletingId === staff.id}
                        className="h-8 px-2.5 rounded-xl border-border/20 text-xs font-bold gap-1 text-rose-500 hover:bg-rose-500/10 hover:border-rose-500/30"
                        title="Hapus akun pegawai"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
