"use client"

import * as React from "react"
import { BookOpen, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Student } from "../../types"
import { IconKelasInduk, IconUserSwitch } from "@/components/icons"

interface StudentDetailHeaderProps {
  student: Student
  initials: string
  onOpenPengajuan: () => void
}

export function StudentDetailHeader({
  student,
  initials,
  onOpenPengajuan
}: StudentDetailHeaderProps) {
  return (
    <div className="relative bg-gradient-to-r from-rose-400/90 via-rose-300/85 to-pink-400/90 dark:from-rose-950/80 dark:via-rose-900/70 dark:to-slate-900/85 text-white p-6 shrink-0 overflow-hidden border-b border-white/20 dark:border-white/5">
      <div className="absolute inset-0 backdrop-blur-md -z-10" />
      <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent dark:from-white/5 -z-10" />

      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left relative z-10">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-rose-300 to-pink-400 dark:from-rose-800 dark:to-pink-900 flex items-center justify-center border border-white/40 shadow-md ring-4 ring-white/15 dark:ring-black/30 text-white font-black text-2xl shrink-0 select-none tracking-wider mt-0.5">
          {initials}
        </div>

        <div className="flex-1 min-w-0 space-y-2.5 w-full">
          {/* Top Section: Protected Name & NIS */}
          <div className="pr-10 sm:pr-12">
            <h2 className="text-2xl font-black truncate max-w-[420px] leading-tight" data-testid="detail-nama">
              {student.nama}
            </h2>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-1 select-none">
              <span className="inline-flex items-center gap-1 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black border border-white/15 shadow-sm select-all">
                NIS: {student.nis}
              </span>
              {student.periode_nama && (
                <span className="inline-flex items-center gap-1 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                  <BookOpen className="w-3.5 h-3.5 text-white/90 shrink-0" />
                  Periode: {student.periode_nama}
                </span>
              )}
            </div>
          </div>

          {/* Bottom Section: Class Badges + Pengajuan Button aligned to the far right edge */}
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 select-none w-full pt-0.5">
            <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border border-white/15 shadow-sm">
              <IconKelasInduk className="w-3.5 h-3.5 text-white/90 shrink-0" />
              {student.kelas || "Belum Ada Kelas"}
            </span>
            {student.kelompok_nama && (
              <span className="inline-flex items-center gap-1.5 bg-white/15 text-white px-2.5 py-0.5 rounded-full text-[10px] font-bold border border-white/15 shadow-sm">
                <Layers className="w-3.5 h-3.5 text-white/90 shrink-0" />
                {student.kelompok_nama}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 bg-white/20 text-white px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase border border-white/20 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_#ffffff]" />
              {student.status}
            </span>

            {/* Tombol Pengajuan: Pushed to far right edge */}
            <Button
              type="button"
              onClick={onOpenPengajuan}
              className="bg-white/25 hover:bg-white/35 text-white font-black text-[10px] uppercase tracking-wider rounded-full gap-1.5 border border-white/30 shadow-md h-7 px-3.5 sm:ml-auto cursor-pointer transition-all active:scale-95 shrink-0"
            >
              <IconUserSwitch className="w-3.5 h-3.5 text-white" />
              <span>Pengajuan</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
