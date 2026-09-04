"use client"

import useSWR from "swr"
import axios from "axios"
import { AuditLog } from "../types"

// =============================================================================
// Audit Logs Hook — fetches and manages payment audit history
// =============================================================================

const auditFetcher = (url: string) =>
  axios.get<any>(url).then((res) => res.data)

interface UseAuditLogsOptions {
  page?: number
  limit?: number
  q?: string
  action?: string
  kelas?: string
  kelompok?: string
  validator?: string
  sortOrder?: "asc" | "desc"
}

export function useAuditLogs(options: UseAuditLogsOptions | number = {}) {
  const opts: UseAuditLogsOptions = typeof options === "number" ? { limit: options } : options
  const params = new URLSearchParams()
  if (opts.page) params.append("page", String(opts.page))
  if (opts.limit) params.append("limit", String(opts.limit))
  if (opts.q) params.append("q", opts.q)
  if (opts.action && opts.action !== "all") params.append("action", opts.action)
  if (opts.kelas && opts.kelas !== "all" && opts.kelas !== "semua") params.append("kelas", opts.kelas)
  if (opts.kelompok && opts.kelompok !== "all" && opts.kelompok !== "semua") params.append("kelompok", opts.kelompok)
  if (opts.validator && opts.validator !== "all") params.append("validator", opts.validator)
  if (opts.sortOrder) params.append("sortOrder", opts.sortOrder)
  const qs = params.toString()

  const {
    data,
    error,
    isLoading,
    mutate
  } = useSWR<any>(
    `/api/audits${qs ? `?${qs}` : ""}`,
    auditFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const logs: AuditLog[] = Array.isArray(data) ? data : data?.logs || []
  const total: number = Array.isArray(data) ? logs.length : data?.total || 0
  const page: number = Array.isArray(data) ? 1 : data?.page || 1
  const limit: number = Array.isArray(data) ? logs.length : data?.limit || 30
  const totalPages: number = Array.isArray(data) ? 1 : data?.totalPages || 1

  const correctAuditStatus = async (
    auditId: string,
    payload: { new_status: "Tervalidasi" | "Ditolak"; alasan: string }
  ) => {
    await axios.post(`/api/audits/${auditId}/correct`, payload)
    await mutate()
  }

  return {
    logs,
    total,
    page,
    limit,
    totalPages,
    error,
    isLoading,
    mutate,
    correctAuditStatus
  }
}
