"use client"

import * as React from "react"
import { Plus, Loader2, Calendar, X, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TimePicker } from "@/components/ui/time-picker"
import { useGroupDetail } from "../hooks/useGroupDetail"
import { useGroups } from "../hooks/useGroups"
import { Kelompok, Kelas, ScheduleSlot } from "../types"
import { parseDaysArray, parseScheduleArray } from "@/utils/date-utils"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { previewNisSequence } from "@/utils/nis-format"

interface GroupDialogEditProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  group: Kelompok
  classes: Kelas[]
  groups: Kelompok[]
  onSuccess: () => void
  onDeleteSuccess: () => void
}

export function GroupDialogEdit({
  open,
  onOpenChange,
  groupId,
  group,
  classes,
  groups,
  onSuccess,
  onDeleteSuccess
}: GroupDialogEditProps) {
  const { updateGroup, deleteGroup } = useGroupDetail(groupId)
  const { periodes } = useGroups()

  const safeClasses = React.useMemo(() => (Array.isArray(classes) ? classes : []), [classes])
  const safePeriodes = React.useMemo(() => (Array.isArray(periodes) ? periodes : []), [periodes])

  const parentClass = React.useMemo(() => {
    return safeClasses.find((c) => c.id === group.kelasId)
  }, [safeClasses, group.kelasId])

  const currentEnrolled = group.siswa_count ?? group.siswa?.length ?? 0

  const remainingCapacity = React.useMemo(() => {
    if (!parentClass) return 0
    const otherClassGroups = groups.filter((g) => g.kelasId === group.kelasId && g.id !== group.id)
    const otherAllocated = otherClassGroups.reduce(
      (sum, g) => sum + (g.kapasitas || 0),
      0
    )
    return Math.max(0, parentClass.kapasitas - otherAllocated)
  }, [parentClass, groups, group.kelasId, group.id])

  const maxAllowedCapacity = React.useMemo(() => {
    if (!parentClass) return 200
    return Math.max(group.kapasitas || 30, remainingCapacity)
  }, [parentClass, group.kapasitas, remainingCapacity])

  const minAllowedCapacity = React.useMemo(() => {
    return Math.max(1, currentEnrolled)
  }, [currentEnrolled])

  const [editNama, setEditNama] = React.useState("")
  const [editDeskripsi, setEditDeskripsi] = React.useState("")
  const [editPeriodeId, setEditPeriodeId] = React.useState("auto")
  const [editKapasitas, setEditKapasitas] = React.useState(30)
  const [editPrefixNis, setEditPrefixNis] = React.useState("")
  const [editSlots, setEditSlots] = React.useState<ScheduleSlot[]>([])
  const [currentDay, setCurrentDay] = React.useState("Senin")
  const [startTime, setStartTime] = React.useState("08:00")
  const [endTime, setEndTime] = React.useState("10:00")
  const [savingGroup, setSavingGroup] = React.useState(false)

  // Allowed days for schedule builder based on parent class
  const allowedDays = React.useMemo(() => {
    if (!group || !classes) return ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
    const parentClass = classes.find((c) => c.id === group.kelasId)
    if (!parentClass || !parentClass.jadwal) return ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
    
    const list = parseDaysArray(parentClass.jadwal)
    return list.length > 0 ? list : ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Ahad"]
  }, [classes, group])

  // Initialize/reset form fields when dialog opens
  React.useEffect(() => {
    if (open && group) {
      setEditNama(group.nama)
      setEditDeskripsi(group.deskripsi || "")
      const initialPeriod = group.periodeId || parentClass?.periodeId || safePeriodes.find((p) => p.aktif)?.id || safePeriodes[0]?.id || ""
      setEditPeriodeId(initialPeriod)
      setEditKapasitas(group.kapasitas || 30)
      setEditPrefixNis(group.prefixNis || "")
      setEditSlots(parseScheduleArray(group.jadwal))
      
      if (allowedDays.length > 0) {
        setCurrentDay(allowedDays[0])
      }
    }
  }, [allowedDays, group, open, parentClass?.periodeId, safePeriodes])

  const handleAddSlot = () => {
    if (!startTime || !endTime) {
      toast.error("Jam mulai dan selesai wajib diisi")
      return
    }
    if (startTime >= endTime) {
      toast.error("Jam mulai harus lebih awal dari jam selesai")
      return
    }
    const exists = editSlots.find(
      (s) => s.hari === currentDay && s.jam_mulai === startTime && s.jam_selesai === endTime
    )
    if (exists) {
      toast.error("Slot jadwal ini sudah ditambahkan")
      return
    }
    setEditSlots([...editSlots, { hari: currentDay, jam_mulai: startTime, jam_selesai: endTime }])
  }

  const handleRemoveSlot = (index: number) => {
    setEditSlots(editSlots.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editNama) {
      toast.error("Nama kelompok wajib diisi")
      return
    }
    if (parentClass && editKapasitas > maxAllowedCapacity) {
      toast.error(`Kapasitas tidak boleh melebihi batas alokasi kelas (${maxAllowedCapacity} siswa)`)
      return
    }
    if (editKapasitas < minAllowedCapacity) {
      toast.error(`Kapasitas tidak boleh kurang dari jumlah siswa aktif yang sudah terdaftar (${minAllowedCapacity} siswa)`)
      return
    }

    setSavingGroup(true)
    try {
      await updateGroup({
        nama: editNama,
        deskripsi: editDeskripsi,
        kelas_id: group.kelasId,
        periode_id: editPeriodeId || undefined,
        jadwal: editSlots,
        kapasitas: editKapasitas,
        prefix_nis: editPrefixNis.trim()
      })
      toast.success("Kelompok belajar berhasil diperbarui")
      onOpenChange(false)
      onSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memperbarui kelompok belajar")
    } finally {
      setSavingGroup(false)
    }
  }

  const [deleteConfirmOpen, setDeleteConfirmOpen] = React.useState(false)
  const [deleteLoading, setDeleteLoading] = React.useState(false)

  const handleConfirmDelete = async () => {
    setDeleteLoading(true)
    try {
      await deleteGroup()
      toast.success("Kelompok belajar berhasil dihapus")
      onOpenChange(false)
      onDeleteSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menghapus kelompok belajar")
    } finally {
      setDeleteLoading(false)
      setDeleteConfirmOpen(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="3xl" className="rounded-2xl border border-border/15 bg-card/95 backdrop-blur-md max-h-[90vh] flex flex-col shadow-lg p-0 overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden max-h-[90vh]">
          <DialogHeader className="p-5 pb-3 border-b border-border/10 shrink-0">
            <DialogTitle className="text-foreground font-black text-xl">Edit Kelompok Belajar</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground mt-0.5">
              Perbarui konfigurasi nama, kuota alokasi, dan jadwal belajar kelompok.
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelas Induk</Label>
                <Input
                  value={parentClass?.nama || "Loading..."}
                  disabled
                  className="rounded-xl border-border/15 bg-muted/30 h-10 text-xs font-bold text-muted-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Periode Akademik / Angkatan</Label>
                <Select value={editPeriodeId} onValueChange={setEditPeriodeId}>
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

              <div className="space-y-2 md:col-span-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nama Kelompok *</Label>
                <Input
                  value={editNama}
                  onChange={(e) => setEditNama(e.target.value)}
                  placeholder="Contoh: Kelompok A1, Ikhwan Tahsin 1"
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                  required
                />
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Deskripsi (Opsional)</Label>
                <Textarea
                  value={editDeskripsi}
                  onChange={(e) => setEditDeskripsi(e.target.value)}
                  placeholder="Tulis rincian atau catatan singkat kelompok ini..."
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kapasitas Maksimal</Label>
                <NumberInput
                  value={editKapasitas}
                  onChange={setEditKapasitas}
                  min={minAllowedCapacity}
                  max={maxAllowedCapacity}
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                />
                {parentClass && (
                  <p className="text-[9px] text-muted-foreground leading-tight mt-1">
                    Kapasitas kelas: <span className="font-extrabold text-foreground">{parentClass.kapasitas}</span>. Maksimal alokasi: <span className="font-extrabold text-primary">{maxAllowedCapacity}</span>.
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Prefix / Awalan NIS (Opsional)</Label>
                <Input
                  value={editPrefixNis}
                  onChange={(e) => setEditPrefixNis(e.target.value)}
                  placeholder="Format atau nomor awal NIS"
                  className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10 font-mono placeholder:font-sans"
                />
                {(() => {
                  const prefixChanged = editPrefixNis.trim() !== (group.prefixNis ?? "").trim()
                  const nextStep = prefixChanged ? 1 : Math.max(1, group.lastSeq || 1)
                  const preview = previewNisSequence(editPrefixNis, nextStep)
                  return (
                    <p className="text-[10px] text-muted-foreground leading-tight mt-1">
                      Preview NIS: <span className="font-mono font-bold text-foreground">{preview.current}</span>,{" "}
                      <span className="font-mono font-bold text-foreground">{preview.next}</span>, ...
                      {prefixChanged && (
                        <span className="ml-1 text-amber-600 dark:text-amber-400 font-semibold">(urutan direset)</span>
                      )}
                    </p>
                  )
                })()}
              </div>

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

                <div className="space-y-1.5 max-h-32 overflow-y-auto pt-1">
                  {editSlots.map((s, idx) => (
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
                  {editSlots.length === 0 && (
                    <div className="text-[10px] text-muted-foreground italic text-center py-4 bg-muted/20 border border-dashed border-border/10 rounded-xl">
                      Belum ada slot jadwal yang ditambahkan.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-5 pt-3 border-t border-border/10 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-3 w-full bg-card/50 mt-auto">
            <Button
              type="button"
              variant="destructiveLow"
              size="sm"
              onClick={() => setDeleteConfirmOpen(true)}
              className="w-full sm:w-auto rounded-xl text-xs font-bold gap-1.5 cursor-pointer h-9 order-last sm:order-first"
            >
              <Trash2 className="w-3.5 h-3.5" /> Hapus Kelompok
            </Button>

            <div className="flex gap-2 w-full sm:w-auto justify-end ml-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="rounded-xl border border-border/25 text-foreground hover:bg-foreground/5 h-9"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={savingGroup}
                className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-bold shadow-sm h-9"
              >
                {savingGroup ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Perubahan"}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>

      {/* Confirm Delete Group Global Alert Dialog */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Hapus Kelompok Belajar?"
        description={`Apakah Anda yakin ingin menghapus kelompok ${group?.nama}? Seluruh data riwayat kelompok ini akan dihapus.`}
        confirmText="Ya, Hapus Kelompok"
        cancelText="Batal"
        variant="destructive"
        loading={deleteLoading}
        onConfirm={handleConfirmDelete}
      />
    </Dialog>
  )
}
