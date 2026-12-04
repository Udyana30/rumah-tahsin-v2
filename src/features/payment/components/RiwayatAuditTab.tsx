"use client"

import * as React from "react"
import useSWR from "swr"
import {
  Search, Eye, Loader2, FileImage,
  ZoomIn, ZoomOut, Info, Layers, BookOpen, ShieldAlert, UserCheck, ArrowUp, ArrowDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { LoadingSpinner } from "@/components/loading-spinner"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { SelectItem } from "@/components/ui/select"
import { FilterSearchInput, FilterButton, FilterSelect } from "@/components/ui/filter-controls"
import { Badge } from "@/components/ui/badge"
import { useAuditLogs } from "../hooks/useAuditLogs"
import { useClassList } from "@/features/class/hooks/useClassList"
import { useGroups } from "@/features/group/hooks/useGroups"
import { formatRupiah } from "@/utils/currency-utils"
import { formatDateTimeIndo } from "@/utils/date-utils"
import { resolveImageUrl } from "@/lib/image-utils"
import { StudentAvatar } from "@/components/student-avatar"
import { IconWhatsApp } from "@/components/icons"
import { AuditLog } from "../types"
import { toast } from "sonner"
import { Pagination } from "@/components/ui/pagination"
import { usePersistedFilters } from "@/hooks/usePersistedFilters"

// =============================================================================
// RiwayatAuditTab — audit log table with detail dialog and status correction
// =============================================================================

function AuditFilterAkademikDialog({
  selectedKelas,
  selectedKelompok,
  onApply,
  kelasList,
  kelompokList,
}: {
  selectedKelas: string
  selectedKelompok: string
  onApply: (kelas: string, kelompok: string) => void
  kelasList: any[]
  kelompokList: any[]
}) {
  const [open, setOpen] = React.useState(false)
  const [tempKelas, setTempKelas] = React.useState(selectedKelas)
  const [tempKelompok, setTempKelompok] = React.useState(selectedKelompok)

  React.useEffect(() => {
    if (open) {
      setTempKelas(selectedKelas)
      setTempKelompok(selectedKelompok)
    }
  }, [open, selectedKelas, selectedKelompok])

  const filteredKelompokOptions = React.useMemo(() => {
    if (tempKelas === "semua" || tempKelas === "all") return kelompokList
    return kelompokList.filter((k) => k.kelasId === tempKelas)
  }, [kelompokList, tempKelas])

  const hasActiveFilter = (selectedKelas !== "semua" && selectedKelas !== "all") || (selectedKelompok !== "semua" && selectedKelompok !== "all")

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <FilterButton
          icon={<Layers className="w-3.5 h-3.5 text-emerald-500" />}
          label="Filter Akademik"
          active={hasActiveFilter}
        />
      </DialogTrigger>
      <DialogContent size="sm" className="bg-[#f0f2f8]/95 dark:bg-[#161b25]/95 border-border/15 max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Filter Akademik Audit
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Class Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelas</label>
            <FilterSelect
              value={tempKelas}
              onValueChange={setTempKelas}
              placeholder="Pilih Kelas"
              icon={<BookOpen className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
              width="w-full"
            >
              <SelectItem value="all" className="text-xs">Semua Kelas</SelectItem>
              {kelasList.map((k) => (
                <SelectItem key={k.id} value={k.id} className="text-xs">{k.nama}</SelectItem>
              ))}
            </FilterSelect>
          </div>

          {/* Kelompok Filter */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">Kelompok</label>
            <FilterSelect
              value={tempKelompok}
              onValueChange={setTempKelompok}
              placeholder="Pilih Kelompok"
              icon={<Layers className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
              width="w-full"
            >
              <SelectItem value="all" className="text-xs">Semua Kelompok</SelectItem>
              {filteredKelompokOptions.map((k) => (
                <SelectItem key={k.id} value={k.id} className="text-xs">{k.nama}</SelectItem>
              ))}
            </FilterSelect>
          </div>
        </div>

        <div className="flex justify-between items-center mt-2 pt-4 border-t border-border/10">
          <Button
            variant="ghost"
            onClick={() => {
              setTempKelas("all")
              setTempKelompok("all")
            }}
            className="text-xs font-bold text-muted-foreground hover:text-foreground h-8.5 rounded-lg"
          >
            Reset Filter
          </Button>
          <Button
            onClick={() => {
              onApply(tempKelas, tempKelompok)
              setOpen(false)
            }}
            className="text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white h-8.5 rounded-lg px-4"
          >
            Terapkan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function ActionBadge({ action, corrected, align = "left" }: { action: string; corrected: boolean; align?: "left" | "right" }) {
  const isValidate = action === "validate_pembayaran"
  return (
    <div className={`flex flex-col gap-1 select-none shrink-0 ${align === "right" ? "items-end text-right" : "items-start text-left"}`}>
      <Badge
        variant={isValidate ? "success" : "destructive"}
        className="text-[10px] px-2.5 py-0.5 font-black uppercase tracking-wider shadow-none"
      >
        {isValidate ? "Validasi" : "Tolak"}
      </Badge>
      {corrected && (
        <Badge
          variant="outline"
          className="text-[9px] px-2 py-0.5 font-bold uppercase tracking-wider shadow-none border-border/40 text-muted-foreground bg-muted/40 dark:bg-white/5"
        >
          KOREKSI
        </Badge>
      )}
    </div>
  )
}

interface AuditDetailDialogProps {
  record: AuditLog | null
  onClose: () => void
  onCorrect: (id: string, payload: { new_status: "Tervalidasi" | "Ditolak"; alasan: string }) => Promise<void>
}

function CorruptImagePlaceholder() {
  return (
    <div className="w-[280px] sm:w-[310px] rounded-2xl bg-card/70 backdrop-blur-md border border-border/15 p-6 shadow-xl flex flex-col items-center justify-center text-center space-y-3.5 select-none shrink-0">
      <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-inner">
        <FileImage className="w-6 h-6 shrink-0" />
      </div>
      <div className="space-y-1">
        <div className="text-xs font-black text-foreground">
          Gambar Bukti Corrupt / Rusak
        </div>
        <p className="text-[10px] text-muted-foreground font-medium leading-relaxed">
          Berkas gambar bukti transfer tidak dapat dimuat atau berkas Cloudinary rusak.
        </p>
      </div>
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[9px] font-bold uppercase tracking-wider">
        <Info className="w-3 h-3 shrink-0" />
        Bukti Tidak Tersedia
      </div>
    </div>
  )
}

function AuditDetailDialog({ record, onClose, onCorrect }: AuditDetailDialogProps) {
  const [zoom, setZoom] = React.useState(1)
  const [isEditing, setIsEditing] = React.useState(false)
  const [newStatus, setNewStatus] = React.useState<"Tervalidasi" | "Ditolak">("Tervalidasi")
  const [alasan, setAlasan] = React.useState("")
  const [processing, setProcessing] = React.useState(false)
  const [imageError, setImageError] = React.useState(false)

  // Fetch WhatsApp configuration for template formatting
  const { data: waConfig } = useSWR("/api/settings/whatsapp", (url: string) =>
    fetch(url).then((res) => res.json())
  )

  React.useEffect(() => {
    if (record) {
      setIsEditing(false)
      setAlasan("")
      setZoom(1)
      setImageError(false)
      setNewStatus(record.action === "validate_pembayaran" ? "Tervalidasi" : "Ditolak")
    }
  }, [record])

  const pd = record?.pembayaran_detail ?? null
  const rawPhone = pd?.siswa?.whatsapp || record?.siswa?.whatsapp || ""
  const cleanPhone = rawPhone.replace(/\D/g, "")
  const waPhone = cleanPhone ? (cleanPhone.startsWith("0") ? "62" + cleanPhone.slice(1) : cleanPhone) : ""

  const cleanStudentName = React.useMemo(() => {
    if (!record) return ""
    const raw = pd?.siswa?.nama || pd?.pengirim || record.nama || ""
    return raw.replace(/\s*\([^)]*\)$/, "").trim()
  }, [pd, record])

  const waLink = React.useMemo(() => {
    if (!record || !waPhone) return "#"

    // Derive month string
    let monthStr = ""
    if (pd?.detailPembayaran && pd.detailPembayaran.length > 0) {
      monthStr = pd.detailPembayaran
        .map((d) => (d.bulan ? `${d.bulan} ${d.tahun}` : d.item))
        .join(", ")
    } else {
      monthStr = pd?.keterangan || "SPP"
    }

    const totalStr = formatRupiah(record.total)
    const rawReason = record.catatan?.replace(/^\[KOREKSI\]\s*/i, "") || record.correction_reason || pd?.catatan || "Bukti transfer belum sesuai"
    const reasonStr = rawReason.trim()
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const portalUrl = `${origin}/spp`

    let template = waConfig?.templates?.spp_rejection ||
      `Assalamu'alaikum wr. wb.\nBapak/Ibu wali murid dari *{nama}*\n\nMohon maaf, pembayaran SPP untuk bulan *{bulan}* sejumlah *{nominal}* ditolak oleh admin dengan alasan:\n\n"{alasan}"\n\nSilakan lakukan pembayaran ulang dan unggah bukti transfer melalui tautan berikut:\n{portal_url}\n\nSyukran jazakumullah khairan.`

    template = template
      .replaceAll("{nama}", cleanStudentName)
      .replaceAll("{bulan}", monthStr)
      .replaceAll("{nominal}", totalStr)
      .replaceAll("{alasan}", reasonStr)
      .replaceAll("{portal_url}", portalUrl)

    return `https://wa.me/${waPhone}?text=${encodeURIComponent(template)}`
  }, [waPhone, cleanStudentName, pd, record, waConfig])

  if (!record) return null

  const isEditable = (Date.now() - new Date(record.created_at).getTime()) <= 24 * 60 * 60 * 1000
  const isRejected = record.action === "reject_pembayaran" || pd?.status === "Ditolak"

  // Resolve Student Name & NIS safely
  const studentName = cleanStudentName || pd?.siswa?.nama || pd?.pengirim || record.nama
  const studentNis = pd?.siswa?.nis || record.nis || "—"

  const handleCorrection = async () => {
    if (!alasan.trim()) {
      toast.error("Alasan koreksi harus diisi.")
      return
    }
    setProcessing(true)
    try {
      await onCorrect(record.id, { new_status: newStatus, alasan })
      toast.success("Status pembayaran berhasil dikoreksi.")
      onClose()
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || "Gagal melakukan koreksi.")
    } finally {
      setProcessing(false)
    }
  }

  const rawBuktiUrl = pd?.buktiPath ?? null
  const buktiUrl = rawBuktiUrl ? resolveImageUrl(rawBuktiUrl) : null

  return (
    <Dialog open={!!record} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        size="5xl"
        className="w-[90vw] max-w-5xl max-h-[82vh] h-[76vh] min-h-[490px] p-0 overflow-hidden rounded-2xl border border-border/15 shadow-2xl"
        data-testid="audit-detail-dialog"
      >
        <div className="w-full h-full flex flex-col md:flex-row min-h-0">
          {/* Left: Audit details */}
          <div className="w-full md:w-1/2 bg-card flex flex-col border-r border-border/10 overflow-hidden h-full">
            {/* Header (Matching PembayaranTerbaruTab.tsx typography & style) */}
            <DialogTitle className="px-6 pt-5 pb-4 border-b border-border/10 shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20">
                    Rincian Audit
                  </span>
                  <h2 className="text-lg font-black text-foreground mt-2">
                    Detail Transaksi
                  </h2>
                  <p className="text-[10px] text-muted-foreground font-mono mt-1">
                    ID Audit: {record.id}
                  </p>
                </div>
                <div className="shrink-0">
                  <ActionBadge action={record.action} corrected={record.corrected} align="right" />
                </div>
              </div>
            </DialogTitle>
            <DialogDescription className="sr-only">
              Rincian lengkap riwayat audit verifikasi pembayaran SPP.
            </DialogDescription>

            {/* Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
              {/* Student profile card with class and group badges + Konfirmasi WA button on far right */}
              <div className="rounded-xl border border-border/15 bg-foreground/[0.02] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <StudentAvatar nama={studentName} size="md" />
                  <div className="min-w-0">
                    <div className="text-xs font-black text-foreground truncate">
                      {studentName}
                    </div>
                    <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
                      NIS: {studentNis}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-[9px] px-2 py-0.5 rounded bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20 font-bold select-none">
                        {record.siswa?.siswaKelas?.[0]?.kelas?.nama || record.kelas || pd?.siswa?.siswaKelas?.[0]?.kelas?.nama || pd?.kelas || "—"}
                      </span>
                      <span className="text-[9px] px-2 py-0.5 rounded border border-border/30 text-foreground/75 font-bold select-none bg-muted/60 dark:bg-white/5">
                        {record.siswa?.siswaKelompok?.[0]?.kelompok?.nama || record.kelompok || pd?.siswa?.siswaKelompok?.[0]?.kelompok?.nama || pd?.kelompok || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Konfirmasi WA button on far right, vertically centered */}
                {isRejected && (
                  <div className="shrink-0 flex items-center">
                    {waPhone ? (
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8.5 rounded-xl px-3.5 text-xs font-bold text-foreground border-border/30 bg-card hover:bg-muted shadow-sm transition-all"
                      >
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Kirim Konfirmasi WA Penolakan SPP"
                        >
                          <IconWhatsApp variant="outline" className="w-4 h-4 shrink-0 text-foreground" />
                          <span>Konfirmasi WA</span>
                        </a>
                      </Button>
                    ) : (
                      <span className="text-[10px] text-muted-foreground italic font-medium bg-muted/40 px-2.5 py-1 rounded-lg border border-border/20">
                        No. WA tidak ada
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Transaction Metadata Grid */}
              <div className="rounded-xl border border-border/10 p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-left">
                  {/* Row 1 Left: ID Transaksi */}
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                      ID TRANSAKSI
                    </div>
                    <div className="text-foreground font-mono text-[11px] font-bold truncate">
                      {record.trx_id || pd?.id || record.id}
                    </div>
                  </div>

                  {/* Row 1 Right: Waktu Transaksi */}
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                      WAKTU TRANSAKSI
                    </div>
                    <div className="text-foreground font-mono font-bold text-[11px]">
                      {formatDateTimeIndo(pd?.tanggal || pd?.created_at || record.created_at)}
                    </div>
                  </div>

                  {/* Row 2 Left: Diverifikasi Oleh */}
                  <div className="min-w-0 border-t border-border/10 pt-2.5">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                      DIVERIFIKASI OLEH
                    </div>
                    <div className="text-foreground font-black">{record.by}</div>
                    {record.by_email && (
                      <div className="text-[10px] text-muted-foreground font-mono truncate">{record.by_email}</div>
                    )}
                  </div>

                  {/* Row 2 Right: Waktu Verifikasi */}
                  <div className="min-w-0 border-t border-border/10 pt-2.5">
                    <div className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mb-0.5">
                      WAKTU VERIFIKASI
                    </div>
                    <div className="text-foreground font-mono font-bold text-[11px]">
                      {formatDateTimeIndo(record.created_at)}
                    </div>
                  </div>
                </div>

                {record.catatan && (
                  <div className="border-t border-border/10 pt-3">
                    <div className="text-[10px] text-muted-foreground font-bold mb-1">
                      Catatan Verifikator
                    </div>
                    <div className="text-xs text-foreground bg-foreground/3 p-2.5 rounded-lg border border-border/10 italic">
                      {record.catatan}
                    </div>
                  </div>
                )}
              </div>

              {/* Item breakdown with Total Nominal at the bottom */}
              <div className="space-y-2.5">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">
                  Rincian Item Pembayaran
                </h4>
                <div className="rounded-xl border border-border/15 overflow-hidden text-xs">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-foreground/[0.02] border-b border-border/10 text-muted-foreground font-bold text-[9px] uppercase">
                        <th className="text-left px-4 py-2.5">Item Pembayaran</th>
                        <th className="text-right px-4 py-2.5">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/10">
                      {pd && pd.detailPembayaran && pd.detailPembayaran.length > 0 ? (
                        pd.detailPembayaran.map((item, idx) => (
                          <tr key={idx}>
                            <td className="px-4 py-2.5 text-foreground font-medium">{item.item}</td>
                            <td className="px-4 py-2.5 text-right font-bold text-foreground">
                              {formatRupiah(item.nominal)}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="px-4 py-2.5 text-foreground font-medium">Pembayaran SPP</td>
                          <td className="px-4 py-2.5 text-right font-bold text-foreground">
                            {formatRupiah(record.total)}
                          </td>
                        </tr>
                      )}
                      {/* Total Nominal summary row */}
                      <tr className="bg-primary/5 font-black text-primary border-t border-primary/20">
                        <td className="px-4 py-2.5 text-xs">Total Nominal</td>
                        <td className="px-4 py-2.5 text-right text-sm">{formatRupiah(record.total)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Fixed Bottom Footer: Correction Button / Form */}
            <div className="px-6 py-4 border-t border-border/10 bg-card shrink-0">
              {isEditable ? (
                !isEditing ? (
                  <Button
                    onClick={() => setIsEditing(true)}
                    className="w-full bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-black cursor-pointer shadow-sm"
                    data-testid="btn-koreksi-status-init"
                  >
                    Koreksi Status Pembayaran
                  </Button>
                ) : (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3.5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black text-amber-700 dark:text-amber-400">
                        Ubah Status Pembayaran
                      </span>
                      <button
                        onClick={() => setIsEditing(false)}
                        className="text-muted-foreground hover:text-foreground font-bold cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                    <div className="flex gap-2">
                      {(["Tervalidasi", "Ditolak"] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setNewStatus(s)}
                          className={`flex-1 py-1.5 px-3 border rounded-xl font-bold text-xs transition-colors cursor-pointer ${
                            newStatus === s
                              ? s === "Tervalidasi"
                                ? "bg-green-600 text-white border-green-600"
                                : "bg-destructive text-destructive-foreground border-destructive"
                              : "bg-card text-foreground border-border/20 hover:bg-foreground/5"
                          }`}
                        >
                          {s === "Tervalidasi" ? "Diterima / Valid" : "Ditolak"}
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-muted-foreground">
                        Alasan Koreksi *
                      </label>
                      <textarea
                        value={alasan}
                        onChange={(e) => setAlasan(e.target.value)}
                        placeholder="Masukkan alasan perubahan status..."
                        className="w-full text-xs p-2 border border-border/20 rounded-xl focus:outline-none focus:ring-1 focus:ring-primary min-h-[50px] resize-none bg-background text-foreground"
                      />
                    </div>
                    <Button
                      onClick={handleCorrection}
                      disabled={processing}
                      className="w-full bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-black gap-1.5 cursor-pointer"
                      data-testid="btn-simpan-koreksi"
                    >
                      {processing ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        "Simpan Perubahan"
                      )}
                    </Button>
                  </div>
                )
              ) : (
                <div className="bg-foreground/3 border border-border/10 text-muted-foreground text-center rounded-xl p-2.5 text-xs italic">
                  Status transaksi tidak dapat diubah karena telah melewati batas waktu 24 jam.
                </div>
              )}
            </div>
          </div>

          {/* Right: Proof image / Modern Corrupt Placeholder */}
          <div className="w-full md:w-1/2 bg-slate-900/5 dark:bg-black/20 relative overflow-hidden flex items-center justify-center h-full">
            <div className="absolute top-4 left-4 text-[10px] font-black uppercase tracking-wider text-muted-foreground bg-card/85 backdrop-blur-md rounded-lg px-3 py-1.5 border border-border/15 shadow-sm z-10 select-none">
              Bukti Transfer
            </div>
            {buktiUrl && !imageError && (
              <div className="absolute bottom-4 right-4 flex gap-1.5 z-10 select-none">
                <button
                  onClick={() => setZoom((z) => Math.min(z + 0.2, 3))}
                  className="w-9 h-9 rounded-xl bg-card/85 backdrop-blur-md shadow-sm border border-border/15 flex items-center justify-center hover:bg-card cursor-pointer active:translate-y-[1px]"
                  title="Perbesar"
                >
                  <ZoomIn className="w-4 h-4 text-foreground" />
                </button>
                <button
                  onClick={() => setZoom((z) => Math.max(z - 0.2, 0.5))}
                  className="w-9 h-9 rounded-xl bg-card/85 backdrop-blur-md shadow-sm border border-border/15 flex items-center justify-center hover:bg-card cursor-pointer active:translate-y-[1px]"
                  title="Perkecil"
                >
                  <ZoomOut className="w-3.5 h-3.5 text-foreground" />
                </button>
              </div>
            )}
            <div className="w-full h-full overflow-auto flex items-center justify-center p-8 min-h-0">
              <div
                className="transition-transform duration-300 ease-out flex items-center justify-center"
                style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
              >
                {buktiUrl && !imageError ? (
                  <img
                    src={buktiUrl}
                    alt="Bukti transfer"
                    onError={() => setImageError(true)}
                    className="max-w-[320px] max-h-[50vh] md:max-h-[58vh] rounded-xl shadow-xl border border-border/15 object-contain"
                  />
                ) : (
                  <CorruptImagePlaceholder />
                )}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// Main tab component
export function RiwayatAuditTab() {
  const { classes } = useClassList()
  const { groups } = useGroups()

  const { filters, setFilter } = usePersistedFilters({
    routeKey: "/payments",
    defaults: {
      aud_q: "",
      aud_kelas: "all",
      aud_kelompok: "all",
      aud_status: "all",
      aud_validator: "all",
      aud_sort: "desc",
      aud_page: 1,
      aud_limit: 30,
    },
    pageKey: "aud_page",
  })

  const [draftSearch, setDraftSearch] = React.useState<string | null>(null)
  const submittedSearch = filters.aud_q
  const search = draftSearch ?? submittedSearch

  const setSearch = React.useCallback(
    (val: string) => {
      if (val === "" && submittedSearch !== "") {
        setDraftSearch(null)
        setFilter("aud_q", "")
      } else {
        setDraftSearch(val)
      }
    },
    [submittedSearch, setFilter]
  )

  const selectedKelas = filters.aud_kelas
  const selectedKelompok = filters.aud_kelompok
  const selectedStatus = filters.aud_status
  const selectedValidator = filters.aud_validator
  const sortOrder: "desc" | "asc" = filters.aud_sort === "asc" ? "asc" : "desc"

  const [selectedRecord, setSelectedRecord] = React.useState<AuditLog | null>(null)
  const page = filters.aud_page
  const limit = filters.aud_limit

  const setSelectedKelas = React.useCallback((v: string) => setFilter("aud_kelas", v), [setFilter])
  const setSelectedKelompok = React.useCallback((v: string) => setFilter("aud_kelompok", v), [setFilter])
  const setSelectedStatus = React.useCallback((v: string) => setFilter("aud_status", v), [setFilter])
  const setSelectedValidator = React.useCallback((v: string) => setFilter("aud_validator", v), [setFilter])
  const setSortOrder = React.useCallback(
    (v: React.SetStateAction<"desc" | "asc">) => {
      const next = typeof v === "function" ? v(sortOrder) : v
      setFilter("aud_sort", next)
    },
    [setFilter, sortOrder]
  )
  const setPage = React.useCallback((v: number) => setFilter("aud_page", v), [setFilter])
  const setLimit = React.useCallback((v: number) => setFilter("aud_limit", v), [setFilter])

  const handleSearchSubmit = (val: string) => {
    setDraftSearch(null)
    setFilter("aud_q", val)
  }

  const { logs, total, isLoading, correctAuditStatus } = useAuditLogs({
    page,
    limit,
    q: submittedSearch,
    action: selectedStatus,
    kelas: selectedKelas,
    kelompok: selectedKelompok,
    validator: selectedValidator,
    sortOrder
  })

  // Unique verifikator names list from current result
  const validators = React.useMemo(() => {
    const set = new Set<string>()
    logs.forEach((l) => {
      if (l.by) set.add(l.by)
    })
    return Array.from(set)
  }, [logs])

  return (
    <div className="bg-card text-card-foreground rounded-2xl border-0 shadow-sm overflow-hidden select-none transition-all duration-300">
      {/* Controls */}
      <div className="p-4 w-full">
        <div className="flex flex-col lg:flex-row gap-3 items-center justify-between w-full">
          {/* Left: Subtle Gradient Tagline */}
          <div className="-ml-4 pl-4 pr-12 py-2 bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-transparent flex items-center select-none w-fit rounded-r-lg shrink-0 h-9.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Log Jurnal Audit Transaksi
            </span>
          </div>

          {/* Right: Search & Filters */}
          <div className="flex flex-col sm:flex-row flex-wrap items-center gap-3 w-full lg:w-auto shrink-0 justify-end">
            {/* Search */}
            <FilterSearchInput
              value={search}
              onValueChange={setSearch}
              onSearch={handleSearchSubmit}
              placeholder="Cari Audit... (Tekan Enter)"
              containerClassName="w-full sm:w-56"
            />

            {/* Filter Akademik Dialog */}
            <AuditFilterAkademikDialog
              selectedKelas={selectedKelas}
              selectedKelompok={selectedKelompok}
              kelasList={classes}
              kelompokList={groups}
              onApply={(k, g) => {
                setSelectedKelas(k)
                setSelectedKelompok(g)
              }}
            />

            {/* Status Select */}
            <FilterSelect
              value={selectedStatus}
              onValueChange={setSelectedStatus}
              placeholder="Status"
              icon={<ShieldAlert className="w-3.5 h-3.5 text-blue-500 shrink-0" />}
              width="w-full sm:w-36"
            >
              <SelectItem value="all" className="text-[11px] font-bold">Semua Status</SelectItem>
              <SelectItem value="validate_pembayaran" className="text-[11px] font-bold">Validasi</SelectItem>
              <SelectItem value="reject_pembayaran" className="text-[11px] font-bold">Tolak</SelectItem>
              <SelectItem value="koreksi" className="text-[11px] font-bold">Hasil Koreksi</SelectItem>
            </FilterSelect>

            {/* Validator Select */}
            <FilterSelect
              value={selectedValidator}
              onValueChange={setSelectedValidator}
              placeholder="Validator"
              icon={<UserCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />}
              width="w-full sm:w-36"
            >
              <SelectItem value="all" className="text-[11px] font-bold">Semua Validator</SelectItem>
              {validators.map((v) => (
                <SelectItem key={v} value={v} className="text-[11px] font-bold">{v}</SelectItem>
              ))}
            </FilterSelect>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="px-4 pb-3">
        <div className="h-[1px] w-full bg-black/5 dark:bg-white/5" />
      </div>

      {/* Table Content */}
      <div className="relative w-full text-foreground" data-testid="riwayat-audit-tab">
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <LoadingSpinner label="Memuat riwayat audit..." size="md" />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto" data-testid="audit-table">
              <table className="w-full min-w-[700px] border-collapse">
                <thead>
                  <tr className="bg-[#eef1f6]/60 dark:bg-[#121620]/30 border-b border-black/10 dark:border-white/10 text-muted-foreground text-[9px] font-black uppercase tracking-wider select-none">
                    <th className="px-5 py-3.5 text-left">
                      <button
                        type="button"
                        onClick={() => setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"))}
                        className="inline-flex items-center gap-2 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 hover:text-foreground transition-colors cursor-pointer group select-none text-left"
                        title={sortOrder === "desc" ? "Urutkan Terlama" : "Urutkan Terbaru"}
                      >
                        <span className="p-1 rounded-md bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
                          {sortOrder === "desc" ? (
                            <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ArrowUp className="w-3.5 h-3.5 shrink-0" />
                          )}
                        </span>
                        <span>ID Transaksi</span>
                      </button>
                    </th>
                    <th className="px-5 py-3.5 text-left">Waktu</th>
                    <th className="px-5 py-3.5 text-left min-w-[200px] sm:w-[240px]">Siswa</th>
                    <th className="px-5 py-3.5 text-left">Nominal</th>
                    <th className="px-5 py-3.5 text-left">Status</th>
                    <th className="px-5 py-3.5 text-left">Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((a) => {
                    const studentName = a.pembayaran_detail?.siswa?.nama || a.pembayaran_detail?.pengirim || a.nama
                    const studentNis = a.pembayaran_detail?.siswa?.nis || a.nis || "—"
                    return (
                      <tr
                        key={a.id}
                        className="border-b border-black/5 dark:border-white/5 hover:bg-foreground/2 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-[10px] font-mono font-bold text-foreground/90 whitespace-nowrap">
                          {a.trx_id || a.id}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-muted-foreground font-medium whitespace-nowrap">
                          {formatDateTimeIndo(a.created_at)}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap min-w-[220px]">
                          <div className="flex items-center gap-3">
                            <StudentAvatar nama={studentName} size="sm" />
                            <div className="min-w-0">
                              <div className="text-sm font-black text-foreground truncate max-w-[200px]" title={studentName}>
                                {studentName}
                              </div>
                              <div className="font-mono text-[10px] text-muted-foreground mt-0.5 select-all">
                                {studentNis}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-sm font-black text-primary whitespace-nowrap">
                          {formatRupiah(a.total)}
                        </td>
                        <td className="px-5 py-3.5">
                          <ActionBadge action={a.action} corrected={a.corrected} align="left" />
                        </td>
                        <td className="px-5 py-3.5">
                          <Button
                            onClick={() => setSelectedRecord(a)}
                            size="sm"
                            variant="ghost"
                            className="h-8 w-8 p-0 rounded-xl text-primary hover:text-primary hover:bg-primary/10 cursor-pointer outline-none focus:outline-none focus:ring-0 focus-visible:ring-0"
                            data-testid={`btn-view-audit-${a.id}`}
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-16 text-center text-sm text-muted-foreground">
                        Tidak ada riwayat verifikasi yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {total > 0 && (
              <Pagination
                page={page}
                total={total}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={(newLimit) => {
                  setLimit(newLimit)
                  setPage(1)
                }}
              />
            )}
          </>
        )}
      </div>

      {/* Audit detail dialog */}
      <AuditDetailDialog
        record={selectedRecord}
        onClose={() => setSelectedRecord(null)}
        onCorrect={correctAuditStatus}
      />
    </div>
  )
}
