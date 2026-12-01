"use client"

import * as React from "react"
import { toast } from "sonner"
import { useUtmTracker } from "@/hooks/useUtmTracker"
import type { PublicKelas, EnrollmentStep, PendaftarStatus } from "../types"
import {
  fetchClassDetailBySlug,
  fetchPendaftarDetail,
  fetchPublicWhatsAppConfig,
  submitEnrollmentForm,
  submitProofPath,
  uploadFormAttachment,
} from "../services/enrollment.api"

interface UseEnrollmentStateOptions {
  slug: string
  initialPid?: string | null
}

function generatePendaftarId() {
  if (typeof window !== "undefined" && window.crypto?.randomUUID) {
    return window.crypto.randomUUID()
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === "x" ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

function generateNomorPendaftaran(id: string) {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const suffix = id.replace(/-/g, "").slice(0, 4).toUpperCase()
  return `PD-${dateStr}-${suffix}`
}

export function useEnrollmentState({ slug, initialPid }: UseEnrollmentStateOptions) {
  const utmParams = useUtmTracker()

  const [kelas, setKelas] = React.useState<PublicKelas | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [adminPhone, setAdminPhone] = React.useState("")

  const [step, setStep] = React.useState<EnrollmentStep>(1)
  const [formData, setFormData] = React.useState<Record<string, unknown>>({})
  const [pendaftarId, setPendaftarId] = React.useState<string>(() => initialPid || generatePendaftarId())
  const [nomorPendaftaran, setNomorPendaftaran] = React.useState<string>(() => generateNomorPendaftaran(initialPid || pendaftarId))
  const [buktiPath, setBuktiPath] = React.useState<string | null>(null)
  const [pendaftarStatus, setPendaftarStatus] = React.useState<PendaftarStatus | "">("")
  const [alasanTolak, setAlasanTolak] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  // Smart change tracking ref to avoid unnecessary API re-submissions
  const lastSubmittedFormDataRef = React.useRef<string>("")

  // Centralized function to wipe enrollment state, clear URL slug, and reset step to 1
  const resetEnrollmentData = React.useCallback((errorMessage?: string) => {
    const newId = generatePendaftarId()
    setPendaftarId(newId)
    setNomorPendaftaran(generateNomorPendaftaran(newId))
    setFormData({})
    setBuktiPath(null)
    setPendaftarStatus("")
    setAlasanTolak(null)
    setStep(1)
    lastSubmittedFormDataRef.current = ""

    if (typeof window !== "undefined") {
      const cleanUrl = `/daftar/${slug}`
      window.history.replaceState({ ...window.history.state, as: cleanUrl, url: cleanUrl }, "", cleanUrl)
    }

    if (errorMessage) {
      toast.error(errorMessage)
    }
  }, [slug])

  // Guarded step setter preventing navigation to step 2/3 when form data is empty
  const handleSetStep = React.useCallback((targetStep: EnrollmentStep) => {
    const hasSubmittedForm = Boolean(
      pendaftarStatus ||
      (lastSubmittedFormDataRef.current && lastSubmittedFormDataRef.current !== "{}" && lastSubmittedFormDataRef.current !== "")
    )

    if (targetStep > 1 && !hasSubmittedForm) {
      toast.error("Silakan isi dan simpan formulir pendaftaran terlebih dahulu.")
      setStep(1)
      return
    }

    if (
      targetStep === 3 &&
      !(pendaftarStatus === "Menunggu_Verifikasi" || pendaftarStatus === "Disetujui" || pendaftarStatus === "Siswa_Aktif")
    ) {
      toast.error("Bukti pembayaran belum diunggah.")
      setStep(hasSubmittedForm ? 2 : 1)
      return
    }

    setStep(targetStep)
  }, [pendaftarStatus])

  // Load class data + existing pendaftar
  React.useEffect(() => {
    let isMounted = true

    const load = async () => {
      try {
        const data = await fetchClassDetailBySlug(slug)
        if (!isMounted) return
        setKelas(data)

        if (initialPid) {
          try {
            const p = await fetchPendaftarDetail(initialPid)
            if (!isMounted) return

            setPendaftarId(p.id)
            const initialForm = p.formData ?? {}
            setFormData(initialForm)
            lastSubmittedFormDataRef.current = JSON.stringify(initialForm)
            setBuktiPath(p.buktiPath ?? null)
            setPendaftarStatus(p.status ?? "")
            setAlasanTolak(p.alasan_tolak ?? null)
            if (p.nomor_pendaftaran) {
              setNomorPendaftaran(p.nomor_pendaftaran)
            }

            const s = p.status as PendaftarStatus
            if (
              s === "Menunggu_Verifikasi" ||
              s === "Disetujui" ||
              s === "Siswa_Aktif"
            ) {
              setStep(3)
            } else if (
              s === "Menunggu_Pembayaran" ||
              s === "Ditolak" ||
              s === "Revisi_Diperlukan"
            ) {
              setStep(2)
            }
          } catch {
            if (isMounted) {
              resetEnrollmentData("Data pendaftaran Anda tidak ditemukan atau telah dihapus. Silakan isi kembali formulir.")
            }
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Gagal memuat data kelas")
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [slug, initialPid, resetEnrollmentData])

  // Load admin WhatsApp config
  React.useEffect(() => {
    fetchPublicWhatsAppConfig().then(setAdminPhone)
  }, [])

  const isAccepted = pendaftarStatus === "Disetujui" || pendaftarStatus === "Siswa_Aktif"

  // Step 1: Submit form
  const handleSubmitForm = async () => {
    if (!kelas || isAccepted) return

    // Client-side required field validation
    for (const field of kelas.formSchema ?? []) {
      const labelSlug = field.label
        ? field.label.toLowerCase().trim().replace(/[^a-z0-9]/g, "_").replace(/_+/g, "_").replace(/^_+|_+$/g, "")
        : ""
      const candidateKeys = [
        field.id,
        labelSlug ? `f_${labelSlug}` : "",
        labelSlug,
        field.label,
        field.label?.toLowerCase()
      ].filter(Boolean)

      let val: any = undefined
      for (const k of candidateKeys) {
        if (formData[k] !== undefined && formData[k] !== null && formData[k] !== "") {
          val = formData[k]
          break
        }
      }

      const isEmpty =
        val === undefined ||
        val === null ||
        val === "" ||
        (Array.isArray(val) && val.length === 0)
      if (field.required && isEmpty) {
        toast.error(`Harap isi kolom '${field.label}'`)
        return
      }
    }

    // Smart Skip: If form data hasn't changed from last submit & pendaftarId exists, skip API
    const currentFormJson = JSON.stringify(formData)
    if (pendaftarId && currentFormJson === lastSubmittedFormDataRef.current) {
      setStep(2)
      return
    }

    setSubmitting(true)
    const processedFormData = { ...formData }

    // Upload draft files to Cloudinary right before submitting to database
    const draftKeys = Object.keys(processedFormData).filter((k) => {
      const val = processedFormData[k] as any
      return val && typeof val === "object" && val.isDraft && val.file instanceof File
    })

    if (draftKeys.length > 0) {
      try {
        for (const k of draftKeys) {
          const val = processedFormData[k] as any
          const uploaded = await uploadFormAttachment(val.file, kelas.nama, null, pendaftarId)
          processedFormData[k] = {
            filename: val.file.name,
            path: uploaded.path,
          }
        }
        setFormData(processedFormData)
      } catch (err: unknown) {
        toast.error(`Gagal mengunggah berkas: ${err instanceof Error ? err.message : "Terjadi kesalahan"}`)
        setSubmitting(false)
        return
      }
    }

    try {
      const data = await submitEnrollmentForm(slug, {
        id: pendaftarId ?? undefined,
        nomorPendaftaran,
        formData: processedFormData,
        utmParams,
      })

      setPendaftarId(data.id)
      if (data.nomorPendaftaran) {
        setNomorPendaftaran(data.nomorPendaftaran)
      }
      lastSubmittedFormDataRef.current = JSON.stringify(processedFormData)

      // Push ID to URL path without reloading page
      if (!initialPid && typeof window !== "undefined") {
        const newUrl = `/daftar/${slug}/${data.id}`
        window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, "", newUrl)
      }

      setStep(2)
      toast.success(
        pendaftarId
          ? "Perubahan data pendaftaran berhasil disimpan"
          : "Data diri berhasil disimpan! Silakan lanjutkan pembayaran."
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Terjadi kesalahan"
      if (msg.toLowerCase().includes("tidak ditemukan") || msg.toLowerCase().includes("kadaluarsa") || msg.toLowerCase().includes("dihapus")) {
        resetEnrollmentData("Data pendaftaran tidak ditemukan atau telah dihapus. Silakan isi kembali formulir.")
      } else {
        toast.error(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  // Step 2: Submit proof path
  const handleSubmitBukti = async (path: string) => {
    if (!pendaftarId || isAccepted) return
    setSubmitting(true)
    try {
      await submitProofPath(slug, pendaftarId, path)
      setBuktiPath(path)
      setPendaftarStatus("Menunggu_Verifikasi")
      setStep(3)
      toast.success("Bukti berhasil dikirim! Menunggu verifikasi admin.")
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengirim bukti"
      if (msg.toLowerCase().includes("tidak ditemukan") || msg.toLowerCase().includes("kadaluarsa") || msg.toLowerCase().includes("dihapus")) {
        resetEnrollmentData("Data pendaftaran tidak ditemukan atau telah dihapus. Silakan isi kembali formulir.")
      } else {
        toast.error(msg)
      }
    } finally {
      setSubmitting(false)
    }
  }

  const isFormSavedToDb = Boolean(
    pendaftarStatus ||
    (lastSubmittedFormDataRef.current && lastSubmittedFormDataRef.current !== "{}" && lastSubmittedFormDataRef.current !== "")
  )

  return {
    kelas,
    loading,
    error,
    adminPhone,
    step,
    setStep: handleSetStep,
    formData,
    setFormData,
    pendaftarId,
    nomorPendaftaran,
    buktiPath,
    pendaftarStatus,
    alasanTolak,
    submitting,
    isAccepted,
    isFormSavedToDb,
    handleSubmitForm,
    handleSubmitBukti,
    resetEnrollmentData,
  }
}
