"use client"

import * as React from "react"
import { useSession, signOut } from "next-auth/react"
import { useRouter, usePathname } from "next/navigation"
import { BookOpenCheck } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"

import { Topbar } from "@/components/topbar"
import { Sidebar } from "@/components/sidebar"
import { LoadingSpinner } from "@/components/loading-spinner"
import { cn } from "@/lib/utils"

import { MENU_ITEMS } from "@/config/navigation"
import { usePersistedFilterScopeGuard } from "@/hooks/usePersistedFilters"

const getLoadingLabel = (pathname: string): string => {
  const match = MENU_ITEMS.find((item) =>
    item.to === "/" ? pathname === "/" : pathname.startsWith(item.to)
  )
  return match ? match.loadingLabel : "Memuat Halaman"
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { status } = useSession()
  const router = useRouter()
  const pathname = usePathname()

  // Bersihkan filter tersimpan milik halaman lain ketika berpindah modul (F-02)
  usePersistedFilterScopeGuard(pathname)

  const [isCollapsed, setIsCollapsed] = React.useState(false)
  const [isLayoutVisible, setIsLayoutVisible] = React.useState(false)
  const [isContentReady, setIsContentReady] = React.useState(false)

  const [isLoggingOut, setIsLoggingOut] = React.useState(false)
  const isLoggingOutRef = React.useRef(false)

  React.useEffect(() => {
    if (status === "unauthenticated" && !isLoggingOutRef.current) {
      router.replace("/login")
    }
    if (status === "authenticated") {
      setIsLayoutVisible(true)
      const timer2 = setTimeout(() => {
        setIsContentReady(true)
      }, 850)
      return () => {
        clearTimeout(timer2)
      }
    }
  }, [status, router])

  const handleLogout = React.useCallback(() => {
    isLoggingOutRef.current = true
    setIsLoggingOut(true)
    // signOut is called in onAnimationComplete below after panels fully close
  }, [])

  // Only block full page on INITIAL load before layout is visible
  if (status === "loading" && !isLayoutVisible) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center">
        <LoadingSpinner label="Menghubungkan Sesi" size="lg" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative">

      {/* Topbar — slides in from top after authenticated */}
      <Topbar isVisible={isLayoutVisible} onLogout={handleLogout} isCollapsed={isCollapsed} />

      {/* Sidebar — starts at top-4, z-45 > topbar z-40 */}
      <Sidebar
        isCollapsed={isCollapsed}
        onToggle={() => setIsCollapsed((c) => !c)}
        isVisible={isLayoutVisible}
      />

      {/* Main content */}
      <div
        className={cn(
          "flex-1 flex flex-col pt-[4.5rem] transition-[padding-left] duration-200 ease-out will-change-[padding-left]",
          isCollapsed ? "md:pl-[6.5rem]" : "md:pl-[17.5rem]"
        )}
      >
        <main className="flex-1 px-5 pt-6 pb-6 md:px-8 md:pt-7 md:pb-7 flex flex-col justify-start min-h-[calc(100vh-4.5rem)]">
          {!isContentReady ? (
            <div className="flex-1 flex items-center justify-center animate-pulse">
              <LoadingSpinner label={getLoadingLabel(pathname)} size="md" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <AnimatePresence>
        {isLoggingOut && (
          <>
            {/* LEFT DOOR — glossy pink gradient (identical to login left panel) */}
            <motion.div
              key="logout-left"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              transition={{ duration: 1.2, ease: [0.85, 0, 0.15, 1] }}
              className="fixed left-0 top-0 bottom-0 w-[50vw] z-[100] overflow-hidden flex flex-col justify-between p-12"
            >
              {/* Exact same layers as login left door */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute inset-0 bg-gradient-to-b from-rose-500 via-rose-400 to-pink-500 dark:from-rose-900 dark:via-pink-950 dark:to-slate-900" />
                <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/30 to-transparent dark:from-white/8" />
                <div className="absolute -top-16 -left-16 w-72 h-72 rounded-full bg-rose-300/40 dark:bg-rose-700/20 blur-3xl" />
                <div className="absolute top-0 right-0 bottom-0 w-px bg-white/25" />
              </div>
              {/* Brand text — visible on large screens */}
              <div className="hidden lg:flex flex-col justify-between h-full relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 backdrop-blur flex items-center justify-center font-bold text-lg text-white">
                    RT
                  </div>
                  <div className="text-lg font-bold tracking-tight text-white">Rumah Tahsin Al Fatih</div>
                </div>
                <div>
                  <BookOpenCheck className="w-14 h-14 text-white mb-6" strokeWidth={1.5} />
                  <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
                    Sistem Akademik<br />& Keuangan
                  </h2>
                  <p className="mt-4 text-white/80 text-sm max-w-md leading-relaxed">
                    Kelola data siswa, verifikasi pembayaran SPP, dan rekapitulasi laporan.
                  </p>
                </div>
                <div className="text-xs text-white/60 font-semibold tracking-wider uppercase">
                  © 2026 Rumah Tahsin Al Fatih · Versi 1.0
                </div>
              </div>
            </motion.div>

            {/* RIGHT DOOR — card background (identical to login right panel) */}
            <motion.div
              key="logout-right"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              transition={{ duration: 1.2, ease: [0.85, 0, 0.15, 1] }}
              // Navigate to /login (no action=logout) after panels fully close
              onAnimationComplete={() => {
                signOut({ callbackUrl: "/login" })
              }}
              className="fixed right-0 top-0 bottom-0 w-[50vw] z-[100] bg-card shadow-[-10px_0_40px_rgba(0,0,0,0.15)] dark:shadow-[-10px_0_40px_rgba(0,0,0,0.5)]"
            />
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
