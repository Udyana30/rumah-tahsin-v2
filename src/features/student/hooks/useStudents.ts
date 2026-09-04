import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Student, Kelas, Kelompok, WhatsAppSettings, PaginatedStudentsResponse, StudentListFilters } from "../types"

const studentsFetcher = (url: string) => axios.get<PaginatedStudentsResponse>(url).then((res) => res.data)
const classesFetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)
const groupsFetcher = (url: string) => axios.get<Kelompok[]>(url).then((res) => res.data)
const waFetcher = (url: string) => axios.get<WhatsAppSettings>(url).then((res) => res.data)

export function useStudents(filters?: StudentListFilters) {
  const queryParams = new URLSearchParams()
  if (filters?.page) queryParams.set("page", String(filters.page))
  if (filters?.limit) queryParams.set("limit", String(filters.limit))
  if (filters?.q && filters.q.trim()) queryParams.set("q", filters.q.trim())
  if (filters?.periode && filters.periode !== "all") queryParams.set("periode", filters.periode)
  if (filters?.kelasId && filters.kelasId !== "all") queryParams.set("kelasId", filters.kelasId)
  if (filters?.kelompokId && filters.kelompokId !== "all") queryParams.set("kelompokId", filters.kelompokId)
  if (filters?.status && filters.status !== "all") queryParams.set("status", filters.status)
  if (filters?.sortBy) queryParams.set("sortBy", filters.sortBy)

  const queryString = queryParams.toString()
  const swrKey = `/api/students${queryString ? `?${queryString}` : ""}`

  const { data: responseData, error: studentsError, isLoading: isLoadingStudents, mutate: mutateStudents } = useSWR<PaginatedStudentsResponse>(
    swrKey,
    studentsFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
      keepPreviousData: true,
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

  const { data: groups = [], isLoading: isLoadingGroups } = useSWR<Kelompok[]>(
    "/api/groups",
    groupsFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: waConfig = null } = useSWR<WhatsAppSettings>(
    "/api/settings/whatsapp",
    waFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const updateStudent = async (nis: string, payload: Partial<Student> & { kelas_ids?: string[]; kelompok_ids?: string[] }) => {
    const res = await axios.put<{ ok: boolean }>(`/api/students/${nis}`, payload)
    await mutateStudents()
    return res.data
  }

  return {
    students: responseData?.data || [],
    total: responseData?.total || 0,
    totalPages: responseData?.totalPages || 1,
    uniquePeriods: responseData?.uniquePeriods || [],
    classes,
    groups,
    waConfig,
    error: studentsError,
    isLoading: (isLoadingStudents && !responseData) || (isLoadingClasses && classes.length === 0) || (isLoadingGroups && groups.length === 0),
    updateStudent,
    mutate: mutateStudents
  }
}
