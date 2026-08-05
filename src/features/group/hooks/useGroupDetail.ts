import useSWR from "swr"
import axios from "axios"
import { Kelompok } from "../types"

const groupDetailFetcher = (url: string) => axios.get<Kelompok>(url).then((res) => res.data)

export function useGroupDetail(groupId: string) {
  const { data: group = null, error, isLoading, mutate } = useSWR<Kelompok>(
    groupId ? `/api/groups/${groupId}` : null,
    groupDetailFetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  const updateGroup = async (payload: {
    nama: string
    deskripsi?: string
    kelas_id: string
    periode_id?: string
    jadwal: any
    kapasitas?: number
    prefix_nis?: string
  }) => {
    if (!groupId) return
    const res = await axios.put<Kelompok>(`/api/groups/${groupId}`, payload)
    await mutate(res.data, { revalidate: true })
    return res.data
  }

  const deleteGroup = async () => {
    if (!groupId) return
    await axios.delete(`/api/groups/${groupId}`)
  }

  const removeStudent = async (nis: string) => {
    if (!groupId || !nis) return
    await axios.post(`/api/groups/${groupId}/remove-siswa/${nis}`)
    await mutate()
  }

  const moveStudent = async (nis: string, targetGroupId: string) => {
    if (!groupId || !nis || !targetGroupId) return
    await axios.post(`/api/groups/${groupId}/move-siswa/${nis}`, {
      target_kelompok_id: targetGroupId
    })
    await mutate()
  }

  return {
    group,
    error,
    isLoading,
    updateGroup,
    deleteGroup,
    removeStudent,
    moveStudent,
    mutate
  }
}
