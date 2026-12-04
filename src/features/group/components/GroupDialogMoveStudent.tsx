"use client"

import * as React from "react"
import axios from "axios"
import { Loader2, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Siswa } from "../types"
import { useGroupDetail } from "../hooks/useGroupDetail"

interface GroupDialogMoveStudentProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  kelasId: string
  student: Siswa | null
  onSuccess: () => void
}

export function GroupDialogMoveStudent({
  open,
  onOpenChange,
  groupId,
  kelasId,
  student,
  onSuccess
}: GroupDialogMoveStudentProps) {
  const { moveStudent } = useGroupDetail(groupId)
  const [targetGroupId, setTargetGroupId] = React.useState("")
  const [otherGroups, setOtherGroups] = React.useState<any[]>([])
  const [loadingOtherGroups, setLoadingOtherGroups] = React.useState(false)
  const [moving, setMoving] = React.useState(false)

  const loadOtherGroups = async () => {
    setLoadingOtherGroups(true)
    try {
      const res = await axios.get<any[]>("/api/groups")
      const filtered = (res.data || []).filter(
        (g) => g.kelasId === kelasId && g.id !== groupId
      )
      setOtherGroups(filtered)
    } catch (e) {
      toast.error("Gagal memuat daftar kelompok belajar")
    } finally {
      setLoadingOtherGroups(false)
    }
  }

  React.useEffect(() => {
    if (open && student) {
      setTargetGroupId("")
      loadOtherGroups()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, student])

  const handleMoveStudent = async () => {
    if (!student) return
    if (!targetGroupId) {
      toast.error("Pilih kelompok belajar tujuan terlebih dahulu")
      return
    }
    setMoving(true)
    try {
      await moveStudent(student.nis, targetGroupId)
      toast.success(`Berhasil memindahkan ${student.nama} ke kelompok belajar baru`)
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memindahkan siswa")
    } finally {
      setMoving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-border/15 bg-card/95 backdrop-blur-md shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground font-black text-xl">Pindahkan Siswa Kelompok</DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Pindahkan siswa <strong>{student?.nama}</strong> ke kelompok belajar lain di kelas yang sama.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelompok Belajar Tujuan *</Label>
            {loadingOtherGroups ? (
              <div className="flex justify-center py-4">
                <LoadingSpinner label="Memuat Kelompok..." size="sm" />
              </div>
            ) : otherGroups.length === 0 ? (
              <div className="text-xs text-amber-600 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Tidak ada kelompok belajar lain yang tersedia untuk kelas ini.</span>
              </div>
            ) : (
              <Select value={targetGroupId} onValueChange={setTargetGroupId}>
                <SelectTrigger className="rounded-xl border-border/15 bg-background h-10 text-xs">
                  <SelectValue placeholder="Pilih Kelompok Tujuan" />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border/15 rounded-xl shadow-lg">
                  {otherGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id} className="text-xs">
                      {g.nama} ({g.siswa_count ?? g.siswa?.length ?? 0}/{g.kapasitas} siswa)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-4 border-t border-border/10">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border-border/25 text-foreground hover:bg-foreground/5 h-10"
          >
            Batal
          </Button>
          <Button
            onClick={handleMoveStudent}
            disabled={moving || !targetGroupId}
            className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-sm h-10"
          >
            {moving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Pindahkan Siswa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
