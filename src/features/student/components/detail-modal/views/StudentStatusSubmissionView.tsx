"use client"

import * as React from "react"
import { motion } from "framer-motion"
import {
  GraduationCap, Clock, CheckCircle2, AlertCircle,
  ArrowRight, ArrowLeft, Plus, Trash2, Loader2, Save
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"
import { toast } from "sonner"
import { Student, Kelas, Kelompok } from "../../../types"

interface StudentStatusSubmissionViewProps {
  student: Student
  initials: string
  groups: Kelompok[]
  higherTierClasses: Kelas[]
  onBackToDetail: () => void
  onSuccess: () => void
  refetchHistories: (nis: string) => Promise<void>
}

export function StudentStatusSubmissionView({
  student,
  initials,
  groups,
  higherTierClasses,
  onBackToDetail,
  onSuccess,
  refetchHistories
}: StudentStatusSubmissionViewProps) {
  const [submittingStatus, setSubmittingStatus] = React.useState(false)

  // Pre-filled initial default dates
  const getInitialDates = React.useCallback(() => {
    const today = new Date()
    const yyyy = today.getFullYear()
    const mm = String(today.getMonth() + 1).padStart(2, "0")
    const dd = String(today.getDate()).padStart(2, "0")
    const todayStr = `${yyyy}-${mm}-${dd}`

    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0)
    const lastDd = String(lastDay.getDate()).padStart(2, "0")
    const lastDayStr = `${yyyy}-${mm}-${lastDd}`

    return { todayStr, lastDayStr }
  }, [])

  const [selectedAction, setSelectedAction] = React.useState<"naik_kelas" | "cuti" | "lulus" | "keluar" | "aktif_kembali">(
    student.status === "Cuti" || student.status === "Keluar" ? "aktif_kembali" : "naik_kelas"
  )

  const [statusForm, setStatusForm] = React.useState({
    tanggalMulai: new Date().toISOString().split("T")[0],
    tanggalSelesai: "",
    alasan: "",
    newKelasId: "",
    newKelompokId: "none"
  })

  const [cutiPeriods, setCutiPeriods] = React.useState<Array<{ id: string; tanggalMulai: string; tanggalSelesai: string; alasan: string }>>([])

  React.useEffect(() => {
    const { todayStr, lastDayStr } = getInitialDates()
    setStatusForm({
      tanggalMulai: todayStr,
      tanggalSelesai: lastDayStr,
      alasan: "",
      newKelasId: "",
      newKelompokId: "none"
    })
    setCutiPeriods([
      {
        id: "period-1",
        tanggalMulai: todayStr,
        tanggalSelesai: lastDayStr,
        alasan: ""
      }
    ])
  }, [getInitialDates])

  const handleAddCutiPeriod = () => {
    const count = cutiPeriods.length
    const lastPeriod = cutiPeriods[count - 1]
    let nextStart = new Date()
    if (lastPeriod?.tanggalSelesai) {
      nextStart = new Date(lastPeriod.tanggalSelesai)
      nextStart.setDate(nextStart.getDate() + 1)
    } else {
      nextStart.setMonth(nextStart.getMonth() + 1)
      nextStart.setDate(1)
    }

    const yyyy = nextStart.getFullYear()
    const mm = String(nextStart.getMonth() + 1).padStart(2, "0")
    const dd = String(nextStart.getDate()).padStart(2, "0")
    const nextStartStr = `${yyyy}-${mm}-${dd}`

    const nextEnd = new Date(nextStart.getFullYear(), nextStart.getMonth() + 1, 0)
    const nextEndDd = String(nextEnd.getDate()).padStart(2, "0")
    const nextEndStr = `${yyyy}-${mm}-${nextEndDd}`

    setCutiPeriods((prev) => [
      ...prev,
      {
        id: `period-${Date.now()}`,
        tanggalMulai: nextStartStr,
        tanggalSelesai: nextEndStr,
        alasan: ""
      }
    ])
  }

  const handleRemoveCutiPeriod = (id: string) => {
    if (cutiPeriods.length <= 1) return
    setCutiPeriods((prev) => prev.filter((p) => p.id !== id))
  }

  const handleUpdateCutiPeriod = (id: string, field: string, value: string) => {
    setCutiPeriods((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
  }

  const filteredNewGroups = React.useMemo(() => {
    if (!statusForm.newKelasId) return []
    return groups.filter((g) => g.kelasId === statusForm.newKelasId)
  }, [statusForm.newKelasId, groups])

  const handleSubmitStatusTransition = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmittingStatus(true)

    try {
      if (selectedAction === "naik_kelas") {
        if (!statusForm.newKelasId) {
          toast.error("Silakan pilih kelas baru untuk kenaikan kelas")
          setSubmittingStatus(false)
          return
        }

        const resMutasi = await fetch(`/api/students/${student.nis}/mutation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            newKelasId: statusForm.newKelasId,
            newKelompokId: statusForm.newKelompokId !== "none" ? statusForm.newKelompokId : null,
            tanggalMulai: statusForm.tanggalMulai,
            statusLulusPrevious: true,
            catatan: statusForm.alasan || "Kenaikan Kelas"
          })
        })
        const dataMutasi = await resMutasi.json()
        if (!dataMutasi.ok) throw new Error(dataMutasi.error || "Gagal memproses kenaikan kelas")

        toast.success("Kenaikan kelas berhasil diproses!")
      } else if (selectedAction === "aktif_kembali") {
        const res = await fetch(`/api/students/${student.nis}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isEarlyReturn: true })
        })
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || "Gagal mereaktivasi siswa")
        toast.success("Siswa berhasil di-reaktivasi kembali menjadi AKTIF")
      } else if (selectedAction === "cuti") {
        if (cutiPeriods.length === 0) {
          toast.error("Silakan isi minimal satu periode cuti")
          setSubmittingStatus(false)
          return
        }

        const res = await fetch(`/api/students/${student.nis}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: "Cuti",
            periods: cutiPeriods.map((p) => ({
              tanggalMulai: p.tanggalMulai,
              tanggalSelesai: p.tanggalSelesai || null,
              alasan: p.alasan || "Pengajuan Cuti"
            }))
          })
        })
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || "Gagal memproses pengajuan cuti")
        toast.success(`Pengajuan ${cutiPeriods.length} periode cuti berhasil disimpan!`)
      } else {
        const statusMap = {
          lulus: "Lulus",
          keluar: "Keluar"
        } as const

        const isTerminal = selectedAction === "lulus" || selectedAction === "keluar"
        const targetStatus = statusMap[selectedAction as keyof typeof statusMap]
        const res = await fetch(`/api/students/${student.nis}/status`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status: targetStatus,
            tanggalMulai: statusForm.tanggalMulai,
            tanggalSelesai: isTerminal ? null : (statusForm.tanggalSelesai || null),
            alasan: statusForm.alasan
          })
        })
        const data = await res.json()
        if (!data.ok) throw new Error(data.error || "Gagal memproses perubahan status")
        toast.success(`Pengajuan status ${targetStatus.toUpperCase()} berhasil disimpan!`)
      }

      await refetchHistories(student.nis)
      onSuccess()
    } catch (err: any) {
      toast.error(err.message || "Gagal memproses pengajuan status")
    } finally {
      setSubmittingStatus(false)
    }
  }

  return (
    <motion.div
      key="view-pengajuan"
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 10 }}
      transition={{ duration: 0.2 }}
      className="w-full h-full flex flex-col overflow-hidden bg-background"
    >
      {/* Header Bar */}
      <div className="p-5 pr-14 sm:pr-16 border-b border-border/10 bg-gradient-to-r from-rose-500/10 via-rose-400/5 to-transparent flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onBackToDetail}
            className="rounded-xl border-border/20 hover:bg-muted shrink-0 w-9 h-9 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h3 className="text-base font-black text-foreground">
              Pengajuan Status
            </h3>
            <p className="text-[11px] text-muted-foreground">
              Formulir resmi perubahan status studi.
            </p>
          </div>
        </div>

        {/* Badge Siswa */}
        <div className="flex items-center gap-2 bg-muted/40 px-3 py-1.5 rounded-xl border border-border/10 shrink-0 mr-1 sm:mr-2">
          <div className="w-6.5 h-6.5 rounded-full bg-primary/20 text-primary text-[10px] font-black flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="text-left min-w-0">
            <div className="text-xs font-black text-foreground max-w-[150px] sm:max-w-[180px] truncate">{student.nama}</div>
            <div className="text-[9px] font-mono text-muted-foreground truncate">NIS: {student.nis}</div>
          </div>
        </div>
      </div>

      {/* Form Container with Fixed Bottom Footer */}
      <form onSubmit={handleSubmitStatusTransition} className="flex-1 flex flex-col overflow-hidden">
        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <label className="text-[10px] uppercase font-black text-muted-foreground tracking-wider block mb-2 select-none">
              Pilih Opsi Pengajuan Status
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {student.status === "Aktif" ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedAction("naik_kelas")}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      selectedAction === "naik_kelas"
                        ? "bg-primary text-primary-foreground border-primary shadow-md scale-[1.02]"
                        : "bg-card hover:bg-muted/40 border-border/20 text-foreground"
                    }`}
                  >
                    <GraduationCap className="w-5 h-5 mb-2" />
                    <div>
                      <div className="text-xs font-black">Naik Kelas</div>
                      <div className="text-[9.5px] opacity-80 mt-0.5">Pindah ke tingkat kelas berikutnya</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedAction("cuti")}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      selectedAction === "cuti"
                        ? "bg-amber-500 text-white border-amber-600 shadow-md scale-[1.02]"
                        : "bg-card hover:bg-muted/40 border-border/20 text-foreground"
                    }`}
                  >
                    <Clock className="w-5 h-5 mb-2" />
                    <div>
                      <div className="text-xs font-black">Pengajuan Cuti</div>
                      <div className="text-[9.5px] opacity-80 mt-0.5">Bebas tagihan SPP</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedAction("lulus")}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      selectedAction === "lulus"
                        ? "bg-purple-600 text-white border-purple-700 shadow-md scale-[1.02]"
                        : "bg-card hover:bg-muted/40 border-border/20 text-foreground"
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5 mb-2" />
                    <div>
                      <div className="text-xs font-black">Kelulusan (Lulus)</div>
                      <div className="text-[9.5px] opacity-80 mt-0.5">Selesai masa studi</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedAction("keluar")}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                      selectedAction === "keluar"
                        ? "bg-rose-600 text-white border-rose-700 shadow-md scale-[1.02]"
                        : "bg-card hover:bg-muted/40 border-border/20 text-foreground"
                    }`}
                  >
                    <AlertCircle className="w-5 h-5 mb-2" />
                    <div>
                      <div className="text-xs font-black">Berhenti (Keluar)</div>
                      <div className="text-[9.5px] opacity-80 mt-0.5">Nonaktifkan permanen</div>
                    </div>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedAction("aktif_kembali")}
                    className={`p-4 rounded-2xl border text-left flex flex-col justify-between transition-all cursor-pointer col-span-2 ${
                      selectedAction === "aktif_kembali"
                        ? "bg-emerald-600 text-white border-emerald-700 shadow-md scale-[1.02]"
                        : "bg-card hover:bg-muted/40 border-border/20 text-foreground"
                    }`}
                  >
                    <ArrowRight className="w-5 h-5 mb-2" />
                    <div>
                      <div className="text-xs font-black">Aktif Kembali (Re-aktivasi Dini)</div>
                      <div className="text-[9.5px] opacity-80 mt-0.5">Kembalikan status siswa menjadi Aktif</div>
                    </div>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Form Inputs Container */}
          <div className="p-5 rounded-2xl bg-card border border-border/20 space-y-4">
            {selectedAction === "naik_kelas" && (
              <div className="space-y-4">
                <h5 className="text-xs font-black text-foreground flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-primary" />
                  Form Kenaikan Kelas
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Pilih Kelas Tingkat Atas <span className="text-rose-500">*</span></label>
                    <Select value={statusForm.newKelasId} onValueChange={(v) => setStatusForm({ ...statusForm, newKelasId: v, newKelompokId: "none" })}>
                      <SelectTrigger className="rounded-xl bg-background"><SelectValue placeholder="Pilih Kelas Tingkat Atas..." /></SelectTrigger>
                      <SelectContent className="bg-background">
                        {higherTierClasses.map((k) => (
                          <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Pilih Kelompok Belajar</label>
                    <Select value={statusForm.newKelompokId} onValueChange={(v) => setStatusForm({ ...statusForm, newKelompokId: v })}>
                      <SelectTrigger className="rounded-xl bg-background"><SelectValue placeholder="Pilih Kelompok..." /></SelectTrigger>
                      <SelectContent className="bg-background">
                        <SelectItem value="none">Belum Ditempatkan</SelectItem>
                        {filteredNewGroups.map((g) => (
                          <SelectItem key={g.id} value={g.id}>{g.nama}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            )}

            {selectedAction === "cuti" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/10 pb-3">
                  <div>
                    <h5 className="text-xs font-black text-foreground">Periode Pengajuan Cuti</h5>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Admin dapat menentukan satu atau beberapa periode cuti sekaligus.</p>
                  </div>
                  <Button
                    type="button"
                    onClick={handleAddCutiPeriod}
                    size="sm"
                    variant="outline"
                    className="rounded-xl border-amber-500/30 text-amber-700 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-bold gap-1.5 h-8 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Periode Cuti
                  </Button>
                </div>

                <div className="space-y-3">
                  {cutiPeriods.map((period, index) => (
                    <div key={period.id} className="p-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/10 space-y-3 relative">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          Periode Cuti Ke-{index + 1}
                        </span>
                        {cutiPeriods.length > 1 && (
                          <Button
                            type="button"
                            onClick={() => handleRemoveCutiPeriod(period.id)}
                            size="sm"
                            variant="ghost"
                            className="h-6 w-6 p-0 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                            title="Hapus periode cuti ini"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Tanggal Mulai Efektif <span className="text-rose-500">*</span></label>
                          <DatePicker
                            value={period.tanggalMulai}
                            onChange={(dateStr) => handleUpdateCutiPeriod(period.id, "tanggalMulai", dateStr)}
                            placeholder="Pilih Tanggal Mulai"
                          />
                        </div>
                        <div>
                          <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Tanggal Selesai Cuti</label>
                          <DatePicker
                            value={period.tanggalSelesai}
                            onChange={(dateStr) => handleUpdateCutiPeriod(period.id, "tanggalSelesai", dateStr)}
                            placeholder="Pilih Tanggal Selesai"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Alasan Cuti</label>
                        <Input
                          value={period.alasan}
                          onChange={(e) => handleUpdateCutiPeriod(period.id, "alasan", e.target.value)}
                          placeholder="Contoh: Cuti pekerjaan / keperluan keluarga..."
                          className="rounded-xl bg-background text-xs"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(selectedAction === "lulus" || selectedAction === "keluar") && (
              <div className="space-y-4">
                {/* Banner Informasi Konsekuensi Status */}
                <div
                  className={`p-3.5 rounded-2xl border flex items-start gap-3 transition-colors ${
                    selectedAction === "lulus"
                      ? "bg-purple-500/10 border-purple-500/20 text-purple-950 dark:text-purple-200"
                      : "bg-rose-500/10 border-rose-500/20 text-rose-950 dark:text-rose-200"
                  }`}
                >
                  {selectedAction === "lulus" ? (
                    <CheckCircle2 className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs">
                    <div className="font-black">
                      {selectedAction === "lulus" ? "Pengajuan Kelulusan Siswa" : "Pengajuan Siswa Berhenti / Keluar"}
                    </div>
                    <p className="text-[11px] opacity-85 mt-0.5 leading-relaxed">
                      {selectedAction === "lulus"
                        ? "Siswa dinyatakan menyelesaikan masa studi. Riwayat kelas aktif akan ditutup dan penagihan SPP bulanan mendatang otomatis dihentikan terhitung mulai tanggal ini."
                        : "Siswa dinonaktifkan secara permanen dari kegiatan belajar. Kewajiban SPP bulanan mendatang otomatis dihentikan terhitung mulai tanggal ini."}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  {/* Hanya Satu Field Tanggal Pengajuan (1 Kolom Penuh) */}
                  <div>
                    <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">
                      Terhitung Mulai Tanggal <span className="text-rose-500">*</span>
                    </label>
                    <DatePicker
                      value={statusForm.tanggalMulai}
                      onChange={(dateStr) => setStatusForm({ ...statusForm, tanggalMulai: dateStr })}
                      placeholder="Pilih Tanggal Efektif"
                    />
                    <span className="text-[10px] text-muted-foreground mt-1 block">
                      {selectedAction === "lulus"
                        ? "Tanggal resmi penetapan status kelulusan santri."
                        : "Tanggal resmi penonaktifan santri dari lembaga."}
                    </span>
                  </div>

                  <div>
                    <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">
                      {selectedAction === "lulus" ? "Catatan / Evaluasi Kelulusan" : "Alasan Pengajuan Berhenti"} <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      required
                      value={statusForm.alasan}
                      onChange={(e) => setStatusForm({ ...statusForm, alasan: e.target.value })}
                      placeholder={
                        selectedAction === "lulus"
                          ? "Masukkan catatan kelulusan atau evaluasi santri..."
                          : "Masukkan alasan atau keterangan santri berhenti..."
                      }
                      className="rounded-xl bg-background"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedAction === "naik_kelas" && (
              <div>
                <label className="text-[9.5px] uppercase font-extrabold text-muted-foreground tracking-wider block mb-1">Keterangan / Alasan Kenaikan Kelas</label>
                <Input
                  value={statusForm.alasan}
                  onChange={(e) => setStatusForm({ ...statusForm, alasan: e.target.value })}
                  placeholder="Contoh: Lulus evaluasi tingkat"
                  className="rounded-xl bg-background text-xs"
                />
              </div>
            )}
          </div>
        </div>

        {/* Fixed/Sticky Bottom Footer */}
        <div className="p-4 border-t border-border/10 bg-muted/30 shrink-0 flex justify-end items-center">
          <Button
            type="submit"
            disabled={submittingStatus}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-bold text-xs px-6 h-9.5 shadow-sm cursor-pointer"
          >
            {submittingStatus ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Simpan Pengajuan Status
          </Button>
        </div>
      </form>
    </motion.div>
  )
}
