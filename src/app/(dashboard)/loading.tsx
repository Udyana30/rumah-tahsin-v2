import * as React from "react"
import { LoadingSpinner } from "@/components/loading-spinner"

export default function DashboardLoading() {
  return (
    <div className="flex items-center justify-center min-h-[60vh] select-none">
      <LoadingSpinner label="Memuat Halaman" size="md" />
    </div>
  )
}
