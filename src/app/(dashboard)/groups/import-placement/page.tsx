import { Metadata } from "next"
import { GroupImportPlacementFeature } from "@/features/group"

export const metadata: Metadata = {
  title: "Penempatan Kelompok",
  description:
    "Buat kelompok belajar otomatis dan tempatkan siswa beserta NIS berdasarkan data pendaftar tervalidasi.",
}

export default function GroupImportPlacementPage() {
  return <GroupImportPlacementFeature />
}
