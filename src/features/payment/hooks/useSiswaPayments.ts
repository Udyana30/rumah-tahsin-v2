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
  axios.get<Payment[]>(url).then((res) => res.data)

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
    data: payments = [],
    error: paymentsError,
    isLoading: isLoadingPayments,
    mutate: mutatePayments
  } = useSWR<Payment[]>(
    nis ? `/api/payments?nis=${nis}` : null,
    paymentsFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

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
