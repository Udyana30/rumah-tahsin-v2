"use client"

import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Registrant, Kelas, Kelompok, PeriodePendaftaran, WhatsAppSettings } from "../types"

const registrantsFetcher = (url: string) => axios.get<Registrant[]>(url).then((res) => res.data)
const classesFetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)
const groupsFetcher = (url: string) => axios.get<Kelompok[]>(url).then((res) => res.data)
const waFetcher = (url: string) => axios.get<WhatsAppSettings>(url).then((res) => res.data)
const periodesFetcher = (url: string) => 
  axios.get<{ periode: PeriodePendaftaran[] }>(url).then((res) => res.data.periode)

export function useRegistrants(filters?: { status?: string; kelasId?: string; periodeId?: string }) {
  // Construct query params
  const queryString = React.useMemo(() => {
    if (!filters) return ""
    const params = new URLSearchParams()
    if (filters.status && filters.status !== "semua") params.append("status", filters.status)
    if (filters.kelasId && filters.kelasId !== "semua") params.append("kelas_id", filters.kelasId)
    if (filters.periodeId && filters.periodeId !== "semua") params.append("periode_id", filters.periodeId)
    const str = params.toString()
    return str ? `?${str}` : ""
  }, [filters])

  const { 
    data: registrants = [], 
    error: registrantsError, 
    isLoading: isLoadingRegistrants, 
    mutate: mutateRegistrants 
  } = useSWR<Registrant[]>(
    `/api/registrants${queryString}`,
    registrantsFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: classes = [], isLoading: isLoadingClasses } = useSWR<Kelas[]>(
    "/api/classes",
    classesFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: groups = [], isLoading: isLoadingGroups } = useSWR<Kelompok[]>(
    "/api/groups",
    groupsFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: periodes = [], isLoading: isLoadingPeriodes } = useSWR<PeriodePendaftaran[]>(
    "/api/settings/periode",
    periodesFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: waConfig = null } = useSWR<WhatsAppSettings>(
    "/api/settings/whatsapp",
    waFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const activeClasses = React.useMemo(() => {
    return classes.filter((c) => c.aktif)
  }, [classes])

  // Mutation helper methods
  const approveRegistrant = async (id: string) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/approve`)
    await mutateRegistrants()
    return res.data
  }

  const rejectRegistrant = async (id: string, catatan: string) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/reject`, { catatan })
    await mutateRegistrants()
    return res.data
  }

  const requestRevisi = async (id: string, catatan: string) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/request-revisi`, { catatan })
    await mutateRegistrants()
    return res.data
  }

  const revertRegistrant = async (id: string) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/revert`)
    await mutateRegistrants()
    return res.data
  }

  const deleteRegistrant = async (id: string) => {
    const res = await axios.delete<{ ok: boolean }>(`/api/registrants/${id}`)
    await mutateRegistrants()
    return res.data
  }

  const updateDeleteSettings = async (id: string, payload: { delete_mode: "otomatis" | "manual"; auto_delete_at: string | null }) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/delete-settings`, payload)
    await mutateRegistrants()
    return res.data
  }

  const finalisasiKelompok = async (id: string, kelompokId: string) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/finalisasi-kelompok`, { kelompok_id: kelompokId })
    await mutateRegistrants()
    return res.data
  }

  const finalisasiKelompokBulk = async (pendaftarIds: string[], kelompokId: string) => {
    const res = await axios.post<{ ok: boolean }>("/api/registrants/finalisasi-kelompok-bulk", {
      pendaftar_ids: pendaftarIds,
      kelompok_id: kelompokId
    })
    await mutateRegistrants()
    return res.data
  }

  const toggleFollowUp = async (id: string, isCancel: boolean = false) => {
    const res = await axios.post<{ ok: boolean }>(`/api/registrants/${id}/follow-up`, { cancel: isCancel })
    await mutateRegistrants()
    return res.data
  }

  const updateRegistrantFormData = async (id: string, formData: Record<string, unknown>) => {
    const res = await axios.patch<{ ok: boolean; data: Registrant }>(`/api/registrants/${id}`, { formData })
    await mutateRegistrants()
    return res.data
  }

  const replaceRegistrantProof = async (id: string, buktiPath: string) => {
    const res = await axios.post<{ ok: boolean; data: Registrant }>(`/api/registrants/${id}/bukti`, {
      buktiPath,
      preserveStatus: true
    })
    await mutateRegistrants()
    return res.data
  }

  return {
    registrants,
    classes: activeClasses,
    groups,
    periodes,
    waConfig,
    error: registrantsError,
    isLoading: isLoadingRegistrants || isLoadingClasses || isLoadingGroups || isLoadingPeriodes,
    approveRegistrant,
    rejectRegistrant,
    requestRevisi,
    revertRegistrant,
    deleteRegistrant,
    updateDeleteSettings,
    finalisasiKelompok,
    finalisasiKelompokBulk,
    toggleFollowUp,
    updateRegistrantFormData,
    replaceRegistrantProof,
    mutate: mutateRegistrants
  }
}
