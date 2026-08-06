"use client"

import * as React from "react"
import { GitFork, Globe, Check, Loader2, AlertCircle, CheckCircle2 } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Kelas } from "../types"

interface ClassTypeDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentClass: Kelas | null
  allClasses: Kelas[]
  onSave: (prerequisiteIds: string[]) => Promise<void>
}

export function ClassTypeDialog({
  open,
  onOpenChange,
  currentClass,
  allClasses = [],
  onSave
}: ClassTypeDialogProps) {
  const [classType, setClassType] = React.useState<"public" | "tiered">("public")
  const [selectedPrereqIds, setSelectedPrereqIds] = React.useState<string[]>([])
  const [submitting, setSubmitting] = React.useState(false)

  // Synchronize state when dialog opens or currentClass changes
  React.useEffect(() => {
    if (open && currentClass) {
      const existingPrereqs = currentClass.prerequisiteIds || []
      if (existingPrereqs.length > 0) {
        setClassType("tiered")
        setSelectedPrereqIds(existingPrereqs)
      } else {
        setClassType("public")
        setSelectedPrereqIds([])
      }
    }
  }, [open, currentClass])

  // Filter available parent classes (cannot be the current class itself)
  const candidateClasses = React.useMemo(() => {
    if (!currentClass) return []
    return allClasses.filter((c) => c.id !== currentClass.id)
  }, [allClasses, currentClass])

  const handleTogglePrereq = (classId: string) => {
    if (selectedPrereqIds.includes(classId)) {
      setSelectedPrereqIds(selectedPrereqIds.filter((id) => id !== classId))
    } else {
      setSelectedPrereqIds([...selectedPrereqIds, classId])
    }
  }

  const handleSubmit = async () => {
    const finalPrereqs = classType === "public" ? [] : selectedPrereqIds
    setSubmitting(true)
    try {
      await onSave(finalPrereqs)
      onOpenChange(false)
    } catch {
      // Error handling managed in parent
    } finally {
      setSubmitting(false)
    }
  }

  if (!currentClass) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-border/15 bg-card/95 backdrop-blur-md shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-foreground font-black text-lg flex items-center gap-2">
            <GitFork className="w-5 h-5 text-primary" />
            Konfigurasi Tipe Kelas
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            Atur apakah <strong>{currentClass.nama}</strong> merupakan Kelas Publik tanpa syarat atau Kelas Tingkatan yang memerlukan kelulusan kelas lain.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Class Type Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Option 1: Kelas Publik */}
            <button
              type="button"
              onClick={() => {
                setClassType("public")
                setSelectedPrereqIds([])
              }}
              className={cn(
                "flex flex-col p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative group",
                classType === "public"
                  ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40"
                  : "border-border/15 bg-background/60 hover:bg-foreground/5 hover:border-border/30"
              )}
            >
              <div className="flex items-center justify-between w-full mb-1.5">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "p-1.5 rounded-lg transition-colors",
                    classType === "public" ? "bg-primary text-white" : "bg-muted text-muted-foreground group-hover:text-foreground"
                  )}>
                    <Globe className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-foreground">Kelas Publik</span>
                </div>
                {classType === "public" && (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Pendaftaran bebas tanpa syarat kelulusan kelas sebelumnya.
              </p>
            </button>

            {/* Option 2: Kelas Tingkatan */}
            <button
              type="button"
              onClick={() => setClassType("tiered")}
              className={cn(
                "flex flex-col p-3.5 rounded-xl border text-left transition-all duration-200 cursor-pointer relative group",
                classType === "tiered"
                  ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary/40"
                  : "border-border/15 bg-background/60 hover:bg-foreground/5 hover:border-border/30"
              )}
            >
              <div className="flex items-center justify-between w-full mb-1.5">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "p-1.5 rounded-lg transition-colors",
                    classType === "tiered" ? "bg-primary text-white" : "bg-muted text-muted-foreground group-hover:text-foreground"
                  )}>
                    <GitFork className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-black text-foreground">Kelas Tingkatan</span>
                </div>
                {classType === "tiered" && (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                )}
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                Siswa wajib Aktif / Lulus dari kelas prasyarat terlebih dahulu.
              </p>
            </button>
          </div>

          {/* Conditional Prerequisites Selector */}
          {classType === "tiered" && (
            <div className="space-y-2.5 p-3.5 rounded-xl bg-muted/30 border border-border/15 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-black text-foreground flex items-center gap-1.5">
                  <GitFork className="w-3.5 h-3.5 text-primary" />
                  Syarat Kelulusan Kelas Induk
                </Label>
                <span className="text-[10px] font-bold text-muted-foreground">
                  {selectedPrereqIds.length} dipilih
                </span>
              </div>

              {candidateClasses.length === 0 ? (
                <div className="flex items-center gap-2 p-3 text-xs font-bold text-amber-600 bg-amber-500/10 rounded-lg">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Tidak ada pilihan kelas lain di sistem.</span>
                </div>
              ) : (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {candidateClasses.map((c) => {
                    const isChecked = selectedPrereqIds.includes(c.id)
                    return (
                      <div
                        key={c.id}
                        onClick={() => handleTogglePrereq(c.id)}
                        className={cn(
                          "flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer select-none",
                          isChecked
                            ? "bg-primary/10 border-primary/30 text-foreground font-bold"
                            : "bg-card border-border/10 hover:bg-foreground/5 text-muted-foreground"
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <Checkbox
                            id={`prereq-${c.id}`}
                            checked={isChecked}
                            onCheckedChange={() => handleTogglePrereq(c.id)}
                          />
                          <span className="text-xs font-extrabold text-foreground">{c.nama}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] px-2 py-0.5">
                          {c.slug}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-row justify-end items-center gap-2 pt-2 border-t border-border/10">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
            className="rounded-xl text-xs font-bold h-9 px-4 cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || (classType === "tiered" && selectedPrereqIds.length === 0)}
            className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold h-9 px-4 gap-1.5 shadow-sm cursor-pointer"
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan Tipe Kelas"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
