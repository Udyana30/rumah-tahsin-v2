"use client"

import useSWR from "swr"
import axios from "axios"
import { Siswa, Payment } from "../types"

// =============================================================================
// Siswa Payments Hook — fetches a single student's profile + all their payments
// =============================================================================

const siswaFetcher = (url: string) =>
  axios.get<Siswa>(url).then((res) => res.data)

const paymentsFetcher = (url: string) =>
  axios.get<any>(url).then((res) => res.data)

export function useSiswaPayments(nis: string) {
  const {
    data: siswa,
    error: siswaError,
    isLoading: isLoadingSiswa,
    mutate: mutateSiswa
  } = useSWR<Siswa>(
    nis ? `/api/students/${nis}` : null,
    siswaFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const {
    data: rawPayments,
    error: paymentsError,
    isLoading: isLoadingPayments,
    mutate: mutatePayments
  } = useSWR<any>(
    nis ? `/api/payments?nis=${nis}&limit=1000` : null,
    paymentsFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const payments: Payment[] = Array.isArray(rawPayments)
    ? rawPayments
    : rawPayments?.payments || []

  const mutate = async () => {
    await Promise.all([mutateSiswa(), mutatePayments()])
  }

  return {
    siswa,
    payments,
    isLoading: isLoadingSiswa || isLoadingPayments,
    error: siswaError || paymentsError,
    mutate
  }
}
