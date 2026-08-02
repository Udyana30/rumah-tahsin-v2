"use client"

import * as React from "react"
import { GraduationCap, Loader2, ArrowRight, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog"
import { DatePicker } from "@/components/ui/date-picker"
import { toast } from "sonner"
import { Student, Kelas, Kelompok } from "../types"

interface MutasiKelasModalProps {
  isOpen: boolean
  onClose: () => void
  student: Student | null
  kelasList: Kelas[]
  groups: Kelompok[]
  riwayatList?: any[]
  onSuccess: () => void
}

export function MutasiKelasModal({
  isOpen,
  onClose,
  student,
  kelasList,
  groups,
  riwayatList = [],
  onSuccess
}: MutasiKelasModalProps) {
  const [loading, setLoading] = React.useState(false)
  const [targetKelasId, setTargetKelasId] = React.useState("")
  const [targetKelompokId, setTargetKelompokId] = React.useState("none")
  const [tanggalMulai, setTanggalMulai] = React.useState(
    new Date().toISOString().split("T")[0]
  )
  const [catatan, setCatatan] = React.useState("")

  // Filter target classes so that ONLY higher tier/level classes are shown
  const eligibleTargetClasses = React.useMemo(() => {
    if (!student || !kelasList.length) return []

    // 1. Identify current active class ID
    const currentKelasId =
      (student as any).siswaKelas?.[0]?.kelasId ||
      student.kelas_ids?.[0] ||
      kelasList.find((k: any) => k.nama === student.kelas)?.id ||
      ""

    const excludedIds = new Set<string>()

    // Helper: Collect all prerequisite parent IDs recursively
    const collectPrereqTree = (kelasId: string) => {
      if (!kelasId) return
      excludedIds.add(kelasId)

      const targetObj = kelasList.find((k: any) => k.id === kelasId)
      if (!targetObj) return

      const pIds: string[] =
        targetObj.prerequisiteIds ||
        (targetObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
        (targetObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
        []

      pIds.forEach((pid) => {
        if (!excludedIds.has(pid)) {
          collectPrereqTree(pid)
        }
      })
    }

    // Exclude current class & all its prerequisite parent classes (lower classes)
    if (currentKelasId) {
      collectPrereqTree(currentKelasId)
    }

    // Exclude past completed classes in student's history
    if (Array.isArray(riwayatList)) {
      riwayatList.forEach((r) => {
        if (r.kelasId) {
          collectPrereqTree(r.kelasId)
        }
      })
    }

    // Helper: Calculate depth/level of a class
    const getClassLevel = (kId: string, visited = new Set<string>()): number => {
      if (visited.has(kId)) return 0
      visited.add(kId)

      const kObj = kelasList.find((k: any) => k.id === kId)
      if (!kObj) return 0

      const pIds: string[] =
        kObj.prerequisiteIds ||
        (kObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
        (kObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
        []

      if (pIds.length === 0) return 0
      const levels = pIds.map((pid) => getClassLevel(pid, new Set(visited)))
      return 1 + Math.max(...levels)
    }

    const currentLevel = currentKelasId ? getClassLevel(currentKelasId) : -1

    // Filter to ONLY include classes that are strictly HIGHER in level (targetLevel > currentLevel)
    return kelasList.filter((k) => {
      if (excludedIds.has(k.id)) return false
      const targetLevel = getClassLevel(k.id)
      return targetLevel > currentLevel
    })
  }, [student, kelasList, riwayatList])

  // Filter groups according to target class
  const filteredGroups = React.useMemo(() => {
    if (!targetKelasId) return []
    return groups.filter((g) => g.kelasId === targetKelasId)
  }, [targetKelasId, groups])

  const targetKelasObj = React.useMemo(() => {
    return kelasList.find((k) => k.id === targetKelasId)
  }, [targetKelasId, kelasList])

  React.useEffect(() => {
    if (isOpen) {
      setTargetKelasId("")
      setTargetKelompokId("none")
      setTanggalMulai(new Date().toISOString().split("T")[0])
      setCatatan("")
    }
  }, [isOpen])

  if (!student) return null

  const currentKelasNama = student.kelas || "Belum Ada Kelas"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetKelasId) {
      toast.error("Silakan pilih kelas tingkat atas tujuan")
      return
    }
    if (!tanggalMulai) {
      toast.error("Silakan pilih tanggal mulai aktif kelas baru")
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/students/${student.nis}/mutation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetKelasId,
          targetKelompokId: targetKelompokId !== "none" ? targetKelompokId : null,
          tanggalMulai: new Date(tanggalMulai).toISOString(),
          catatan
        })
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.detail || "Gagal memproses kenaikan kelas")
      }

      toast.success(`Berhasil menaikkan kelas ${student.nama} ke ${targetKelasObj?.nama || "kelas baru"}`)
      onSuccess()
      onClose()
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses kenaikan kelas")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md w-full rounded-2xl p-6 bg-background border border-border/10 shadow-2xl">
        <DialogHeader className="space-y-1 text-left">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-black tracking-tight text-foreground">
                Kenaikan Kelas Siswa
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Proses kelulusan & kenaikan tingkat kelas siswa ke jenjang pembelajaran berikutnya.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-3">
          {/* Summary Box */}
          <div className="p-3.5 rounded-xl bg-muted/40 border border-border/10 space-y-2">
            <div className="text-[11px] text-muted-foreground font-bold">
              Siswa: <span className="text-foreground font-extrabold">{student.nama}</span> ({student.nis})
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 font-extrabold border border-amber-500/20 text-[10px]">
                {currentKelasNama}
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold border border-emerald-500/20 text-[10px]">
                {targetKelasObj ? targetKelasObj.nama : "Pilih Kelas Tingkat Atas..."}
              </span>
            </div>
          </div>

          {/* Target Class Selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider">
              Kelas Tingkat Atas <span className="text-destructive">*</span>
            </label>
            <Select value={targetKelasId} onValueChange={(val) => {
              setTargetKelasId(val)
              setTargetKelompokId("none")
            }}>
              <SelectTrigger className="rounded-xl bg-card">
                <SelectValue placeholder="Pilih Kelas Tingkat Atas" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                {eligibleTargetClasses.length === 0 ? (
                  <SelectItem value="none" disabled className="text-xs text-muted-foreground italic">
                    Siswa telah mencapai tingkat kelas tertinggi (Lulus Akhir)
                  </SelectItem>
                ) : (
                  eligibleTargetClasses.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.nama} (Rp {k.biaya.toLocaleString("id-ID")}/bln)
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Target Group Selection */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider">
              Kelompok Belajar Baru
            </label>
            <Select value={targetKelompokId} onValueChange={setTargetKelompokId} disabled={!targetKelasId}>
              <SelectTrigger className="rounded-xl bg-card">
                <SelectValue placeholder="Pilih Kelompok (Opsional)" />
              </SelectTrigger>
              <SelectContent className="bg-card">
                <SelectItem value="none">Belum Ditempatkan</SelectItem>
                {filteredGroups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.nama}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Effective Date */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider">
              Tanggal Efektif Mulai Kelas Baru <span className="text-destructive">*</span>
            </label>
            <DatePicker
              value={tanggalMulai}
              onChange={(date) => setTanggalMulai(date)}
              placeholder="Pilih Tanggal Efektif"
            />
            <p className="text-[10px] text-muted-foreground">
              Tarif & kewajiban kelas tingkat atas akan berlaku mulai tanggal efektif ini.
            </p>
          </div>

          {/* Note */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase font-extrabold text-muted-foreground tracking-wider">
              Catatan Kenaikan Kelas
            </label>
            <Input
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Lulus evaluasi kenaikan tingkat"
              className="rounded-xl bg-card"
            />
          </div>

          {/* Info Notice */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 text-[10px] leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-500" />
            <span>
              Riwayat transaksi keuangan siswa di kelas sebelumnya akan tetap tersimpan aman dan tercatat pada Laporan Keuangan kelas asal secara historis.
            </span>
          </div>

          <DialogFooter className="pt-2 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl text-xs font-bold"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-bold text-xs shadow-sm"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Proses Naik Kelas
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
