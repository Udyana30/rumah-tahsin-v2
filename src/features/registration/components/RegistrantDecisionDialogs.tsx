import * as React from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SearchableSelect } from "@/components/ui/searchable-select"
import { Kelompok } from "../types"

interface RejectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  reason: string
  onReasonChange: (val: string) => void
  onSubmit: () => void
  loading: boolean
}

export function RejectDialog({
  open,
  onOpenChange,
  reason,
  onReasonChange,
  onSubmit,
  loading
}: RejectDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
        <DialogHeader>
          <DialogTitle className="text-sm font-black">Tolak Pendaftaran</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Tuliskan alasan penolakan pendaftaran calon santri ini. Alasan ini akan tercatat dalam log sistem.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Textarea 
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="Alasan penolakan..."
            className="rounded-xl border-border/15 bg-card text-xs shadow-inset"
            rows={4}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="rounded-xl">Batal</Button>
          <Button variant="destructive" size="sm" onClick={onSubmit} disabled={loading} className="rounded-xl font-bold">
            Tolak Pendaftaran
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface RevisiDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  notes: string
  onNotesChange: (val: string) => void
  onSubmit: () => void
  loading: boolean
}

export function RevisiDialog({
  open,
  onOpenChange,
  notes,
  onNotesChange,
  onSubmit,
  loading
}: RevisiDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
        <DialogHeader>
          <DialogTitle className="text-sm font-black">Minta Revisi Dokumen/Data</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Sampaikan catatan perbaikan data yang wajib dilengkapi oleh wali murid.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Textarea 
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Data yang harus diperbaiki..."
            className="rounded-xl border-border/15 bg-card text-xs shadow-inset"
            rows={4}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="rounded-xl">Batal</Button>
          <Button variant="default" size="sm" onClick={onSubmit} disabled={loading} className="rounded-xl font-bold">
            Kirim Permintaan Revisi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface FinalizeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedGroupId: string
  onGroupIdChange: (val: string) => void
  classGroups: Kelompok[]
  classNameStr: string
  onSubmit: () => void
  loading: boolean
}

export function FinalizeDialog({
  open,
  onOpenChange,
  selectedGroupId,
  onGroupIdChange,
  classGroups,
  classNameStr,
  onSubmit,
  loading
}: FinalizeDialogProps) {
  const options = React.useMemo(() => {
    return classGroups.map((g) => {
      const enrolled = g.siswa_count ?? 0
      const sisa = Math.max(0, g.kapasitas - enrolled)
      return {
        value: g.id,
        label: `${g.nama} (Sisa Kuota: ${sisa})`
      }
    })
  }, [classGroups])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
        <DialogHeader>
          <DialogTitle className="text-sm font-black">Tentukan Kelompok & Generate NIS</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Tempatkan santri baru ini ke dalam salah satu kelompok belajar aktif di kelas **{classNameStr}**. Langkah ini akan otomatis membuat NIS dan memindahkan data ke daftar Siswa Aktif.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-2">
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Pilih Kelompok (Halaqah)</label>
          <SearchableSelect
            options={options}
            value={selectedGroupId}
            onValueChange={onGroupIdChange}
            placeholder={classGroups.length > 0 ? "Pilih kelompok..." : "Tidak ada kelompok belajar aktif"}
            searchPlaceholder="Cari nama kelompok..."
            disabled={classGroups.length === 0}
            threshold={0}
          />
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="rounded-xl">Batal</Button>
          <Button variant="default" size="sm" onClick={onSubmit} disabled={loading || !selectedGroupId} className="rounded-xl font-bold">
            Finalisasi & Buat Siswa Aktif
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface DeleteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: () => void
  loading: boolean
}

export function DeleteDialog({
  open,
  onOpenChange,
  onSubmit,
  loading
}: DeleteDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
        <DialogHeader>
          <DialogTitle className="text-sm font-black text-rose-600 dark:text-rose-400">Hapus Data Pendaftaran secara Permanen?</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Tindakan ini bersifat tidak dapat dibatalkan. Seluruh data formulir dinamis dan berkas bukti pembayaran pendaftar ini akan terhapus selamanya dari server database.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="rounded-xl">Batal</Button>
          <Button variant="destructive" size="sm" onClick={onSubmit} disabled={loading} className="rounded-xl font-bold">
            Ya, Hapus Permanen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface RevertDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: () => void
  loading: boolean
}

export function RevertDialog({
  open,
  onOpenChange,
  onSubmit,
  loading
}: RevertDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-6 text-foreground border-none">
        <DialogHeader>
          <DialogTitle className="text-sm font-black">Kembalikan Status Pendaftaran?</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Status pendaftaran calon santri ini akan dikembalikan dari **Ditolak** menjadi **Menunggu Verifikasi** agar dapat ditinjau dan divalidasi ulang.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)} className="rounded-xl">Batal</Button>
          <Button variant="default" size="sm" onClick={onSubmit} disabled={loading} className="rounded-xl font-bold">
            Ya, Kembalikan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

