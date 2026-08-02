"use client"

import * as React from "react"
import { Building2, QrCode, Loader2, Save } from "lucide-react"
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
import { FileUpload } from "@/components/ui/file-upload"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

import { BankAccount, CARD_COLORS, getCardGradient } from "../../types/bank-account"

export type { BankAccount }
export { CARD_COLORS, getCardGradient }

interface RekeningModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  accountToEdit?: BankAccount | null
  onSuccess: () => void
}

// ─── Component ───────────────────────────────────────────────────────────────
export function RekeningModal({
  open,
  onOpenChange,
  accountToEdit,
  onSuccess,
}: RekeningModalProps) {
  const [type, setType] = React.useState<"bank" | "qris">("bank")
  const [bank, setBank] = React.useState("")
  const [noRekening, setNoRekening] = React.useState("")
  const [atasNama, setAtasNama] = React.useState("")
  const [imageUrl, setImageUrl] = React.useState<string | null>(null)
  const [pendingFile, setPendingFile] = React.useState<File | null>(null)
  const [color, setColor] = React.useState("default")
  const [uploading, setUploading] = React.useState(false)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setPendingFile(null)
      if (accountToEdit) {
        setType(accountToEdit.type === "qris" ? "qris" : "bank")
        setBank(accountToEdit.bank || "")
        setNoRekening(accountToEdit.noRekening || "")
        setAtasNama(accountToEdit.atasNama || "")
        setImageUrl(accountToEdit.imageUrl || null)
        setColor(accountToEdit.color || "default")
      } else {
        setType("bank")
        setBank("")
        setNoRekening("")
        setAtasNama("")
        setImageUrl(null)
        setColor("default")
      }
    }
  }, [accountToEdit, open])

  const [confirmOpen, setConfirmOpen] = React.useState(false)

  const executeSubmit = async () => {
    setLoading(true)
    try {
      let finalImageUrl = type === "qris" ? (imageUrl || accountToEdit?.imageUrl || null) : null

      // Delay upload until Save: ONLY upload to Cloudinary when handleSubmit is triggered
      if (type === "qris" && pendingFile) {
        setUploading(true)

        // If re-uploading on edit (old image exists on Cloudinary), auto-delete the old image first
        const oldPath = accountToEdit?.imageUrl
        if (oldPath) {
          try {
            await fetch(`/api/files?path=${encodeURIComponent(oldPath)}`, { method: "DELETE" })
          } catch (delErr) {
            console.warn("Failed to delete previous image on Cloudinary:", delErr)
          }
        }

        // Upload new file to Cloudinary
        const formData = new FormData()
        formData.append("file", pendingFile)
        formData.append("type", "payment")
        const uploadRes = await fetch("/api/files", { method: "POST", body: formData })
        const uploadData = await uploadRes.json()
        if (!uploadRes.ok) throw new Error(uploadData.detail || "Gagal mengunggah gambar QRIS")

        finalImageUrl = uploadData.path
      }

      const payload = {
        id: accountToEdit?.id,
        type,
        bank: bank.trim(),
        noRekening: noRekening.trim() || "-",
        atasNama: atasNama.trim(),
        imageUrl: finalImageUrl,
        color,
        isActive: accountToEdit?.isActive !== undefined ? accountToEdit.isActive : true,
      }
      const method = accountToEdit?.id ? "PATCH" : "POST"
      const res = await fetch("/api/settings/rekening", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail)
      toast.success(accountToEdit?.id ? "Data berhasil diperbarui" : "Metode pembayaran berhasil ditambahkan")
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan data")
    } finally {
      setUploading(false)
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!bank.trim()) return toast.error(type === "qris" ? "Nama Merchant wajib diisi" : "Nama Bank wajib diisi")
    if (!atasNama.trim()) return toast.error("Nama pemilik wajib diisi")
    if (type === "bank" && !noRekening.trim()) return toast.error("Nomor Rekening wajib diisi")
    if (type === "qris" && !pendingFile && !imageUrl && !accountToEdit?.imageUrl) {
      return toast.error("Gambar Kode QRIS wajib diunggah")
    }

    // Hanya tampilkan alert konfirmasi saat mengedit data lama
    if (accountToEdit) {
      setConfirmOpen(true)
    } else {
      executeSubmit()
    }
  }

  const selectedTheme = CARD_COLORS.find((c) => c.id === color) ?? CARD_COLORS[0]
  const resolvedInitialUrl = accountToEdit?.imageUrl
    ? (accountToEdit.imageUrl.startsWith("http") || accountToEdit.imageUrl.startsWith("/")
        ? accountToEdit.imageUrl
        : `https://res.cloudinary.com/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "demo"}/image/upload/${accountToEdit.imageUrl}`)
    : null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border border-border bg-card shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border bg-card shrink-0">
          <DialogTitle className="text-base font-black tracking-tight text-foreground">
            {accountToEdit ? "Edit Metode Pembayaran" : "Tambah Metode Pembayaran"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Pilih jenis dan lengkapi data metode pembayaran lembaga.
          </DialogDescription>
        </DialogHeader>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 px-5 py-4">
          <form id="rekening-form" onSubmit={handleSubmit} className="space-y-4">

            {/* Type Selector */}
            <div className="space-y-2">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Jenis Metode
              </Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "bank" as const, icon: Building2, title: "Rekening Bank", desc: "Transfer via ATM / m-Banking" },
                  { id: "qris" as const, icon: QrCode, title: "Kode QRIS", desc: "Scan QR via dompet digital" },
                ].map(({ id, icon: Icon, title, desc }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setType(id)}
                    className={cn(
                      "p-3 rounded-xl border text-left flex flex-col gap-1.5 transition-all cursor-pointer",
                      type === id
                        ? id === "bank"
                          ? "bg-primary/10 border-primary text-primary shadow-sm"
                          : "bg-indigo-500/15 border-indigo-500 text-indigo-600 dark:text-indigo-400 shadow-sm"
                        : "border-border bg-card hover:bg-muted/40 text-muted-foreground"
                    )}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {title}
                    </div>
                    <p className="text-[10px] leading-relaxed opacity-80">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Bank Fields */}
            {type === "bank" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Nama Bank</Label>
                  <Input
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    placeholder="Masukkan nama bank"
                    className="rounded-xl text-sm h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Nomor Rekening</Label>
                  <Input
                    value={noRekening}
                    onChange={(e) => setNoRekening(e.target.value)}
                    placeholder="Masukkan nomor rekening"
                    className="rounded-xl font-mono text-sm h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Atas Nama / Pemilik</Label>
                  <Input
                    value={atasNama}
                    onChange={(e) => setAtasNama(e.target.value)}
                    placeholder="Masukkan nama pemilik"
                    className="rounded-xl text-sm h-10"
                  />
                </div>
              </div>
            )}

            {/* QRIS Fields */}
            {type === "qris" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Nama Merchant / Penerbit</Label>
                  <Input
                    value={bank}
                    onChange={(e) => setBank(e.target.value)}
                    placeholder="Masukkan nama merchant"
                    className="rounded-xl text-sm h-10"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Atas Nama</Label>
                    <Input
                      value={atasNama}
                      onChange={(e) => setAtasNama(e.target.value)}
                      placeholder="Masukkan nama pemilik"
                      className="rounded-xl text-sm h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      NMID <span className="normal-case font-normal opacity-60">(Opsional)</span>
                    </Label>
                    <Input
                      value={noRekening}
                      onChange={(e) => setNoRekening(e.target.value)}
                      placeholder="Masukkan NMID"
                      className="rounded-xl font-mono text-sm h-10"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Gambar Barcode QRIS</Label>
                  <FileUpload
                    accept="image/*"
                    autoCompress={false}
                    maxSizeMB={5}
                    multiple={false}
                    loading={uploading || loading}
                    showProgress={false}
                    hideFileList
                    initialUrl={resolvedInitialUrl}
                    initialFilename={accountToEdit?.bank ? `qris-${accountToEdit.bank.toLowerCase().replace(/\s+/g, "-")}.jpg` : undefined}
                    onFilesSelected={(files) => {
                      if (files.length > 0) setPendingFile(files[0])
                    }}
                    dropzoneClassName="p-4 border-dashed border-2 rounded-xl cursor-pointer text-center hover:bg-muted/30 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Palette Color Dropdown Picker with Smart Auto-Positioning (Radix UI Select) */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Warna Kartu
              </Label>
              <Select value={color} onValueChange={setColor}>
                <SelectTrigger className="w-full h-10 px-3.5 rounded-xl border border-border bg-card hover:bg-muted/40 transition-colors text-xs font-semibold cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 shadow-sm relative border border-black/15">
                      <div className={cn("absolute inset-0 bg-gradient-to-br", selectedTheme.light, "dark:hidden")} />
                      <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", selectedTheme.dark)} />
                    </div>
                    <span className="text-foreground truncate">{selectedTheme.label}</span>
                  </div>
                </SelectTrigger>
                <SelectContent side="top" sideOffset={6} className="bg-popover/95 backdrop-blur-md border border-border rounded-2xl shadow-xl p-1.5 max-h-52 z-[99999]">
                  {CARD_COLORS.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="rounded-xl text-xs font-medium py-2 px-3 cursor-pointer">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 shadow-sm relative border border-black/15">
                          <div className={cn("absolute inset-0 bg-gradient-to-br", c.light, "dark:hidden")} />
                          <div className={cn("absolute inset-0 bg-gradient-to-br hidden dark:block", c.dark)} />
                        </div>
                        <span className="truncate">{c.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

          </form>
        </div>

        {/* Footer actions — always visible */}
        <div className="px-5 py-3.5 border-t border-border shrink-0 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-xl text-sm" disabled={loading || uploading}>
            Batal
          </Button>
          <Button form="rekening-form" type="submit" disabled={loading || uploading} className="gap-2 rounded-xl text-sm">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {accountToEdit ? "Simpan Perubahan" : "Tambah Metode"}
          </Button>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title={accountToEdit ? "Simpan Perubahan Rekening?" : "Tambah Metode Pembayaran Baru?"}
          description={`Apakah Anda yakin ingin menyimpan data metode pembayaran "${bank.trim()}" (${atasNama.trim()})?`}
          confirmText="Ya, Simpan"
          variant="primary"
          loading={loading || uploading}
          onConfirm={executeSubmit}
        />
      </DialogContent>
    </Dialog>
  )
}
