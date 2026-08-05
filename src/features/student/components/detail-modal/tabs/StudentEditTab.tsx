"use client"

import * as React from "react"
import { Loader2, Save, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TabsContent } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Student, Kelas, Kelompok } from "../../../types"

interface StudentEditTabProps {
  student: Student
  kelasList: Kelas[]
  groups: Kelompok[]
  equivalentClasses: Kelas[]
  updateStudent: (nis: string, payload: any) => Promise<any>
  onSaveSuccess: () => void
}

export function StudentEditTab({
  student,
  kelasList,
  groups,
  equivalentClasses,
  updateStudent,
  onSaveSuccess
}: StudentEditTabProps) {
  const [saving, setSaving] = React.useState(false)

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
  })

  const [editKelasId, setEditKelasId] = React.useState("")
  const [editKelompokId, setEditKelompokId] = React.useState("")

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
      })

      const activeClassId =
        (student as any).siswaKelas?.[0]?.kelasId ||
        student.kelas_ids?.[0] ||
        kelasList.find((k) => k.nama === student.kelas)?.id ||
        ""

      setEditKelasId(activeClassId)

      const activeGroupId =
        (student as any).siswaKelompok?.[0]?.kelompokId ||
        student.kelompok_ids?.[0] ||
        "none"

      setEditKelompokId(activeGroupId)
    }
  }, [student, kelasList])

  const filteredGroups = React.useMemo(() => {
    if (!editKelasId) return []
    return groups.filter((g) => g.kelasId === editKelasId)
  }, [editKelasId, groups])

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

    const currentClassId =
      (student as any).siswaKelas?.[0]?.kelasId ||
      student.kelas_ids?.[0] ||
      kelasList.find((k) => k.nama === student.kelas)?.id ||
      ""

    if (editKelasId && editKelasId !== currentClassId) {
      const isAllowed = equivalentClasses.some((k) => k.id === editKelasId)
      if (!isAllowed) {
        toast.error("Pelanggaran SOP: Perubahan ke kelas tingkat lanjut tidak diperbolehkan di menu Ubah Data. Silakan gunakan menu Pengajuan Status di bagian header agar terekam pada riwayat status.")
        setSaving(false)
        return
      }
    }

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

  return (
    <TabsContent value="edit" className="p-0 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col overflow-hidden">
      <DialogTitle className="sr-only">Ubah Data Siswa</DialogTitle>
      <DialogDescription className="sr-only">Formulir untuk mengubah data identitas, kelas, dan kelompok siswa.</DialogDescription>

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

            {/* Penempatan Kelas Section */}
            <div className="border-t border-border/10 sm:col-span-2 my-2 pt-4">
              <h5 className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-3 select-none">Penempatan Kelas (Dalam Tingkat Setara)</h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div>
                  <label className="text-[9px] uppercase font-extrabold text-muted-foreground tracking-wider select-none">Program Kelas (Setara)</label>
                  <Select value={editKelasId} onValueChange={(v) => {
                    setEditKelasId(v)
                    setEditKelompokId("none")
                  }}>
                    <SelectTrigger className="mt-1 rounded-xl bg-card">
                      <SelectValue placeholder="Pilih Kelas Setara" />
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
  )
}
