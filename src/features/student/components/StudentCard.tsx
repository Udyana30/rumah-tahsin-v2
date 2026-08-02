"use client"

import * as React from "react"
import { MessageCircle, Eye, Calendar, Layers, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Student } from "../types"
import { IconKelasInduk } from "@/components/icons"

interface StudentCardProps {
  student: Student
  waTemplate?: string
  onDetailClick: () => void
}

export function StudentCard({ student, waTemplate, onDetailClick }: StudentCardProps) {
  const initials = React.useMemo(() => {
    return student.nama
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase()
  }, [student.nama])

  const waLink = React.useMemo(() => {
    const cleaned = student.whatsapp.replace(/\D/g, "")
    const formatted = cleaned.startsWith("0") ? "62" + cleaned.slice(1) : cleaned
    let template = waTemplate || "Assalamu'alaikum {nama},"
    template = template.replaceAll("{nama}", student.nama)
    return `https://wa.me/${formatted}?text=${encodeURIComponent(template)}`
  }, [student.whatsapp, student.nama, waTemplate])

  const statusColors = {
    Aktif: {
      dot: "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]",
      text: "text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
    },
    Cuti: {
      dot: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]",
      text: "text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/20"
    },
    Keluar: {
      dot: "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]",
      text: "text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/20"
    }
  }

  const currentStatus = statusColors[student.status] || statusColors.Aktif

  return (
    <div className="bg-[#f0f2f8] dark:bg-[#161b25] rounded-2xl p-5 shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] hover:shadow-[4px_4px_8px_#cfd4df,-4px_-4px_8px_#ffffff] dark:hover:shadow-[4px_4px_8px_#0a0d13,-4px_-4px_8px_#1e2433] transition-all duration-300 relative group flex flex-col justify-between gap-4.5 h-full min-h-[220px]">
      {/* Header Info */}
      <div className="flex justify-between items-start gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 shadow-[2px_2px_5px_rgba(225,29,72,0.25),_-2px_-2px_5px_rgba(255,255,255,0.9),_inset_0_2px_3px_rgba(255,255,255,0.4)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),_-2px_-2px_5px_rgba(255,255,255,0.05),_inset_0_2px_3px_rgba(255,255,255,0.15)] text-white font-black text-xs shrink-0 select-none tracking-wider">
            {initials}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-black text-foreground truncate max-w-[150px] leading-tight" title={student.nama}>
              {student.nama}
            </h4>
            <span className="text-[10px] font-mono font-black text-primary block mt-0.5 select-all">
              {student.nis}
            </span>
          </div>
        </div>

        {/* Status Badge */}
        <div className={`inline-flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border shadow-sm shrink-0 select-none ${currentStatus.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${currentStatus.dot}`} />
          {student.status}
        </div>
      </div>

      {/* Middle Grid Stats: Polos tanpa background dimensi, sejajar dengan teks nama */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-xs select-none pl-[52px]">
        {/* Class */}
        <div className="flex flex-col min-w-0">
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-muted-foreground mb-1 select-none">Kelas</span>
          {student.kelas ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-primary truncate max-w-full">
              <IconKelasInduk className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{student.kelas}</span>
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground italic">—</span>
          )}
        </div>

        {/* Kelompok Belajar */}
        <div className="flex flex-col min-w-0">
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-muted-foreground mb-1 select-none">Kelompok</span>
          {student.kelompok_nama ? (
            <div className="flex items-center gap-1 text-[10px] font-bold text-foreground truncate">
              <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{student.kelompok_nama}</span>
            </div>
          ) : (
            <span className="text-[10px] text-muted-foreground italic">—</span>
          )}
        </div>

        {/* Periode */}
        <div className="flex flex-col min-w-0">
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-muted-foreground mb-1 select-none">Periode</span>
          {student.periode_nama ? (
            <div className="flex items-center gap-1 text-[10px] font-bold text-foreground truncate">
              <BookOpen className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">{student.periode_nama}</span>
            </div>
          ) : (
            <span className="text-[10px] text-muted-foreground italic">—</span>
          )}
        </div>

        {/* Tanggal Daftar */}
        <div className="flex flex-col min-w-0">
          <span className="text-[9px] uppercase tracking-wider font-extrabold text-muted-foreground mb-1 select-none">Terdaftar</span>
          <div className="flex items-center gap-1 text-[10px] font-mono font-bold text-foreground truncate">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="truncate">{student.tanggalDaftar}</span>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-[10px] text-muted-foreground font-semibold">
          {student.jenisKelamin}
        </span>

        <div className="flex items-center gap-2">
          <a
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 w-8 h-8 transition-colors shrink-0 shadow-sm"
            title="Hubungi via WhatsApp"
            data-testid={`btn-wa-siswa-${student.nis}`}
          >
            <MessageCircle className="w-4 h-4" />
          </a>

          <Button
            data-testid={`btn-detail-siswa-${student.nis}`}
            onClick={onDetailClick}
            size="sm"
            variant="outline"
            className="rounded-xl border-border/15 bg-card text-foreground hover:bg-foreground/5 gap-1.5 h-8 px-3 text-xs font-bold shadow-sm"
          >
            <Eye className="w-3.5 h-3.5" /> Detail
          </Button>
        </div>
      </div>
    </div>
  )
}
