import * as React from "react"
import { Plus, Loader2, Calendar, GitFork, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import axios from "axios"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { MultiSelect, MultiSelectOption } from "@/components/ui/multi-select"
import { InfoTooltip } from "@/components/ui/tooltip"
import { IconWhatsApp } from "@/components/icons"
import { useClassList } from "../hooks/useClassList"
import { WEEKDAYS, ESSENTIAL_STARTER_SCHEMA } from "../class.constants"
import { slugify } from "../class.utils"

interface ClassDialogCreateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function ClassDialogCreate({ open, onOpenChange, onSuccess }: ClassDialogCreateProps) {
  const { classes: availableClasses = [] } = useClassList()
  const [nama, setNama] = React.useState("")
  const [deskripsi, setDeskripsi] = React.useState("")
  const [biaya, setBiaya] = React.useState(150000)
  const [kapasitas, setKapasitas] = React.useState(30)
  const [nomorAdmin, setNomorAdmin] = React.useState("")
  const [jadwal, setJadwal] = React.useState<string[]>([])
  const [prerequisiteIds, setPrerequisiteIds] = React.useState<string[]>([])
  const [saving, setSaving] = React.useState(false)

  // Compute slug automatically from name
  const slug = React.useMemo(() => slugify(nama), [nama])

  const classOptions: MultiSelectOption[] = React.useMemo(() => {
    return availableClasses.map((c) => ({
      value: c.id,
      label: c.nama,
      description: `Kapasitas: ${c.kapasitas} siswa`
    }))
  }, [availableClasses])

  const toggleDay = (day: string) => {
    if (jadwal.includes(day)) {
      setJadwal(jadwal.filter((d) => d !== day))
    } else {
      setJadwal([...jadwal, day])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama) {
      toast.error("Nama kelas wajib diisi")
      return
    }

    setSaving(true)
    try {
      await axios.post("/api/classes", {
        nama,
        slug,
        deskripsi,
        biaya,
        kapasitas,
        nomorAdmin: nomorAdmin.trim() || null,
        jadwal,
        formSchema: ESSENTIAL_STARTER_SCHEMA,
        aktif: prerequisiteIds.length === 0, // Auto nonaktif jika kelas tingkat lanjut/inherit
        prerequisiteIds
      })
      toast.success("Kelas berhasil dibuat")
      
      // Reset form
      setNama("")
      setDeskripsi("")
      setBiaya(150000)
      setKapasitas(30)
      setNomorAdmin("")
      setJadwal([])
      setPrerequisiteIds([])
      
      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal membuat kelas")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border-border/15 bg-card/95 backdrop-blur-md">
        <form onSubmit={handleSubmit} className="space-y-6">
          <DialogHeader>
            <DialogTitle className="text-foreground font-black text-xl">Buat Kelas Baru</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Setelah dibuat, Anda dapat menyusun form pendaftaran kustom dan pamflet kelas ini.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Class Name */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nama Kelas *</Label>
              <Input
                data-testid="input-nama-kelas"
                value={nama}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNama(e.target.value)}
                placeholder="Contoh: Tahsin Lanjutan A"
                className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                required
              />
            </div>

            {/* Read-only registration slug URL preview */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Tautan Pendaftaran (Otomatis)</Label>
              <div className="flex items-center gap-2 p-2.5 rounded-xl border border-border/15 bg-muted/30 text-xs font-mono text-muted-foreground select-none">
                <span className="shrink-0 text-foreground/50">/daftar/</span>
                <span className="font-extrabold text-primary truncate">
                  {slug || "nama-kelas-otomatis"}
                </span>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Deskripsi Kelas</Label>
              <Textarea
                value={deskripsi}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setDeskripsi(e.target.value)}
                placeholder="Tulis ringkasan mengenai materi atau target kelas..."
                className="rounded-xl border-border/15 bg-background focus:ring-primary/20"
                rows={3}
              />
            </div>

            {/* Fee & Capacity row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Biaya bulanan (Rp)</Label>
                <NumberInput
                  value={biaya}
                  onChange={setBiaya}
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                  min={0}
                  step={10000}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kapasitas Maksimal</Label>
                <NumberInput
                  value={kapasitas}
                  onChange={setKapasitas}
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                  min={1}
                />
              </div>
            </div>

            {/* Class Admin WhatsApp */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                  Nomor WhatsApp Admin Kelas
                </Label>
                <InfoTooltip
                  content="Penerima konfirmasi pendaftaran kelas ini (awali kode 62 tanpa spasi/simbol). Jika dikosongkan, otomatis beralih ke nomor pusat di Pengaturan."
                />
              </div>
              <Input
                data-testid="input-nomor-admin-kelas"
                type="tel"
                inputMode="tel"
                leftIcon={<IconWhatsApp variant="colored" className="w-4 h-4 shrink-0" />}
                value={nomorAdmin}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNomorAdmin(e.target.value)}
                placeholder="Masukkan nomor admin..."
                className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10 font-mono text-xs font-bold placeholder:font-sans placeholder:font-medium"
              />
            </div>

            {/* Schedule picker */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-primary" />
                Jadwal Belajar (Hari)
              </Label>
              <div className="flex flex-wrap gap-2">
                {WEEKDAYS.map((day) => {
                  const selected = jadwal.includes(day)
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                        selected
                          ? "bg-primary border-primary text-white shadow-sm"
                          : "bg-background border-border/15 text-foreground hover:bg-foreground/5"
                      }`}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Prerequisite Classes (Kelas Inherit / Tingkat Lanjut) - Placed at the very bottom of modal */}
            <div className="space-y-2 pt-2 border-t border-border/10">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <GitFork className="w-3.5 h-3.5 text-primary" />
                Prasarat Kelas Lanjutan
              </Label>
              <p className="text-[11px] text-muted-foreground">
                Hanya siswa berstatus <b>Aktif</b> atau <b>Lulus</b> dari kelas yang dipilih ke kelas ini.
              </p>
              <MultiSelect
                options={classOptions}
                value={prerequisiteIds}
                onChange={setPrerequisiteIds}
                placeholder="Pilih kelas prasyarat (Opsional)..."
              />

              {prerequisiteIds.length > 0 && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-[11px] font-semibold mt-2">
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span>
                    Kelas tingkat lanjut tidak menerima pendaftaran mandiri langsung dari luar. Form pendaftaran publik otomatis diset ke <b>Non-aktif</b>.
                  </span>
                </div>
              )}
            </div>
          </div>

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
              type="submit" 
              disabled={saving}
              data-testid="btn-save-new-kelas"
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" />Buat Kelas</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
