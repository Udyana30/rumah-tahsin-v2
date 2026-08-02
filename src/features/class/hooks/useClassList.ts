import useSWR from "swr"
import axios from "axios"
import { Kelas } from "../types"

const fetcher = (url: string) => axios.get<Kelas[]>(url).then((res) => res.data)

export function useClassList() {
  const { data, error, isLoading, mutate } = useSWR<Kelas[]>(
    "/api/classes",
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  return {
    classes: data || [],
    error,
    isLoading,
    mutate
  }
}
