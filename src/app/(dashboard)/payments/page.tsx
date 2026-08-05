import { Metadata } from "next"
import { PaymentListFeature } from "@/features/payment"

export const metadata: Metadata = {
  title: "Pembayaran SPP",
  description: "Manajemen pembayaran SPP, verifikasi transfer, dan riwayat audit keuangan siswa.",
}

export default function PaymentsPage() {
  return <PaymentListFeature />
}
