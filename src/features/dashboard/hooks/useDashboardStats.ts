import useSWR from "swr"
import axios from "axios"
import { DashboardStats } from "../types"

const fetcher = ([url, year, month]: [string, string, string]) =>
  axios
    .get<DashboardStats>(url, {
      params: {
        tahun: year,
        bulan: month === "semua" ? "" : month
      }
    })
    .then((res) => res.data)

export function useDashboardStats(year: string, month: string) {
  const { data, error, isLoading, mutate } = useSWR<DashboardStats>(
    ["/api/dashboard/stats", year, month],
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  return {
    stats: data || null,
    error,
    isLoading,
    mutate
  }
}
