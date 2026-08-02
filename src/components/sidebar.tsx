"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { IconSidebarClose, IconSidebarOpen } from "@/components/icons"
import { MENU_ITEMS } from "@/config/navigation"

interface SidebarProps {
  isCollapsed: boolean
  onToggle: () => void
  isVisible?: boolean
}

export function Sidebar({ isCollapsed, onToggle, isVisible = false }: SidebarProps) {
  const { data: session } = useSession()
  const pathname = usePathname()

  const userRole = session?.user?.role || "admin"
  const filteredMenu = MENU_ITEMS.filter((item) => item.roles.includes(userRole))

  return (
    <motion.aside
      data-testid="sidebar"
      initial={{ x: "-110%", opacity: 0 }}
      animate={isVisible ? { x: 0, opacity: 1 } : { x: "-110%", opacity: 0 }}
      transition={{ type: "spring", stiffness: 280, damping: 32, delay: 0.12 }}
      className={cn(
        "fixed top-4 left-4 bottom-4 z-[45] flex flex-col select-none rounded-2xl overflow-hidden",
        "transition-[width] duration-200 ease-out will-change-[width]",
        isCollapsed ? "w-[4.5rem]" : "w-[15.5rem]"
      )}>,StartLine:52,TargetContent:
      {/* ── Glassmorphism pink background ── */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-b from-rose-400/90 via-rose-300/85 to-pink-400/90 dark:from-rose-900/75 dark:via-pink-950/70 dark:to-slate-900/80" />
        <div className="absolute inset-0 backdrop-blur-2xl" />
        <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/35 to-transparent dark:from-white/8" />
        <div className="absolute top-0 right-0 bottom-0 w-px bg-white/30 dark:bg-white/8" />
        <div className="absolute -top-8 -left-8 w-48 h-48 rounded-full bg-rose-300/40 dark:bg-rose-700/20 blur-3xl" />
        <div className="absolute inset-0 rounded-2xl border border-white/25 dark:border-white/10" />
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 flex flex-col h-full py-4">

        {/* Brand + Toggle row */}
        <div className={cn(
          "flex items-center mb-4 shrink-0 h-10 transition-all duration-200",
          isCollapsed ? "px-2 justify-center" : "px-4 justify-between gap-2"
        )}>
          {/* Expanded State: Logo + Brand Title */}
          {!isCollapsed ? (
            <>
              <div className="flex items-center gap-2.5 min-w-0 animate-fade-in">
                {/* Skeuomorphic 3D Logo Container */}
                <div className="relative p-[1.5px] rounded-full bg-gradient-to-b from-white/60 via-white/30 to-white/10 shadow-[0_4px_12px_rgba(159,18,57,0.32),0_2px_4px_rgba(0,0,0,0.12),inset_0_1px_1px_rgba(255,255,255,0.6)] shrink-0 transition-transform duration-200 hover:scale-105">
                  <img
                    src="/RTA.webp"
                    alt="Logo Rumah Tahsin Al Fatih"
                    className="w-8.5 h-8.5 rounded-full object-cover shrink-0 border border-white/30"
                  />
                </div>
                <div className="leading-tight whitespace-nowrap min-w-0">
                  <div className="text-[11.5px] font-semibold text-white tracking-tight">
                    Rumah Tahsin Al Fatih
                  </div>
                  <div className="text-[9.5px] text-white/80 font-medium tracking-normal">
                    Information Systems
                  </div>
                </div>
              </div>

              {/* Close/Collapse button */}
              <button
                onClick={onToggle}
                className={cn(
                  "shrink-0 w-8 h-8 flex items-center justify-center rounded-xl cursor-pointer",
                  "bg-white/10 hover:bg-white/25 active:bg-white/15",
                  "border border-white/20 hover:border-white/35",
                  "text-white/80 hover:text-white",
                  "transition-all duration-150 active:scale-90"
                )}
                title="Ciutkan Sidebar"
                data-testid="sidebar-toggle"
              >
                <IconSidebarClose width={16} height={16} strokeWidth={1.8} />
              </button>
            </>
          ) : (
            /* Collapsed State: Web Logo as Expand Button (zero position shift, zero lag) */
            <button
              onClick={onToggle}
              className="relative p-[1.5px] rounded-full bg-gradient-to-b from-white/60 via-white/30 to-white/10 shadow-[0_4px_12px_rgba(159,18,57,0.32),0_2px_4px_rgba(0,0,0,0.12),inset_0_1px_1px_rgba(255,255,255,0.6)] shrink-0 transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer mx-auto focus:outline-none"
              title="Perluas Sidebar"
              data-testid="sidebar-toggle"
            >
              <img
                src="/RTA.webp"
                alt="Logo Rumah Tahsin Al Fatih - Perluas Sidebar"
                className="w-8.5 h-8.5 rounded-full object-cover shrink-0 border border-white/30"
              />
            </button>
          )}
        </div>

        {/* Divider */}
        <div className="h-px bg-white/20 mb-3 shrink-0 mx-4" />

        {/* Navigation */}
        <nav className="flex-1 flex flex-col justify-center px-3 pb-28" data-testid="sidebar-nav">
          <div className="space-y-1.5">
            {filteredMenu.map(({ to, label, icon: Icon }) => {
              const isActive = to === "/" ? pathname === "/" : pathname.startsWith(to)
              return (
                <Link
                  key={to}
                  href={to}
                  title={isCollapsed ? label : undefined}
                  className={cn(
                    "flex items-center rounded-xl font-bold text-[11.5px] group h-10 transition-all duration-200 ease-out",
                    isActive
                      ? "bg-white/25 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_6px_rgba(0,0,0,0.12)] border border-white/25"
                      : "text-white/70 hover:text-white hover:bg-white/12 border border-transparent",
                    isCollapsed ? "justify-center w-10 h-10 mx-auto" : "gap-3 px-4 py-2.5"
                  )}
                >
                  <Icon
                    className={cn(
                      "transition-transform duration-150 group-hover:scale-110 shrink-0",
                      isActive ? "text-white" : "text-white/75"
                    )}
                    width={19}
                    height={19}
                    strokeWidth={isActive ? 2.2 : 1.6}
                  />

                  {/* Elegant CSS text transition */}
                  {!isCollapsed && (
                    <span className="whitespace-nowrap overflow-hidden transition-all duration-200 ease-out ml-2.5">
                      {label}
                    </span>
                  )}

                  {/* Active dot indicator - only shown when menu is active and sidebar is expanded */}
                  {!isCollapsed && isActive && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white/80 shrink-0 animate-fade-in" />
                  )}
                </Link>
              )
            })}
          </div>
        </nav>

        {/* Footer version card - positioned absolutely at the bottom to prevent layout shifting */}
        <div className={cn(
          "absolute bottom-4 left-0 right-0 px-3 transition-all duration-200 ease-out",
          isCollapsed ? "opacity-0 pointer-events-none translate-y-2" : "opacity-100 translate-y-0"
        )}>
          <div className="rounded-xl bg-white/10 border border-white/20 p-3 text-white">
            <div className="text-[8px] uppercase tracking-wider opacity-70 font-extrabold">Versi Aplikasi</div>
            <div className="text-[11px] font-black mt-0.5">SIM Al Fatih 1.0</div>
            <div className="text-[9px] opacity-65 mt-0.5 font-semibold">© 2026 Yayasan Al Fatih</div>
          </div>
        </div>
      </div>
    </motion.aside>
  )
}
