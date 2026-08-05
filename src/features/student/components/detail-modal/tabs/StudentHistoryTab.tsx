"use client"

import * as React from "react"
import { History, Loader2, Clock, Calendar, ShieldCheck, GraduationCap } from "lucide-react"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TabsContent } from "@/components/ui/tabs"
import { StudentStatusBadge } from "@/components/ui/student-status-badge"

interface StudentHistoryTabProps {
  statusHistory: any[]
  riwayatKelasList: any[]
  loadingHistory: boolean
}

export function StudentHistoryTab({
  statusHistory,
  riwayatKelasList,
  loadingHistory
}: StudentHistoryTabProps) {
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
              const startStr = new Date(item.tanggalMulai).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
              const endStr = item.tanggalSelesai
                ? new Date(item.tanggalSelesai).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })
                : "Sekarang (Aktif)"
              const isLatest = idx === 0

              return (
                <div key={item.id || idx} className="relative group">
                  <div className={`absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-background flex items-center justify-center shadow-xs ${
                    isLatest ? "bg-primary ring-4 ring-primary/20 animate-pulse" : "bg-muted-foreground/40"
                  }`} />

                  <div className={`p-4 rounded-2xl border transition-all ${
                    isLatest 
                      ? "bg-card shadow-md border-primary/20 dark:border-primary/30" 
                      : "bg-muted/20 border-border/10 hover:bg-card/50"
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/10 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <StudentStatusBadge status={item.status} showDot={false} size="sm" />
                        {isLatest && (
                          <span className="text-[9px] bg-primary/10 text-primary font-black px-2 py-0.5 rounded-md uppercase">
                            Versi Berjalan
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        <span>{startStr} s.d. {endStr}</span>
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
    </TabsContent>
  )
}
