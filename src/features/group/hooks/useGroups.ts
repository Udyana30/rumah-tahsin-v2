import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Kelompok, Kelas } from "../types"

const groupsFetcher = (url: string) => axios.get<Kelompok[]>(url).then((res) => res.data)
const classesFetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)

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

  const activeClasses = React.useMemo(() => {
    return classes.filter((c) => c.aktif)
  }, [classes])

  const createGroup = async (payload: {
    nama: string
    deskripsi?: string
    kelas_id: string
    jadwal: any
    kapasitas?: number
    prefix_nis?: string
  }) => {
    const res = await axios.post<Kelompok>("/api/groups", payload)
    await mutate()
    return res.data
  }

  return {
    groups,
    classes: activeClasses,
    error,
    isLoading: isLoading || isLoadingClasses,
    createGroup,
    mutate
  }
}
