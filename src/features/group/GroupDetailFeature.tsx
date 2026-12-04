"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { toast } from "sonner"
import { 
  ArrowLeft, Plus, Edit, Calendar, Layers, Users as UsersIcon, 
  Loader2, RefreshCw, Trash2, AlertCircle, ArrowLeftRight 
} from "lucide-react"
import { LoadingSpinner } from "@/components/loading-spinner"
import { useGroupDetail } from "./hooks/useGroupDetail"
import { useGroups } from "./hooks/useGroups"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Siswa } from "./types"
import { GroupDialogEdit } from "./components/GroupDialogEdit"
import { GroupDialogAssignCandidate } from "./components/GroupDialogAssignCandidate"
import { GroupDialogMoveStudent } from "./components/GroupDialogMoveStudent"
import { parseScheduleArray } from "@/utils/date-utils"
import { IconKelasInduk } from "@/components/icons"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { StudentStatusBadge } from "@/components/ui/student-status-badge"
import { formatNisSequence } from "@/utils/nis-format"
import { getSavedRouteHref } from "@/hooks/usePersistedFilters"

interface GroupDetailFeatureProps {
  groupId: string
}

export function GroupDetailFeature({ groupId }: GroupDetailFeatureProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const user = session?.user
  const canManageGroup = user?.role === "master_admin" || user?.role === "admin"

  const { group, isLoading, removeStudent, mutate } = useGroupDetail(groupId)
  const { groups, classes } = useGroups()

  // Dialog open states
  const [editOpen, setEditOpen] = React.useState(false)
  const [assignOpen, setAssignOpen] = React.useState(false)
  const [moveOpen, setMoveOpen] = React.useState(false)

  // Selected student for move action
  const [movingStudent, setMovingStudent] = React.useState<Siswa | null>(null)
  const [removingStudent, setRemovingStudent] = React.useState<Siswa | null>(null)
  const [removingLoading, setRemovingLoading] = React.useState(false)
  const [statusFilter, setStatusFilter] = React.useState<"aktif" | "lulus">("aktif")

  // Active student mutations
  const handleRemoveStudent = (student: Siswa) => {
    setRemovingStudent(student)
  }

  const handleConfirmRemove = async () => {
    if (!removingStudent) return
    setRemovingLoading(true)
    try {
      await removeStudent(removingStudent.nis)
      toast.success("Siswa berhasil dikeluarkan dari kelompok")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal mengeluarkan siswa")
    } finally {
      setRemovingLoading(false)
      setRemovingStudent(null)
    }
  }

  const handleOpenMove = (student: Siswa) => {
    setMovingStudent(student)
    setMoveOpen(true)
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-48">
        <LoadingSpinner label="Memuat Detail Kelompok Belajar..." size="md" />
      </div>
    )
  }

  if (!group) {
    return (
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <AlertCircle className="w-12 h-12 text-destructive" />
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
          Kelompok tidak ditemukan
        </div>
        <Button onClick={() => router.push(getSavedRouteHref("/groups"))} size="sm" className="rounded-xl">
          Kembali ke Kelompok
        </Button>
      </div>
    )
  }

  const studentsList = group.siswa || []
  const activeSeatsCount = studentsList.filter((s) => s.status === "Aktif" || s.status === "Cuti").length
  const lulusCount = studentsList.filter((s) => s.status === "Lulus").length
  const hasMultipleModes = activeSeatsCount > 0 && lulusCount > 0

  const filteredStudentsList = hasMultipleModes
    ? studentsList.filter((s) =>
        statusFilter === "lulus"
          ? s.status === "Lulus"
          : s.status === "Aktif" || s.status === "Cuti"
      )
    : studentsList

  return (
    <div className="space-y-6" data-testid="kelompok-detail-page">
      {/* Decorative gradient blur rings */}
      <div className="absolute -top-24 right-10 w-96 h-96 rounded-full bg-amber-500/5 blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 left-10 w-96 h-96 rounded-full bg-primary/5 blur-3xl pointer-events-none -z-10" />

      {/* Row 1: Back button and Action buttons aligned together */}
      <div className="flex flex-row justify-between items-center pb-3 border-b border-border/10">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(getSavedRouteHref("/groups"))}
          className="text-muted-foreground hover:text-foreground hover:bg-transparent hover:shadow-none active:translate-y-0 active:scale-100 gap-1.5 -ml-2 rounded-xl text-xs font-bold transition-colors duration-150"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Kelompok Belajar
        </Button>

        <div className="flex flex-row items-center gap-2">
          <Button
            variant="outline"
            onClick={() => mutate()}
            className="rounded-xl border-border/15 bg-card/60 backdrop-blur-sm text-foreground hover:bg-foreground/5 gap-1.5 text-xs font-bold h-9 px-3.5 shadow-sm"
          >
            <RefreshCw className="w-4 h-4" /> Segarkan
          </Button>
          {canManageGroup && (
            <>
              <Button
                variant="outline"
                onClick={() => setEditOpen(true)}
                className="rounded-xl border-border/15 bg-card/60 backdrop-blur-sm text-foreground hover:bg-foreground/5 gap-1.5 text-xs font-bold h-9 px-3.5 shadow-sm"
              >
                <Edit className="w-4 h-4" /> Edit Kelompok
              </Button>
              <Button
                onClick={() => setAssignOpen(true)}
                className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-2 shadow-sm text-xs font-bold h-9 px-3.5 shrink-0"
              >
                <Plus className="w-4 h-4" /> Tempatkan Calon Siswa
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Row 2: Header with Class Induk Badge, Group Title, and Periode Badge aligned on the far right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1 pb-2">
        <div className="flex flex-wrap items-center gap-3.5">
          <div 
            onClick={() => router.push(`/classes/${group.kelasId}`)}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary cursor-pointer transition-all duration-200 shadow-sm shrink-0"
            title="Buka Kelas Induk"
          >
            <IconKelasInduk className="w-5 h-5" />
            <span className="text-sm font-extrabold font-mono tracking-tight">
              {group.kelas_nama || "—"}
            </span>
          </div>

          <h1 className="text-3xl font-black tracking-tight text-foreground">
            {group.nama}
          </h1>
        </div>

        {/* Badges Total Anggota & Periode aligned on the far right */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border/15 bg-card/70 backdrop-blur-sm text-foreground text-xs font-extrabold shadow-sm"
            title="Total Anggota Kelompok"
          >
            <UsersIcon className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{studentsList.length} Siswa</span>
          </div>

          {group.periode_nama && (
            <div
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border/15 bg-card/70 backdrop-blur-sm text-foreground text-xs font-extrabold shadow-sm"
              title="Periode Angkatan"
            >
              <Calendar className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>{group.periode_nama}</span>
            </div>
          )}
        </div>
      </div>

      {/* Columns: Info Left, Students Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Kolom Kiri: Detail & Jadwal */}
        <div className="space-y-6">
          
          {/* Card Info Kelompok */}
          <div className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-5 rounded-2xl space-y-2.5">
            <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground border-b border-border/10 pb-1.5">
              Detail Kelompok
            </h3>
            
            <div className="space-y-3 pt-0.5">
              <div>
                <Label className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Kapasitas Slot</Label>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <UsersIcon className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-extrabold text-foreground inline-flex items-center gap-1.5 flex-wrap">
                    <span>{activeSeatsCount} / {group.kapasitas || 30} Kursi Aktif</span>
                    {lulusCount > 0 && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                        +{lulusCount} Lulus
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div>
                <Label className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Prefix / Awalan NIS</Label>
                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                  <Layers className="w-4 h-4 text-muted-foreground" />
                  <span className="font-mono text-xs font-black text-amber-700 bg-amber-500/10 dark:bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/20">
                    {group.prefixNis || "(Tahun Berjalan)"}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    → berikutnya: <strong className="text-foreground">{formatNisSequence(group.prefixNis, group.lastSeq || 1)}</strong>
                  </span>
                </div>
              </div>

              <div>
                <Label className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">Deskripsi Kelompok</Label>
                {group.deskripsi ? (
                  <p className="text-xs text-foreground/80 mt-1 leading-relaxed bg-background/40 p-3 rounded-xl border border-border/10 shadow-inner">
                    {group.deskripsi}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground/60 italic mt-1 leading-relaxed bg-background/20 p-3 rounded-xl border border-dashed border-border/15">
                    Belum ada rincian deskripsi untuk kelompok belajar ini.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Card Jadwal Belajar */}
          <div className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-5 rounded-2xl space-y-4">
            <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground border-b border-border/10 pb-2 flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>Jadwal Belajar</span>
            </h3>

            <div className="space-y-2">
              {parseScheduleArray(group.jadwal).map((slot, idx) => (
                <div key={idx} className="bg-amber-500/5 border border-amber-500/15 rounded-xl p-3 text-xs text-amber-700 dark:text-amber-500 font-bold flex justify-between items-center">
                  <span>{slot.hari}</span>
                  <span className="bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded font-mono text-[10.5px]">
                    {slot.jam_mulai} - {slot.jam_selesai}
                  </span>
                </div>
              ))}

              {parseScheduleArray(group.jadwal).length === 0 && (
                <p className="text-xs text-muted-foreground italic text-center py-2">Belum ada jadwal belajar.</p>
              )}
            </div>
          </div>

        </div>

        {/* Kolom Kanan: Tabel Daftar Anggota Kelompok */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-5 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/10 pb-3">
              <h3 className="text-sm font-black text-foreground">Daftar Anggota Kelompok</h3>

              {hasMultipleModes && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { key: "aktif", label: `Aktif (${activeSeatsCount})` },
                      { key: "lulus", label: `Lulus (${lulusCount})` },
                    ] as Array<{ key: "aktif" | "lulus"; label: string }>
                  ).map((tab) => {
                    const active = statusFilter === tab.key
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => setStatusFilter(tab.key)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                          active
                            ? "bg-primary text-white border-primary shadow-xs"
                            : "bg-background/60 text-muted-foreground border-border/30 hover:text-foreground"
                        }`}
                      >
                        {tab.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="border border-border/10 rounded-xl overflow-x-auto shadow-sm bg-card">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-[#e4e8f1] dark:bg-[#121620] border-b border-border/10 text-muted-foreground font-black uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3">NIS</th>
                    <th className="px-4 py-3">Nama Siswa</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Gender</th>
                    <th className="px-4 py-3">No. WhatsApp</th>
                    {canManageGroup && <th className="px-4 py-3 text-right">Aksi</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/10">
                  {filteredStudentsList.length === 0 ? (
                    <tr>
                      <td colSpan={canManageGroup ? 6 : 5} className="px-4 py-12 text-center text-muted-foreground italic font-semibold">
                        Belum ada anggota terdaftar pada filter status ini.
                      </td>
                    </tr>
                  ) : (
                    [...filteredStudentsList]
                      .sort((a, b) => a.nis.localeCompare(b.nis, undefined, { numeric: true }))
                      .map((s) => (
                        <tr key={s.nis} className="hover:bg-foreground/5 transition-colors">
                          <td className="px-4 py-3 font-mono font-black text-primary">{s.nis}</td>
                          <td className="px-4 py-3 font-extrabold text-foreground">{s.nama}</td>
                          <td className="px-4 py-3">
                            <StudentStatusBadge status={s.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{s.jenisKelamin === "Laki_laki" ? "Laki-laki" : s.jenisKelamin === "Perempuan" ? "Perempuan" : s.jenisKelamin}</td>
                          <td className="px-4 py-3 text-muted-foreground font-mono">{s.whatsapp || "-"}</td>
                          {canManageGroup && (
                            <td className="px-4 py-3 text-right flex justify-end gap-1.5">
                              <Button
                                onClick={() => handleOpenMove(s)}
                                size="sm"
                                variant="ghost"
                                className="text-amber-500 hover:text-amber-600 hover:bg-amber-500/10 p-1.5 h-8 w-8 rounded-lg"
                                title="Pindahkan kelompok"
                              >
                                <ArrowLeftRight className="w-4 h-4" />
                              </Button>
                              <Button
                                onClick={() => handleRemoveStudent(s)}
                                size="sm"
                                variant="ghost"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 p-1.5 h-8 w-8 rounded-lg"
                                title="Keluarkan dari kelompok"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      {/* Modular Dialog Components */}
      {canManageGroup && (
        <>
          {/* Edit Group Dialog */}
          <GroupDialogEdit
            open={editOpen}
            onOpenChange={setEditOpen}
            groupId={groupId}
            group={group}
            classes={classes}
            groups={groups}
            onSuccess={mutate}
            onDeleteSuccess={() => router.push(getSavedRouteHref("/groups"))}
          />

          {/* Place Candidate Dialog */}
          <GroupDialogAssignCandidate
            open={assignOpen}
            onOpenChange={setAssignOpen}
            groupId={groupId}
            kelasId={group.kelasId}
            kelasNama={group.kelas_nama || "—"}
            prefixNis={group.prefixNis || undefined}
            lastSeq={group.lastSeq}
            onSuccess={mutate}
          />

          {/* Move Student Dialog */}
          <GroupDialogMoveStudent
            open={moveOpen}
            onOpenChange={setMoveOpen}
            groupId={groupId}
            kelasId={group.kelasId}
            student={movingStudent}
            onSuccess={mutate}
          />
        </>
      )}

      {/* Confirm Remove Student Global Alert Dialog */}
      <ConfirmDialog
        open={!!removingStudent}
        onOpenChange={(open) => { if (!open) setRemovingStudent(null) }}
        title="Keluarkan Siswa dari Kelompok?"
        description={`Apakah Anda yakin ingin mengeluarkan ${removingStudent?.nama} (${removingStudent?.nis}) dari kelompok ${group?.nama}?`}
        confirmText="Ya, Keluarkan Siswa"
        cancelText="Batal"
        variant="destructive"
        loading={removingLoading}
        onConfirm={handleConfirmRemove}
      />
    </div>
  )
}
