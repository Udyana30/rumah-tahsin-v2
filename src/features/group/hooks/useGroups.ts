import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Kelompok, Kelas, PeriodePendaftaran } from "../types"

const groupsFetcher = (url: string) =>
  axios.get<Kelompok[]>(url).then((res) => (Array.isArray(res.data) ? res.data : [])).catch(() => [])

const classesFetcher = (url: string) =>
  axios.get<Kelas[]>(url).then((res) => (Array.isArray(res.data) ? res.data : [])).catch(() => [])

const periodesFetcher = (url: string) =>
  axios
    .get<{ periode: PeriodePendaftaran[] }>(url)
    .then((res) => {
      if (Array.isArray(res.data?.periode)) return res.data.periode
      if (Array.isArray(res.data)) return res.data as any
      return []
    })
    .catch(() => [])

export function useGroups() {
  const { data: groups = [], error, isLoading, mutate } = useSWR<Kelompok[]>(
    "/api/groups",
    groupsFetcher,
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

  const { data: periodes = [] } = useSWR<PeriodePendaftaran[]>(
    "/api/settings/periode",
    periodesFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const safeClasses = React.useMemo(() => (Array.isArray(classes) ? classes : []), [classes])
  const safeGroups = React.useMemo(() => (Array.isArray(groups) ? groups : []), [groups])
  const safePeriodes = React.useMemo(() => (Array.isArray(periodes) ? periodes : []), [periodes])

  const activeClasses = React.useMemo(() => {
    return safeClasses.filter((c) => c.aktif)
  }, [safeClasses])

  const createGroup = async (payload: {
    nama: string
    deskripsi?: string
    kelas_id: string
    periode_id?: string
    jadwal: any
    kapasitas?: number
    prefix_nis?: string
  }) => {
    const res = await axios.post<Kelompok>("/api/groups", payload)
    await mutate()
    return res.data
  }

  return {
    groups: safeGroups,
    classes: activeClasses,
    periodes: safePeriodes,
    error,
    isLoading: isLoading || isLoadingClasses,
    createGroup,
    mutate
  }
}
