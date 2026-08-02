import useSWR from "swr"
import axios from "axios"
import { WhatsAppTemplateConfig } from "../types"

const fetcher = (url: string) => axios.get<WhatsAppTemplateConfig>(url).then((res) => res.data)

export function useWhatsAppSettings() {
  const { data, error, isLoading } = useSWR<WhatsAppTemplateConfig>(
    "/api/settings/whatsapp",
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false
    }
  )

  return {
    waConfig: data || null,
    error,
    isLoading
  }
}
