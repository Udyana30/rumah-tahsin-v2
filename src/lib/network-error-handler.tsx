import * as React from "react"
import { toast } from "sonner"
import { Database, WifiOff, AlertTriangle } from "lucide-react"

/**
 * Global helper to handle external network, database, or API errors
 * and display appropriate toasts to users.
 */
export function handleExternalApiError(error: any, fallbackMessage: string = "Gagal memproses permintaan.") {
  // Check if browser is offline
  if (typeof window !== "undefined" && !navigator.onLine) {
    toast.error("Koneksi Internet Terputus", {
      id: "internet-connection-status",
      description: "Perangkat Anda sedang offline. Mohon periksa jaringan internet Anda.",
      icon: <WifiOff className="w-4 h-4 text-destructive" />,
    })
    return
  }

  const errorMsg = error?.message || String(error || "")

  // Check for common Database or Network Connection errors
  if (
    errorMsg.includes("Failed to fetch") ||
    errorMsg.includes("NetworkError") ||
    errorMsg.includes("ENOTFOUND") ||
    errorMsg.includes("ECONNREFUSED") ||
    errorMsg.includes("DATABASE_URL") ||
    errorMsg.includes("PrismaClient") ||
    errorMsg.includes("Can't reach database")
  ) {
    toast.error("Masalah Koneksi Server/Database", {
      id: "external-db-error",
      description: "Gagal terhubung ke database atau server external. Mohon periksa koneksi atau coba beberapa saat lagi.",
      icon: <Database className="w-4 h-4 text-destructive" />,
    })
    return
  }

  // Fallback toast for other errors
  toast.error("Gagal Memproses Data", {
    description: errorMsg || fallbackMessage,
    icon: <AlertTriangle className="w-4 h-4 text-amber-500" />,
  })
}
