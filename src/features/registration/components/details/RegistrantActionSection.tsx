"use client"

import * as React from "react"
import { 
  CheckCircle2, MessageSquare, Trash2, Phone, Settings, Undo2, X, AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"

interface RegistrantActionSectionProps {
  registrant: any
  deleteMode: "otomatis" | "manual"
  onDeleteModeChange: (val: "otomatis" | "manual") => void
  autoDeleteAt: string
  onAutoDeleteAtChange: (val: string) => void
  onSaveDeleteSettings: () => Promise<void>
  loadingAction: boolean
  onApprove: () => Promise<void>
  onShowRevisi: (show: boolean) => void
  onShowReject: (show: boolean) => void
  onShowFinalize: (show: boolean) => void
  onShowDelete: (show: boolean) => void
  onSendWA: (type: "approve" | "reject" | "revisi" | "pending") => void
  onRevert: () => void
}

export function RegistrantActionSection({
  registrant,
  deleteMode,
  onDeleteModeChange,
  autoDeleteAt,
  onAutoDeleteAtChange,
  onSaveDeleteSettings,
  loadingAction,
  onApprove,
  onShowRevisi,
  onShowReject,
  onShowFinalize,
  onShowDelete,
  onSendWA,
  onRevert
}: RegistrantActionSectionProps) {
  
  const [showSettings, setShowSettings] = React.useState(false)

  const getPhone = () => {
    const fd = registrant.formData || {}
    return fd.whatsapp || fd.no_whatsapp || fd.hp || fd.telepon || fd.telp || ""
  }

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-6 flex flex-col gap-3">
      
      {/* Header section */}
      <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/10 pb-2.5">
        Aksi Keputusan
      </h3>

      {/* Main Buttons Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        
        {/* FLOW 1: Menunggu Pembayaran (Hanya 2 Tombol Utama) */}
        {registrant.status === "Menunggu_Pembayaran" && (
          <div className="flex flex-wrap gap-2.5 w-full">
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("pending")}
                className="rounded-xl text-xs h-10 text-green-600 border-green-200 dark:border-green-950 bg-card hover:bg-green-50 dark:hover:bg-green-950/20 font-bold shadow-sm flex-1 min-w-[140px]"
              >
                <Phone className="w-4 h-4 mr-1.5 shrink-0" /> Informasi ke WA
              </Button>
            )}

            <Button 
              variant={showSettings ? "default" : "outline"} 
              onClick={() => setShowSettings(!showSettings)}
              className="rounded-xl text-xs h-10 font-bold shadow-sm flex-1 min-w-[140px]"
            >
              {showSettings ? (
                <>
                  <X className="w-4 h-4 mr-1.5 shrink-0" /> Tutup Setelan
                </>
              ) : (
                <>
                  <Settings className="w-4 h-4 mr-1.5 shrink-0" /> Setelan Penghapusan
                </>
              )}
            </Button>
          </div>
        )}

        {/* FLOW 2: Menunggu Verifikasi */}
        {registrant.status === "Menunggu_Verifikasi" && (
          <div className="flex flex-wrap gap-2.5 w-full">
            <Button 
              variant="success" 
              onClick={onApprove}
              disabled={loadingAction}
              className="rounded-xl text-xs h-10 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5 shrink-0" /> Setujui
            </Button>

            <Button 
              variant="outline" 
              onClick={() => onShowRevisi(true)}
              className="rounded-xl text-xs h-10 border-orange-200 dark:border-orange-950 text-orange-600 dark:text-orange-400 bg-card hover:bg-orange-50 dark:hover:bg-orange-950/20 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <MessageSquare className="w-4 h-4 mr-1.5 shrink-0" /> Minta Revisi
            </Button>
            
            <Button 
              variant="outline" 
              onClick={() => onShowReject(true)}
              className="rounded-xl text-xs h-10 border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 bg-card hover:bg-rose-50 dark:hover:bg-rose-950/20 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <Trash2 className="w-4 h-4 mr-1.5 shrink-0" /> Tolak
            </Button>
          </div>
        )}

        {/* FLOW 3: Revisi Diperlukan */}
        {registrant.status === "Revisi_Diperlukan" && (
          <div className="flex flex-wrap gap-2.5 w-full">
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("revisi")}
                className="rounded-xl text-xs h-10 text-orange-600 border-orange-200 dark:border-orange-950 bg-card hover:bg-green-50/20 font-bold shadow-sm flex-1 min-w-[140px]"
              >
                <Phone className="w-4 h-4 mr-1.5 shrink-0" /> Kirim WA Revisi
              </Button>
            )}

            <Button 
              variant="success" 
              onClick={onApprove}
              disabled={loadingAction}
              className="rounded-xl text-xs h-10 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5 shrink-0" /> Setujui
            </Button>

            <Button 
              variant="outline" 
              onClick={() => onShowReject(true)}
              className="rounded-xl text-xs h-10 border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 bg-card hover:bg-rose-50 dark:hover:bg-rose-950/20 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <Trash2 className="w-4 h-4 mr-1.5 shrink-0" /> Tolak
            </Button>
          </div>
        )}

        {/* FLOW 4: Ditolak */}
        {registrant.status === "Ditolak" && (
          <div className="flex flex-wrap gap-2.5 w-full">
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("reject")}
                className="rounded-xl text-xs h-10 text-rose-600 border-rose-200 dark:border-rose-950 bg-card hover:bg-rose-50 dark:hover:bg-rose-950/20 font-bold shadow-sm flex-1 min-w-[140px]"
              >
                <Phone className="w-4 h-4 mr-1.5 shrink-0" /> Konfirmasi WA
              </Button>
            )}

            <Button 
              variant="outline" 
              onClick={onRevert}
              className="rounded-xl text-xs h-10 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 bg-card hover:bg-slate-50 dark:hover:bg-slate-800/40 font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <Undo2 className="w-4 h-4 mr-1.5 shrink-0" /> Kembalikan
            </Button>

            <Button 
              variant="destructiveLow" 
              onClick={() => onShowDelete(true)}
              className="rounded-xl text-xs h-10 text-rose-600 hover:text-white font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <Trash2 className="w-4 h-4 mr-1.5 shrink-0" /> Hapus Pendaftaran
            </Button>
          </div>
        )}

        {/* FLOW 5 & 6: Disetujui (Diterima) / Siswa Aktif */}
        {(registrant.status === "Disetujui" || registrant.status === "Siswa_Aktif") && (
          <div className="flex flex-wrap gap-2.5 w-full">
            
            {/* Left Side Trigger Button for Modal Dialog */}
            <Button
              variant={registrant.status === "Siswa_Aktif" ? "outline" : "default"}
              onClick={() => onShowFinalize(true)}
              className="rounded-xl text-xs h-10 font-bold shadow-sm flex-1 min-w-[150px]"
            >
              {registrant.status === "Siswa_Aktif" ? (
                <>
                  <AlertCircle className="w-4 h-4 mr-1.5 text-green-500 shrink-0" />
                  Kelompok: {registrant.kelompok_nama || "—"} (Ubah)
                </>
              ) : (
                <>
                  <Settings className="w-4 h-4 mr-1.5 shrink-0" />
                  Pilih Kelompok Belajar
                </>
              )}
            </Button>

            {/* Right Side WA Confirmation Button */}
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("approve")}
                className="rounded-xl text-xs h-10 text-green-600 border-green-200 dark:border-green-950 bg-card hover:bg-green-50 dark:hover:bg-green-950/20 font-bold shadow-sm flex-1 min-w-[150px]"
              >
                <Phone className="w-4 h-4 mr-1.5 shrink-0" /> Konfirmasi WA
              </Button>
            )}

          </div>
        )}

      </div>

      {/* Toggled Settings Display for Menunggu Pembayaran */}
      {registrant.status === "Menunggu_Pembayaran" && showSettings && (
        <div className="border-t border-border/10 pt-2 mt-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="bg-card border border-border/30 rounded-xl p-4 shadow-sm space-y-3">
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Settings className="w-3.5 h-3.5 text-muted-foreground" /> Setelan Penghapusan Otomatis
              </h4>
              <p className="text-[10px] text-muted-foreground leading-relaxed">
                Ubah mode penghapusan atau tentukan batas waktu sistem menghapus data ini.
              </p>
            </div>

            {deleteMode === "manual" ? (
              /* Mode Manual: Bagi Dua (Grid 50/50) */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end pt-1">
                <div className="space-y-1 w-full">
                  <label className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Mode Hapus</label>
                  <Select value={deleteMode} onValueChange={onDeleteModeChange}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-[11px] h-8.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15">
                      <SelectItem value="otomatis">Otomatis</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-2 w-full">
                  <Button
                    onClick={() => onShowDelete(true)}
                    className="text-[10px] font-bold h-8.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white active:translate-y-[1px] w-full"
                  >
                    Hapus Pendaftaran
                  </Button>
                </div>
              </div>
            ) : (
              /* Mode Otomatis: Bagi Tiga (Grid 33/33/33) */
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
                <div className="space-y-1 w-full">
                  <label className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Mode Hapus</label>
                  <Select value={deleteMode} onValueChange={onDeleteModeChange}>
                    <SelectTrigger className="rounded-xl border-border/15 bg-card text-[11px] h-8.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-card border-border/15">
                      <SelectItem value="otomatis">Otomatis</SelectItem>
                      <SelectItem value="manual">Manual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 w-full">
                  <label className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider block">Tanggal & Waktu Hapus</label>
                  <DatePicker
                    value={autoDeleteAt}
                    onChange={onAutoDeleteAtChange}
                    showTime
                    placeholder="Pilih tanggal & waktu"
                    className="h-8.5 text-[11px]"
                  />
                </div>

                <div className="w-full">
                  <Button
                    onClick={onSaveDeleteSettings}
                    disabled={loadingAction}
                    className="text-[10px] font-bold h-8.5 rounded-xl border border-border/15 bg-muted/40 hover:bg-muted text-foreground active:translate-y-[1px] w-full"
                  >
                    Simpan
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
