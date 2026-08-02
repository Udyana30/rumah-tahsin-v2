"use client"

import * as React from "react"
import { useSession } from "next-auth/react"
import { useRouter, usePathname } from "next/navigation"
import { useTheme } from "next-themes"
import { getGreetingAndDate } from "@/utils/date-utils"
import { Sun, Moon, ChevronDown, Settings, LogOut, User, Calendar } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { IconSppPending, IconRegistrationPending } from "@/components/icons"

interface TopbarStats {
  pendingPayments: number
  pendingRegistrations: number
  activePeriod: string | null
}

interface TopbarProps {
  isVisible?: boolean
  isCollapsed?: boolean
  onLogout?: () => void
}

const BADGE_VARIANTS = {
  initial: { opacity: 0, y: -6, scale: 0.97 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: 6, scale: 0.97 },
}
const BADGE_TRANSITION = { duration: 0.22, ease: [0.25, 0.1, 0.25, 1] as const }

export function Topbar({ isVisible = false, onLogout, isCollapsed = false }: TopbarProps) {
  const { data: session } = useSession()
  const router = useRouter()
  const pathname = usePathname()
  const { setTheme, resolvedTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const [stats, setStats] = React.useState<TopbarStats | null>(null)
  const [badgeIndex, setBadgeIndex] = React.useState(0)

  React.useEffect(() => {
    setMounted(true)
    const handleScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Fetch topbar stats: pending SPP, pending registrations, active period
  React.useEffect(() => {
    if (pathname === "/" || pathname === "/dashboard") return
    const fetchStats = () => {
      fetch("/api/topbar-stats")
        .then((res) => res.ok ? res.json() : null)
        .then((data: TopbarStats | null) => { if (data) setStats(data) })
        .catch(() => { })
    }
    fetchStats()
    // Refresh every 60 seconds to keep counts fresh
    const interval = setInterval(fetchStats, 60_000)
    return () => clearInterval(interval)
  }, [pathname])

  const availableBadges = React.useMemo(() => {
    const list: ("spp" | "reg" | "period")[] = []
    if ((stats?.pendingPayments ?? 0) > 0) list.push("spp")
    if ((stats?.pendingRegistrations ?? 0) > 0) list.push("reg")
    if (list.length === 0 && stats?.activePeriod) list.push("period")
    return list
  }, [stats])

  React.useEffect(() => {
    if (availableBadges.length <= 1) return
    const timer = setInterval(() => {
      setBadgeIndex((prev) => (prev + 1) % availableBadges.length)
    }, 60_000)
    return () => clearInterval(timer)
  }, [availableBadges])

  const currentBadge = availableBadges[badgeIndex % (availableBadges.length || 1)]

  const isDark = resolvedTheme === "dark"
  const user = session?.user
  const isDashboard = pathname === "/" || pathname === "/dashboard"

  const pillBase =
    "flex items-center gap-4 text-xs font-bold pl-4 pr-6 py-2 rounded-full border backdrop-blur-md shadow-[inset_0_1px_2px_rgba(255,255,255,0.45),0_4px_12px_rgba(0,0,0,0.06)] select-none transition-all duration-200"

  return (
    <motion.header
      initial={{ y: "-100%", opacity: 0 }}
      animate={isVisible ? { y: 0, opacity: 1 } : { y: "-100%", opacity: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 32, delay: 0 }}
      className={cn(
        "fixed top-0 right-0 h-[4rem] z-40 flex items-center px-5 md:px-8 select-none",
        "transition-[left] duration-200 ease-out will-change-[left]",
        isCollapsed ? "left-[5.5rem]" : "left-[16.5rem]"
      )}
      style={{
        backgroundColor: scrolled ? "var(--bg-color)" : "transparent",
        boxShadow: scrolled
          ? isDark
            ? "0 4px 12px -2px rgba(0, 0, 0, 0.35)"
            : "0 4px 12px -2px rgba(0, 0, 0, 0.04)"
          : "none",
        transition: "background-color 0.25s ease, box-shadow 0.25s ease",
      }}
    >
      {/* ── Left section: Smart Context Badge (Rotates smoothly) ── */}
      <div className="flex items-center min-w-0">
        {isDashboard ? (
          <div className="text-xs font-bold text-foreground/80 flex items-center gap-1.5 animate-fade-in bg-white/5 dark:bg-white/5 backdrop-blur-md px-5 py-2 rounded-full border border-white/10 dark:border-white/5 shadow-sm">
            {user?.name ? getGreetingAndDate(user.name) : "Selamat datang"}
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {/* SPP Pending Badge */}
            {currentBadge === "spp" && (
              <motion.button
                key="spp-pending"
                {...BADGE_VARIANTS}
                transition={BADGE_TRANSITION}
                onClick={() => router.push("/payments?tab=verifikasi")}
                className={cn(
                  pillBase,
                  "cursor-pointer",
                  "text-amber-700 dark:text-amber-300",
                  "bg-amber-500/15 dark:bg-amber-500/10",
                  "border-amber-500/30 dark:border-amber-400/20",
                  "hover:bg-amber-500/25 dark:hover:bg-amber-500/20"
                )}
                title="Klik untuk meninjau pembayaran SPP yang menunggu verifikasi"
              >
                {/* Pulsing dot */}
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                </span>
                {/* Icon + Text group with tight gap-1.5 */}
                <div className="flex items-center gap-1.5 min-w-0">
                  <IconSppPending className="w-4 h-4 shrink-0" />
                  <span>
                    <span className="font-black">{stats!.pendingPayments}</span>
                    {" "}Pembayaran SPP Menunggu Verifikasi
                  </span>
                </div>
              </motion.button>
            )}

            {/* Registration Pending Badge */}
            {currentBadge === "reg" && (
              <motion.button
                key="reg-pending"
                {...BADGE_VARIANTS}
                transition={BADGE_TRANSITION}
                onClick={() => router.push("/registrants")}
                className={cn(
                  pillBase,
                  "cursor-pointer",
                  "text-sky-700 dark:text-sky-300",
                  "bg-sky-500/15 dark:bg-sky-500/10",
                  "border-sky-500/30 dark:border-sky-400/20",
                  "hover:bg-sky-500/25 dark:hover:bg-sky-500/20"
                )}
                title="Klik untuk meninjau pendaftar yang menunggu verifikasi"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
                </span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <IconRegistrationPending className="w-4 h-4 shrink-0" />
                  <span>
                    <span className="font-black">{stats!.pendingRegistrations}</span>
                    {" "}Pendaftaran Menunggu Verifikasi
                  </span>
                </div>
              </motion.button>
            )}

            {/* Active Period Badge */}
            {currentBadge === "period" && (
              <motion.button
                key="active-period"
                {...BADGE_VARIANTS}
                transition={BADGE_TRANSITION}
                onClick={() => router.push("/settings")}
                className={cn(
                  pillBase,
                  "cursor-pointer",
                  "text-foreground/80",
                  "bg-white/20 dark:bg-white/10",
                  "border-white/20 dark:border-white/10",
                  "hover:bg-white/30 dark:hover:bg-white/15"
                )}
                title="Klik untuk mengatur periode pendaftaran"
              >
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                </span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <Calendar className="w-4 h-4 shrink-0 text-emerald-500" />
                  <span>
                    Periode Aktif:{" "}
                    <span className="text-primary font-black uppercase tracking-wider">
                      {stats!.activePeriod}
                    </span>
                  </span>
                </div>
              </motion.button>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* ── Right-aligned controls ── */}
      <div className="ml-auto flex items-center gap-2.5">

        {/* Theme toggle */}
        {mounted && (
          <Button
            variant="secondary"
            size="icon"
            className="w-8 h-8 rounded-xl"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            title={isDark ? "Mode Terang" : "Mode Gelap"}
            aria-label="Toggle Tema"
          >
            {isDark
              ? <Sun className="h-4 w-4 text-amber-400" />
              : <Moon className="h-4 w-4" />
            }
          </Button>
        )}

        {/* Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 px-2 py-1.5 rounded-xl border border-transparent hover:border-border/30 hover:bg-foreground/5 transition-all duration-200 cursor-pointer active:scale-95 focus:outline-none">
              <div className="w-8 h-8 rounded-full bg-primary/12 border border-primary/20 text-primary flex items-center justify-center font-black text-sm shrink-0">
                {user?.name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
              </div>
              <div className="hidden md:flex flex-col items-start leading-none">
                <span className="text-[11px] font-bold text-foreground">{user?.name || "Pengguna"}</span>
                <span className="text-[9px] font-extrabold text-muted-foreground uppercase tracking-wider mt-0.5">{user?.role || "Staf"}</span>
              </div>
              <ChevronDown className="h-3 w-3 text-muted-foreground hidden md:block" />
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent className="w-52" align="end">
            <DropdownMenuLabel className="flex flex-col gap-0.5">
              <span className="font-bold text-xs">{user?.name || "Pengguna"}</span>
              <span className="text-[10px] text-muted-foreground truncate">{user?.email || ""}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <Settings className="h-4 w-4 mr-2" />
              <span>Pengaturan</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={onLogout}
              className="text-destructive focus:bg-destructive/10 focus:text-destructive"
            >
              <LogOut className="h-4 w-4 mr-2" />
              <span>Keluar</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.header>
  )
}
