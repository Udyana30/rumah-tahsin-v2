"use client"

import * as React from "react"
import { toast } from "sonner"
import { Loader2, Save, Trash2 } from "lucide-react"
import { IconStaff } from "@/components/icons"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { StaffRole, StaffUser } from "../types/staff.types"

interface StaffDialogEditProps {
  staff: StaffUser | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function StaffDialogEdit({ staff, open, onOpenChange, onSuccess }: StaffDialogEditProps) {
  const [name, setName] = React.useState("")
  const [username, setUsername] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [role, setRole] = React.useState<StaffRole>("admin")
  const [loading, setLoading] = React.useState(false)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false)

  React.useEffect(() => {
    if (staff) {
      setName(staff.name)
      setUsername(staff.username || "")
      setEmail(staff.email)
      setRole(staff.role)
      setNewPassword("")
    }
  }, [staff])

  if (!staff) return null

  const isMasterAdmin = staff.role === "master_admin"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || !username.trim() || !email.trim()) {
      toast.error("Nama, Username, dan Email wajib diisi.")
      return
    }

    if (newPassword && newPassword.length < 6) {
      toast.error("Password baru minimal 6 karakter.")
      return
    }

    try {
      setLoading(true)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          role: isMasterAdmin ? "master_admin" : role,
          ...(newPassword ? { password: newPassword } : {})
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui akun pegawai")

      toast.success("Data Pegawai Berhasil Diperbarui", {
        description: `Profil ${data.staff.name} telah diperbarui.`
      })

      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui akun pegawai")
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteStaff = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/staff/${staff.id}`, {
        method: "DELETE"
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal menghapus akun pegawai")

      toast.success(`Akun pegawai ${staff.name} berhasil dihapus.`)
      setDeleteConfirmOpen(false)
      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus pegawai")
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={(val) => { if (!loading) onOpenChange(val); }}>
        <DialogContent className="sm:max-w-[440px] rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
          <DialogHeader>
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
                <IconStaff className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-black">Edit Akun Pegawai</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Perbarui identitas profil, username, email, atau reset password.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {/* 1. Nama Lengkap */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Nama Lengkap *
              </Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama Lengkap"
                className="rounded-xl border-border/15 bg-background h-10 text-xs font-semibold"
                required
              />
            </div>

            {/* 2. Username */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Username *
              </Label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                placeholder="Username Staff"
                className="rounded-xl border-border/15 bg-background h-10 text-xs font-mono"
                required
              />
            </div>

            {/* 3. Email */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Email *
              </Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Staff"
                className="rounded-xl border-border/15 bg-background h-10 text-xs font-medium"
                required
              />
            </div>

            {/* 4. Role Pegawai */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Role Pegawai
              </Label>
              {isMasterAdmin ? (
                <div className="h-10 px-3 flex items-center rounded-xl bg-muted/40 border border-border/20 text-xs font-bold text-rose-500">
                  Master Admin (Owner)
                </div>
              ) : (
                <Select value={role} onValueChange={(val: StaffRole) => setRole(val)}>
                  <SelectTrigger className="rounded-xl border-border/15 bg-background h-10 text-xs font-bold">
                    <SelectValue placeholder="Pilih Role" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/15">
                    <SelectItem value="admin" className="text-xs font-semibold">Admin Operasional</SelectItem>
                    <SelectItem value="bendahara" className="text-xs font-semibold">Bendahara Keuangan</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* 5. Reset Password Optional */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                Reset Password (Opsional)
              </Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Password Baru"
                className="rounded-xl border-border/15 bg-background h-10 text-xs"
              />
            </div>

            {/* Footer with Hapus button on bottom-left and Simpan on right */}
            <DialogFooter className="pt-3 flex flex-row items-center justify-between gap-3 w-full">
              {!isMasterAdmin ? (
                <Button
                  type="button"
                  variant="destructiveLow"
                  size="sm"
                  onClick={() => setDeleteConfirmOpen(true)}
                  disabled={loading}
                  className="rounded-xl text-xs font-bold gap-1.5 cursor-pointer h-10 px-4"
                >
                  <Trash2 className="w-4 h-4" /> Hapus Pegawai
                </Button>
              ) : <div />}

              <Button
                type="submit"
                disabled={loading}
                className="rounded-xl text-xs font-bold h-10 px-5 bg-amber-500 hover:bg-amber-600 text-white gap-2 shadow-sm cursor-pointer ml-auto"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Hapus Akun Pegawai?"
        description={`Apakah Anda yakin ingin menghapus permanen akun pegawai ${staff.name}? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Ya, Hapus Akun"
        variant="destructive"
        loading={loading}
        onConfirm={handleDeleteStaff}
      />
    </>
  )
}
