import * as React from "react"
import { useRouter } from "next/navigation"
import { Copy, Edit, GraduationCap, Calendar, Users, FileText, FolderGit2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { formatRupiah } from "@/utils/currency-utils"
import { Kelas } from "../types"

interface ClassCardProps {
  kelas: Kelas
}

import { formatJadwalDays as formatJadwalFleksibel } from "@/utils/date-utils"

import { IconPendaftaranPublik, IconPendaftaranInternal } from "@/components/icons"

export function ClassCard({ kelas }: ClassCardProps) {
  const router = useRouter()

  const copyRegistrationLink = (e: React.MouseEvent) => {
    e.stopPropagation()
    const url = `${window.location.origin}/daftar/${kelas.slug}`
    navigator.clipboard.writeText(url)
    toast.success("Tautan Pendaftaran Disalin", {
      description: url
    })
  }

  const formattedJadwal = React.useMemo(() => {
    return formatJadwalFleksibel(kelas.jadwal)
  }, [kelas.jadwal])

  const isInternal = kelas.isTingkatLanjut || (kelas.prerequisiteIds && kelas.prerequisiteIds.length > 0) || !kelas.aktif

  return (
    <Card 
      onClick={() => router.push(`/classes/${kelas.id}`)}
      className="group relative overflow-hidden cursor-pointer hover:shadow-outset active:scale-[0.99] transition-all duration-300 border border-border/15 bg-card/60 backdrop-blur-sm rounded-2xl flex flex-col justify-between"
      data-testid={`kelas-card-${kelas.slug}`}
    >
      <div>
        {/* Banner with professional sidebar-like gradient styling */}
        <div className="relative h-28 bg-gradient-to-r from-rose-400/90 via-rose-300/85 to-pink-400/90 dark:from-rose-900/75 dark:via-pink-950/70 dark:to-slate-900/80 flex items-center px-6 overflow-hidden">
          <div className="absolute inset-0 bg-white/5 opacity-20 pointer-events-none" />
          <div className="absolute -top-12 -left-12 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
          
          <div className="absolute top-4 right-4 z-10">
            {isInternal ? (
              <span className="inline-flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full bg-slate-900/90 text-slate-100 border border-slate-700/60 shadow-md backdrop-blur-md" title="Pendaftaran khusus internal (Siswa Aktif / Kenaikan Kelas)">
                <IconPendaftaranInternal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Internal</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider px-3 py-1.5 rounded-full bg-emerald-600/95 text-white border border-emerald-400/40 shadow-md backdrop-blur-md" title="Terbuka untuk pendaftaran publik baru">
                <IconPendaftaranPublik className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                <span>Publik</span>
              </span>
            )}
          </div>

          <div className="relative z-10 flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15 border border-white/20 backdrop-blur shadow-inner text-white">
            <GraduationCap className="w-6 h-6 text-white" strokeWidth={2} />
          </div>
        </div>

        {/* Content Area */}
        <div className="p-5 space-y-4">
          <div className="space-y-1">
            <h3 className="text-base font-black text-foreground group-hover:text-primary transition-colors line-clamp-1">
              {kelas.nama}
            </h3>
            <p className="text-[11px] text-muted-foreground line-clamp-2 min-h-[32px] leading-relaxed">
              {kelas.deskripsi || "Tidak ada deskripsi kelas."}
            </p>
          </div>

          {/* Fee, Schedule, & Capacity info (Schedule between Fee and Capacity) */}
          <div className="flex flex-row items-center justify-between gap-2 pt-2.5 border-t border-border/10">
            <div className="shrink-0 min-w-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">
                Biaya Bulanan
              </span>
              <span className="text-xs font-black text-foreground truncate block">
                {formatRupiah(kelas.biaya)}
              </span>
            </div>
            
            <div className="flex-1 px-1 text-center min-w-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">
                Jadwal
              </span>
              <span 
                className="text-[9.5px] font-black text-primary bg-primary/5 dark:bg-primary/10 border border-primary/10 px-2 py-0.5 rounded-lg inline-block max-w-full truncate" 
                title={formattedJadwal}
              >
                {formattedJadwal}
              </span>
            </div>

            <div className="text-right shrink-0 min-w-0">
              <span className="text-[9px] font-black uppercase tracking-wider text-muted-foreground block">
                Kapasitas
              </span>
              <span className="text-xs font-extrabold text-foreground truncate block">
                {kelas.total_kelompok_kapasitas ?? 0} / {kelas.kapasitas}
              </span>
            </div>
          </div>

          {/* Statistics Grid */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/10 text-center">
            <div className="py-2 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/10">
              <div className="text-sm font-black text-primary flex items-center justify-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {kelas.siswa_count || 0}
              </div>
              <div className="text-[8px] uppercase tracking-wider font-extrabold text-muted-foreground mt-0.5">Siswa</div>
            </div>
            <div className="py-2 rounded-xl bg-pink-500/5 dark:bg-pink-500/10 border border-pink-500/10">
              <div className="text-sm font-black text-pink-500 flex items-center justify-center gap-1">
                <FileText className="w-3.5 h-3.5" />
                {kelas.pendaftar_count || 0}
              </div>
              <div className="text-[8px] uppercase tracking-wider font-extrabold text-muted-foreground mt-0.5">Pendaftar</div>
            </div>
            <div className="py-2 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/10">
              <div className="text-sm font-black text-amber-500 flex items-center justify-center gap-1">
                <FolderGit2 className="w-3.5 h-3.5" />
                {kelas.kelompok_count || 0}
              </div>
              <div className="text-[8px] uppercase tracking-wider font-extrabold text-muted-foreground mt-0.5">Kelompok</div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer quick action buttons */}
      <div className="p-5 pt-0 flex gap-2">
        <Button 
          data-testid={`btn-copy-link-${kelas.slug}`}
          onClick={copyRegistrationLink}
          variant="outline"
          size="sm"
          className="flex-1 rounded-xl h-8 text-[11px] font-extrabold border-border/25 gap-1.5 transition-all shadow-sm"
        >
          <Copy className="w-3.5 h-3.5" /> Link
        </Button>
        <Button 
          data-testid={`btn-edit-kelas-${kelas.slug}`}
          onClick={() => router.push(`/classes/${kelas.id}`)}
          size="sm"
          className="flex-1 rounded-xl h-8 text-[11px] font-extrabold gap-1.5 transition-all bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
        >
          <Edit className="w-3.5 h-3.5" /> Kelola
        </Button>
      </div>
    </Card>
  )
}
