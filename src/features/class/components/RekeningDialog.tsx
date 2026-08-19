import * as React from "react"
import { Plus, Trash2, CreditCard, Loader2 } from "lucide-react"
import { toast } from "sonner"
import axios from "axios"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

interface RekeningItem {
  bank: string
  noRekening: string
  atasNama: string
}

interface RekeningDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function RekeningDialog({ open, onOpenChange }: RekeningDialogProps) {
  const [rekeningList, setRekeningList] = React.useState<RekeningItem[]>([])
  const [loading, setLoading] = React.useState(false)
  const [saving, setSaving] = React.useState(false)

  // Load existing accounts
  React.useEffect(() => {
    if (open) {
      setLoading(true)
      axios
        .get<{ rekening: RekeningItem[] }>("/api/settings/rekening")
        .then((res) => {
          setRekeningList(res.data.rekening || [])
        })
        .catch(() => {
          toast.error("Gagal memuat daftar rekening")
        })
        .finally(() => {
          setLoading(false)
        })
    }
  }, [open])

  const handleSave = async () => {
    setSaving(true)
    try {
      await axios.put("/api/settings/rekening", { rekening: rekeningList })
      toast.success("Pengaturan rekening berhasil disimpan")
      onOpenChange(false)
    } catch {
      toast.error("Gagal menyimpan pengaturan rekening")
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateField = (idx: number, field: keyof RekeningItem, val: string) => {
    const updated = [...rekeningList]
    updated[idx] = { ...updated[idx], [field]: val }
    setRekeningList(updated)
  }

  const handleAdd = () => {
    setRekeningList([...rekeningList, { bank: "", noRekening: "", atasNama: "" }])
  }

  const handleRemove = (idx: number) => {
    setRekeningList(rekeningList.filter((_, i) => i !== idx))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
        <DialogHeader>
          <DialogTitle className="text-foreground font-black text-xl flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-primary" />
            Pengaturan Rekening Umum
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Kelola daftar rekening bank tujuan transfer biaya pendaftaran untuk calon siswa baru.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest animate-pulse">
              Memuat Data Rekening
            </div>
          </div>
        ) : (
          <div className="space-y-4 max-h-[380px] overflow-y-auto pr-1">
            {rekeningList.map((rek, idx) => (
              <div 
                key={idx} 
                className="grid grid-cols-1 md:grid-cols-3 gap-3 p-4 rounded-xl border border-border/10 bg-background/50 hover:bg-background/80 transition-colors shadow-sm relative"
              >
                <div>
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Nama Bank</Label>
                  <Input
                    value={rek.bank}
                    onChange={(e) => handleUpdateField(idx, "bank", e.target.value)}
                    placeholder="Contoh: BSI, Mandiri"
                    className="mt-1 rounded-lg border-border/15 bg-background h-9 text-xs"
                  />
                </div>
                <div>
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Nomor Rekening</Label>
                  <Input
                    value={rek.noRekening}
                    onChange={(e) => handleUpdateField(idx, "noRekening", e.target.value)}
                    placeholder="Contoh: 7088 2026 0001"
                    className="mt-1 rounded-lg border-border/15 bg-background h-9 text-xs"
                  />
                </div>
                <div className="flex gap-2 items-end">
                  <div className="flex-1">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">Atas Nama</Label>
                    <Input
                      value={rek.atasNama}
                      onChange={(e) => handleUpdateField(idx, "atasNama", e.target.value)}
                      placeholder="Contoh: Rumah Tahsin Al Fatih"
                      className="mt-1 rounded-lg border-border/15 bg-background h-9 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => handleRemove(idx)}
                    className="rounded-lg border-destructive/20 text-destructive bg-destructive/5 hover:bg-destructive hover:text-white h-9 w-9 mt-1 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}

            {rekeningList.length === 0 && (
              <div className="text-center py-10 text-xs font-semibold text-muted-foreground border border-dashed border-border/15 rounded-xl">
                Belum ada rekening bank yang dikonfigurasi.
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={handleAdd}
              className="w-full rounded-xl border-dashed border-primary/20 text-primary hover:bg-primary/5 gap-2 text-xs font-bold"
            >
              <Plus className="w-4 h-4" /> Tambah Rekening Bank Baru
            </Button>
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-border/10">
          <Button 
            type="button"
            variant="outline" 
            onClick={() => onOpenChange(false)} 
            className="rounded-xl border-border/25 text-foreground hover:bg-foreground/5"
          >
            Batal
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={saving || loading}
            data-testid="btn-save-rekening"
            className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Pengaturan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
