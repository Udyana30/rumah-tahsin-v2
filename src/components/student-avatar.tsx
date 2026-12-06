"use client"

import * as React from "react"

interface StudentAvatarProps {
  nama: string
  size?: "sm" | "md" | "lg"
  variant?: "student" | "candidate"
  className?: string
}

function getInitials(nama: string) {
  if (!nama) return ""
  return nama
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()
}

export function StudentAvatar({
  nama,
  size = "md",
  variant = "student",
  className = "",
}: StudentAvatarProps) {
  const initials = React.useMemo(() => getInitials(nama), [nama])

  const sizeClasses = {
    sm: "w-8 h-8 text-[10px] tracking-normal",
    md: "w-11 h-11 text-xs tracking-wider",
    lg: "w-14 h-14 text-sm tracking-widest",
  }

  const toneClasses =
    variant === "candidate"
      ? "bg-gradient-to-br from-slate-200 via-slate-100 to-zinc-300 dark:from-slate-800 dark:via-slate-800/90 dark:to-zinc-900 text-slate-700 dark:text-slate-200 border-slate-300/60 dark:border-slate-700/60 shadow-[2px_2px_5px_rgba(203,213,225,0.5),-2px_-2px_5px_rgba(255,255,255,0.9),inset_0_1px_2px_rgba(255,255,255,0.8)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.5),-2px_-2px_5px_rgba(255,255,255,0.05),inset_0_1px_2px_rgba(255,255,255,0.1)]"
      : "bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 text-white shadow-[2px_2px_5px_rgba(225,29,72,0.25),-2px_-2px_5px_rgba(255,255,255,0.9),inset_0_2px_3px_rgba(255,255,255,0.4)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),-2px_-2px_5px_rgba(255,255,255,0.05),inset_0_2px_3px_rgba(255,255,255,0.15)]"

  return (
    <div
      className={`rounded-full flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 font-black shrink-0 select-none ${toneClasses} ${sizeClasses[size]} ${className}`}
      title={nama}
    >
      {initials}
    </div>
  )
}
