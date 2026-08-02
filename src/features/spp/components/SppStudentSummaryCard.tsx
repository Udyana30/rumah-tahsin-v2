"use client"

import * as React from "react"
import { CalendarDays, GraduationCap, Users } from "lucide-react"
import { StudentAvatar } from "@/components/student-avatar"
import { Badge } from "@/components/ui/badge"
import { PublicStudentSearchResult } from "../types/spp.types"

interface SppStudentSummaryCardProps {
  student: PublicStudentSearchResult
}

function formatDateIndo(dateStr: string | null | undefined): string {
  if (!dateStr) return "—"
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return dateStr
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric"
    })
  } catch {
    return dateStr
  }
}

export function SppStudentSummaryCard({ student }: SppStudentSummaryCardProps) {
  const formatRupiah = (n: number) =>
    new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n)

  const status = student.status || "Aktif"
  const badgeVariant =
    status === "Aktif"
      ? "success"
      : status === "Cuti"
      ? "warning"
      : status === "Keluar"
      ? "destructive"
      : "info"

  return (
    <div className="bg-gradient-to-br from-[#d81b60] via-[#c2185b] to-[#880e4f] dark:from-[#f472b6] dark:via-[#d81b60] dark:to-[#880e4f] text-white rounded-2xl p-5 sm:p-6 shadow-outset relative overflow-hidden border border-white/10">
      <div
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: "radial-gradient(circle at 85% 15%, rgba(255,255,255,0.4) 0%, transparent 60%)"
        }}
      />

      <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Left Part: Avatar + Student Info Block */}
        <div className="min-w-0 flex-1 space-y-3 w-full">
          {/* Avatar on the LEFT of Nama and NIS (Batas atas & bawah mengikuti keduanya) */}
          <div className="flex items-center gap-3.5 min-w-0">
            {/* Student Avatar on Left */}
            <StudentAvatar
              nama={student.nama}
              size="md"
              className="shrink-0 shadow-md border-2 border-white/30"
            />

            {/* Nama & NIS Block on Right of Avatar */}
            <div className="min-w-0 flex-1">
              {/* Nama Siswa + Status Badge (Menggunakan komponen global Badge dengan warna kontras tinggi) */}
              <div className="flex items-center justify-between sm:justify-start gap-2.5 min-w-0">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                  {student.nama}
                </h3>
                <Badge
                  variant={badgeVariant}
                  className="shrink-0 text-[10px] font-black uppercase px-2.5 py-0.5 shadow-md tracking-wider"
                >
                  {status}
                </Badge>
              </div>

              {/* NIS & Terdaftar horizontal row */}
              <div className="text-xs font-mono text-white/90 flex flex-wrap items-center gap-2 mt-0.5">
                <span>NIS: {student.nis}</span>
                <span className="text-white/40">•</span>
                <span>Terdaftar: {formatDateIndo(student.tanggalDaftar)}</span>
              </div>
            </div>
          </div>

          {/* Badges Row: Periode, Kelas, Kelompok (Super compact & horizontal aligned) */}
          <div className="flex items-center gap-1 sm:gap-1.5 pt-0.5 min-w-0 overflow-x-auto no-scrollbar">
            {student.periode && (
              <span
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black bg-white/15 text-white border-white/25 shadow-xs backdrop-blur-xs shrink-0 sm:shrink max-w-[130px] sm:max-w-none"
                title={`Periode: ${student.periode}`}
              >
                <CalendarDays className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-pink-200 shrink-0" />
                <span className="truncate">{student.periode}</span>
              </span>
            )}

            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black bg-white/15 text-white border-white/25 shadow-xs backdrop-blur-xs shrink-0 sm:shrink max-w-[130px] sm:max-w-none"
              title={`Kelas: ${student.kelas}`}
            >
              <GraduationCap className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-pink-200 shrink-0" />
              <span className="truncate">{student.kelas}</span>
            </span>

            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black bg-white/15 text-white border-white/25 shadow-xs backdrop-blur-xs shrink-0 sm:shrink max-w-[130px] sm:max-w-none"
              title={`Kelompok: ${student.kelompok}`}
            >
              <Users className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-pink-200 shrink-0" />
              <span className="truncate">{student.kelompok}</span>
            </span>
          </div>
        </div>

        {/* Right Part: Tarif SPP */}
        <div className="bg-white/15 backdrop-blur border border-white/20 rounded-xl px-4 py-2.5 text-right self-stretch md:self-auto flex md:flex-col justify-between items-center md:items-end shrink-0">
          <span className="text-[10px] text-white/80 font-bold uppercase tracking-wider">Tarif SPP</span>
          <span className="text-sm sm:text-base font-black text-white">{formatRupiah(student.biaya)} / Bln</span>
        </div>
      </div>
    </div>
  )
}
