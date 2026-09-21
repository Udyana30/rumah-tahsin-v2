import * as React from "react"
import { History, Loader2, Clock, Calendar, ShieldCheck, GraduationCap, Trash2, Lock } from "lucide-react"
import { toast } from "sonner"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TabsContent } from "@/components/ui/tabs"
import { StudentStatusBadge } from "@/components/ui/student-status-badge"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"

interface StudentHistoryTabProps {
  siswaNis?: string
  statusHistory: any[]
  riwayatKelasList: any[]
  loadingHistory: boolean
  onDeleteSuccess?: () => void
  refetchHistories?: (nis: string) => void
}

// Date string formatter safe from UTC timezone offset shifts
const formatDateSafe = (dateVal: string | Date | null) => {
  if (!dateVal) return null
  const strVal = typeof dateVal === "string" ? dateVal : dateVal.toISOString()
  if (strVal.includes("-")) {
    const parts = strVal.split("T")[0].split("-")
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10)
      const month = parseInt(parts[1], 10) - 1
      const day = parseInt(parts[2], 10)
      const d = new Date(year, month, day)
      return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
    }
  }
  return new Date(dateVal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
}

export function StudentHistoryTab({
  siswaNis,
  statusHistory = [],
  riwayatKelasList = [],
  loadingHistory = false,
  onDeleteSuccess,
  refetchHistories
}: StudentHistoryTabProps) {
  const [deletingItem, setDeletingItem] = React.useState<any | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Identify the real active running status item covering today (SSOT)
  const runningItemId = React.useMemo(() => {
    if (!statusHistory || statusHistory.length === 0) return null
    const now = new Date()

    // 1. Priority: Find record active today
    const activeToday = statusHistory.find((item) => {
      const start = new Date(item.tanggalMulai)
      const end = item.tanggalSelesai ? new Date(item.tanggalSelesai) : null
      return start <= now && (!end || end >= now)
    })
    if (activeToday) return activeToday.id

    // 2. Priority: Latest record started on or before today
    const latestStarted = statusHistory.find((item) => {
      const start = new Date(item.tanggalMulai)
      return start <= now
    })
    if (latestStarted) return latestStarted.id

    return statusHistory[0]?.id || null
  }, [statusHistory])

  const handleConfirmDelete = async () => {
    if (!deletingItem || !siswaNis) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/students/${siswaNis}/status?id=${deletingItem.id}`, {
        method: "DELETE"
      })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error || "Gagal menghapus riwayat status")

      toast.success("Riwayat status studi berhasil diperbarui!")
      if (refetchHistories) await refetchHistories(siswaNis)
      if (onDeleteSuccess) onDeleteSuccess()
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus riwayat status")
    } finally {
      setIsDeleting(false)
      setDeletingItem(null)
    }
  }

  return (
    <TabsContent value="riwayat_studi" className="p-6 pt-4 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col overflow-y-auto">
      <DialogTitle className="sr-only">Riwayat Studi & Status Siswa</DialogTitle>
      <DialogDescription className="sr-only">Linimasa versi perubahan status dan riwayat akademik siswa.</DialogDescription>

      <div className="space-y-6">
        <div className="border-b border-border/10 pb-3">
          <h3 className="text-sm font-black text-foreground flex items-center gap-2">
            <History className="w-4 h-4 text-primary" />
            Linimasa Versi Status & Audit Trail
          </h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Jejak rekam kronologis perubahan status studi siswa beserta pencatat yang menyetujui.
          </p>
        </div>

        {loadingHistory ? (
          <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
            <span className="text-xs font-semibold">Memuat riwayat studi...</span>
          </div>
        ) : statusHistory.length === 0 ? (
          <div className="p-8 rounded-2xl bg-muted/20 border border-dashed border-border/30 text-center space-y-2">
            <Clock className="w-8 h-8 mx-auto text-muted-foreground/60" />
            <h4 className="text-xs font-bold text-foreground">Belum ada riwayat perubahan status</h4>
            <p className="text-[11px] text-muted-foreground">Siswa ini masih menggunakan status keaktifan awal pendaftaran.</p>
          </div>
        ) : (
          <div className="relative pl-6 border-l-2 border-border/40 space-y-6 ml-2 my-2">
            {statusHistory.map((item, idx) => {
              const startStr = formatDateSafe(item.tanggalMulai)
              const isTerminal = item.status === "Lulus" || item.status === "Keluar"
              const endStr = item.tanggalSelesai
                ? formatDateSafe(item.tanggalSelesai)
                : isTerminal
                ? null
                : "Sekarang (Aktif)"

              const now = new Date()
              const startDate = new Date(item.tanggalMulai)
              const isFuture = startDate > now
              const isRunning = item.id === runningItemId

              return (
                <div key={item.id || idx} className="relative group">
                  <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center shadow-xs ${
                    isRunning ? "bg-primary ring-4 ring-primary/20 animate-pulse" : isFuture ? "bg-amber-500/80 ring-2 ring-amber-500/20" : "bg-muted-foreground/40"
                  }`} />

                  <div className={`p-4 rounded-2xl border transition-all ${
                    isRunning 
                      ? "bg-card shadow-md border-primary/20 dark:border-primary/30" 
                      : isFuture
                      ? "bg-amber-500/5 dark:bg-amber-500/10 border-amber-500/20"
                      : "bg-muted/20 border-border/10 hover:bg-card/50"
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/10 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <StudentStatusBadge status={item.status} showDot={false} size="sm" />
                        {isRunning ? (
                          <span className="text-[9px] bg-primary/10 text-primary font-black px-2 py-0.5 rounded-md uppercase">
                            Versi Berjalan
                          </span>
                        ) : isFuture ? (
                          <span className="text-[9px] bg-amber-500/15 text-amber-700 dark:text-amber-400 font-extrabold px-2 py-0.5 rounded-md uppercase">
                            Status Mendatang
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>
                            {isTerminal
                              ? `Terhitung mulai: ${startStr}`
                              : `${startStr} s.d. ${endStr}`}
                          </span>
                        </div>
                        {/* Action Hapus: Hanya untuk histori lampau atau pengajuan masa depan (!isRunning) */}
                        {siswaNis && (
                          !isRunning ? (
                            <button
                              type="button"
                              onClick={() => setDeletingItem(item)}
                              className="p-1 rounded-lg text-muted-foreground/60 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer ml-1"
                              title={isFuture ? "Batalkan/Hapus pengajuan masa depan ini" : "Hapus riwayat histori lampau ini"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span
                              className="p-1 text-muted-foreground/40 cursor-not-allowed select-none ml-1 flex items-center"
                              title="Versi berjalan tidak dapat dihapus. Gunakan alur Pengajuan Status untuk mengubah keaktifan terkini."
                            >
                              <Lock className="w-3 h-3 text-muted-foreground/40" />
                            </span>
                          )
                        )}
                      </div>
                    </div>

                    {item.alasan && (
                      <div className="space-y-1 my-2 text-xs">
                        <p className="text-foreground font-medium"><span className="text-muted-foreground font-bold">Alasan / Catatan:</span> {item.alasan}</p>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mt-3 pt-2 border-t border-border/10">
                      <span className="flex items-center gap-1 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        Disetujui Oleh: <strong className="text-foreground">{item.approvedBy || "Admin Sistem"}</strong>
                      </span>
                      <span className="font-mono">
                        Dicatat: {new Date(item.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {riwayatKelasList.length > 0 && (
          <div className="mt-8 pt-6 border-t border-border/10 space-y-3">
            <h4 className="text-xs font-black text-foreground flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              Histori Mutasi & Kenaikan Kelas Akademik
            </h4>
            <div className="space-y-2">
              {riwayatKelasList.map((m, idx) => (
                <div key={m.id || idx} className="p-3 rounded-xl bg-muted/20 border border-border/10 flex justify-between items-center text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    <span className="font-bold text-foreground">{m.kelas?.nama}</span>
                    {m.kelompok?.nama && (
                      <span className="text-[10px] text-muted-foreground font-semibold bg-muted px-2 py-0.5 rounded-md">
                        {m.kelompok.nama}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-muted-foreground font-bold">
                    {new Date(m.tanggalMulai).toLocaleDateString("id-ID", { month: "short", year: "numeric" })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!deletingItem}
        onOpenChange={(open) => !open && setDeletingItem(null)}
        title="Hapus Riwayat Status Studi?"
        description={`Apakah Anda yakin ingin menghapus catatan status "${deletingItem?.status}" (${deletingItem ? new Date(deletingItem.tanggalMulai).toLocaleDateString("id-ID", { month: "short", year: "numeric" }) : ""})? Status keaktifan santri dan penagihan SPP akan dikalkulasi ulang secara otomatis.`}
        confirmText="Ya, Hapus Record"
        cancelText="Batal"
        variant="destructive"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </TabsContent>
  )
}
