"use client"

import useSWR from "swr"
import axios from "axios"
import { Payment, SppPerKelasRow } from "../types"

// =============================================================================
// Payment Hook — fetches payment list and SPP per-class grid data
// =============================================================================

const paymentFetcher = (url: string) =>
  axios.get<any>(url).then((res) => res.data)

const sppFetcher = (url: string) =>
  axios.get<SppPerKelasRow[]>(url).then((res) => res.data)

interface UsePaymentsOptions {
  page?: number
  limit?: number
  status?: string
  nis?: string
  q?: string
  kelas?: string
  kelompok?: string
  sortOrder?: "asc" | "desc"
}

export function usePayments(options: UsePaymentsOptions = {}) {
  const params = new URLSearchParams()
  if (options.page) params.append("page", String(options.page))
  if (options.limit) params.append("limit", String(options.limit))
  if (options.status) params.append("status", options.status)
  if (options.nis) params.append("nis", options.nis)
  if (options.q) params.append("q", options.q)
  if (options.kelas && options.kelas !== "all" && options.kelas !== "semua") params.append("kelas", options.kelas)
  if (options.kelompok && options.kelompok !== "all" && options.kelompok !== "semua") params.append("kelompok", options.kelompok)
  if (options.sortOrder) params.append("sortOrder", options.sortOrder)
  const qs = params.toString()

  const {
    data,
    error,
    isLoading,
    mutate
  } = useSWR<any>(
    `/api/payments${qs ? `?${qs}` : ""}`,
    paymentFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const payments: Payment[] = Array.isArray(data) ? data : data?.payments || []
  const total: number = Array.isArray(data) ? payments.length : data?.total || 0
  const page: number = Array.isArray(data) ? 1 : data?.page || 1
  const limit: number = Array.isArray(data) ? payments.length : data?.limit || 30
  const totalPages: number = Array.isArray(data) ? 1 : data?.totalPages || 1

  const validatePayment = async (id: string, catatan?: string) => {
    await axios.post(`/api/payments/${id}/validate`, { catatan: catatan || "" })
    await mutate()
  }

  const rejectPayment = async (id: string, catatan: string) => {
    await axios.post(`/api/payments/${id}/reject`, { catatan })
    await mutate()
  }

  return {
    payments,
    total,
    page,
    limit,
    totalPages,
    error,
    isLoading,
    mutate,
    validatePayment,
    rejectPayment
  }
}

interface UseSppPerKelasOptions {
  kelas?: string
  tahun?: number
  kelompok?: string
  periode?: string
}

export function useSppPerKelas(options: UseSppPerKelasOptions = {}) {
  const params = new URLSearchParams()
  if (options.kelas && options.kelas !== "semua") params.append("kelas", options.kelas)
  if (options.tahun) params.append("tahun", String(options.tahun))
  if (options.kelompok && options.kelompok !== "semua") params.append("kelompok", options.kelompok)
  if (options.periode && options.periode !== "semua") params.append("periode", options.periode)
  const qs = params.toString()

  const {
    data: rows = [],
    error,
    isLoading,
    mutate
  } = useSWR<SppPerKelasRow[]>(
    `/api/payments/per-class${qs ? `?${qs}` : ""}`,
    sppFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  return { rows, error, isLoading, mutate }
}
