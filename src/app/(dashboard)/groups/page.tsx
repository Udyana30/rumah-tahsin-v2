import { Metadata } from "next"
import { GroupListFeature } from "@/features/group"

export const metadata: Metadata = {
  title: "Kelompok Belajar - Rumah Tahsin",
  description: "Kelola kelompok belajar kelas, atur prefix NIS kelompok, dan tempatkan calon siswa baru secara manual."
}

export default function GroupsPage() {
  return <GroupListFeature />
}
