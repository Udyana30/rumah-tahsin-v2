"use client"

import * as React from "react"
import { toast } from "sonner"
import { Wifi, WifiOff, Database, CheckCircle2 } from "lucide-react"

export function NetworkStatusProvider({ children }: { children: React.ReactNode }) {
  const [isOnline, setIsOnline] = React.useState<boolean>(true)
  const [isDbConnected, setIsDbConnected] = React.useState<boolean>(true)
  const isFirstRender = React.useRef(true)

  // Function to check database health via API
  const checkDatabaseHealth = React.useCallback(async () => {
    if (typeof window === "undefined" || !navigator.onLine) return

    try {
      const res = await fetch("/api/health", {
        method: "GET",
        cache: "no-store",
      })

      if (res.ok) {
        if (!isDbConnected) {
          setIsDbConnected(true)
          toast.success("Server & Database Normal", {
            id: "db-health-status",
            description: "Koneksi ke database server telah terhubung kembali.",
            icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
            duration: 4000,
          })
        }
      } else {
        if (isDbConnected) {
          setIsDbConnected(false)
          toast.error("Database Tidak Terhubung", {
            id: "db-health-status",
            description: "Sistem tidak dapat terhubung ke database server. Mohon periksa jaringan atau kontak administrator.",
            icon: <Database className="w-4 h-4 text-destructive" />,
            duration: 6000,
          })
        }
      }
    } catch {
      if (isDbConnected) {
        setIsDbConnected(false)
        toast.error("Gagal Terhubung ke Server", {
          id: "db-health-status",
          description: "Terjadi gangguan koneksi server external. Memeriksa kembali dalam beberapa saat...",
          icon: <Database className="w-4 h-4 text-destructive" />,
          duration: 6000,
        })
      }
    }
  }, [isDbConnected])

  React.useEffect(() => {
    if (typeof window === "undefined") return

    // Set initial status
    setIsOnline(navigator.onLine)

    const handleOnline = () => {
      setIsOnline(true)
      toast.success("Koneksi Internet Terhubung", {
        id: "internet-connection-status",
        description: "Perangkat Anda telah terhubung kembali ke internet.",
        icon: <Wifi className="w-4 h-4 text-emerald-500" />,
        duration: 4000,
      })

      // Immediately re-check DB connection when internet restores
      checkDatabaseHealth()
    }

    const handleOffline = () => {
      setIsOnline(false)
      toast.error("Koneksi Internet Terputus", {
        id: "internet-connection-status",
        description: "Perangkat Anda sedang offline. Mohon periksa sambungan wifi atau data internet Anda.",
        icon: <WifiOff className="w-4 h-4 text-destructive" />,
        duration: Infinity,
      })
    }

    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)

    // Check health when tab becomes active / focused
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        checkDatabaseHealth()
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)

    // Ultra-light background check every 2 minutes ONLY when tab is visible
    const interval = setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        checkDatabaseHealth()
      }
    }, 120000)

    // Initial check on mount
    if (isFirstRender.current) {
      isFirstRender.current = false
      if (navigator.onLine) {
        checkDatabaseHealth()
      }
    }

    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      clearInterval(interval)
    }
  }, [checkDatabaseHealth])

  return <>{children}</>
}
