"use client"

import * as React from "react"
import { 
  CheckCircle2, MessageSquare, Trash2, Phone, Settings, Undo2, X, AlertCircle, Upload, RefreshCw, Clock
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { DatePicker } from "@/components/ui/date-picker"
import { extractRegistrantPhone } from "../../utils/status-utils"

interface RegistrantActionSectionProps {
  registrant: any
  loadingAction: boolean
  onApprove: () => Promise<void>
  onShowReject: (show: boolean) => void
  onShowFinalize: (show: boolean) => void
  onShowDelete: (show: boolean) => void
  onSendWA: (type: "approve" | "reject" | "revisi" | "pending" | "siswa_kontak") => void
  onRevert: () => void
  onToggleFollowUp?: () => void
  adminSelectedFile?: File | null
  onTriggerFileSelect?: () => void
  onSaveAdminProof?: () => void
}

export function RegistrantActionSection({
  registrant,
  loadingAction,
  onApprove,
  onShowReject,
  onShowFinalize,
  onShowDelete,
  onSendWA,
  onRevert,
  onToggleFollowUp,
  adminSelectedFile,
  onTriggerFileSelect,
  onSaveAdminProof
}: RegistrantActionSectionProps) {
  const getPhone = () => extractRegistrantPhone(registrant)

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-6 flex flex-col gap-3 shrink-0 mt-auto">
      
      {/* Header section */}
      <h3 className="text-xs font-black text-foreground uppercase tracking-wider border-b border-border/10 pb-2.5">
        Aksi Keputusan
      </h3>

      {/* Main Buttons Action Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        
        {/* FLOW 1: Menunggu Pembayaran & Follow Up (WA -> Tombol Manual Follow Up -> Upload/Simpan Bukti -> Delete) */}
        {(registrant.status === "Menunggu_Pembayaran" || registrant.status === "Follow_Up") && (
          <div className="flex flex-wrap gap-2 w-full">
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("pending")}
                className="rounded-xl text-[11px] h-10 px-2.5 gap-1.5 text-green-600 border-green-200 dark:border-green-950 bg-card hover:bg-green-50 dark:hover:bg-green-950/20 font-bold shadow-sm flex-1 min-w-[110px] whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{registrant.status === "Follow_Up" ? "Follow Up WA" : "Konfirmasi WA"}</span>
              </Button>
            )}

            {/* Tombol Manual Pengubah Status Follow Up (disebelah kanan tombol konfirmasi WA) */}
            {onToggleFollowUp && (
              <Button
                variant="outline"
                onClick={onToggleFollowUp}
                disabled={loadingAction}
                className={`rounded-xl text-[11px] h-10 px-2.5 gap-1.5 font-bold shadow-sm flex-1 min-w-[115px] whitespace-nowrap transition-all duration-200 active:translate-y-[1px] active:scale-[0.98] ${
                  registrant.status === "Follow_Up"
                    ? "border-amber-300 text-amber-700 bg-amber-500/10 hover:bg-amber-500/20 dark:border-amber-800 dark:text-amber-400"
                    : "border-violet-300 text-violet-700 bg-violet-500/10 hover:bg-violet-500/20 dark:border-violet-800 dark:text-violet-400"
                }`}
              >
                {registrant.status === "Follow_Up" ? (
                  <>
                    <Undo2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Batal Follow Up</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-3.5 h-3.5 shrink-0 text-violet-600 dark:text-violet-400" />
                    <span className="truncate">Tandai Follow Up</span>
                  </>
                )}
              </Button>
            )}

            {/* Middle Button: Upload or Simpan Bukti */}
            {adminSelectedFile ? (
              <Button
                variant="success"
                onClick={onSaveAdminProof}
                disabled={loadingAction}
                className="rounded-xl text-[11px] h-10 px-2.5 gap-1.5 font-bold shadow-sm flex-1 min-w-[110px] whitespace-nowrap animate-in zoom-in-95 duration-200"
              >
                {loadingAction ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{loadingAction ? "Menyimpan..." : "Simpan Bukti"}</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                onClick={onTriggerFileSelect}
                disabled={loadingAction}
                className="rounded-xl text-[11px] h-10 px-2.5 gap-1.5 text-primary border-primary/40 bg-primary/5 hover:bg-primary hover:text-white font-bold shadow-sm flex-1 min-w-[110px] whitespace-nowrap transition-all duration-200"
              >
                <Upload className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Upload Bukti</span>
              </Button>
            )}

            <Button 
              variant="ghost" 
              onClick={() => onShowDelete(true)}
              className="btn-ghost-to-destructive rounded-xl text-[11px] h-10 px-2.5 gap-1.5 font-bold flex-1 min-w-[125px] whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Hapus Pendaftaran</span>
            </Button>
          </div>
        )}

        {/* FLOW 2: Menunggu Verifikasi (Hanya 2 Pilihan: Diterima atau Ditolak) */}
        {registrant.status === "Menunggu_Verifikasi" && (
          <div className="flex flex-wrap gap-2.5 w-full">
            <Button 
              variant="success" 
              onClick={onApprove}
              disabled={loadingAction}
              className="rounded-xl text-xs h-10 font-bold shadow-sm flex-1 min-w-[130px]"
            >
              <CheckCircle2 className="w-4 h-4 mr-1.5 shrink-0" /> Setujui
            </Button>

            <Button 
              variant="outline" 
              onClick={() => onShowReject(true)}
              className="rounded-xl text-xs h-10 border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 bg-card hover:bg-rose-600 hover:text-white hover:border-rose-600 dark:hover:bg-rose-600 dark:hover:text-white transition-all duration-200 active:translate-y-[1px] active:scale-[0.98] font-bold shadow-sm flex-1 min-w-[130px]"
            >
              <X className="w-4 h-4 mr-1.5 shrink-0" /> Tolak
            </Button>
          </div>
        )}

        {/* FLOW 3: Legacy status fallback if Revisi_Diperlukan exists in old records */}
        {registrant.status === "Revisi_Diperlukan" && (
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
              onClick={() => onShowReject(true)}
              className="rounded-xl text-xs h-10 border-rose-200 dark:border-rose-950 text-rose-600 dark:text-rose-400 bg-card hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all duration-200 active:translate-y-[1px] active:scale-[0.98] font-bold shadow-sm flex-1 min-w-[120px]"
            >
              <X className="w-4 h-4 mr-1.5 shrink-0" /> Tolak
            </Button>
          </div>
        )}

        {/* FLOW 4: Ditolak */}
        {registrant.status === "Ditolak" && (
          <div className="flex flex-wrap gap-2 w-full">
            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA("reject")}
                className="rounded-xl text-[11px] h-10 px-3 gap-1.5 text-rose-600 border-rose-200 dark:border-rose-950 bg-card hover:bg-rose-50 dark:hover:bg-rose-950/20 font-bold shadow-sm flex-1 min-w-[120px] whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Konfirmasi WA</span>
              </Button>
            )}

            <Button 
              variant="outline" 
              onClick={onRevert}
              className="rounded-xl text-[11px] h-10 px-3 gap-1.5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 bg-card hover:bg-slate-50 dark:hover:bg-slate-800/40 font-bold shadow-sm flex-1 min-w-[110px] whitespace-nowrap"
            >
              <Undo2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Kembalikan</span>
            </Button>

            <Button 
              variant="ghost" 
              onClick={() => onShowDelete(true)}
              className="btn-ghost-to-destructive rounded-xl text-[11px] h-10 px-3 gap-1.5 font-bold flex-1 min-w-[125px] whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Hapus Pendaftaran</span>
            </Button>
          </div>
        )}

        {/* FLOW 5 & 6: Disetujui / Siswa Aktif */}
        {(registrant.status === "Disetujui" || registrant.status === "Siswa_Aktif") && (
          <div className="flex flex-wrap gap-2.5 w-full">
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

            {getPhone() && (
              <Button 
                variant="outline" 
                onClick={() => onSendWA(registrant.status === "Siswa_Aktif" ? "siswa_kontak" : "approve")}
                className="rounded-xl text-xs h-10 text-emerald-600 border-emerald-200 dark:border-emerald-950 bg-card hover:bg-emerald-50 dark:hover:bg-emerald-950/20 font-bold shadow-sm flex-1 min-w-[150px]"
              >
                <Phone className="w-4 h-4 mr-1.5 shrink-0" /> {registrant.status === "Siswa_Aktif" ? "Kontak Siswa WA" : "Konfirmasi WA"}
              </Button>
            )}

            {registrant.status === "Disetujui" && (
              <Button
                variant="ghost"
                onClick={() => onShowDelete(true)}
                disabled={loadingAction}
                className="btn-ghost-to-destructive rounded-xl text-xs h-10 px-3 gap-1.5 font-bold flex-1 min-w-[150px] whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span className="truncate">Hapus Pendaftaran</span>
              </Button>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
