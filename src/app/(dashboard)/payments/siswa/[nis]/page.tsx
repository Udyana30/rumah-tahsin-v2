import { Metadata } from "next"
import { SiswaKeuanganDetailFeature } from "@/features/payment"

interface Props {
  params: Promise<{ nis: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nis } = await params
  return {
    title: `Riwayat SPP ${nis} - Rumah Tahsin`,
    description: `Riwayat pembayaran SPP bulanan siswa dengan NIS ${nis}.`,
  }
}

export default async function SiswaKeuanganDetailPage({ params }: Props) {
  const { nis } = await params
  return <SiswaKeuanganDetailFeature nis={nis} />
}
