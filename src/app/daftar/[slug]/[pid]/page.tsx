import { Metadata } from "next"
import { EnrollmentFormFeature } from "@/features/enrollment"

interface Props {
  params: Promise<{ slug: string; pid: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `Lanjut Pendaftaran - Rumah Tahsin Al Fatih`,
    description: `Lanjutkan proses pendaftaran kelas ${slug.replace(/-/g, " ")} di Rumah Tahsin Al Fatih.`,
  }
}

export default async function DaftarSlugPidPage({ params }: Props) {
  const { slug, pid } = await params
  return <EnrollmentFormFeature slug={slug} initialPid={pid} />
}
