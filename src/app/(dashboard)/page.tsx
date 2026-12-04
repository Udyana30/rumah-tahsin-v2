"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { DashboardFeature } from "@/features/dashboard"
import { LoadingSpinner } from "@/components/loading-spinner"

export default function Home() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  React.useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login")
    }
  }, [status, router])

  if (!mounted || status === "loading" || status === "unauthenticated") {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <LoadingSpinner label="Memuat Dashboard..." size="md" />
      </div>
    )
  }

  return <DashboardFeature />
}
