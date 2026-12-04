"use client"

import * as React from "react"
import { Plus, Loader2, Calendar, X, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TimePicker } from "@/components/ui/time-picker"
import { useGroups } from "../hooks/useGroups"
import { ScheduleSlot } from "../types"
import { parseDaysArray } from "@/utils/date-utils"
import { previewNisSequence } from "@/utils/nis-format"

interface GroupDialogCreateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function GroupDialogCreate({ open, onOpenChange, onSuccess }: GroupDialogCreateProps) {
  const { groups, classes, periodes, createGroup } = useGroups()
  
  const [nama, setNama] = React.useState("")
  const [deskripsi, setDeskripsi] = React.useState("")
  const [kelasId, setKelasId] = React.useState("")
  const [periodeId, setPeriodeId] = React.useState("auto")
  const [kapasitas, setKapasitas] = React.useState(30)
  const [prefixNis, setPrefixNis] = React.useState("")
  const [slots, setSlots] = React.useState<ScheduleSlot[]>([])

  const safeClasses = React.useMemo(() => (Array.isArray(classes) ? classes : []), [classes])
  const safePeriodes = React.useMemo(() => (Array.isArray(periodes) ? periodes : []), [periodes])

  const selectedClass = React.useMemo(() => {
    return safeClasses.find((c) => c.id === kelasId)
  }, [safeClasses, kelasId])

  const remainingCapacity = React.useMemo(() => {
    if (!selectedClass) return 0
    const classGroups = groups.filter((g) => g.kelasId === kelasId)
    const totalAllocated = classGroups.reduce(
      (sum, g) => sum + (g.kapasitas || 0),
      0
    )
    return Math.max(0, selectedClass.kapasitas - totalAllocated)
  }, [selectedClass, groups, kelasId])

  React.useEffect(() => {
    if (open && selectedClass) {
      setKapasitas(Math.min(30, remainingCapacity))
    }
  }, [kelasId, open, remainingCapacity, selectedClass])
  
  // Slot adder local state
  const [currentDay, setCurrentDay] = React.useState("Senin")
  const [startTime, setStartTime] = React.useState("08:00")
  const [endTime, setEndTime] = React.useState("10:00")
  
  const [saving, setSaving] = React.useState(false)

  // Initialize/reset fields when dialog opens
  React.useEffect(() => {
    if (open) {
      setNama("")
      setDeskripsi("")
      setKapasitas(30)
      setPrefixNis("")
      setSlots([])
      setStartTime("08:00")
      setEndTime("10:00")
      if (classes.length > 0) {
        setKelasId(classes[0].id)
      } else {
        setKelasId("")
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Automatically focus on active global period corresponding to the selected class when creation dialog is opened or class changes
  React.useEffect(() => {
    if (open && periodes.length > 0) {
      const activeGlobalPeriod = periodes.find((p) => p.aktif)
      const targetPeriodId = selectedClass?.periodeId || activeGlobalPeriod?.id || periodes[0]?.id || ""
      setPeriodeId(targetPeriodId)
    }
  }, [open, kelasId, selectedClass, periodes])

  // Compute allowed days based on the selected class
  const allowedDays = React.useMemo(() => {
    const selectedClass = classes.find((c) => c.id === kelasId)
    if (!selectedClass || !selectedClass.jadwal) {
      return ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
    }
    const list = parseDaysArray(selectedClass.jadwal)
    return list.length > 0 ? list : ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
  }, [classes, kelasId])

  // Automatically set currentDay to the first allowed day when selected class changes
  React.useEffect(() => {
    if (allowedDays.length > 0) {
      setCurrentDay(allowedDays[0])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kelasId])

  const handleAddSlot = () => {
    if (!startTime || !endTime) {
      toast.error("Jam mulai dan selesai wajib diisi")
      return
    }
    if (startTime >= endTime) {
      toast.error("Jam mulai harus lebih awal dari jam selesai")
      return
    }
    const exists = slots.find(
      (s) => s.hari === currentDay && s.jam_mulai === startTime && s.jam_selesai === endTime
    )
    if (exists) {
      toast.error("Slot jadwal ini sudah ditambahkan")
      return
    }
    setSlots([...slots, { hari: currentDay, jam_mulai: startTime, jam_selesai: endTime }])
  }

  const handleRemoveSlot = (index: number) => {
    setSlots(slots.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nama) {
      toast.error("Nama kelompok wajib diisi")
      return
    }
    if (!kelasId) {
      toast.error("Pilih kelas induk kelompok terlebih dahulu")
      return
    }
    if (selectedClass && remainingCapacity <= 0) {
      toast.error("Sisa kuota alokasi kelas induk sudah habis (0 slot). Naikkan kapasitas kelas induk terlebih dahulu.")
      return
    }
    if (selectedClass && kapasitas > remainingCapacity) {
      toast.error(`Kapasitas tidak boleh melebihi sisa kuota alokasi kelas (${remainingCapacity} siswa)`)
      return
    }

    setSaving(true)
    try {
      await createGroup({
        nama,
        deskripsi,
        kelas_id: kelasId,
        periode_id: periodeId || undefined,
        jadwal: slots,
        kapasitas,
        prefix_nis: prefixNis || undefined
      })
      toast.success("Kelompok belajar berhasil dibuat")
      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal membuat kelompok belajar")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="3xl" className="rounded-2xl border border-border/15 bg-card/95 backdrop-blur-md max-h-[90vh] flex flex-col shadow-lg p-0 overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden max-h-[90vh]">
          <DialogHeader className="p-5 pb-3 border-b border-border/10 shrink-0">
            <DialogTitle className="text-foreground font-black text-xl">Buat Kelompok Belajar Baru</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Tambahkan kelompok baru untuk membagi siswa ke dalam sub-grup belajar yang lebih kecil.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Kelas Induk */}
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelas Induk *</Label>
                <Select value={kelasId} onValueChange={setKelasId}>
                  <SelectTrigger className="rounded-xl border-border/15 bg-background h-10 text-xs">
                    <SelectValue placeholder="Pilih Kelas Induk" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                    {safeClasses.map((c) => (
                      <SelectItem key={c.id} value={c.id} className="text-xs">
                        {c.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Periode Akademik / Penanda Angkatan */}
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Periode Akademik / Angkatan *</Label>
                <Select value={periodeId} onValueChange={setPeriodeId}>
                  <SelectTrigger className="rounded-xl border-border/15 bg-background h-10 text-xs">
                    <SelectValue placeholder="Pilih Periode Akademik" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                    {safePeriodes.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-xs font-bold">
                        {p.nama}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Nama Kelompok */}
              <div className="space-y-2 md:col-span-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nama Kelompok *</Label>
                <Input
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Kelompok A1, Ikhwan Tahsin 1"
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                  required
                />
              </div>

              {/* Deskripsi */}
              <div className="space-y-2 md:col-span-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Deskripsi (Opsional)</Label>
                <Textarea
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Tulis rincian atau catatan singkat kelompok ini..."
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20"
                  rows={2}
                />
              </div>

              {/* Kapasitas Maksimal */}
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kapasitas Maksimal</Label>
                <NumberInput
                  value={kapasitas}
                  onChange={setKapasitas}
                  min={1}
                  max={selectedClass ? remainingCapacity : 200}
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                />
                {selectedClass && (
                  <p className="text-[9px] text-muted-foreground leading-tight mt-1">
                    Kapasitas kelas: <span className="font-extrabold text-foreground">{selectedClass.kapasitas}</span>. Maksimal alokasi: <span className="font-extrabold text-primary">{remainingCapacity}</span>.
                  </p>
                )}
              </div>

              {/* Prefix NIS */}
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Prefix / Awalan NIS (Opsional)</Label>
                <Input
                  value={prefixNis}
                  onChange={(e) => setPrefixNis(e.target.value)}
                  placeholder="Format atau nomor awal NIS"
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10 font-mono placeholder:font-sans"
                />
                {(() => {
                  const preview = previewNisSequence(prefixNis, 1)
                  return (
                    <p className="text-[10px] text-muted-foreground leading-tight mt-1">
                      Preview NIS: <span className="font-mono font-bold text-foreground">{preview.current}</span>,{" "}
                      <span className="font-mono font-bold text-foreground">{preview.next}</span>, ...
                    </p>
                  )
                })()}
              </div>

              {/* Schedule Slot Builder Section */}
              <div className="md:col-span-2 border-t border-border/10 pt-4 space-y-3">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground block">
                  Jadwal Belajar (Multi-Slot)
                </Label>
                
                <div className="grid grid-cols-3 gap-3 items-end bg-card/40 border border-border/10 p-3.5 rounded-2xl shadow-inner">
                  <div className="space-y-1">
                    <Label className="text-[9px] text-muted-foreground uppercase font-extrabold">Hari</Label>
                    <Select value={currentDay} onValueChange={setCurrentDay}>
                      <SelectTrigger className="rounded-lg border-border/15 bg-background h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                        {allowedDays.map((day) => (
                          <SelectItem key={day} value={day} className="text-xs">
                            {day}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] text-muted-foreground uppercase font-extrabold">Mulai</Label>
                    <TimePicker value={startTime} onChange={setStartTime} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] text-muted-foreground uppercase font-extrabold">Selesai</Label>
                    <TimePicker value={endTime} onChange={setEndTime} />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleAddSlot}
                  className="w-full text-xs font-bold rounded-xl border border-border/25 text-foreground hover:bg-foreground/5 h-9 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4 text-primary" /> Tambah Slot Jadwal
                </Button>

                {/* Display Added Slots */}
                <div className="space-y-1.5 max-h-32 overflow-y-auto pt-1">
                  {slots.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl px-3.5 py-2 text-xs font-bold text-amber-600 dark:text-amber-500"
                    >
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>
                          {s.hari}: {s.jam_mulai} - {s.jam_selesai}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(idx)}
                        className="text-muted-foreground hover:text-foreground hover:bg-foreground/5 p-1 rounded-lg transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                  {slots.length === 0 && (
                    <div className="text-[10px] text-muted-foreground italic text-center py-4 bg-muted/20 border border-dashed border-border/10 rounded-xl">
                      Belum ada slot jadwal yang ditambahkan.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-5 pt-3 border-t border-border/10 shrink-0 gap-2 sm:gap-0 mt-auto bg-card/50">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-border/25 text-foreground hover:bg-foreground/5"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-bold shadow-sm"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" />Buat Kelompok</>}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
