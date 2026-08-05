"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import useSWR from "swr"
import { User, Save, Lock, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { SectionHeader } from "../SectionHeader"
import { SecurityModal } from "../modals/SecurityModal"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { toast } from "sonner"

const fetcher = (url: string) =>
  fetch(url)
    .then((r) => r.json())
    .then((d) => d.profile || null)

export function AccountTab() {
  const { data: session, update } = useSession()
  const { data: profile, isLoading: fetching, mutate } = useSWR(
    "/api/settings/account",
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    }
  )

  const [name, setName] = React.useState("")
  const [username, setUsername] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [loading, setLoading] = React.useState(false)
  const [securityModalOpen, setSecurityModalOpen] = React.useState(false)
  const [confirmOpen, setConfirmOpen] = React.useState(false)

  React.useEffect(() => {
    if (profile) {
      setName(profile.name || "")
      setUsername(profile.username || "")
      setEmail(profile.email || "")
    }
  }, [profile])

  const executeSave = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/settings/account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, username, email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)

      await mutate()
      // Refresh NextAuth session so name in topbar updates
      await update({ name: data.profile.name, username: data.profile.username, email: data.profile.email })
      toast.success("Informasi akun pengguna berhasil diperbarui")
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui akun")
    } finally {
      setLoading(false)
    }
  }

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return toast.error("Nama tidak boleh kosong")
    if (!email.trim()) return toast.error("Email tidak boleh kosong")
    setConfirmOpen(true)
  }

  const user = session?.user
  const isMasterAdmin = user?.role === "master_admin"

  return (
    <>
      <form onSubmit={handleSaveSubmit} className="space-y-6">
        <SectionHeader
          icon={<User className="w-4 h-4 text-primary" />}
          title="Akun Pengguna"
          desc="Kelola informasi identitas profil dan akses akun pengguna yang Anda gunakan dalam sistem."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Row 1 Kiri: Username */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Username
            </Label>
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="cth. admin_tahsin"
              disabled={fetching || loading}
              className="rounded-xl font-mono text-sm"
            />
          </div>

          {/* Row 1 Kanan: Email */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Alamat Email {!isMasterAdmin && <span className="text-muted-foreground/50 normal-case font-normal">(hanya Master Admin)</span>}
            </Label>
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="cth. owner@tahsin.com"
              disabled={fetching || loading || !isMasterAdmin}
              className={isMasterAdmin ? "rounded-xl text-sm" : "rounded-xl text-sm bg-muted/40 text-muted-foreground cursor-not-allowed"}
            />
          </div>

          {/* Row 2 Kiri: Nama Lengkap */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Nama Lengkap
            </Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama lengkap pengguna"
              disabled={fetching || loading}
              className="rounded-xl"
            />
          </div>

          {/* Row 2 Kanan: Peran / Role */}
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Peran / Role
            </Label>
            <div className="h-10 px-3 flex items-center rounded-xl border border-border bg-muted/40">
              <span className="text-xs font-extrabold uppercase tracking-widest px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20">
                {user?.role || "—"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-border gap-3">
          {/* Tombol Ubah Password (Keamanan) di sebelah kiri tombol simpan */}
          <Button
            type="button"
            variant="outline"
            onClick={() => setSecurityModalOpen(true)}
            className="gap-2 rounded-xl border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/50 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            Ubah Password
          </Button>

          <Button type="submit" disabled={loading || fetching} className="gap-2 rounded-xl cursor-pointer font-bold">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Simpan Perubahan
          </Button>
        </div>
      </form>

      {/* Confirm Alert Dialog */}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Simpan Perubahan Akun?"
        description="Apakah Anda yakin ingin menyimpan perubahan pada akun Anda?"
        confirmText="Ya, Simpan Perubahan"
        variant="primary"
        loading={loading}
        onConfirm={executeSave}
      />

      {/* Security Modal Popup */}
      <SecurityModal
        open={securityModalOpen}
        onOpenChange={setSecurityModalOpen}
      />
    </>
  )
}
