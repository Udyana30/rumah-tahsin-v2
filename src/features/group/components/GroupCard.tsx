"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Users, AlertCircle, ArrowRight, Calendar } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Kelompok } from "../types"

import { IconKelasInduk } from "@/components/icons"

interface GroupCardProps {
  kelompok: Kelompok
}

export function GroupCard({ kelompok }: GroupCardProps) {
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
    <Card
      onClick={() => router.push(`/groups/${kelompok.id}`)}
      className="group relative overflow-hidden cursor-pointer hover:shadow-outset hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-300 border border-border/15 bg-card/75 backdrop-blur-md rounded-2xl p-5 flex flex-col justify-between h-52"
      data-testid={`kelompok-card-${kelompok.id}`}
    >
      <div className="space-y-3">
        {/* Top Header Row (Badges only) */}
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-md max-w-[60%] truncate select-none">
            <IconKelasInduk className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{kelompok.kelas_nama || "Kelas Umum"}</span>
          </span>

          <div className="shrink-0">
            <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1.5 rounded-full border shadow-sm flex items-center gap-1 select-none ${
              isFull
                ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                : "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
            }`}>
              {isFull ? (
                <>
                  <AlertCircle className="w-3.5 h-3.5" /> Penuh
                </>
              ) : (
                "Tersedia"
              )}
            </span>
          </div>
        </div>

        {/* Title & Description Stack: aligned with left badge text start (pl-2) */}
        <div className="space-y-1.5 pl-2">
          <h3 className="text-base font-black text-foreground group-hover:text-primary transition-colors duration-200 line-clamp-1">
            {kelompok.nama}
          </h3>
          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed min-h-[32px]">
            {kelompok.deskripsi || "Tidak ada deskripsi kelompok."}
          </p>
        </div>
      </div>

      {/* Bottom Area: Capacity Progress Bar & Action Link */}
      <div className="space-y-3 pt-3 border-t border-border/10">
        {/* Capacity Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-primary" />
              Ketersediaan Kuota
            </span>
            <span className="font-extrabold text-foreground inline-flex items-center gap-1.5">
              <span>{activeSeatCount} / {kapasitas} Siswa</span>
              {lulusCount > 0 && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                  {lulusCount} Lulus
                </span>
              )}
            </span>
          </div>
          <div className="w-full h-1.5 bg-muted/40 rounded-full overflow-hidden border border-border/5">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isFull ? "bg-rose-500" : "bg-emerald-500"
              }`}
              style={{ width: `${fillPercentage}%` }}
            />
          </div>
        </div>

        {/* Bottom Area: Period Badge on the left, Kelola Kelompok on the right */}
        <div className="flex justify-between items-center gap-1.5 pt-0.5">
          {kelompok.periode_nama ? (
            <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-muted-foreground bg-muted/60 dark:bg-muted/40 border border-border/20 px-2 py-0.5 rounded-md shrink-0 select-none max-w-[140px] truncate">
              <Calendar className="w-3 h-3 shrink-0 text-muted-foreground/80" />
              <span className="truncate">{kelompok.periode_nama}</span>
            </span>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[9px] font-black uppercase tracking-widest text-muted-foreground group-hover:text-primary transition-colors duration-200">
              Kelola Kelompok
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all duration-200" />
          </div>
        </div>
      </div>
    </Card>
  )
}
