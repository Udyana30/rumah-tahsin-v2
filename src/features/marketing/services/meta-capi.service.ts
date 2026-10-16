import { prisma } from "@/lib/prisma"
import crypto from "crypto"

function hashSha256(value: string): string {
  if (!value) return ""
  const normalized = value.trim().toLowerCase()
  return crypto.createHash("sha256").update(normalized).digest("hex")
}

function hashPhone(phone: string): string {
  if (!phone) return ""
  // Normalize phone number: remove non-digit characters, replace leading 0 with 62 for ID
  let digits = phone.replace(/\D/g, "")
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1)
  }
  return crypto.createHash("sha256").update(digits).digest("hex")
}

function resolveEventSourceUrl(rawUrl?: string): string {
  const defaultDomain = "https://rumahtahsinalfatih.com"
  const envUrl = process.env.NEXTAUTH_URL || process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL
  const baseDomain = (envUrl && !envUrl.includes("localhost") ? envUrl : defaultDomain).replace(/\/$/, "")

  if (!rawUrl) {
    return baseDomain
  }

  let resolved = rawUrl.trim()
  if (resolved.startsWith("/")) {
    resolved = `${baseDomain}${resolved}`
  } else if (resolved.includes("localhost")) {
    resolved = resolved.replace(/^https?:\/\/localhost(:\d+)?/i, baseDomain)
  }

  return resolved
}

export interface MetaCapiEventInput {
  eventName: "Lead" | "Purchase" | "CompleteRegistration" | "PageView" | "AddPaymentInfo"
  eventId?: string
  eventSourceUrl?: string
  userData?: {
    phone?: string
    email?: string
    name?: string
    clientIp?: string
    userAgent?: string
    fbclid?: string
  }
  customData?: {
    contentName?: string
    contentType?: string
    currency?: string
    value?: number
    orderId?: string
    [key: string]: any
  }
}

export interface MetaCapiConfigOverride {
  pixelId?: string
  capiToken?: string
  testEventCode?: string
}

export class MetaCapiService {
  /**
   * Mengambil setting Meta Pixel ID & CAPI Token dari SystemSetting DB
   */
  static async getSettings() {
    try {
      const settings = await prisma.systemSetting.findMany({
        where: {
          key: {
            in: [
              "meta_pixel_id",
              "meta_capi_token",
              "meta_test_event_code",
              "meta_enabled",
            ],
          },
        },
      })

      const map: Record<string, string> = {}
      for (const s of settings) {
        map[s.key] = s.value
      }

      return {
        pixelId: map["meta_pixel_id"] || "",
        capiToken: map["meta_capi_token"] || "",
        testEventCode: map["meta_test_event_code"] || "",
        enabled: map["meta_enabled"] === "true",
      }
    } catch {
      return { pixelId: "", capiToken: "", testEventCode: "", enabled: false }
    }
  }

  /**
   * Mengirim event konversi ke Meta Conversion API secara aman dan non-blocking.
   * Mendukung overrideConfig untuk kebutuhan uji koneksi (test event) sebelum disimpan ke DB.
   */
  static async sendEvent(
    input: MetaCapiEventInput,
    overrideConfig?: MetaCapiConfigOverride
  ): Promise<boolean> {
    try {
      const dbSettings = await this.getSettings()

      const pixelId = overrideConfig?.pixelId || dbSettings.pixelId
      const capiToken = overrideConfig?.capiToken || dbSettings.capiToken
      const testEventCode =
        overrideConfig?.testEventCode !== undefined
          ? overrideConfig.testEventCode
          : dbSettings.testEventCode
      const enabled = overrideConfig ? true : dbSettings.enabled

      // Jika belum disetting atau disabled, skip secara aman
      if (!enabled || !pixelId || !capiToken) {
        return false
      }

      const user_data: Record<string, any> = {}

      if (input.userData?.phone) {
        user_data.ph = [hashPhone(input.userData.phone)]
      }
      if (input.userData?.email) {
        user_data.em = [hashSha256(input.userData.email)]
      }
      if (input.userData?.name) {
        user_data.fn = [hashSha256(input.userData.name)]
      }
      if (input.userData?.clientIp) {
        user_data.client_ip_address = input.userData.clientIp
      }
      if (input.userData?.userAgent) {
        user_data.client_user_agent = input.userData.userAgent
      }
      if (input.userData?.fbclid) {
        user_data.fbc = input.userData.fbclid.startsWith("fb.1.")
          ? input.userData.fbclid
          : `fb.1.${Math.floor(Date.now() / 1000)}.${input.userData.fbclid}`
      }

      const eventPayload: Record<string, any> = {
        event_name: input.eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: input.eventId || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        event_source_url: resolveEventSourceUrl(input.eventSourceUrl),
        user_data,
      }

      if (input.customData) {
        const { contentName, contentType, orderId, ...restCustom } = input.customData
        eventPayload.custom_data = {
          content_name: contentName || restCustom.content_name,
          content_type: contentType || restCustom.content_type || "product",
          currency: input.customData.currency || "IDR",
          value: typeof input.customData.value === "number" ? input.customData.value : Number(input.customData.value) || 0,
          order_id: orderId || restCustom.order_id,
          ...restCustom,
        }
      }

      const body: Record<string, any> = {
        data: [eventPayload],
      }

      if (testEventCode && testEventCode.trim() !== "") {
        body.test_event_code = testEventCode.trim()
      }

      const url = `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${capiToken}`

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const errJson = await res.json().catch(() => null)
        console.error("[MetaCapiService] Meta API rejected event:", JSON.stringify(errJson))
        return false
      }

      return true
    } catch (error) {
      console.error("[MetaCapiService] Error dispatching event:", error)
      return false
    }
  }
}
