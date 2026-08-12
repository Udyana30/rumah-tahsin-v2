import { Metadata } from "next"
import { EnrollmentFormFeature } from "@/features/enrollment"

interface Props {
  params: Promise<{ slug: string }>
  searchParams?: Promise<{ pid?: string; p?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  return {
    title: `Pendaftaran Kelas - Rumah Tahsin Al Fatih`,
    description: `Formulir pendaftaran online kelas ${slug.replace(/-/g, " ")} di Rumah Tahsin Al Fatih.`,
  }
}

export default async function DaftarSlugPage({ params, searchParams }: Props) {
  const { slug } = await params
  const sParams = searchParams ? await searchParams : {}
  const initialPid = sParams.pid || sParams.p || null

  return <EnrollmentFormFeature slug={slug} initialPid={initialPid} />
}
