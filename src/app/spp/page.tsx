import { Metadata } from "next"
import { SppPublicFeature } from "@/features/spp"

export const metadata: Metadata = {
  title: "Pembayaran SPP - Rumah Tahsin",
  description: "Portal resmi pengajuan dan verifikasi pembayaran SPP santri Rumah Tahsin."
}

export default function SppPublicPage() {
  return <SppPublicFeature />
}
