import { Metadata } from "next"
import { RegistrantListFeature } from "@/features/registration"

export const metadata: Metadata = {
  title: "Pendaftaran - Rumah Tahsin",
  description: "Kelola pengajuan pendaftaran baru, pembayaran, dan penempatan kelompok santri baru."
}

export default function RegistrantsPage() {
  return <RegistrantListFeature />
}
