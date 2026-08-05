"use client"

import * as React from "react"
import { User, GraduationCap, Phone } from "lucide-react"
import { DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { TabsContent } from "@/components/ui/tabs"
import { Student } from "../../../types"

interface StudentProfileTabProps {
  student: Student
}

interface InfoRowProps {
  label: string
  value: string
  isMono?: boolean
}

function InfoRow({ label, value, isMono = false }: InfoRowProps) {
  return (
    <div className="group select-text">
      <span className="text-[9px] text-muted-foreground font-extrabold uppercase tracking-wider block mb-0.5 select-none">
        {label}
      </span>
      <span className={`text-[12px] text-foreground font-bold block leading-relaxed ${isMono ? "font-mono" : ""}`}>
        {value}
      </span>
    </div>
  )
}

export function StudentProfileTab({ student }: StudentProfileTabProps) {
  return (
    <TabsContent value="detail" className="p-6 pt-4 pb-10 focus-visible:outline-none animate-in fade-in-0 duration-200 data-[state=active]:flex-1 data-[state=active]:flex data-[state=active]:flex-col overflow-y-auto">
      <DialogTitle className="sr-only">Detail Siswa: {student.nama}</DialogTitle>
      <DialogDescription className="sr-only">Detail lengkap profil, data orang tua, dan info akademik siswa.</DialogDescription>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm">
          <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
            <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="w-3 h-3 text-primary" />
            </div>
            Informasi Pribadi
          </h4>
          <div className="space-y-4">
            <InfoRow label="Tempat, Tanggal Lahir" value={student.ttl || "—"} />
            <InfoRow label="Alamat Rumah" value={student.alamat || "—"} />
            <InfoRow label="WhatsApp Siswa" value={student.whatsapp || "—"} isMono />
          </div>
        </div>

        <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm">
          <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
            <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
              <GraduationCap className="w-3 h-3 text-primary" />
            </div>
            Informasi Akademik
          </h4>
          <div className="space-y-4">
            <InfoRow label="Kelas Program" value={student.kelas || "—"} />
            <InfoRow label="Kelompok Belajar" value={student.kelompok_nama || "—"} />
            <InfoRow label="Tanggal Masuk" value={student.tanggalDaftar || "—"} />
          </div>
        </div>

        <div className="bg-[#f0f2f8]/70 dark:bg-[#161b25]/70 rounded-2xl p-5 border border-black/5 dark:border-white/5 shadow-sm sm:col-span-2">
          <h4 className="text-[10px] font-black text-primary uppercase tracking-wider flex items-center gap-2 mb-4 pb-2.5 border-b border-border/10">
            <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
              <Phone className="w-3 h-3 text-primary" />
            </div>
            Kontak Orang Tua
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            <InfoRow label="Nama Lengkap Ayah" value={student.namaAyah || "—"} />
            <InfoRow label="Nama Lengkap Ibu" value={student.namaIbu || "—"} />
            <InfoRow label="No. HP Ayah" value={student.hpAyah || "—"} isMono />
            <InfoRow label="No. HP Ibu" value={student.hpIbu || "—"} isMono />
          </div>
        </div>
      </div>
    </TabsContent>
  )
}
