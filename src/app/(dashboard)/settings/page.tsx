import { Metadata } from "next"
import { SettingsFeature } from "@/features/settings"

export const metadata: Metadata = {
  title: "Pengaturan Sistem",
  description: "Konfigurasi sistem, rekening bank, periode pendaftaran, dan template WhatsApp.",
}

export default function SettingsPage() {
  return <SettingsFeature />
}
