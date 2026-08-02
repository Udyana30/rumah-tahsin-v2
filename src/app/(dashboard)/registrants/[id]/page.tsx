import { Metadata } from "next"
import { RegistrantDetailFeature } from "@/features/registration"

export const metadata: Metadata = {
  title: "Detail Pendaftar - Rumah Tahsin",
  description: "Kelola detail formulir, transfer pembayaran, dan aksi kelulusan pendaftar santri baru."
}

interface PageProps {
  params: Promise<{
    id: string
  }>
}

export default async function RegistrantDetailPage({ params }: PageProps) {
  const { id } = await params
  return <RegistrantDetailFeature id={id} />
}
