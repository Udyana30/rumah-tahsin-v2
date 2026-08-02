"use client"

import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { AuditLog } from "../types"

// =============================================================================
// Audit Logs Hook — fetches and manages payment audit history
// =============================================================================

const auditFetcher = (url: string) =>
  axios.get<AuditLog[]>(url).then((res) => res.data)

export function useAuditLogs(limit = 100) {
  const {
    data: logs = [],
    error,
    isLoading,
    mutate
  } = useSWR<AuditLog[]>(
    `/api/audits?limit=${limit}`,
    auditFetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  )

  const correctAuditStatus = async (
    auditId: string,
    payload: { new_status: "Tervalidasi" | "Ditolak"; alasan: string }
  ) => {
    await axios.post(`/api/audits/${auditId}/correct`, payload)
    await mutate()
  }

  const filteredLogs = React.useCallback(
    (query: string): AuditLog[] => {
      if (!query.trim()) return logs
      const q = query.toLowerCase()
      return logs.filter(
        (a) =>
          a.nama?.toLowerCase().includes(q) ||
          a.nis?.toLowerCase().includes(q) ||
          a.trx_id?.toLowerCase().includes(q) ||
          a.by?.toLowerCase().includes(q)
      )
    },
    [logs]
  )

  return { logs, error, isLoading, mutate, correctAuditStatus, filteredLogs }
}
