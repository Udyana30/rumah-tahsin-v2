"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Users, ArrowRight, Calendar } from "lucide-react"
import { Kelompok } from "../types"

import { IconKelasInduk } from "@/components/icons"

interface GroupListItemProps {
  kelompok: Kelompok
}

export function GroupListItem({ kelompok }: GroupListItemProps) {
  const router = useRouter()
  const activeSeatCount =
    kelompok.siswa_count ??
    kelompok.siswa?.filter((s) => s.status === "Aktif" || s.status === "Cuti").length ??
    0
  const lulusCount =
    kelompok.lulus_count ??
    kelompok.siswa?.filter((s) => s.status === "Lulus").length ??
    0
  const kapasitas = kelompok.kapasitas || 30
  const isFull = activeSeatCount >= kapasitas
  
  const fillPercentage = Math.min(100, Math.max(0, (activeSeatCount / kapasitas) * 100))

  return (
    <div
      onClick={() => router.push(`/groups/${kelompok.id}`)}
      className="group relative flex flex-row items-center justify-between gap-8 p-3 px-4 border border-border/10 dark:border-white/5 bg-card/60 dark:bg-card/30 rounded-xl hover:bg-card hover:border-border/20 shadow-sm hover:shadow active:scale-[0.995] transition-all duration-250 cursor-pointer"
      data-testid={`kelompok-list-item-${kelompok.id}`}
    >
      {/* Left Column: Name & Badges aligned in one row */}
      <div className="flex-1 min-w-0 flex items-center gap-3">
        <h3 
          className="text-xs sm:text-sm font-black text-foreground group-hover:text-primary transition-colors duration-200 truncate shrink min-w-0" 
          title={kelompok.nama}
        >
          {kelompok.nama}
        </h3>
        
        {/* Class Badge */}
        <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-md shrink-0 select-none">
          <IconKelasInduk className="w-3.5 h-3.5 shrink-0" />
          <span>{kelompok.kelas_nama || "Kelas Umum"}</span>
        </span>
        
        {/* Period Badge (disamping kanan kelas dan disamping kiri status tersedia) */}
        {kelompok.periode_nama && (
          <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-muted-foreground bg-muted/60 dark:bg-muted/40 border border-border/20 px-2 py-0.5 rounded-md shrink-0 select-none">
            <Calendar className="w-3 h-3 shrink-0 text-muted-foreground/80" />
            <span>{kelompok.periode_nama}</span>
          </span>
        )}
        
        {/* Availability Badge */}
        <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border shadow-sm shrink-0 select-none ${
          isFull
            ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
            : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
        }`}>
          {isFull ? "Penuh" : "Tersedia"}
        </span>
      </div>

      {/* Right Column: Capacity Status Bar & Link */}
      <div className="flex items-center gap-6 shrink-0">
        {/* Capacity Bar Container */}
        <div className="w-32 sm:w-48 space-y-1">
          <div className="flex justify-between items-center text-[9px] font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3 text-primary" />
              Kuota
            </span>
            <span className="font-extrabold text-foreground inline-flex items-center gap-1">
              <span>{activeSeatCount} / {kapasitas} Siswa</span>
              {lulusCount > 0 && (
                <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400">
                  {lulusCount} Lulus
                </span>
              )}
            </span>
          </div>
          <div className="w-full h-1 bg-muted/40 rounded-full overflow-hidden border border-border/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isFull ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${fillPercentage}%` }}
            />
          </div>
        </div>

        {/* Action Link Arrow */}
        <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-xl bg-card border border-border/10 group-hover:bg-primary/5 group-hover:border-primary/20 transition-all duration-300">
          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all duration-200" />
        </div>
      </div>
    </div>
  )
}
