import * as React from "react"
import useSWR from "swr"
import axios from "axios"
import { Student, Kelas, Kelompok, WhatsAppSettings } from "../types"

const studentsFetcher = (url: string) => axios.get<Student[]>(url).then((res) => res.data)
const classesFetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)
const groupsFetcher = (url: string) => axios.get<Kelompok[]>(url).then((res) => res.data)
const waFetcher = (url: string) => axios.get<WhatsAppSettings>(url).then((res) => res.data)

export function useStudents() {
  const { data: students = [], error: studentsError, isLoading: isLoadingStudents, mutate: mutateStudents } = useSWR<Student[]>(
    "/api/students",
    studentsFetcher,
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

  const activeClasses = React.useMemo(() => {
    return classes.filter((c) => c.aktif)
  }, [classes])

  const updateStudent = async (nis: string, payload: Partial<Student> & { kelas_ids?: string[]; kelompok_ids?: string[] }) => {
    const res = await axios.put<{ ok: boolean }>(`/api/students/${nis}`, payload)
    await mutateStudents()
    return res.data
  }

  return {
    students,
    classes,
    groups,
    waConfig,
    error: studentsError,
    isLoading: isLoadingStudents || isLoadingClasses || isLoadingGroups,
    updateStudent,
    mutate: mutateStudents
  }
}
