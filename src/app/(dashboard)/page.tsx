"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { DashboardFeature } from "@/features/dashboard"
import { Loader2 } from "lucide-react"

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
      <div className="flex flex-col items-center justify-center py-32 space-y-4">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest animate-pulse">
          Memuat Dashboard
        </div>
      </div>
    )
  }

  return <DashboardFeature />
}
