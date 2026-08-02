import { Metadata } from "next"
import { ClassListFeature } from "@/features/class/ClassListFeature"

export const metadata: Metadata = {
  title: "Manajemen Kelas - Rumah Tahsin",
  description: "Kelola daftar kelas, form pendaftaran kustom, dan kelola kelompok belajar."
}

export default function ClassesPage() {
  return <ClassListFeature />
}
