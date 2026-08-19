"use client"

import * as React from "react"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TabsContent } from "@/components/ui/tabs"
import { toast } from "sonner"
import { Student } from "../../../types"

interface StudentCardTabProps {
  student: Student
  initials: string
}

export function StudentCardTab({ student, initials }: StudentCardTabProps) {
  return (
    <TabsContent value="card" className="p-6 pt-4 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col data-[state=active]:justify-center data-[state=active]:items-center overflow-y-auto">
      <DialogTitle className="sr-only">Kartu Siswa</DialogTitle>
      <DialogDescription className="sr-only">Pratinjau kartu tanda anggota pembelajaran siswa.</DialogDescription>

      <div className="flex flex-col items-center gap-6 select-none">
        <div className="w-[340px] h-[210px] rounded-2xl bg-gradient-to-br from-primary via-primary/95 to-primary-foreground text-white p-5 shadow-xl border border-white/10 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute -left-6 -top-6 w-24 h-24 rounded-full bg-white/5 pointer-events-none" />

          <div className="flex justify-between items-start border-b border-white/15 pb-2">
            <div>
              <span className="text-[12px] font-black tracking-wider uppercase block">RUMAH TAHSIN</span>
              <span className="text-[8px] text-white/70 block uppercase -mt-0.5 font-bold">AL FATIH · SISTEM AKADEMIK</span>
            </div>
            <span className="text-[8px] bg-white/20 text-white border border-white/10 px-2 py-0.5 rounded-full uppercase tracking-wider font-extrabold shadow-sm">
              KARTU SISWA
            </span>
          </div>

          <div className="flex gap-4 items-center my-auto">
            <div className="w-14 h-14 rounded-full bg-white/10 text-white font-black text-xl flex items-center justify-center border-2 border-white/20 shrink-0 shadow-sm">
              {initials}
            </div>
            <div className="space-y-1 min-w-0">
              <h4 className="text-xs font-black truncate w-[200px] tracking-wide">{student.nama}</h4>
              <p className="text-[9px] text-white/80 font-mono font-bold">{student.nis}</p>
              <p className="text-[8px] text-white/90 bg-white/15 px-2 py-0.5 rounded border border-white/5 inline-block font-extrabold truncate max-w-[190px]">
                {student.kelas || "Belum Ada Kelas"}
              </p>
            </div>
          </div>

          <div className="flex justify-between items-end border-t border-white/10 pt-2 text-[8px] text-white/60 font-semibold">
            <span>Status: {student.status}</span>
            <span>Rumah Tahsin Al Fatih © {new Date().getFullYear()}</span>
          </div>
        </div>

        <div className="text-center space-y-2">
          <Button
            onClick={() => toast.info("Fitur Cetak Kartu Siswa segera hadir!")}
            className="bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl gap-2 font-black text-xs px-6 h-9.5 shadow-md cursor-pointer"
          >
            <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center shrink-0 shadow-xs">
              <Printer className="w-3.5 h-3.5 text-primary-foreground stroke-[2.5]" />
            </div>
            <span>Cetak Kartu Fisik</span>
          </Button>
          <p className="text-[10px] text-muted-foreground italic max-w-[280px]">
            Pratinjau kartu berukuran standar ID-1 (85.60 x 53.98 mm).
          </p>
        </div>
      </div>
    </TabsContent>
  )
}
