"use client"

import * as React from "react"
import { IconNis } from "@/components/icons"
import { StudentAvatar } from "@/components/student-avatar"
import { CalendarDays, GraduationCap, Users } from "lucide-react"

export interface StudentProfileData {
  nis: string
  nama: string
  status: string
  whatsapp?: string | null
  tanggalDaftar?: string | null
  kelas?: string | null
  kelompok?: string | null
  periode?: string | null
}

interface StudentProfileCardProps {
  siswa: StudentProfileData
  children?: React.ReactNode
  className?: string
}

function getStatusStyle(status: string) {
  switch (status) {
    case "Aktif":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25"
    case "Cuti":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25"
    case "Keluar":
      return "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-300/30 dark:border-slate-700/30"
    default:
      return "bg-primary/5 text-primary border-primary/20"
  }
}

export function StudentProfileCard({ siswa, children, className = "" }: StudentProfileCardProps) {
  const infoRows = [
    siswa.whatsapp  ? { label: "WhatsApp", value: siswa.whatsapp } : null,
    siswa.tanggalDaftar ? { label: "Terdaftar", value: siswa.tanggalDaftar } : null,
  ].filter(Boolean) as { label: string; value: string }[]

  return (
    <div
      className={`bg-[#f0f2f8] dark:bg-[#161b25] border border-border/10 rounded-2xl shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] p-5 ${className}`}
    >
      {/* Avatar + Name + Status (single row) */}
      <div className="flex items-center gap-3.5 pb-1">
        {/* Reusable global StudentAvatar */}
        <StudentAvatar nama={siswa.nama} size="md" />

        {/* Name + NIS + Status — name truncates before badge */}
        <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h3
                className="text-sm font-black text-foreground leading-tight truncate"
                title={siswa.nama}
              >
                {siswa.nama}
              </h3>
            </div>

            {/* NIS row with custom icon */}
            <div className="flex items-center gap-1 mt-1">
              <IconNis
                className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0"
                strokeWidth={1.5}
              />
              <span className="font-mono text-[10px] text-muted-foreground select-all">
                {siswa.nis}
              </span>
            </div>
          </div>

          {/* Status badge — always at right, never wraps, name truncates instead */}
          <span
            className={`shrink-0 text-[10px] px-2 py-0.5 rounded-full border font-black whitespace-nowrap ${getStatusStyle(siswa.status)}`}
          >
            {siswa.status}
          </span>
        </div>
      </div>

      {/* Clean explicit Top Divider */}
      <div className="border-t border-slate-200 dark:border-slate-800 my-3" />

      {/* Row of Academic Badges (Periode, Kelas, Kelompok) */}
      {(siswa.periode || siswa.kelas || siswa.kelompok) && (
        <div className="flex flex-row justify-between items-center w-full flex-wrap gap-y-1.5 mb-3">
          {siswa.periode && (
            <span
              className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black bg-sky-500/8 text-sky-600 dark:text-sky-400 border-sky-500/20 whitespace-nowrap shadow-sm shadow-sky-500/5 flex-1 min-w-[30%] max-w-[32%] text-center"
              title={`Periode: ${siswa.periode}`}
            >
              <CalendarDays className="w-3 h-3 shrink-0" />
              <span className="truncate">{siswa.periode}</span>
            </span>
          )}
          {siswa.kelas && (
            <span
              className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black bg-primary/5 text-primary border-primary/20 whitespace-nowrap shadow-sm shadow-primary/5 flex-1 min-w-[30%] max-w-[32%] text-center"
              title={`Kelas: ${siswa.kelas}`}
            >
              <GraduationCap className="w-3 h-3 shrink-0" />
              <span className="truncate">{siswa.kelas}</span>
            </span>
          )}
          {siswa.kelompok && (
            <span
              className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-full border text-[9px] font-black bg-violet-500/5 text-violet-600 dark:text-violet-400 border-violet-500/20 whitespace-nowrap shadow-sm shadow-violet-500/5 flex-1 min-w-[30%] max-w-[32%] text-center"
              title={`Kelompok: ${siswa.kelompok}`}
            >
              <Users className="w-3 h-3 shrink-0" />
              <span className="truncate">{siswa.kelompok}</span>
            </span>
          )}
        </div>
      )}

      {/* Remaining Info rows */}
      {infoRows.length > 0 && (
        <div className="space-y-2.5 mb-3 text-xs">
          {infoRows.map(({ label, value }) => (
            <div key={label} className="flex justify-between items-center gap-2">
              <span className="text-muted-foreground font-bold shrink-0">{label}</span>
              <span
                className="font-bold text-right truncate max-w-[55%] text-foreground"
                title={value}
              >
                {value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
