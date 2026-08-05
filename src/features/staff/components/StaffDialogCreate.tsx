"use client"

import * as React from "react"
import { toast } from "sonner"
import { Loader2, ShieldCheck } from "lucide-react"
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
import { StaffRole } from "../types/staff.types"

interface StaffDialogCreateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function StaffDialogCreate({ open, onOpenChange, onSuccess }: StaffDialogCreateProps) {
  const [name, setName] = React.useState("")
  const [username, setUsername] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [role, setRole] = React.useState<StaffRole>("admin")
  const [loading, setLoading] = React.useState(false)

  const resetForm = React.useCallback(() => {
    setName("")
    setUsername("")
    setEmail("")
    setPassword("")
    setRole("admin")
  }, [])

  // Clear inputs when dialog opens to prevent browser password managers from auto-filling
  React.useEffect(() => {
    if (open) {
      resetForm()
    }
  }, [open, resetForm])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim() || !username.trim() || !email.trim() || !password) {
      toast.error("Seluruh bidang bertanda bintang (*) wajib diisi.")
      return
    }

    if (password.length < 6) {
      toast.error("Password minimal 6 karakter.")
      return
    }

    try {
      setLoading(true)
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          password,
          role
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || "Gagal menambahkan akun pegawai")

      toast.success("Akun Pegawai Berhasil Dibuat", {
        description: `Pegawai ${data.staff.name} (${data.staff.role}) siap digunakan.`
      })

      resetForm()
      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Gagal menambahkan akun pegawai")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(val) => { if (!loading) { resetForm(); onOpenChange(val); } }}>
      <DialogContent className="sm:max-w-[440px] rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20">
              <IconStaff className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-black">Tambah Pegawai</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Buatkan akun baru untuk staf admin atau bendahara lembaga.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 py-2">
          {/* Fake dummy input fields to catch browser autofill */}
          <input type="text" name="fake_email" className="hidden" tabIndex={-1} autoComplete="off" />
          <input type="password" name="fake_password" className="hidden" tabIndex={-1} autoComplete="off" />

          {/* 1. Nama Lengkap */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Nama lengkap *
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama Lengkap"
              className="rounded-xl border-border/15 bg-background h-10 text-xs font-semibold"
              autoComplete="off"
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
              placeholder="Masukan username"
              className="rounded-xl border-border/15 bg-background h-10 text-xs font-mono"
              autoComplete="off"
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
              placeholder="Masukan email"
              className="rounded-xl border-border/15 bg-background h-10 text-xs font-medium"
              autoComplete="off"
              required
            />
          </div>

          {/* 4. Role Pegawai */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Role Pegawai *
            </Label>
            <Select value={role} onValueChange={(val: StaffRole) => setRole(val)}>
              <SelectTrigger className="rounded-xl border-border/15 bg-background h-10 text-xs font-bold">
                <SelectValue placeholder="Pilih Role" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-border/15">
                <SelectItem value="admin" className="text-xs font-semibold">Admin Operasional</SelectItem>
                <SelectItem value="bendahara" className="text-xs font-semibold">Bendahara Keuangan</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 5. Password */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              Password *
            </Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password Akun"
              className="rounded-xl border-border/15 bg-background h-10 text-xs"
              autoComplete="new-password"
              required
            />
          </div>

          <DialogFooter className="pt-3 flex justify-end">
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl text-xs font-bold h-10 px-5 bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Simpan Akun Pegawai
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
