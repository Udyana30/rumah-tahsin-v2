"use client"

import * as React from "react"
import { MessageCircle, Eye, Calendar, Layers, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Student } from "../types"
import { IconKelasInduk } from "@/components/icons"

interface StudentListItemProps {
  student: Student
  waTemplate?: string
  onDetailClick: () => void
}

export function StudentListItem({ student, waTemplate, onDetailClick }: StudentListItemProps) {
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
    <tr className="border-t border-border/10 hover:bg-foreground/5 dark:hover:bg-white/5 transition-colors duration-200">
      {/* NIS Column */}
      <td className="px-6 py-4 font-mono text-xs font-black text-primary select-all">
        {student.nis}
      </td>

      {/* Name and Gender Column */}
      <td className="px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 via-rose-300 to-pink-400 dark:from-rose-800 dark:via-rose-900 dark:to-slate-900 flex items-center justify-center border-t border-l border-white/40 border-r border-b border-black/15 shadow-[2px_2px_5px_rgba(225,29,72,0.25),_-2px_-2px_5px_rgba(255,255,255,0.9),_inset_0_2px_3px_rgba(255,255,255,0.4)] dark:shadow-[2px_2px_5px_rgba(0,0,0,0.4),_-2px_-2px_5px_rgba(255,255,255,0.05),_inset_0_2px_3px_rgba(255,255,255,0.15)] text-white font-black text-xs shrink-0 select-none tracking-wider">
            {initials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-foreground truncate max-w-[200px]" title={student.nama}>
              {student.nama}
            </div>
            <div className="text-[10px] text-muted-foreground font-semibold mt-0.5">
              {student.jenisKelamin}
            </div>
          </div>
        </div>
      </td>

      {/* Class Column */}
      <td className="px-6 py-4">
        {student.kelas ? (
          <span className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-md select-none max-w-[150px] truncate">
            <IconKelasInduk className="w-3 h-3 shrink-0" />
            <span className="truncate">{student.kelas}</span>
          </span>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">—</span>
        )}
      </td>

      {/* Group Column */}
      <td className="px-6 py-4">
        {student.kelompok_nama ? (
          <div className="flex items-center gap-1.5 text-[10px] text-foreground font-bold">
            <Layers className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="truncate max-w-[130px]">{student.kelompok_nama}</span>
          </div>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">—</span>
        )}
      </td>

      {/* Status Column */}
      <td className="px-6 py-4 select-none">
        <div className={`inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full border shadow-sm ${currentStatus.text}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${currentStatus.dot}`} />
          {student.status}
        </div>
      </td>

      {/* Periode Column */}
      <td className="px-6 py-4">
        {student.periode_nama ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-foreground bg-[#eef1f6] dark:bg-background border border-border/10 px-2.5 py-0.5 rounded-lg shadow-sm">
            <BookOpen className="w-3 h-3 text-muted-foreground" />
            <span className="max-w-[120px] truncate">{student.periode_nama}</span>
          </span>
        ) : (
          <span className="text-[10px] text-muted-foreground italic">—</span>
        )}
      </td>

      {/* Action Column */}
      <td className="px-6 py-4 text-right">
        <div className="flex items-center justify-end gap-2">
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
      </td>
    </tr>
  )
}
