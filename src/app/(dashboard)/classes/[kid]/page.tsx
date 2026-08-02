import { Metadata } from "next"
import { ClassDetailFeature } from "@/features/class/ClassDetailFeature"

export const metadata: Metadata = {
  title: "Detail Kelas - Rumah Tahsin",
  description: "Kelola detail kelas, kelompok belajar, dan form kustom pendaftaran."
}

interface PageProps {
  params: Promise<{
    kid: string
  }>
}

export default async function ClassDetailPage({ params }: PageProps) {
  const { kid } = await params
  return <ClassDetailFeature classId={kid} />
}
