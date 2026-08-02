import { Metadata } from "next"
import { StudentListFeature } from "@/features/student"

export const metadata: Metadata = {
  title: "Data Siswa - Rumah Tahsin",
  description: "Kelola data santri, identitas, kelas program, kelompok belajar, dan cetak kartu tanda anggota."
}

export default function StudentsPage() {
  return <StudentListFeature />
}
