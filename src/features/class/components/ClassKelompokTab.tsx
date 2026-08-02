import * as React from "react"
import { useRouter } from "next/navigation"
import { FolderGit2, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kelompok } from "../types"

interface ClassKelompokTabProps {
  kelompok: Kelompok[]
}

import { formatSchedule as formatJadwal } from "@/utils/date-utils"

export function ClassKelompokTab({ kelompok }: ClassKelompokTabProps) {
  const router = useRouter()

  return (
    <div 
      className="bg-[#f0f2f8] dark:bg-[#161b25] shadow-[6px_6px_12px_#cfd4df,-6px_-6px_12px_#ffffff] dark:shadow-[6px_6px_12px_#0a0d13,-6px_-6px_12px_#1e2433] border border-black/5 dark:border-white/5 p-6 rounded-2xl space-y-6 animate-in fade-in-50 duration-300" 
      data-testid="class-kelompok-tab"
    >
      
      {/* Information Alert bar */}
      <div className="bg-[#e4e8f1]/60 dark:bg-[#121620]/60 shadow-[inset_3px_3px_6px_rgba(0,0,0,0.03),inset_-3px_-3px_6px_rgba(255,255,255,0.7)] dark:shadow-[inset_3px_3px_6px_rgba(0,0,0,0.25),inset_-3px_-3px_6px_rgba(255,255,255,0.02)] border border-black/5 dark:border-white/5 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-sm font-black text-foreground">Kelompok Belajar Terdaftar</h3>
          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-xl">
            Berikut adalah sub-grup belajar yang terkait dengan kelas ini. Pengaturan pemetaan siswa, pembimbing, dan waktu belajar dikelola terpusat pada halaman Kelompok Belajar.
          </p>
        </div>
        <Button 
          onClick={() => router.push("/groups")} 
          className="rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold gap-1.5 shrink-0 shadow-sm"
        >
          Kelola Kelompok <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      {/* Grid of groups */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {kelompok.map((g) => (
          <div 
            key={g.id} 
            onClick={() => router.push(`/groups`)}
            className="p-5 rounded-2xl border border-border/10 bg-background hover:bg-background/80 hover:shadow-sm dark:bg-[#1a202c]/50 dark:hover:bg-[#1a202c]/75 transition-all duration-200 cursor-pointer flex gap-4 items-center group active:scale-[0.98]"
            data-testid={`kelompok-${g.id}`}
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center group-hover:scale-105 transition-transform">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <h4 className="text-xs font-black text-foreground group-hover:text-primary transition-colors truncate">
                {g.nama}
              </h4>
              <span className="text-[10px] text-muted-foreground mt-1 block truncate">
                Jadwal: {formatJadwal(g.jadwal)}
              </span>
            </div>
          </div>
        ))}

        {kelompok.length === 0 && (
          <div className="col-span-full border border-dashed border-border/15 rounded-2xl bg-background/40 py-12 text-center text-xs font-semibold text-muted-foreground">
            Belum ada kelompok belajar di kelas ini.
          </div>
        )}
      </div>

    </div>
  )
}
