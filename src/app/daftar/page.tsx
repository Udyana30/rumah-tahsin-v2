import { Metadata } from "next"
import { ClassCatalogFeature } from "@/features/enrollment"

export const metadata: Metadata = {
  title: "Pilih Kelas Pendaftaran - Rumah Tahsin Al Fatih",
  description:
    "Temukan dan daftar ke kelas Tahsin Al-Qur'an yang sesuai untuk Anda atau putra-putri Anda di Rumah Tahsin Al Fatih.",
}

export default function DaftarPage() {
  return <ClassCatalogFeature />
}
