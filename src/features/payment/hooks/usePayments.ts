"use client"

import useSWR from "swr"
import axios from "axios"
import { Payment, SppPerKelasRow } from "../types"

// =============================================================================
// Payment Hook — fetches payment list and SPP per-class grid data
// =============================================================================

const paymentFetcher = (url: string) =>
  axios.get<Payment[]>(url).then((res) => res.data)

const sppFetcher = (url: string) =>
  axios.get<SppPerKelasRow[]>(url).then((res) => res.data)

interface UsePaymentsOptions {
  status?: string
  nis?: string
}

export function usePayments(options: UsePaymentsOptions = {}) {
  const params = new URLSearchParams()
  if (options.status) params.append("status", options.status)
  if (options.nis) params.append("nis", options.nis)
  const qs = params.toString()

  const {
    data: payments = [],
    error,
    isLoading,
    mutate
  } = useSWR<Payment[]>(
    `/api/payments${qs ? `?${qs}` : ""}`,
    paymentFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const validatePayment = async (id: string, catatan?: string) => {
    await axios.post(`/api/payments/${id}/validate`, { catatan: catatan || "" })
    await mutate()
  }

  const rejectPayment = async (id: string, catatan: string) => {
    await axios.post(`/api/payments/${id}/reject`, { catatan })
    await mutate()
  }

  return { payments, error, isLoading, mutate, validatePayment, rejectPayment }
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
