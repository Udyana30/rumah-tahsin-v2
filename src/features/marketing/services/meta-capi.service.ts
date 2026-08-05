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

export interface MetaCapiEventInput {
  eventName: "Lead" | "Purchase" | "CompleteRegistration" | "PageView"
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
    currency?: string
    value?: number
    [key: string]: any
  }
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
   * Mengirim event konversi ke Meta Conversion API secara aman dan non-blocking
   */
  static async sendEvent(input: MetaCapiEventInput): Promise<boolean> {
    try {
      const { pixelId, capiToken, testEventCode, enabled } = await this.getSettings()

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
        user_data.fbc = `fb.1.${Math.floor(Date.now() / 1000)}.${input.userData.fbclid}`
      }

      const eventPayload: Record<string, any> = {
        event_name: input.eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: "website",
        event_id: input.eventId || `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        user_data,
      }

      if (input.eventSourceUrl) {
        eventPayload.event_source_url = input.eventSourceUrl
      }

      if (input.customData) {
        eventPayload.custom_data = {
          content_name: input.customData.contentName,
          currency: input.customData.currency || "IDR",
          value: input.customData.value,
          ...input.customData,
        }
      }

      const body: Record<string, any> = {
        data: [eventPayload],
      }

      if (testEventCode) {
        body.test_event_code = testEventCode
      }

      const url = `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${capiToken}`

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })

      return res.ok
    } catch (error) {
      console.error("[MetaCapiService] Error dispatching event:", error)
      return false
    }
  }
}
