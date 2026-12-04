"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { uploadProofFile, submitProofPath } from "@/features/enrollment/services/enrollment.api"
import { compressImageFile } from "@/lib/image-compressor"
import { extractRegistrantName, extractRegistrantPhone } from "../utils/status-utils"
import { getSavedRouteHref } from "@/hooks/usePersistedFilters"

interface UseRegistrantDetailActionsParams {
  registrant: any
  waConfig: any
  approveRegistrant: (id: string) => Promise<any>
  rejectRegistrant: (id: string, reason: string) => Promise<any>
  requestRevisi: (id: string, notes: string) => Promise<any>
  revertRegistrant: (id: string) => Promise<any>
  deleteRegistrant: (id: string) => Promise<any>
  updateDeleteSettings: (id: string, data: any) => Promise<any>
  finalisasiKelompok: (id: string, groupId: string) => Promise<any>
  toggleFollowUp?: (id: string, isCancel: boolean) => Promise<any>
  updateRegistrantFormData?: (id: string, formData: Record<string, unknown>) => Promise<any>
  replaceRegistrantProof?: (id: string, buktiPath: string) => Promise<any>
  mutate: () => Promise<any>
}

export function useRegistrantDetailActions({
  registrant,
  waConfig,
  approveRegistrant,
  rejectRegistrant,
  requestRevisi,
  revertRegistrant,
  deleteRegistrant,
  updateDeleteSettings,
  finalisasiKelompok,
  toggleFollowUp,
  updateRegistrantFormData,
  replaceRegistrantProof,
  mutate
}: UseRegistrantDetailActionsParams) {
  const router = useRouter()

  // Loading States
  const [loadingAction, setLoadingAction] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [isRefreshing, setIsRefreshing] = React.useState(false)

  // Action Dialog Open States
  const [showRejectDialog, setShowRejectDialog] = React.useState(false)
  const [showRevisiDialog, setShowRevisiDialog] = React.useState(false)
  const [showFinalizeDialog, setShowFinalizeDialog] = React.useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false)
  const [showRevertDialog, setShowRevertDialog] = React.useState(false)
  const [showFollowUpDialog, setShowFollowUpDialog] = React.useState(false)
  const [showEditDialog, setShowEditDialog] = React.useState(false)

  // Dialog Form Input States
  const [rejectReason, setRejectReason] = React.useState("")
  const [revisiCatatan, setRevisiCatatan] = React.useState("")
  const [selectedKelompokId, setSelectedKelompokId] = React.useState("")

  // Delete Settings States
  const [deleteMode, setDeleteMode] = React.useState<"otomatis" | "manual">("otomatis")
  const [autoDeleteAt, setAutoDeleteAt] = React.useState("")

  // Admin File Select & Preview States
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [adminSelectedFile, setAdminSelectedFile] = React.useState<File | null>(null)
  const [adminLocalPreviewUrl, setAdminLocalPreviewUrl] = React.useState<string | null>(null)

  // Sync delete mode & auto_delete_at when registrant data changes
  React.useEffect(() => {
    if (registrant) {
      setDeleteMode(registrant.delete_mode)
      setAutoDeleteAt(registrant.auto_delete_at ? registrant.auto_delete_at.slice(0, 16) : "")
    }
  }, [registrant])

  // Cleanup object URL on unmount or new file selection
  React.useEffect(() => {
    return () => {
      if (adminLocalPreviewUrl) {
        URL.revokeObjectURL(adminLocalPreviewUrl)
      }
    }
  }, [adminLocalPreviewUrl])

  // Handlers
  const handleRefresh = async () => {
    setIsRefreshing(true)
    try {
      await mutate()
      toast.success("Data pendaftaran berhasil diperbarui")
    } catch {
      toast.error("Gagal memperbarui data pendaftaran")
    } finally {
      setTimeout(() => setIsRefreshing(false), 500)
    }
  }

  const handleTriggerFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleAdminFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Bukti transfer wajib berupa berkas gambar (JPG, JPEG, PNG, WebP)")
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ukuran berkas terlalu besar (Maksimal 5MB)")
      if (fileInputRef.current) fileInputRef.current.value = ""
      return
    }

    const targetMaxBytes = 250 * 1024
    let processedFile = file

    if (file.size > targetMaxBytes) {
      const toastId = toast.loading(`Mengompresi berkas gambar ${file.name}...`)
      try {
        processedFile = await compressImageFile(file, targetMaxBytes)
        toast.dismiss(toastId)
      } catch {
        toast.dismiss(toastId)
      }
    }

    if (adminLocalPreviewUrl) {
      URL.revokeObjectURL(adminLocalPreviewUrl)
    }

    setAdminSelectedFile(processedFile)
    const url = URL.createObjectURL(processedFile)
    setAdminLocalPreviewUrl(url)

    const sizeKB = Math.round(processedFile.size / 1024)
    const isPendingFlow =
      registrant?.status === "Menunggu_Pembayaran" || registrant?.status === "Follow_Up"
    toast.success(`Bukti transfer dipilih (${sizeKB} KB)!`, {
      description: isPendingFlow
        ? "Klik tombol 'Simpan Bukti' di bagian Aksi Keputusan untuk mengunggah & menyetujui pendaftaran."
        : "Klik tombol 'Simpan Bukti Baru' pada panel Informasi Pembayaran untuk mengganti bukti transfer."
    })
  }

  const handleCancelAdminProof = () => {
    if (adminLocalPreviewUrl) {
      URL.revokeObjectURL(adminLocalPreviewUrl)
    }
    setAdminSelectedFile(null)
    setAdminLocalPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleReplaceProofPreserveStatus = async () => {
    if (!adminSelectedFile || !registrant) return
    setLoadingAction(true)
    try {
      const uploadRes = await uploadProofFile(
        adminSelectedFile,
        registrant.kelas_nama,
        registrant.periode_nama,
        registrant.id,
        (registrant as any).nomorPendaftaran || registrant.nomor_pendaftaran
      )

      if (replaceRegistrantProof) {
        await replaceRegistrantProof(registrant.id, uploadRes.path)
      } else {
        const res = await fetch(`/api/registrants/${registrant.id}/bukti`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ buktiPath: uploadRes.path, preserveStatus: true })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || "Gagal mengganti bukti transfer")
        await mutate()
      }

      handleCancelAdminProof()
      toast.success("Bukti transfer pendaftar berhasil diperbarui!")
    } catch (err: any) {
      toast.error(err.message || err.response?.data?.detail || "Gagal mengganti bukti transfer")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleSaveEditFormData = async (nextFormData: Record<string, unknown>) => {
    if (!registrant) return
    setLoadingAction(true)
    try {
      if (updateRegistrantFormData) {
        await updateRegistrantFormData(registrant.id, nextFormData)
      } else {
        const res = await fetch(`/api/registrants/${registrant.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ formData: nextFormData })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || "Gagal menyimpan perubahan data")
        await mutate()
      }
      setShowEditDialog(false)
      toast.success("Data formulir pendaftar berhasil diperbarui!")
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.message || "Gagal memperbarui data formulir")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleSaveAdminProof = async () => {
    if (!adminSelectedFile || !registrant) return

    setLoadingAction(true)
    try {
      const uploadRes = await uploadProofFile(
        adminSelectedFile,
        registrant.kelas_nama,
        registrant.periode_nama,
        registrant.id,
        (registrant as any).nomorPendaftaran || registrant.nomor_pendaftaran
      )

      const slug = registrant.kelas_slug || "pendaftaran"
      await submitProofPath(slug, registrant.id, uploadRes.path)
      await approveRegistrant(registrant.id)
      await mutate()

      if (adminLocalPreviewUrl) {
        URL.revokeObjectURL(adminLocalPreviewUrl)
      }
      setAdminSelectedFile(null)
      setAdminLocalPreviewUrl(null)
      if (fileInputRef.current) fileInputRef.current.value = ""

      toast.success("Bukti transfer berhasil diunggah & pendaftaran otomatis diverifikasi!")
    } catch (err: any) {
      toast.error(err.message || err.response?.data?.detail || "Gagal menyimpan bukti transfer")
    } finally {
      setLoadingAction(false)
    }
  }

  const handleApprove = async () => {
    if (!registrant) return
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
    if (!registrant) return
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
    if (!registrant) return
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
    if (!registrant) return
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
    if (!registrant) return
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

  const handleDeleteModeChange = async (val: "otomatis" | "manual") => {
    if (!registrant) return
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
    if (!registrant) return
    setIsDeleting(true)
    setLoadingAction(true)
    try {
      await deleteRegistrant(registrant.id)
      toast.success("Pendaftaran berhasil dihapus")
      setShowDeleteDialog(false)
      router.push(getSavedRouteHref("/registrants"))
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Gagal menghapus pendaftaran")
      setIsDeleting(false)
      setLoadingAction(false)
    }
  }

  const handleSendWA = (type: "approve" | "reject" | "revisi" | "pending" | "siswa_kontak") => {
    if (!registrant) return
    const rawPhone = extractRegistrantPhone(registrant)
    if (!rawPhone) {
      toast.error("Nomor WhatsApp pendaftar tidak ditemukan")
      return
    }

    let phone = rawPhone.replace(/[^0-9]/g, "")
    if (phone.startsWith("0")) {
      phone = "62" + phone.substring(1)
    }

    const rawName = extractRegistrantName(registrant)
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

  const handleToggleFollowUp = async () => {
    if (!registrant) return
    const isCurrentlyFollowUp = registrant.status === "Follow_Up"
    setLoadingAction(true)
    try {
      if (toggleFollowUp) {
        await toggleFollowUp(registrant.id, isCurrentlyFollowUp)
      } else {
        const res = await fetch(`/api/registrants/${registrant.id}/follow-up`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cancel: isCurrentlyFollowUp })
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.detail || "Gagal mengubah status pendaftar")
        await mutate()
      }
      setShowFollowUpDialog(false)
      toast.success(
        isCurrentlyFollowUp
          ? "Status dikembalikan ke Menunggu Pembayaran"
          : "Status berhasil diubah ke Follow Up"
      )
    } catch (err: any) {
      toast.error(err.response?.data?.detail || err.message || "Gagal mengubah status pendaftar")
    } finally {
      setLoadingAction(false)
    }
  }

  return {
    // States
    loadingAction,
    isDeleting,
    isRefreshing,
    showRejectDialog, setShowRejectDialog,
    showRevisiDialog, setShowRevisiDialog,
    showFinalizeDialog, setShowFinalizeDialog,
    showDeleteDialog, setShowDeleteDialog,
    showRevertDialog, setShowRevertDialog,
    showFollowUpDialog, setShowFollowUpDialog,
    showEditDialog, setShowEditDialog,
    rejectReason, setRejectReason,
    revisiCatatan, setRevisiCatatan,
    selectedKelompokId, setSelectedKelompokId,
    deleteMode, setDeleteMode,
    autoDeleteAt, setAutoDeleteAt,
    fileInputRef,
    adminSelectedFile,
    adminLocalPreviewUrl,

    // Handlers
    handleRefresh,
    handleTriggerFileSelect,
    handleAdminFileChange,
    handleCancelAdminProof,
    handleSaveAdminProof,
    handleReplaceProofPreserveStatus,
    handleSaveEditFormData,
    handleApprove,
    handleReject,
    handleRequestRevisi,
    handleRevert,
    handleFinalize,
    handleDeleteModeChange,
    handleDelete,
    handleSendWA,
    handleToggleFollowUp
  }
}
