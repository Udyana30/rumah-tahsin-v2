"use client"

import * as React from "react"
import { Lock, KeyRound, ShieldCheck, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"

interface SecurityModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SecurityModal({ open, onOpenChange }: SecurityModalProps) {
  const [form, setForm] = React.useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  })
  const [loading, setLoading] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }))

  const executeSubmit = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/settings/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          oldPassword: form.oldPassword,
          newPassword: form.newPassword,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)

      toast.success("Password berhasil diubah")
      setForm({ oldPassword: "", newPassword: "", confirmPassword: "" })
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.message || "Gagal mengubah password")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.oldPassword || !form.newPassword || !form.confirmPassword) {
      return toast.error("Semua field wajib diisi")
    }
    if (form.newPassword !== form.confirmPassword) {
      return toast.error("Konfirmasi password baru tidak cocok")
    }
    if (form.newPassword.length < 6) {
      return toast.error("Password baru minimal 6 karakter")
    }

    setConfirmOpen(true)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl p-6 gap-6">
        <DialogHeader className="space-y-1.5 text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black tracking-tight text-foreground">
                Ubah Password Akun
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Perbarui kata sandi Anda secara berkala untuk menjaga keamanan akun.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Password Lama */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Password Saat Ini
            </Label>
            <Input
              type="password"
              value={form.oldPassword}
              onChange={set("oldPassword")}
              placeholder="Masukkan password lama"
              leftIcon={<KeyRound className="w-4 h-4" />}
              className="rounded-xl text-sm"
            />
          </div>

          {/* Password Baru */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Password Baru
            </Label>
            <Input
              type="password"
              value={form.newPassword}
              onChange={set("newPassword")}
              placeholder="Masukkan password baru (min 6 karakter)"
              leftIcon={<Lock className="w-4 h-4" />}
              className="rounded-xl text-sm"
            />
          </div>

          {/* Konfirmasi Password Baru */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Konfirmasi Password Baru
            </Label>
            <Input
              type="password"
              value={form.confirmPassword}
              onChange={set("confirmPassword")}
              placeholder="Ketik ulang password baru"
              leftIcon={<ShieldCheck className="w-4 h-4" />}
              className="rounded-xl text-sm"
            />
          </div>

          {/* Footer actions */}
          <div className="pt-4 border-t border-border flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
              className="rounded-xl text-xs font-semibold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="rounded-xl text-xs font-bold gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Simpan Password Baru
            </Button>
          </div>
        </form>

        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Ubah Password Akun?"
          description="Apakah Anda yakin ingin memperbarui kata sandi akun Anda? Anda harus menggunakan password baru pada login berikutnya."
          confirmText="Ya, Ubah Password"
          variant="warning"
          loading={loading}
          onConfirm={executeSubmit}
        />
      </DialogContent>
    </Dialog>
  )
}
