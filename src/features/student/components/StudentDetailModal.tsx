"use client"

import * as React from "react"
import {
  User, GraduationCap, Phone, Edit3, Printer, Loader2,
  Check, Copy, Lock, Save, RefreshCw, X, Layers, BookOpen
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Dialog, DialogContent, DialogDescription, DialogTitle,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TactileTabs } from "@/components/ui/tactile-tabs"
import { toast } from "sonner"
import { Student, Kelas, Kelompok } from "../types"
import { IconKelasInduk } from "@/components/icons"

import { MutasiKelasModal } from "./MutasiKelasModal"

interface StudentDetailModalProps {
  isOpen: boolean
  onClose: () => void
  student: Student | null
  kelasList: Kelas[]
  groups: Kelompok[]
  onSaveSuccess: () => void
  updateStudent: (nis: string, payload: any) => Promise<any>
}

export function StudentDetailModal({
  isOpen,
  onClose,
  student,
  kelasList,
  groups,
  onSaveSuccess,
  updateStudent
}: StudentDetailModalProps) {
  const [activeTab, setActiveTab] = React.useState("detail")
  const [saving, setSaving] = React.useState(false)
  const [mutasiOpen, setMutasiOpen] = React.useState(false)
  const [riwayatList, setRiwayatList] = React.useState<any[]>([])
  const [loadingRiwayat, setLoadingRiwayat] = React.useState(false)

  // Edit form states
  const [editForm, setEditForm] = React.useState({
    nis: "",
    nama: "",
    jenisKelamin: "Laki-laki" as "Laki-laki" | "Perempuan",
    ttl: "",
    alamat: "",
    whatsapp: "",
    namaAyah: "",
    hpAyah: "",
    namaIbu: "",
    hpIbu: "",
    status: "Aktif" as "Aktif" | "Cuti" | "Keluar",
  })

  const [editKelasId, setEditKelasId] = React.useState("")
  const [editKelompokId, setEditKelompokId] = React.useState("")

  // Filter groups according to current selected class
  const filteredGroups = React.useMemo(() => {
    if (!editKelasId) return []
    return groups.filter((g) => g.kelasId === editKelasId)
  }, [editKelasId, groups])

  // Calculate level & filter equivalent (same-tier) classes for Tab Ubah Data
  const equivalentClasses = React.useMemo(() => {
    if (!student || !kelasList.length) return kelasList

    // 1. Get active class ID
    const currentKelasId =
      (student as any).siswaKelas?.[0]?.kelasId ||
      student.kelas_ids?.[0] ||
      kelasList.find((k: any) => k.nama === student.kelas)?.id ||
      ""

    if (!currentKelasId) return kelasList

    // Helper: Collect all parent prerequisite IDs (lower classes) recursively
    const lowerPrereqIds = new Set<string>()
    const collectLowerPrereqs = (kelasId: string) => {
      if (!kelasId) return
      const targetObj = kelasList.find((k: any) => k.id === kelasId)
      if (!targetObj) return

      const pIds: string[] =
        targetObj.prerequisiteIds ||
        (targetObj as any).prerequisiteClasses?.map((p: any) => p.id) ||
        (targetObj as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
        []

      pIds.forEach((pid) => {
        if (!lowerPrereqIds.has(pid)) {
          lowerPrereqIds.add(pid)
          collectLowerPrereqs(pid)
        }
      })
    }
    collectLowerPrereqs(currentKelasId)

    // Also collect from history list (completed classes)
    if (Array.isArray(riwayatList)) {
      riwayatList.forEach((r) => {
        if (r.kelasId) {
          lowerPrereqIds.add(r.kelasId)
          collectLowerPrereqs(r.kelasId)
        }
      })
    }

    // Helper: Collect all child prerequisite IDs (upper/advanced classes) recursively
    const upperPrereqIds = new Set<string>()
    const collectUpperClasses = (kelasId: string) => {
      if (!kelasId) return
      kelasList.forEach((k: any) => {
        const pIds: string[] =
          k.prerequisiteIds ||
          (k as any).prerequisiteClasses?.map((p: any) => p.id) ||
          (k as any).parentPrerequisites?.map((p: any) => p.parentKelasId || p.id) ||
          []
        if (pIds.includes(kelasId) && !upperPrereqIds.has(k.id)) {
          upperPrereqIds.add(k.id)
          collectUpperClasses(k.id)
        }
      })
    }
    collectUpperClasses(currentKelasId)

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

    const currentLevel = getClassLevel(currentKelasId)

    // Filter equivalent classes:
    // Must NOT be in lowerPrereqIds (no downgrade to lower prereqs)
    // Must NOT be in upperPrereqIds (no skip to upper classes without formal "Naik Kelas")
    // Level must match currentLevel
    const result = kelasList.filter((k) => {
      if (lowerPrereqIds.has(k.id)) return false
      if (upperPrereqIds.has(k.id)) return false
      const targetLevel = getClassLevel(k.id)
      return targetLevel === currentLevel
    })

    return result.length > 0 ? result : kelasList
  }, [student, kelasList, riwayatList])

  // Initialize edit form when student changes
  React.useEffect(() => {
    if (student) {
      setEditForm({
        nis: student.nis || "",
        nama: student.nama || "",
        jenisKelamin: student.jenisKelamin || "Laki-laki",
        ttl: student.ttl || "",
        alamat: student.alamat || "",
        whatsapp: student.whatsapp || "",
        namaAyah: student.namaAyah || "",
        hpAyah: student.hpAyah || "",
        namaIbu: student.namaIbu || "",
        hpIbu: student.hpIbu || "",
        status: student.status || "Aktif",
      })

      // Robust matching for active class ID
      const activeClassId =
        (student as any).siswaKelas?.[0]?.kelasId ||
        student.kelas_ids?.[0] ||
        kelasList.find((k) => k.nama === student.kelas)?.id ||
        ""

      setEditKelasId(activeClassId)

      // Robust matching for active group ID
      const activeGroupId =
        (student as any).siswaKelompok?.[0]?.kelompokId ||
        student.kelompok_ids?.[0] ||
        "none"

      setEditKelompokId(activeGroupId)
    }
  }, [student, kelasList])

  // Fetch riwayat mutasi kelas
  React.useEffect(() => {
    if (student?.nis && isOpen) {
      setLoadingRiwayat(true)
      fetch(`/api/students/${student.nis}/mutation`)
        .then((res) => res.json())
        .then((data) => {
          if (data.ok && Array.isArray(data.data)) {
            setRiwayatList(data.data)
          }
        })
        .catch(() => { })
        .finally(() => setLoadingRiwayat(false))
    }
  }, [student?.nis, isOpen])

  const handleResetForm = () => {
    if (!student) return
    setEditForm({
      nis: student.nis || "",
      nama: student.nama || "",
      jenisKelamin: student.jenisKelamin || "Laki-laki",
      ttl: student.ttl || "",
      alamat: student.alamat || "",
      whatsapp: student.whatsapp || "",
      namaAyah: student.namaAyah || "",
      hpAyah: student.hpAyah || "",
      namaIbu: student.namaIbu || "",
      hpIbu: student.hpIbu || "",
      status: student.status || "Aktif",
    })

    const matchingKelas = kelasList.find(
      (k) => k.nama === student.kelas || student.kelas_ids?.includes(k.id)
    )
    if (matchingKelas) {
      setEditKelasId(matchingKelas.id)
    } else {
      setEditKelasId("")
    }
    setEditKelompokId(student.kelompok_ids?.[0] || "")
    toast.info("Formulir telah di-reset ke data awal")
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!student) return
    setSaving(true)

    const targetKelas = kelasList.find((k) => k.id === editKelasId)
    const payload = {
      ...editForm,
      newNis: editForm.nis,
      kelas: targetKelas ? targetKelas.nama : student.kelas,
      kelas_ids: editKelasId ? [editKelasId] : [],
      kelompok_ids: editKelompokId && editKelompokId !== "none" ? [editKelompokId] : []
    }

    try {
      await updateStudent(student.nis, payload)
      toast.success("Data identitas siswa berhasil diperbarui")
      onSaveSuccess()
    } catch (err: any) {
      const errMsg = err.response?.data?.detail || "Gagal memperbarui data siswa"
      toast.error(errMsg)
    } finally {
      setSaving(false)
    }
  }

  if (!student) return null

  const initials = student.nama
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent size="3xl" className="max-w-3xl w-full h-[720px] max-h-[90vh] rounded-2xl p-0 overflow-hidden flex flex-col gap-0 bg-background border border-border/10 shadow-2xl" data-testid="siswa-detail-panel">

        {/* Profile Header Banner */}
        <div className="relative bg-gradient-to-r from-rose-400/90 via-rose-300/85 to-pink-400/90 dark:from-rose-950/80 dark:via-rose-900/70 dark:to-slate-900/85 text-white p-6 shrink-0 overflow-hidden border-b border-white/20 dark:border-white/5">
          {/* Glassmorphic overlay */}
          <div className="absolute inset-0 backdrop-blur-md -z-10" />
          <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent dark:from-white/5 -z-10" />

          <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left relative z-10">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-rose-300 to-pink-400 dark:from-rose-800 dark:to-pink-900 flex items-center justify-center border border-white/40 shadow-md ring-4 ring-white/15 dark:ring-black/30 text-white font-black text-2xl shrink-0 select-none tracking-wider">
              {initials}
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <h2 className="text-2xl font-black truncate max-w-[400px] leading-tight" data-testid="detail-nama">
                {student.nama}
              </h2>

              {/* Row 2: NIS and Periode */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 select-none">
                <span className="inline-flex items-center gap-1 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black border border-white/15 shadow-sm select-all">
                  NIS: {student.nis}
                </span>
                {student.periode_nama && (
                  <span className="inline-flex items-center gap-1 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                    <BookOpen className="w-3.5 h-3.5 text-white/90 shrink-0" />
                    Periode: {student.periode_nama}
                  </span>
                )}
              </div>

              {/* Row 3: Kelas and Kelompok */}
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 select-none">
                <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-white/15 shadow-sm">
                  <IconKelasInduk className="w-3.5 h-3.5 text-white/90 shrink-0" />
                  {student.kelas || "Belum Ada Kelas"}
                </span>
                {student.kelompok_nama && (
                  <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                    <Layers className="w-3.5 h-3.5 text-white/90 shrink-0" />
                    {student.kelompok_nama}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />
                  {student.status}
                </span>
                <span className="inline-flex items-center gap-1 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                  {student.jenisKelamin}
                </span>

                <Button
                  type="button"
                  onClick={() => setMutasiOpen(true)}
                  className="bg-white/20 hover:bg-white/30 text-white font-bold text-[10px] uppercase tracking-wider rounded-full gap-1.5 border border-white/25 shadow-sm h-6 px-3 ml-auto cursor-pointer"
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Naik Kelas</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col overflow-hidden">
          <div className="border-b border-border/10 bg-muted/30 px-5 shrink-0 py-2.5 flex justify-center w-full">
            <TactileTabs
              tabs={[
                { id: "detail", label: <div className="flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> Profil</div> },
                { id: "edit", label: <div className="flex items-center gap-1.5"><Edit3 className="w-3.5 h-3.5" /> Ubah Data</div> },
                { id: "card", label: <div className="flex items-center gap-1.5"><Printer className="w-3.5 h-3.5" /> Kartu</div> },
              ]}
              activeTab={activeTab}
              onChange={setActiveTab}
              layoutId="studentDetailModalTabIndicator"
              fullWidth
            />
          </div>

          {/* TAB 1: PROFILE DETAIL */}
          <TabsContent value="detail" className="p-6 pt-4 pb-10 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col overflow-y-auto">
            <DialogTitle className="sr-only">Detail Siswa: {student.nama}</DialogTitle>
            <DialogDescription className="sr-only">Detail lengkap profil, data orang tua, dan info akademik siswa.</DialogDescription>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Pribadi */}
              <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm">
                <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                    <User className="w-3 h-3 text-primary" />
                  </div>
                  Informasi Pribadi
                </h4>
                <div className="space-y-4">
                  <InfoRow label="Tempat, Tanggal Lahir" value={student.ttl || "—"} />
                  <InfoRow label="Alamat Rumah" value={student.alamat || "—"} />
                  <InfoRow label="WhatsApp Siswa" value={student.whatsapp || "—"} isMono />
                </div>
              </div>

              {/* Akademik */}
              <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm">
                <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                    <GraduationCap className="w-3 h-3 text-primary" />
                  </div>
                  Informasi Akademik
                </h4>
                <div className="space-y-4">
                  <InfoRow label="Kelas Program" value={student.kelas || "—"} />
                  <InfoRow label="Kelompok Belajar" value={student.kelompok_nama || "—"} />
                  <InfoRow label="Tanggal Masuk" value={student.tanggalDaftar || "—"} />
                </div>
              </div>

              {/* Orang Tua */}
              <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm sm:col-span-2">
                <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
                  <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Phone className="w-3 h-3 text-primary" />
                  </div>
                  Kontak Orang Tua
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                  <InfoRow label="Nama Lengkap Ayah" value={student.namaAyah || "—"} />
                  <InfoRow label="Nama Lengkap Ibu" value={student.namaIbu || "—"} />
                  <InfoRow label="No. HP Ayah" value={student.hpAyah || "—"} isMono />
                  <InfoRow label="No. HP Ibu" value={student.hpIbu || "—"} isMono />
                </div>
              </div>

              {/* Riwayat Kelas Timeline */}
              {riwayatList.length > 0 && (
                <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm sm:col-span-2 space-y-3">
                  <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-border/10">
                    <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                      <GraduationCap className="w-3 h-3 text-primary" />
                    </div>
                    Linimasa Riwayat Kelas & Mutasi Akademik
                  </h4>
                  <div className="space-y-2.5 pt-1">
                    {riwayatList.map((item, idx) => {
                      const startStr = new Date(item.tanggalMulai).toLocaleDateString("id-ID", { month: "short", year: "numeric" })
                      const endStr = item.tanggalSelesai
                        ? new Date(item.tanggalSelesai).toLocaleDateString("id-ID", { month: "short", year: "numeric" })
                        : "Sekarang"
                      const isCurrent = !item.tanggalSelesai

                      return (
                        <div key={item.id || idx} className="flex items-center justify-between p-3 rounded-xl bg-card/70 border border-border/10 text-xs">
                          <div className="flex items-center gap-3">
                            <div className={`w-2.5 h-2.5 rounded-full ${isCurrent ? "bg-emerald-500 shadow-[0_0_8px_#10b981]" : "bg-muted-foreground/40"}`} />
                            <div>
                              <div className="font-extrabold text-foreground flex items-center gap-2">
                                <span>{item.kelas?.nama || "Kelas"}</span>
                                {item.kelompok?.nama && (
                                  <span className="text-[10px] text-muted-foreground font-bold bg-muted px-2 py-0.5 rounded-md">
                                    {item.kelompok.nama}
                                  </span>
                                )}
                                {isCurrent && (
                                  <span className="text-[9px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded-full font-black uppercase">
                                    Kelas Aktif
                                  </span>
                                )}
                              </div>
                              {item.catatan && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">{item.catatan}</p>
                              )}
                            </div>
                          </div>
                          <div className="text-[10px] font-mono font-bold text-muted-foreground bg-muted/60 px-2.5 py-1 rounded-lg shrink-0">
                            {startStr} – {endStr}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* TAB 2: EDIT DATA */}
          <TabsContent value="edit" className="p-0 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col overflow-hidden">
            <DialogTitle className="sr-only">Ubah Data Siswa</DialogTitle>
            <DialogDescription className="sr-only">Formulir untuk mengubah data identitas, status, kelas, dan kelompok siswa.</DialogDescription>

            <form onSubmit={handleSaveEdit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 pt-4 pb-10 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                    <label className="text-[9px] uppercase font-black text-amber-700 dark:text-amber-400 tracking-wider select-none block mb-1">Nomor Induk Siswa (NIS)</label>
                    <Input
                      required
                      value={editForm.nis}
                      onChange={(e) => setEditForm({ ...editForm, nis: e.target.value })}
                      className="rounded-xl font-mono font-bold bg-card text-foreground"
                      placeholder="Masukkan NIS Santri..."
                    />
                    <p className="text-[9.5px] text-amber-600 dark:text-amber-400 mt-1.5 font-semibold">
                      ⚠️ Catatan: Mengubah NIS akan memperbarui seluruh riwayat pembayaran SPP, kelas, dan kelompok santri ini secara otomatis.
                    </p>
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Nama Lengkap Siswa <span className="text-rose-500">*</span></label>
                    <Input required value={editForm.nama} onChange={(e) => setEditForm({ ...editForm, nama: e.target.value })} className="mt-1 rounded-xl bg-card" />
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Nomor WhatsApp</label>
                    <Input value={editForm.whatsapp} onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })} className="mt-1 rounded-xl font-mono bg-card" placeholder="Opsional (08...)" />
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Jenis Kelamin</label>
                    <Select value={editForm.jenisKelamin} onValueChange={(v: "Laki-laki" | "Perempuan") => setEditForm({ ...editForm, jenisKelamin: v })}>
                      <SelectTrigger className="mt-1 rounded-xl bg-card"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-card">
                        <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                        <SelectItem value="Perempuan">Perempuan</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Tempat, Tanggal Lahir</label>
                    <Input value={editForm.ttl} onChange={(e) => setEditForm({ ...editForm, ttl: e.target.value })} className="mt-1 rounded-xl bg-card" placeholder="Opsional" />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Alamat Rumah Lengkap</label>
                    <Input value={editForm.alamat} onChange={(e) => setEditForm({ ...editForm, alamat: e.target.value })} className="mt-1 rounded-xl bg-card" placeholder="Opsional" />
                  </div>

                  {/* Orang Tua */}
                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Nama Ayah</label>
                    <Input value={editForm.namaAyah} onChange={(e) => setEditForm({ ...editForm, namaAyah: e.target.value })} className="mt-1 rounded-xl bg-card" placeholder="Opsional" />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">No. HP/WA Ayah</label>
                    <Input value={editForm.hpAyah} onChange={(e) => setEditForm({ ...editForm, hpAyah: e.target.value })} className="mt-1 rounded-xl font-mono bg-card" placeholder="Opsional" />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Nama Ibu</label>
                    <Input value={editForm.namaIbu} onChange={(e) => setEditForm({ ...editForm, namaIbu: e.target.value })} className="mt-1 rounded-xl bg-card" placeholder="Opsional" />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">No. HP/WA Ibu</label>
                    <Input value={editForm.hpIbu} onChange={(e) => setEditForm({ ...editForm, hpIbu: e.target.value })} className="mt-1 rounded-xl font-mono bg-card" placeholder="Opsional" />
                  </div>

                  {/* Akademik */}
                  <div className="border-t border-border/10 sm:col-span-2 my-2 pt-4">
                    <h5 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-3 select-none">Status & Penempatan Kelas</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

                      <div>
                        <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Status Siswa</label>
                        <Select value={editForm.status} onValueChange={(v: "Aktif" | "Cuti" | "Keluar") => setEditForm({ ...editForm, status: v })}>
                          <SelectTrigger className="mt-1 rounded-xl bg-card"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-card">
                            <SelectItem value="Aktif">Aktif</SelectItem>
                            <SelectItem value="Cuti">Cuti</SelectItem>
                            <SelectItem value="Keluar">Keluar</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Program Kelas</label>
                        <Select value={editKelasId} onValueChange={(v) => {
                          setEditKelasId(v)
                          setEditKelompokId("none")
                        }}>
                          <SelectTrigger className="mt-1 rounded-xl bg-card">
                            <SelectValue placeholder="Pilih Kelas" />
                          </SelectTrigger>
                          <SelectContent className="bg-card">
                            {equivalentClasses.map((k) => (
                              <SelectItem key={k.id} value={k.id}>{k.nama}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Kelompok Belajar</label>
                        <Select value={editKelompokId} onValueChange={setEditKelompokId}>
                          <SelectTrigger className="mt-1 rounded-xl bg-card">
                            <SelectValue placeholder="Pilih Kelompok" />
                          </SelectTrigger>
                          <SelectContent className="bg-card">
                            {filteredGroups.length === 0 ? (
                              <SelectItem value="none" disabled>Tidak ada kelompok</SelectItem>
                            ) : (
                              <>
                                <SelectItem value="none">Belum ditempatkan</SelectItem>
                                {filteredGroups.map((g) => (
                                  <SelectItem key={g.id} value={g.id}>{g.nama}</SelectItem>
                                ))}
                              </>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                    </div>
                  </div>
                </div>
              </div>

              {/* Form Footer */}
              <div className="p-4 bg-muted/30 border-t border-border/10 flex justify-between items-center shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetForm}
                  className="rounded-xl border-rose-500/20 text-rose-500 hover:bg-rose-500/10 font-bold text-xs"
                >
                  Reset Form
                </Button>
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 px-5 font-bold text-xs shadow-sm"
                >
                  {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          </TabsContent>

          {/* TAB 3: MOCK PRINT STUDENT CARD */}
          <TabsContent value="card" className="p-6 pt-4 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:justify-center data-[state=active]:items-center overflow-y-auto">
            <DialogTitle className="sr-only">Kartu Siswa</DialogTitle>
            <DialogDescription className="sr-only">Pratinjau kartu tanda anggota pembelajaran siswa.</DialogDescription>

            <div className="flex flex-col items-center gap-6 select-none">
              {/* Mock Student Card Design */}
              <div className="w-[340px] h-[210px] rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary-foreground text-white p-5 shadow-xl border border-white/10 relative overflow-hidden flex flex-col justify-between">
                {/* Card watermarks */}
                <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />
                <div className="absolute -left-6 -top-6 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />

                {/* Logo & Header */}
                <div className="flex justify-between items-start border-b border-white/15 pb-2">
                  <div>
                    <span className="text-[12px] font-black tracking-wider uppercase block">RUMAH TAHSIN</span>
                    <span className="text-[8px] text-white/70 block uppercase -mt-0.5 font-bold">AL FATIH · SISTEM AKADEMIK</span>
                  </div>
                  <span className="text-[8px] bg-white/20 text-white border border-white/10 px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold shadow-sm">
                    KARTU SISWA
                  </span>
                </div>

                {/* Student Details section */}
                <div className="flex gap-4 items-center my-auto">
                  <div className="w-14 h-14 rounded-full bg-white/10 text-white font-black text-xl flex items-center justify-center border-2 border-white/20 shrink-0 shadow-sm">
                    {initials}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-xs font-black truncate w-[200px] tracking-wide">{student.nama}</h4>
                    <p className="text-[9px] text-white/80 font-mono font-bold">{student.nis}</p>
                    <p className="text-[8px] text-white/90 bg-white/15 px-2 py-0.5 rounded border border-white/5 inline-block font-extrabold truncate max-w-[190px]">
                      {student.kelas || "Belum Ada Kelas"}
                    </p>
                  </div>
                </div>

                {/* Card Footer info */}
                <div className="flex justify-between items-end border-t border-white/10 pt-2 text-[8px] text-white/60 font-semibold">
                  <span>Status: {student.status}</span>
                  <span>Yayasan Al Fatih © {new Date().getFullYear()}</span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="text-center space-y-2">
                <Button
                  onClick={() => toast.info("Fitur Cetak Kartu Siswa segera hadir!")}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-black text-xs px-6 h-9.5 shadow-md cursor-pointer"
                >
                  <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
                    <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
                  </div>
                  <span>Cetak Kartu Fisik</span>
                </Button>
                <p className="text-[10px] text-muted-foreground italic max-w-[280px]">
                  Pratinjau kartu berukuran standar ID-1 (85.60 x 53.98 mm).
                </p>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>

      <MutasiKelasModal
        isOpen={mutasiOpen}
        onClose={() => setMutasiOpen(false)}
        student={student}
        kelasList={kelasList}
        groups={groups}
        riwayatList={riwayatList}
        onSuccess={() => {
          onSaveSuccess()
          // Refresh riwayat list
          fetch(`/api/students/${student.nis}/mutation`)
            .then((res) => res.json())
            .then((data) => {
              if (data.ok && Array.isArray(data.data)) {
                setRiwayatList(data.data)
              }
            })
        }}
      />
    </Dialog>
  )
}

interface InfoRowProps {
  label: string
  value: string
  isMono?: boolean
}

function InfoRow({ label, value, isMono = false }: InfoRowProps) {
  return (
    <div className="group select-text">
      <span className="text-[9px] text-muted-foreground font-extrabold uppercase tracking-wider block mb-0.5 select-none">
        {label}
      </span>
      <span className={`text-[12px] text-foreground font-bold block leading-relaxed ${isMono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  )
}
