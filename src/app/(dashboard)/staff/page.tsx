import { Metadata } from "next"
import { StaffFeature } from "@/features/staff/StaffFeature"

export const metadata: Metadata = {
  title: "Manajemen Pegawai",
  description: "Kelola akun pengguna dan hak akses pegawai lembaga secara terpusat.",
}

export default function StaffPage() {
  return <StaffFeature />
}
