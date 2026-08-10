"use client"

import * as React from "react"
import { AlertTriangle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { useRegistrants } from "../hooks/useRegistrants"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/loading-spinner"
import { toast } from "sonner"
import { RejectDialog, RevisiDialog, FinalizeDialog, DeleteDialog, RevertDialog } from "./RegistrantDecisionDialogs"
import { RegistrantDetailHeader } from "./details/RegistrantDetailHeader"
import { RegistrantProfileSection } from "./details/RegistrantProfileSection"
import { RegistrantPaymentSection } from "./details/RegistrantPaymentSection"
import { RegistrantActionSection } from "./details/RegistrantActionSection"

interface RegistrantDetailFeatureProps {
  id: string
}

const statusBadgeColor = (s: string) => {
  switch (s) {
    case "Disetujui":
      return "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20"
    case "Menunggu_Verifikasi":
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
    case "Menunggu_Pembayaran":
      return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
    case "Revisi_Diperlukan":
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20"
    case "Siswa_Aktif":
      return "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20 font-black"
    default:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20"
  }
}

const getStatusLabel = (s: string) => {
  switch (s) {
    case "Disetujui": return "Telah Disetujui"
    case "Menunggu_Verifikasi": return "Menunggu Verifikasi"
    case "Menunggu_Pembayaran": return "Menunggu Pembayaran"
    case "Revisi_Diperlukan": return "Butuh Revisi"
    case "Ditolak": return "Telah Ditolak"
    case "Siswa_Aktif": return "Siswa Aktif"
    default: return s
  }
}

export function RegistrantDetailFeature({ id }: RegistrantDetailFeatureProps) {
  const router = useRouter()
  const {
    registrants,
    classes,
    groups,
    waConfig,
    isLoading,
    approveRegistrant,
    rejectRegistrant,
    requestRevisi,
    revertRegistrant,
    deleteRegistrant,
    updateDeleteSettings,
    finalisasiKelompok,
    mutate
  } = useRegistrants()

  const [loadingAction, setLoadingAction] = React.useState(false)
  
  // Action state modals
  const [rejectReason, setRejectReason] = React.useState("")
  const [revisiCatatan, setRevisiCatatan] = React.useState("")
  const [selectedKelompokId, setSelectedKelompokId] = React.useState("")
  const [showRejectDialog, setShowRejectDialog] = React.useState(false)
  const [showRevisiDialog, setShowRevisiDialog] = React.useState(false)
  const [showFinalizeDialog, setShowFinalizeDialog] = React.useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false)
  const [showRevertDialog, setShowRevertDialog] = React.useState(false)

  // Settings states
  const [deleteMode, setDeleteMode] = React.useState<"otomatis" | "manual">("otomatis")
  const [autoDeleteAt, setAutoDeleteAt] = React.useState("")

  const registrant = React.useMemo(() => {
    return registrants.find((r) => r.id === id)
  }, [registrants, id])

  React.useEffect(() => {
    if (registrant) {
      setDeleteMode(registrant.delete_mode)
      setAutoDeleteAt(registrant.auto_delete_at ? registrant.auto_delete_at.slice(0, 16) : "")
    }
  }, [registrant])

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-48">
        <LoadingSpinner label="Memuat Detail Pendaftaran" size="md" />
      </div>
    )
  }

  if (!registrant) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center select-none">
        <AlertTriangle className="w-16 h-16 text-rose-500 mb-4 animate-bounce" />
        <h2 className="text-lg font-black text-foreground">Data Pendaftar Tidak Ditemukan</h2>
        <p className="text-xs text-muted-foreground mt-1 max-w-md leading-relaxed">
          Maaf, data pendaftaran dengan ID <code className="font-mono text-rose-600 bg-rose-500/10 px-1 py-0.5 rounded">{id}</code> tidak ditemukan atau telah dihapus oleh sistem.
        </p>
        <Button 
          onClick={() => router.push("/registrants")} 
          className="rounded-xl mt-6 gap-2 font-bold text-xs shadow-sm h-10 active:translate-y-[1px]"
        >
          <ArrowLeft className="w-4 h-4" /> Kembali ke Daftar
        </Button>
      </div>
    )
  }

  const getName = () => {
    const fd = registrant.formData || {}
    return fd.nama || fd.nama_lengkap || fd.name || Object.values(fd)[0] || "—"
  }

  const getPhone = () => {
    const fd = registrant.formData || {}
    return fd.whatsapp || fd.no_whatsapp || fd.hp || fd.telepon || fd.telp || ""
  }

  const classGroups = groups.filter((g) => g.kelasId === registrant.kelas_id)

  const handleApprove = async () => {
    setLoadingAction(true)
    try {
      await approveRegistrant(registrant.id)
      await mutate()
      toast.success("Pendaftaran berhasil disetujui")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menyetujui pendaftaran")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      toast.error("Alasan penolakan wajib diisi")
      return
    }
    setLoadingAction(true)
    try {
      await rejectRegistrant(registrant.id, rejectReason)
      await mutate()
      toast.success("Pendaftaran ditolak")
      setShowRejectDialog(false)
      setRejectReason("")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menolak pendaftaran")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleRequestRevisi = async () => {
    if (!revisiCatatan.trim()) {
      toast.error("Catatan revisi wajib diisi")
      return
    }
    setLoadingAction(true)
    try {
      await requestRevisi(registrant.id, revisiCatatan)
      await mutate()
      toast.success("Permintaan revisi berhasil dikirim")
      setShowRevisiDialog(false)
      setRevisiCatatan("")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal mengirim permintaan revisi")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleRevert = async () => {
    setLoadingAction(true)
    try {
      await revertRegistrant(registrant.id)
      await mutate()
      toast.success("Pendaftaran berhasil dikembalikan ke status verifikasi")
      setShowRevertDialog(false)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal mengembalikan status pendaftaran")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleFinalize = async () => {
    if (!selectedKelompokId) {
      toast.error("Silakan pilih kelompok terlebih dahulu")
      return
    }
    setLoadingAction(true)
    try {
      await finalisasiKelompok(registrant.id, selectedKelompokId)
      await mutate()
      toast.success("Santri berhasil dikelompokkan dan menjadi Siswa Aktif")
      setShowFinalizeDialog(false)
      setSelectedKelompokId("")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menempatkan siswa pada kelompok")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleSaveDeleteSettings = async () => {
    setLoadingAction(true)
    try {
      const formattedDate = deleteMode === "otomatis" && autoDeleteAt ? new Date(autoDeleteAt).toISOString() : null
      await updateDeleteSettings(registrant.id, {
        delete_mode: deleteMode,
        auto_delete_at: formattedDate
      })
      await mutate()
      toast.success("Setelan penghapusan otomatis berhasil diperbarui")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal memperbarui setelan")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleDeleteModeChange = async (val: "otomatis" | "manual") => {
    setDeleteMode(val)
    if (val === "manual") {
      setLoadingAction(true)
      try {
        await updateDeleteSettings(registrant.id, {
          delete_mode: "manual",
          auto_delete_at: null
        })
        await mutate()
        toast.success("Setelan pendaftaran berhasil diubah ke Manual")
      } catch (err: any) {
        toast.error(err.response?.data?.detail || "Gagal mengubah setelan ke Manual")
      } finally {
        setLoadingAction(false)
      }
    }
  }

  const handleDelete = async () => {
    setLoadingAction(true)
    try {
      await deleteRegistrant(registrant.id)
      await mutate()
      toast.success("Pendaftaran berhasil dihapus")
      setShowDeleteDialog(false)
      router.push("/registrants")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menghapus pendaftaran")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleSendWA = (type: "approve" | "reject" | "revisi" | "pending" | "siswa_kontak") => {
    const rawPhone = getPhone()
    if (!rawPhone) {
      toast.error("Nomor WhatsApp pendaftar tidak ditemukan")
      return
    }

    let phone = rawPhone.replace(/[^0-9]/g, "")
    if (phone.startsWith("0")) {
      phone = "62" + phone.substring(1)
    }

    const rawName = getName()
    const name = typeof rawName === "string" ? rawName.replace(/\s*\([^)]*\)$/, "") : rawName
    const pId = registrant.id
    const kelasNama = registrant.kelas_nama || "—"
    const nominal = `Rp ${Number(registrant.biaya || 0).toLocaleString("id-ID")}`
    const origin = typeof window !== "undefined" ? window.location.origin : ""
    const slug = registrant.kelas_slug || ""
    const statusUrl = slug ? `${origin}/daftar/${slug}/${pId}` : `${origin}/daftar`

    let rawTemplate: string | undefined = ""
    let defaultTemplate = ""

    if (type === "siswa_kontak") {
      rawTemplate = waConfig?.templates?.siswa_kontak
      defaultTemplate = `Assalamu'alaikum {nama},`
    } else if (type === "pending") {
      rawTemplate = waConfig?.templates?.invoice
      defaultTemplate = `Assalamu'alaikum {nama},\n\nTerima kasih telah melakukan pendaftaran di kelas {kelas} di Rumah Tahsin Al Fatih.\n\nBerikut detail pendaftaran Anda:\n- ID Pendaftaran: {id_pendaftaran}\n- Nama Calon Siswa: {nama}\n- Kelas Tujuan: {kelas}\n- Total Pembayaran: {nominal}\n\nSilakan selesaikan pembayaran dan unggah bukti transfer melalui tautan pendaftaran berikut:\n{daftar_url}\n\nTerima kasih.`
    } else if (type === "reject") {
      rawTemplate = waConfig?.templates?.rejection
      defaultTemplate = `Assalamu'alaikum {nama},\n\nMohon maaf, bukti pembayaran pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} di Rumah Tahsin Al Fatih ditolak oleh admin dengan alasan:\n\n"{alasan}"\n\nSilakan unggah kembali bukti transfer yang benar melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.`
    } else if (type === "approve") {
      rawTemplate = waConfig?.templates?.confirm
      defaultTemplate = `Assalamu'alaikum {nama}, kami dari panitia pendaftaran Rumah Tahsin Al Fatih ingin mengonfirmasi pendaftaran Anda.`
    } else {
      defaultTemplate = `Assalamu'alaikum {nama},\n\nMohon maaf, pendaftaran Anda dengan ID {id_pendaftaran} untuk kelas {kelas} membutuhkan beberapa perbaikan data dengan catatan:\n\n"{alasan}"\n\nSilakan perbaiki melalui tautan berikut:\n{daftar_url}\n\nTerima kasih.`
    }

    let message = (rawTemplate && rawTemplate.trim()) ? rawTemplate : defaultTemplate

    message = message
      .replaceAll("{nama}", name)
      .replaceAll("{id_pendaftaran}", pId)
      .replaceAll("{kelas}", kelasNama)
      .replaceAll("{nominal}", nominal)
      .replaceAll("{alasan}", registrant.alasan_tolak || registrant.revisi_catatan || "Bukti transfer belum sesuai")
      .replaceAll("{daftar_url}", statusUrl)

    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`, "_blank")
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* 1. Header Section */}
      <RegistrantDetailHeader
        registrant={registrant}
        onBackClick={() => router.push("/registrants")}
        statusBadgeColor={statusBadgeColor}
        getStatusLabel={getStatusLabel}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 w-full items-stretch relative select-none">
        
        {/* 2. Left Column: Data Pendaftar & Actions */}
        <div className="flex flex-col gap-6">
          <RegistrantProfileSection registrant={registrant} classes={classes} />
          
          <RegistrantActionSection
            registrant={registrant}
            loadingAction={loadingAction}
            onApprove={handleApprove}
            onShowReject={setShowRejectDialog}
            onShowFinalize={setShowFinalizeDialog}
            onShowDelete={setShowDeleteDialog}
            onSendWA={handleSendWA}
            onRevert={() => setShowRevertDialog(true)}
          />
        </div>

        {/* 3. Right Column: Informasi Pembayaran */}
        <RegistrantPaymentSection registrant={registrant} />

      </div>

      {/* Decision Dialog Modals */}
      <RejectDialog
        open={showRejectDialog}
        onOpenChange={setShowRejectDialog}
        reason={rejectReason}
        onReasonChange={setRejectReason}
        onSubmit={handleReject}
        loading={loadingAction}
      />

      <RevisiDialog
        open={showRevisiDialog}
        onOpenChange={setShowRevisiDialog}
        notes={revisiCatatan}
        onNotesChange={setRevisiCatatan}
        onSubmit={handleRequestRevisi}
        loading={loadingAction}
      />

      <FinalizeDialog
        open={showFinalizeDialog}
        onOpenChange={setShowFinalizeDialog}
        selectedGroupId={selectedKelompokId}
        onGroupIdChange={setSelectedKelompokId}
        classGroups={classGroups}
        classNameStr={registrant.kelas_nama}
        onSubmit={handleFinalize}
        loading={loadingAction}
      />

      <DeleteDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onSubmit={handleDelete}
        loading={loadingAction}
      />

      <RevertDialog
        open={showRevertDialog}
        onOpenChange={setShowRevertDialog}
        onSubmit={handleRevert}
        loading={loadingAction}
      />

    </div>
  )
}
