import { Metadata } from "next"
import { GroupDetailFeature } from "@/features/group"

export const metadata: Metadata = {
  title: "Detail Kelompok Belajar - Rumah Tahsin",
  description: "Kelola detail kelompok belajar, daftar siswa aktif, pemindahan kelompok, dan alokasi calon siswa."
}

interface PageProps {
  params: Promise<{
    id: string
  }>
}

export default async function GroupDetailPage({ params }: PageProps) {
  const { id } = await params
  return <GroupDetailFeature groupId={id} />
}
