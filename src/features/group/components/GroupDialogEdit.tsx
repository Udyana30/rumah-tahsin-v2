"use client"

import * as React from "react"
import { Plus, Loader2, Calendar, X, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input, NumberInput } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TimePicker } from "@/components/ui/time-picker"
import { useGroupDetail } from "../hooks/useGroupDetail"
import { Kelompok, Kelas, ScheduleSlot } from "../types"
import { parseDaysArray, parseScheduleArray } from "@/utils/date-utils"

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

  const parentClass = React.useMemo(() => {
    return classes.find((c) => c.id === group.kelasId)
  }, [classes, group.kelasId])

  const remainingCapacity = React.useMemo(() => {
    if (!parentClass) return 0
    const classGroups = groups.filter((g) => g.kelasId === group.kelasId && g.id !== group.id)
    const usedCapacity = classGroups.reduce((sum, g) => sum + g.kapasitas, 0)
    return Math.max(0, parentClass.kapasitas - usedCapacity)
  }, [parentClass, groups, group.kelasId, group.id])

  const [editNama, setEditNama] = React.useState("")
  const [editDeskripsi, setEditDeskripsi] = React.useState("")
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
      setEditKapasitas(group.kapasitas || 30)
      setEditPrefixNis(group.prefixNis || "")
      setEditSlots(parseScheduleArray(group.jadwal))
      
      if (allowedDays.length > 0) {
        setCurrentDay(allowedDays[0])
      } else {
        setCurrentDay("Senin")
      }
    }
  }, [open, group, allowedDays])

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

  const handleSaveGroup = async () => {
    if (!editNama) {
      toast.error("Nama kelompok wajib diisi")
      return
    }
    if (parentClass && editKapasitas > remainingCapacity) {
      toast.error(`Kapasitas tidak boleh melebihi sisa slot kelas induk (${remainingCapacity} siswa)`)
      return
    }
    setSavingGroup(true)
    try {
      await updateGroup({
        nama: editNama,
        deskripsi: editDeskripsi,
        kelas_id: group.kelasId,
        jadwal: editSlots,
        kapasitas: editKapasitas,
        prefix_nis: editPrefixNis || undefined
      })
      toast.success("Kelompok belajar berhasil diperbarui")
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memperbarui kelompok")
    } finally {
      setSavingGroup(false)
    }
  }

  const handleDeleteGroup = async () => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus kelompok "${group.nama}"? Siswa di dalamnya akan dikeluarkan dari kelompok ini.`)) return
    try {
      await deleteGroup()
      toast.success("Kelompok berhasil dihapus")
      onOpenChange(false)
      onDeleteSuccess()
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menghapus kelompok")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="3xl" className="rounded-2xl border border-border/15 bg-card/95 backdrop-blur-md max-h-[90vh] flex flex-col shadow-lg p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border/10 shrink-0">
          <DialogTitle className="text-foreground font-black text-xl">Edit Kelompok Belajar</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5">
            Perbarui informasi dasar kelompok, batasan kapasitas, dan format penomoran NIS-nya.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kelas Induk (Disabled/ReadOnly) */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelas Induk</Label>
              <div className="flex items-center h-10 px-3 rounded-xl border border-border/10 bg-muted/40 text-xs font-semibold text-muted-foreground select-none">
                {group.kelas_nama || "—"}
              </div>
            </div>

            {/* Nama Kelompok */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Nama Kelompok *</Label>
              <Input
                value={editNama}
                onChange={(e) => setEditNama(e.target.value)}
                placeholder="Contoh: Kelompok A1, Ikhwan Tahsin 1"
                className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10"
                required
              />
            </div>

            {/* Deskripsi */}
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

            {/* Kapasitas Maksimal */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kapasitas Maksimal</Label>
              <NumberInput
                value={editKapasitas}
                onChange={setEditKapasitas}
                min={1}
                max={parentClass ? remainingCapacity : 200}
              />
              {parentClass && (
                <p className="text-[9px] text-muted-foreground leading-tight mt-1">
                  Kapasitas kelas induk: <span className="font-extrabold text-foreground">{parentClass.kapasitas}</span>. Sisa kuota kelompok: <span className="font-extrabold text-primary">{remainingCapacity}</span>.
                </p>
              )}
            </div>

            {/* Prefix NIS */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Prefix Format NIS (Opsional)</Label>
              <Input
                value={editPrefixNis}
                onChange={(e) => setEditPrefixNis(e.target.value)}
                placeholder="Contoh: RT-T4- (NIS: RT-T4-0001)"
                className="rounded-xl border-border/15 bg-background focus:ring-primary/20 h-10 font-mono"
              />
              <p className="text-[9px] text-muted-foreground leading-tight">
                Kosongkan untuk menggunakan format tahun bawaan (RT-YYYY-).
              </p>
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

        <div className="p-5 pt-3 border-t border-border/10 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-3 w-full bg-card/50 mt-auto">
          <Button
            type="button"
            variant="destructiveLow"
            size="sm"
            onClick={handleDeleteGroup}
            className="w-full sm:w-auto rounded-xl text-xs font-bold gap-1.5 cursor-pointer h-9 order-last sm:order-first"
          >
            <Trash2 className="w-3.5 h-3.5" /> Hapus Kelompok
          </Button>

          <div className="flex gap-2 w-full sm:w-auto justify-end ml-auto">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-border/25 text-foreground hover:bg-foreground/5 h-9"
            >
              Batal
            </Button>
            <Button
              onClick={handleSaveGroup}
              disabled={savingGroup}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 font-bold shadow-sm h-9"
            >
              {savingGroup ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Perubahan"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
