"use client"

import * as React from "react"
import axios from "axios"
import { Loader2, AlertCircle, CheckCircle2, GitFork, MapPin, Mail } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { FilterSearchInput } from "@/components/ui/filter-controls"
import { Label } from "@/components/ui/label"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Checkbox } from "@/components/ui/checkbox"
import { previewNisSequence } from "@/utils/nis-format"
import { extractCandidateThirdInfo, extractRegistrantName } from "@/features/registration/utils/status-utils"

interface GroupDialogAssignCandidateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  kelasId: string
  kelasNama: string
  prefixNis?: string
  lastSeq?: number
  onSuccess: () => void
}

export function GroupDialogAssignCandidate({
  open,
  onOpenChange,
  groupId,
  kelasId,
  kelasNama,
  prefixNis,
  lastSeq = 1,
  onSuccess
}: GroupDialogAssignCandidateProps) {
  const [candidates, setCandidates] = React.useState<any[]>([])
  const [loadingCandidates, setLoadingCandidates] = React.useState(false)
  const [selectedPids, setSelectedPids] = React.useState<string[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")
  const [finalizing, setFinalizing] = React.useState(false)
  const [isAdvancedClass, setIsAdvancedClass] = React.useState(false)
  const [prerequisiteClasses, setPrerequisiteClasses] = React.useState<{ id: string; nama: string }[]>([])

  // Load Candidates
  const loadCandidates = async () => {
    setLoadingCandidates(true)
    try {
      // 1. Fetch class details to check for prerequisites
      const classRes = await axios.get(`/api/classes/${kelasId}`)
      const classData = classRes.data
      const prereqs = classData?.prerequisiteClasses || []

      if (prereqs.length > 0) {
        setIsAdvancedClass(true)
        setPrerequisiteClasses(prereqs)
        const prereqIds = prereqs.map((p: any) => p.id)

        // Fetch all active & graduated students
        const studentsRes = await axios.get<any>("/api/students?limit=5000")
        const allStudents: any[] = Array.isArray(studentsRes.data)
          ? studentsRes.data
          : (studentsRes.data?.data || [])

        // Filter eligible students: status Aktif or Lulus, belongs to at least one prerequisite class, and not already in this group
        const eligible = allStudents.filter((s) => {
          const isEligibleStatus = s.status === "Aktif" || s.status === "Lulus"
          const inPrereqClass = s.kelas_ids && s.kelas_ids.some((cid: string) => prereqIds.includes(cid))
          const inThisGroup = s.kelompok_ids && s.kelompok_ids.includes(groupId)
          return isEligibleStatus && inPrereqClass && !inThisGroup
        })

        setCandidates(
          eligible.map((s) => ({
            id: s.nis,
            nis: s.nis,
            nomor_pendaftaran: s.nis,
            nama: s.nama,
            jenisKelamin: s.jenisKelamin,
            kelasNama: s.kelas,
            status: s.status,
            alamat: s.alamat || "",
            formData: {
              ...(s.formData && typeof s.formData === "object" ? s.formData : {}),
              nama: s.nama,
              jenisKelamin: s.jenisKelamin,
              alamat: s.alamat || ""
            }
          }))
        )
      } else {
        setIsAdvancedClass(false)
        setPrerequisiteClasses([])
        // Fetch new registrants for normal class
        const res = await axios.get<any[]>("/api/registrants?status=Disetujui")
        const filtered = (res.data || []).filter(
          (c) => c.kelas_id === kelasId && !c.akun_generated
        )
        setCandidates(filtered)
      }
    } catch (e) {
      toast.error("Gagal memuat data calon siswa")
    } finally {
      setLoadingCandidates(false)
    }
  }

  React.useEffect(() => {
    if (open && groupId) {
      loadCandidates()
    } else {
      setSelectedPids([])
      setSearchQuery("")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, groupId])

  const handleAssignCandidate = async () => {
    if (selectedPids.length === 0) {
      toast.error("Pilih minimal satu calon siswa")
      return
    }
    setFinalizing(true)
    try {
      if (isAdvancedClass) {
        // Assign existing students from prerequisite classes
        const res = await axios.post(`/api/groups/${groupId}/assign-students`, {
          student_nises: selectedPids
        })
        const results = res.data || []
        toast.success(`Berhasil memasukkan ${results.length} siswa lulus/aktif dari kelas prasyarat!`)
      } else {
        // Assign new registrants
        const res = await axios.post("/api/registrants/finalisasi-kelompok-bulk", {
          pendaftar_ids: selectedPids,
          kelompok_id: groupId
        })
        const results = res.data || []
        toast.success(`Berhasil menempatkan ${results.length} siswa baru dan merilis NIS!`)
      }
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal mengalokasikan calon siswa")
    } finally {
      setFinalizing(false)
    }
  }

  // Filter candidates based on search (nama, nomor pendaftaran / NIS, dan alamat / email)
  const filteredCandidates = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return candidates

    return candidates.filter((c) => {
      const candName = extractRegistrantName(c).toLowerCase()
      const candCode = String(c.nomor_pendaftaran || c.nis || c.id || "").toLowerCase()
      const thirdInfo = extractCandidateThirdInfo(c)
      const thirdVal = thirdInfo ? thirdInfo.value.toLowerCase() : ""
      return candName.includes(q) || candCode.includes(q) || thirdVal.includes(q)
    })
  }, [candidates, searchQuery])

  const isAllSelected = React.useMemo(() => {
    if (filteredCandidates.length === 0) return false
    return filteredCandidates.every((c) => selectedPids.includes(c.id))
  }, [filteredCandidates, selectedPids])

  const handleToggleSelectAll = () => {
    const filteredIds = filteredCandidates.map((c) => c.id)
    if (isAllSelected) {
      setSelectedPids(selectedPids.filter((id) => !filteredIds.includes(id)))
    } else {
      setSelectedPids(Array.from(new Set([...selectedPids, ...filteredIds])))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl border-border/15 bg-card/95 backdrop-blur-md shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-foreground font-black text-xl flex items-center gap-2">
            {isAdvancedClass && <GitFork className="w-5 h-5 text-primary" />}
            {isAdvancedClass ? "Tambah Siswa Tingkat Lanjut" : "Tempatkan Calon Siswa Baru"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-normal">
            {isAdvancedClass ? (
              <>Pilih siswa yang telah <strong>Aktif</strong> atau <strong>Lulus</strong> dari kelas prasyarat untuk dimasukkan ke kelompok <strong>{kelasNama}</strong>.</>
            ) : (
              <>Pilih satu atau beberapa calon siswa terverifikasi dari kelas induk <strong>{kelasNama}</strong> untuk dimasukkan ke kelompok belajar ini.</>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {/* Advanced Class Prerequisite Badge Notice */}
          {isAdvancedClass && prerequisiteClasses.length > 0 && (
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-primary">
                <GitFork className="w-4 h-4 shrink-0" />
                <span>Kriteria Prasarat Kelas (Inherit)</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Menampilkan siswa berstatus Aktif / Lulus dari kelas:{" "}
                <span className="font-extrabold text-foreground">
                  {prerequisiteClasses.map((p) => p.nama).join(", ")}
                </span>
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-xs font-black text-foreground">
              {isAdvancedClass ? "Daftar Siswa Prasyarat memenuhi Syarat" : "Daftar Calon Siswa"}
            </Label>

            {loadingCandidates ? (
              <div className="flex justify-center py-6">
                <LoadingSpinner label="Memuat Calon Siswa..." size="sm" />
              </div>
            ) : candidates.length === 0 ? (
              <div className="text-xs text-amber-600 bg-amber-500/10 border border-amber-500/20 p-3.5 rounded-xl font-bold flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  {isAdvancedClass
                    ? "Tidak ada siswa aktif/lulus dari kelas prasyarat yang belum dimasukkan ke kelompok ini."
                    : "Tidak ada calon siswa terverifikasi yang belum ditempatkan untuk kelas ini."}
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                <FilterSearchInput
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder={isAdvancedClass ? "Cari nama, NIS, atau alamat..." : "Cari nama, no. pendaftaran, atau alamat..."}
                  containerClassName="w-full"
                />

                {/* Select All Checkbox */}
                {filteredCandidates.length > 0 && (
                  <div className="flex items-center gap-2.5 px-3 py-2 bg-muted/40 rounded-xl border border-border/10">
                    <Checkbox
                      id="select-all-candidates"
                      checked={isAllSelected}
                      onCheckedChange={handleToggleSelectAll}
                    />
                    <Label htmlFor="select-all-candidates" className="text-xs font-bold text-foreground cursor-pointer select-none">
                      Pilih Semua Siswa Terfilter
                    </Label>
                  </div>
                )}

                {/* Candidate Checkbox List */}
                <div className="max-h-56 overflow-y-auto border border-border/10 rounded-xl p-2 space-y-1 bg-background/50 shadow-inner">
                  {filteredCandidates.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic text-center py-4">Tidak ada siswa yang cocok.</p>
                  ) : (
                    filteredCandidates.map((c) => {
                      const rawName = extractRegistrantName(c)
                      const candName = rawName !== "—" ? rawName : `Siswa ${c.id}`
                      const candCode = String(c.nis || c.nomor_pendaftaran || c.id)
                      const thirdInfo = extractCandidateThirdInfo(c)
                      const genderField = c.jenisKelamin || (c.formData && Object.entries(c.formData).find(([k]) => k.toLowerCase().includes("kelamin") || k.toLowerCase().includes("gender"))?.[1])
                      const candGender = genderField ? String(genderField) : ""

                      return (
                        <div key={c.id} className="flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-foreground/5 transition-colors">
                          <Checkbox
                            id={`cand-${c.id}`}
                            checked={selectedPids.includes(c.id)}
                            className="mt-0.5 shrink-0"
                            onCheckedChange={() => {
                              if (selectedPids.includes(c.id)) {
                                setSelectedPids(selectedPids.filter((id) => id !== c.id))
                              } else {
                                setSelectedPids([...selectedPids, c.id])
                              }
                            }}
                          />
                          <Label htmlFor={`cand-${c.id}`} className="flex-1 flex justify-between items-center gap-3 text-xs cursor-pointer select-none min-w-0">
                            <div className="flex flex-col min-w-0 space-y-0.5">
                              <span className="font-extrabold text-foreground leading-snug break-words">{candName}</span>
                              <span className="text-[11px] font-mono font-semibold text-muted-foreground leading-tight">
                                {candCode}
                              </span>
                              {thirdInfo && (
                                <span className="inline-flex items-start gap-1 text-[10px] text-muted-foreground/85 leading-tight pt-0.5">
                                  {thirdInfo.type === "alamat" ? (
                                    <MapPin className="w-3 h-3 shrink-0 mt-[1px] text-primary/70" />
                                  ) : (
                                    <Mail className="w-3 h-3 shrink-0 mt-[1px] text-primary/70" />
                                  )}
                                  <span className="break-words line-clamp-2">{thirdInfo.value}</span>
                                </span>
                              )}
                            </div>
                            <div className="flex items-center shrink-0">
                              {candGender && (
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                  candGender.toLowerCase().startsWith("p") 
                                    ? "bg-pink-500/10 text-pink-500 border border-pink-500/20" 
                                    : "bg-blue-500/10 text-blue-500 border border-blue-500/20"
                                }`}>
                                  {candGender.toLowerCase().startsWith("p") ? "Perempuan" : "Laki-laki"}
                                </span>
                              )}
                            </div>
                          </Label>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {!isAdvancedClass && (
            <div className="bg-amber-500/5 border border-amber-500/15 p-3.5 rounded-xl space-y-1.5 text-xs text-muted-foreground">
              <div className="font-black text-amber-700 dark:text-amber-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span>Informasi Rilis NIS</span>
              </div>
              {(() => {
                const nisPreview = previewNisSequence(prefixNis, lastSeq)
                return (
                  <p className="text-[11px] leading-relaxed">
                    Setiap siswa yang dipilih akan otomatis dibuat aktif dan mendapatkan NIS baru secara berurutan mulai dari:{" "}
                    <strong className="font-mono text-foreground">{nisPreview.current}</strong>,{" "}
                    <strong className="font-mono text-foreground">{nisPreview.next}</strong>, ...
                  </p>
                )
              })()}
            </div>
          )}
        </div>

        <DialogFooter className="flex flex-row justify-between items-center border-t border-border/10 pt-4 mt-4 w-full">
          <div className="text-xs text-muted-foreground font-extrabold uppercase">
            {selectedPids.length} siswa dipilih
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="rounded-xl text-xs font-bold text-foreground hover:bg-foreground/5 h-9.5"
            >
              Batal
            </Button>
            <Button
              onClick={handleAssignCandidate}
              disabled={finalizing || selectedPids.length === 0}
              className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-sm flex items-center gap-1.5 h-9.5"
            >
              {finalizing ? <Loader2 className="w-4 h-4 animate-spin" /> : isAdvancedClass ? "Tambahkan ke Kelompok" : "Aktifkan & Rilis NIS"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

