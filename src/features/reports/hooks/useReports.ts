"use client"

import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Kelas, Kelompok } from "@/features/payment/types"
import { ReportResponseData, ReportFilterState } from "../types"

const fetcher = (url: string) => axios.get(url).then((res) => res.data)

export function useReports(filters: ReportFilterState) {
  const queryParams = new URLSearchParams({
    tahun: String(filters.tahun),
    bulanAwal: filters.bulanAwal,
    bulanAkhir: filters.bulanAkhir,
    kelas: filters.kelas,
    kelompok: filters.kelompok
  }).toString()

  const {
    data: reportData,
    error: reportError,
    isLoading: isReportLoading,
    mutate: mutateReport
  } = useSWR<ReportResponseData>(`/api/reports?${queryParams}`, fetcher)

  const { data: kelasList = [] } = useSWR<Kelas[]>("/api/classes", fetcher)
  const { data: allKelompokList = [] } = useSWR<Kelompok[]>("/api/groups", fetcher)

  // Filter groups in memory based on selected class
  const kelompokList = React.useMemo(() => {
    if (!filters.kelas || filters.kelas === "semua") {
      return allKelompokList
    }
    return allKelompokList.filter(
      (g: any) => g.kelas_nama === filters.kelas || g.kelasId === filters.kelas
    )
  }, [allKelompokList, filters.kelas])

  return {
    reportData,
    kelasList,
    kelompokList,
    isLoading: isReportLoading,
    error: reportError,
    mutate: mutateReport
  }
}
