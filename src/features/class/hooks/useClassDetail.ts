import useSWR, { mutate as globalMutate } from "swr"
import axios from "axios"
import { Kelas, Periode } from "../types"

const classFetcher = (url: string) => axios.get<Kelas>(url).then((res) => res.data)
const periodFetcher = (url: string) => axios.get<{ periode: Periode[] }>(url).then((res) => res.data.periode)
const allClassesFetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)

export function useClassDetail(classId: string) {
  const { data: kelas, error, isLoading, mutate } = useSWR<Kelas>(
    classId ? `/api/classes/${classId}` : null,
    classFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const { data: periodes = [] } = useSWR<Periode[]>(
    classId ? "/api/settings/periode" : null,
    periodFetcher
  )

  const { data: allClasses = [] } = useSWR<Kelas[]>(
    classId ? "/api/classes" : null,
    allClassesFetcher
  )

  const updateKelas = async (payload: Partial<Kelas>) => {
    if (!classId) return
    const res = await axios.put<Kelas>(`/api/classes/${classId}`, payload)
    await mutate(res.data, { revalidate: true })
    globalMutate("/api/classes")
    return res.data
  }

  const deleteKelas = async () => {
    if (!classId) return
    await axios.delete(`/api/classes/${classId}`)
  }

  const addKelompok = async (nama: string, jadwal: string[]) => {
    if (!classId) return
    const res = await axios.post(`/api/groups`, {
      kelasId: classId,
      nama,
      jadwal,
      kapasitas: 30
    })
    await mutate()
    return res.data
  }

  return {
    kelas: kelas || null,
    periodes,
    allClasses,
    error,
    isLoading,
    updateKelas,
    deleteKelas,
    addKelompok,
    mutate
  }
}
