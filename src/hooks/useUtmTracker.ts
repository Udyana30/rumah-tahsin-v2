"use client"

import * as React from "react"

export interface UtmParams {
  utmSource?: string
  utmMedium?: string
  utmCampaign?: string
  utmContent?: string
  utmTerm?: string
  fbclid?: string
}

const STORAGE_KEY = "rt_utm_params_v1"

export function useUtmTracker(): UtmParams {
  const [params, setParams] = React.useState<UtmParams>({})

  React.useEffect(() => {
    if (typeof window === "undefined") return

    try {
      // 1. Ambil dari URL search params
      const urlParams = new URLSearchParams(window.location.search)
      const fromUrl: UtmParams = {}

      const source = urlParams.get("utm_source")
      const medium = urlParams.get("utm_medium")
      const campaign = urlParams.get("utm_campaign")
      const content = urlParams.get("utm_content")
      const term = urlParams.get("utm_term")
      const fbclid = urlParams.get("fbclid")

      if (source) fromUrl.utmSource = source
      if (medium) fromUrl.utmMedium = medium
      if (campaign) fromUrl.utmCampaign = campaign
      if (content) fromUrl.utmContent = content
      if (term) fromUrl.utmTerm = term
      if (fbclid) fromUrl.fbclid = fbclid

      // 2. Jika ada di URL, update storage
      if (Object.keys(fromUrl).length > 0) {
        const storedStr = sessionStorage.getItem(STORAGE_KEY)
        const existing = storedStr ? JSON.parse(storedStr) : {}
        const merged = { ...existing, ...fromUrl }
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(merged))
        setParams(merged)
        return
      }

      // 3. Jika tidak ada di URL, ambil dari storage
      const storedStr = sessionStorage.getItem(STORAGE_KEY)
      if (storedStr) {
        setParams(JSON.parse(storedStr))
      }
    } catch {
      // Safe fallback
    }
  }, [])

  return params
}
