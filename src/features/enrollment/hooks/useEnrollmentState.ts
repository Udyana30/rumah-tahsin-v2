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
} from "../services/enrollment.api"

interface UseEnrollmentStateOptions {
  slug: string
  initialPid?: string | null
}

export function useEnrollmentState({ slug, initialPid }: UseEnrollmentStateOptions) {
  const utmParams = useUtmTracker()

  const [kelas, setKelas] = React.useState<PublicKelas | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [adminPhone, setAdminPhone] = React.useState("")

  const [step, setStep] = React.useState<EnrollmentStep>(1)
  const [formData, setFormData] = React.useState<Record<string, unknown>>({})
  const [pendaftarId, setPendaftarId] = React.useState<string | null>(initialPid ?? null)
  const [buktiPath, setBuktiPath] = React.useState<string | null>(null)
  const [pendaftarStatus, setPendaftarStatus] = React.useState<PendaftarStatus | "">("")
  const [alasanTolak, setAlasanTolak] = React.useState<string | null>(null)
  const [submitting, setSubmitting] = React.useState(false)

  // Smart change tracking ref to avoid unnecessary API re-submissions
  const lastSubmittedFormDataRef = React.useRef<string>("")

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

            const initialForm = p.formData ?? {}
            setFormData(initialForm)
            lastSubmittedFormDataRef.current = JSON.stringify(initialForm)
            setBuktiPath(p.buktiPath ?? null)
            setPendaftarStatus(p.status ?? "")
            setAlasanTolak(p.alasan_tolak ?? null)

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
              toast.error("Data pendaftaran tidak ditemukan atau sudah kadaluarsa")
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
  }, [slug, initialPid])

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
      const val = formData[field.id]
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
    try {
      const data = await submitEnrollmentForm(slug, {
        id: pendaftarId ?? undefined,
        formData,
        utmParams,
      })

      setPendaftarId(data.id)
      lastSubmittedFormDataRef.current = currentFormJson

      // Push ID to URL query without reloading page
      if (!initialPid && typeof window !== "undefined") {
        const newUrl = `${window.location.pathname}?pid=${data.id}`
        window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, "", newUrl)
      }

      setStep(2)
      toast.success(
        pendaftarId
          ? "Perubahan data pendaftaran berhasil disimpan"
          : "Data diri berhasil disimpan! Silakan lanjutkan pembayaran."
      )
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan")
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
      setStep(3)
      toast.success("Bukti berhasil dikirim! Menunggu verifikasi admin.")
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim bukti")
    } finally {
      setSubmitting(false)
    }
  }

  return {
    kelas,
    loading,
    error,
    adminPhone,
    step,
    setStep,
    formData,
    setFormData,
    pendaftarId,
    buktiPath,
    pendaftarStatus,
    alasanTolak,
    submitting,
    isAccepted,
    handleSubmitForm,
    handleSubmitBukti,
  }
}
